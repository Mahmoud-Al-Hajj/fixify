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
// src/routes/intake.schema.ts customerTurnSchema (optional, trimmed, 1–2000).
// Photos: src/middlewares/upload.ts uploadPhotos (field "photos", JPEG or PNG by their
// bytes, 5 MB each, 5 per message). audio: field "audio", at most one per
// message, AAC in .m4a checked by its bytes, 1 MB (413 over), 60 s measured
// by the server, 3 per session (400 SESSION_VOICE_CAP_REACHED). A turn needs
// text, a photo or a voice note (src/libraries/intake.ts recordCustomerTurn).
export interface CustomerTurn {
  body: string | null;
  photoUris: readonly string[];
  audioUri: string | null;
}

// url is the authenticated route that serves the photo, not a file path:
// fixify-server src/controllers/intake.ts toMessageView.
export interface IntakePhoto {
  id: number;
  url: string;
}

// GET /intake-sessions/:id/photos/:photoId — authenticated, readable by the
// session's customer and by the provider it was booked with
// (src/controllers/intake.ts getIntakePhotoHandler, src/libraries/intake.ts
// getIntakePhotoPath). An image
// source for a photo's url, carrying the token.
export function intakePhotoSource(url: string): { uri: string; headers: Record<string, string> } {
  return authorizedImageSource(url);
}

// A message's voice note: url is the authenticated route that serves it
// (audio/mp4, Range supported), seconds 1–60 as the server measured it.
export interface IntakeAudio {
  url: string;
  seconds: number;
}

// GET /intake-sessions/:id/messages/:messageId/audio — the session's customer
// and the provider it was booked with, like photos; 404 when the clip or its
// file is missing.
export function intakeAudioSource(url: string): { uri: string; headers: Record<string, string> } {
  return authorizedImageSource(url);
}

// fixify-server src/models-db/intake.ts IntakeMessage, through toMessageView
// (src/controllers/intake.ts). Ordered by id; createdAt is wall-clock. audio
// is missing from a server before voice notes; read that as null.
export interface IntakeMessage {
  id: number;
  sender: MessageSender;
  body: string | null;
  createdAt: string;
  photos: IntakePhoto[];
  audio?: IntakeAudio | null;
}

// fixify-server src/controllers/intake.ts createIntakeSessionHandler. The first message is not
// returned; GET the session for it.
export interface CreateIntakeSessionResponse {
  session: { id: string; aiStatus: AiStatus; createdAt: string };
}

// fixify-server src/controllers/intake.ts addCustomerMessageHandler.
export interface AddIntakeMessageResponse {
  message: IntakeMessage;
}

// [ymin, xmin, ymax, xmax], integers 0–1000 of the photo's height and width,
// origin top-left (fixify-server src/libraries/ai/diagnosis-schema.ts Box, isDrawableBox).
export type PhotoBox = [number, number, number, number];

// Where an observation was seen: an intake photo id from the session's
// messages and the box around it (diagnosis-schema.ts observationPhotos).
export interface ObservationPhoto {
  photoId: number;
  box: PhotoBox;
}

// The AI's read of the problem: fixify-server
// src/libraries/ai/diagnosis-schema.ts diagnosisSchema, as read back
// (storedDiagnosisSchema), plus categoryId resolved from the category name
// (src/libraries/intake.ts toDiagnosisView).
// category is null when no trade fits; durationMinutes is on-site time for one
// visit. observations: 1–4 facts from the messages or photos, [] on a
// diagnosis stored before prompt v5. missingInfo: what would settle it, null
// when nothing would or before v5; its ask already ends the AI's message
// (diagnosis-schema.ts aiMessageBody), so no screen shows it again. observationPhotos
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

// fixify-server src/controllers/intake.ts getIntakeSessionHandler. requestId is the request
// booked from the session, if any.
export interface IntakeSession {
  id: string;
  aiStatus: AiStatus;
  // Null unless aiStatus is done (src/libraries/intake.ts currentDiagnosis).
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
  if (turn.audioUri !== null) {
    form.append('audio', { uri: turn.audioUri, name: 'voice.m4a', type: 'audio/mp4' });
  }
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
// (src/libraries/intake.ts addCustomerMessage): 404 not the customer's; 409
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
// fixify-server src/constants/errors.ts ERROR_CODE.
export const SESSION_ALREADY_BOOKED_CODE = 'SESSION_ALREADY_BOOKED';

// A fourth voice note in one session (400).
export const SESSION_VOICE_CAP_REACHED_CODE = 'SESSION_VOICE_CAP_REACHED';

// fixify-server src/controllers/intake.ts startAnalysisHandler.
export interface StartAnalysisResponse {
  aiStatus: AiStatus;
}

// POST /intake-sessions/:id/analysis — authenticated. 202: the diagnosis runs
// in the background; GET the session for the result. Refusals
// (src/libraries/intake-analysis.ts startAnalysis and startRefusal,
// src/middlewares/rate-limit.ts analysisRateLimiter):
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
