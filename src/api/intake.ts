import { apiRequest, authorizedImageSource } from '@/lib/apiClient';
import type {
  AiStatus,
  Confidence,
  MessageSender,
  MissingInfoKind,
  ServiceType,
} from '@/lib/enums';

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
// session's customer and by the provider it was booked with
// (src/controllers/intake.ts:86-99, src/libraries/intake.ts:238-252). An image
// source for a photo's url, carrying the token.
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

// [ymin, xmin, ymax, xmax], integers 0–1000 of the photo's height and width,
// origin top-left (fixify-server src/libraries/ai/diagnosis-schema.ts:76-88).
export type PhotoBox = [number, number, number, number];

// Where an observation was seen: an intake photo id from the session's
// messages and the box around it (diagnosis-schema.ts:90-110).
export interface ObservationPhoto {
  photoId: number;
  box: PhotoBox;
}

// The AI's read of the problem: fixify-server
// src/libraries/ai/diagnosis-schema.ts:31-43, as read back (:57-60), plus
// categoryId resolved from the category name (src/libraries/intake.ts:175-187).
// category is null when no trade fits; durationMinutes is on-site time for one
// visit. observations: 1–4 facts from the messages or photos, [] on a
// diagnosis stored before prompt v5. missingInfo: what would settle it, null
// when nothing would or before v5; its ask already ends the AI's message
// (aiMessageBody, :49-53), so no screen shows it again. observationPhotos
// (prompt v8, src/docs/intake.ts): same length and order as observations,
// where each was seen; missing from a server before v8.
export interface IntakeDiagnosis {
  observations: string[];
  observationPhotos?: (ObservationPhoto | null)[];
  title: string;
  confidence: Confidence;
  missingInfo: { kind: MissingInfoKind; ask: string } | null;
  category: string | null;
  categoryId: number | null;
  serviceType: ServiceType;
  durationMinutes: number;
  explanation: string;
  isUrgent: boolean;
  safetyNote: string | null;
  suggestedParts: { name: string; quantity: number; unit: string | null }[];
}

// fixify-server src/controllers/intake.ts:64-73. requestId is the request
// booked from the session, if any.
export interface IntakeSession {
  id: string;
  aiStatus: AiStatus;
  // Null unless aiStatus is done (src/libraries/intake.ts:221-224).
  diagnosis: IntakeDiagnosis | null;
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

// A turn, analysis or booking refused because the session was already booked:
// fixify-server src/constants/errors.ts:55-64.
export const SESSION_ALREADY_BOOKED_CODE = 'SESSION_ALREADY_BOOKED';

// fixify-server src/controllers/intake.ts:83.
export interface StartAnalysisResponse {
  aiStatus: AiStatus;
}

// POST /intake-sessions/:id/analysis — authenticated. 202: the diagnosis runs
// in the background; GET the session for the result. Refusals
// (src/libraries/intake-analysis.ts:54-112, src/middlewares/rate-limit.ts:27-38):
// 503 AI_NOT_CONFIGURED; 400 SESSION_HAS_NO_TEXT; 409 ANALYSIS_PENDING or
// SESSION_ALREADY_BOOKED; 429 ANALYSIS_CAP_REACHED (3 per session) or
// ANALYSIS_RATE_LIMITED (10 started per hour).
export function startIntakeAnalysis(sessionId: string): Promise<StartAnalysisResponse> {
  return apiRequest<StartAnalysisResponse>(
    `/intake-sessions/${encodeURIComponent(sessionId)}/analysis`,
    { method: 'POST' },
  );
}

// GET /intake-sessions/:id — authenticated; 404 when not the customer's.
export function getIntakeSession(sessionId: string): Promise<GetIntakeSessionResponse> {
  return apiRequest<GetIntakeSessionResponse>(`/intake-sessions/${encodeURIComponent(sessionId)}`);
}
