import { apiRequest, authorizedImageSource } from '@/lib/apiClient';
import type { AiStatus, MessageSender } from '@/lib/enums';

// Up to five photos on a slow connection take longer than the default
// timeout, and a turn that timed out after the server stored it would be sent
// twice.
const UPLOAD_TIMEOUT_MS = 60_000;

// One customer turn, sent as multipart. body: fixify-server
// src/routes/intake.schema.ts:4-6 (optional, trimmed, 1–2000). Photos:
// src/middlewares/upload.ts:6-7,15-16 (field "photos", JPEG or PNG by their
// bytes, 5 MB each, 5 per message). A turn needs text, a photo or both
// (src/libraries/intake.ts:82-84).
export interface CustomerTurn {
  body: string | null;
  photoUris: readonly string[];
}

// url is the authenticated route that serves the photo, not a file path:
// fixify-server src/controllers/intake.ts:30-38.
export interface IntakePhoto {
  id: number;
  url: string;
}

// GET /intake-sessions/:id/photos/:photoId — authenticated, readable by the
// session's customer (src/controllers/intake.ts:86-99). An image source for
// a photo's url, carrying the token.
export function intakePhotoSource(url: string): { uri: string; headers: Record<string, string> } {
  return authorizedImageSource(url);
}

// fixify-server src/models-db/intake.ts:43-49, through toMessageView
// (src/controllers/intake.ts:30-38). Ordered by id; createdAt is wall-clock.
export interface IntakeMessage {
  id: number;
  sender: MessageSender;
  body: string | null;
  createdAt: string;
  photos: IntakePhoto[];
}

// fixify-server src/controllers/intake.ts:25. The first message is not
// returned; GET the session for it.
export interface CreateIntakeSessionResponse {
  session: { id: string; aiStatus: AiStatus; createdAt: string };
}

// fixify-server src/controllers/intake.ts:52.
export interface AddIntakeMessageResponse {
  message: IntakeMessage;
}

// fixify-server src/controllers/intake.ts:64-73. requestId is the request
// booked from the session, if any.
export interface IntakeSession {
  id: string;
  aiStatus: AiStatus;
  // Null unless aiStatus is done (src/libraries/intake.ts:221-224). Typed in
  // C1-6, which shows it.
  diagnosis: unknown;
  requestId: string | null;
  createdAt: string;
  messages: IntakeMessage[];
}

export interface GetIntakeSessionResponse {
  session: IntakeSession;
}

function toFormData(turn: CustomerTurn): FormData {
  const form = new FormData();
  if (turn.body !== null) form.append('body', turn.body);
  turn.photoUris.forEach((uri, index) => {
    // React Native sends { uri, name, type } as a file part.
    form.append('photos', { uri, name: `photo-${index + 1}.jpg`, type: 'image/jpeg' });
  });
  return form;
}

// POST /intake-sessions — authenticated. The first turn creates the session.
export function createIntakeSession(turn: CustomerTurn): Promise<CreateIntakeSessionResponse> {
  return apiRequest<CreateIntakeSessionResponse>('/intake-sessions', {
    method: 'POST',
    body: toFormData(turn),
    timeoutMs: UPLOAD_TIMEOUT_MS,
  });
}

// POST /intake-sessions/:id/messages — authenticated. Refusals
// (src/libraries/intake.ts:142-163): 404 not the customer's; 409
// ANALYSIS_PENDING or SESSION_ALREADY_BOOKED; 400 SESSION_PHOTO_CAP_REACHED
// over 20 photos in the session.
export function addIntakeMessage(
  sessionId: string,
  turn: CustomerTurn,
): Promise<AddIntakeMessageResponse> {
  return apiRequest<AddIntakeMessageResponse>(
    `/intake-sessions/${encodeURIComponent(sessionId)}/messages`,
    { method: 'POST', body: toFormData(turn), timeoutMs: UPLOAD_TIMEOUT_MS },
  );
}

// GET /intake-sessions/:id — authenticated; 404 when not the customer's.
export function getIntakeSession(sessionId: string): Promise<GetIntakeSessionResponse> {
  return apiRequest<GetIntakeSessionResponse>(`/intake-sessions/${encodeURIComponent(sessionId)}`);
}
