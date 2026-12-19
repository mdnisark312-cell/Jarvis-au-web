export type LanguageMode = 'auto' | 'en-IN' | 'hi-IN';

export type VoiceGender = 'auto' | 'female' | 'male';

export type MaleVoiceProfile = 'Charon' | 'Fenrir' | 'Puck';

export type WakeSensitivity = 'strict' | 'balanced';

export type WhatsAppAppVariant = 'whatsapp' | 'whatsapp_business';

export type WhatsAppFlowStep =
  | 'need_recipient'
  | 'need_phone'
  | 'need_message'
  | 'confirm';

export interface WhatsAppFlowState {
  step: WhatsAppFlowStep;
  language: 'en' | 'hi';
  recipientName: string;
  phone: string;
  message: string;
  appVariant: WhatsAppAppVariant;
  saveToContacts: boolean;
  contactMissingNotice?: string;
  errorNotice?: string;
}

export interface CallFlowState {
  language: 'en' | 'hi';
  recipientName: string;
  phone: string;
  errorNotice?: string;
}

export type AssistantActionType =
  | 'setTimer'
  | 'setAlarm'
  | 'toggleFlashlight'
  | 'addNote'
  | 'composeMessage'
  | 'startWhatsAppFlow'
  | 'openCamera'
  | 'openWebSearch'
  | 'openUrl'
  | 'openApp'
  | 'checkBattery'
  | 'checkLocation'
  | 'checkWeather'
  | 'vibrate'
  | 'calculate'
  | 'createFile'
  | 'stopListening'
  | 'automation';

export interface AssistantAction {
  type: AssistantActionType;
  payload: Record<string, unknown>;
  summary: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  language: 'en' | 'hi';
  timestamp: string;
  actions?: AssistantAction[];
  sources?: GroundingSource[];
  isError?: boolean;
  instantLocal?: boolean;
}

export interface TimerItem {
  id: string;
  label: string;
  totalSeconds: number;
  remainingSeconds: number;
  running: boolean;
  completed: boolean;
  createdAt: string;
}

export interface AlarmItem {
  id: string;
  time24h: string;
  label: string;
  enabled: boolean;
  triggeredToday?: string;
}

export interface NoteItem {
  id: string;
  content: string;
  done: boolean;
  createdAt: string;
}

export interface ContactItem {
  id: string;
  name: string;
  phone: string;
}

export interface CommandLogEntry {
  id: string;
  timestamp: string;
  input: string;
  language: 'en' | 'hi';
  intent: string;
  status: 'Completed' | 'Error';
}

export type SubscriptionPlan = 'free' | 'premium';
export type SubscriptionStatus = 'free' | 'active' | 'expired' | 'cancelled';

export interface SubscriptionRecord {
  email: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  startDate: string | null;
  expiryDate: string | null;
  paymentId: string | null;
  orderId: string | null;
  amountInr: number;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  paymentId: string;
  email: string;
  amountInr: number;
  currency: string;
  plan: 'premium';
  status: 'verified';
  startDate: string;
  expiryDate: string;
  createdAt: string;
}

export interface SubscriptionOverviewResponse {
  razorpayConfigured: boolean;
  razorpayMode: 'test' | 'live' | 'unconfigured';
  keyId: string | null;
  premiumPriceInr: number;
  premiumDurationDays: number;
  subscription: SubscriptionRecord;
  payments: PaymentRecord[];
}

export interface AdminOverviewResponse {
  stats: {
    totalSubscribers: number;
    activePremiumCount: number;
    expiredCount: number;
    totalRevenueInr: number;
    verifiedPaymentsCount: number;
  };
  subscriptions: SubscriptionRecord[];
  payments: PaymentRecord[];
}

export interface DocumentStructuredRow {
  label: string;
  value: string;
}

export interface DocumentAnalysisResult {
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  model: string;
  usedFilesApi: boolean;
  summary: string;
  keyPoints: string[];
  structuredData: DocumentStructuredRow[];
  answer: string;
  language: 'en' | 'hi';
  analyzedAt: string;
}

export type FileFormat = 'pdf' | 'docx' | 'xlsx';

export interface FileSection {
  heading: string;
  body: string;
}

export interface SavedFileItem {
  id: string;
  title: string;
  format: FileFormat;
  language: 'en' | 'hi';
  subtitle?: string;
  sections?: FileSection[];
  sheetName?: string;
  columns?: string[];
  rows?: string[][];
  source: 'manual' | 'ai';
  createdAt: string;
  updatedAt: string;
}

export type CompanionActionType =
  | 'tap_text'
  | 'tap_xy'
  | 'scroll_up'
  | 'scroll_down'
  | 'type_text'
  | 'clear_text'
  | 'press_back'
  | 'press_home'
  | 'open_recents'
  | 'open_app'
  | 'send_message'
  | 'make_call'
  | 'delete_item'
  | 'payment';

export type CompanionCommandStatus =
  | 'awaiting_confirmation'
  | 'queued'
  | 'delivered'
  | 'executed'
  | 'failed'
  | 'rejected'
  | 'cancelled';

export interface CompanionCommandRecord {
  id: string;
  action: CompanionActionType;
  label: string;
  params: Record<string, unknown>;
  requiresConfirmation: boolean;
  status: CompanionCommandStatus;
  createdAt: string;
  updatedAt: string;
  resultMessage?: string;
}

export interface CompanionBridgeStatus {
  sessionId: string;
  paired: boolean;
  deviceOnline: boolean;
  pairingCode: string | null;
  pairingExpiresAt: string | null;
  deviceName: string | null;
  androidVersion: string | null;
  accessibilityEnabled: boolean;
  pairedAt: string | null;
  lastHeartbeatAt: string | null;
  pendingApprovals: CompanionCommandRecord[];
  recentCommands: CompanionCommandRecord[];
}

