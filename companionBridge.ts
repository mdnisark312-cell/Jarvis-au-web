import crypto from 'node:crypto';
import type { Express, Request, Response } from 'express';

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

export const ALLOWED_COMPANION_ACTIONS = new Set<CompanionActionType>([
  'tap_text',
  'tap_xy',
  'scroll_up',
  'scroll_down',
  'type_text',
  'clear_text',
  'press_back',
  'press_home',
  'open_recents',
  'open_app',
  'send_message',
  'make_call',
  'delete_item',
  'payment',
]);

export const SENSITIVE_COMPANION_ACTIONS = new Set<CompanionActionType>([
  'send_message',
  'make_call',
  'delete_item',
  'payment',
]);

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

interface CompanionSession {
  id: string;
  webTokenHash: string;
  deviceTokenHash: string | null;
  pairingCode: string | null;
  pairingExpiresAt: number;
  pairingAttempts: number;
  deviceName: string;
  androidVersion: string;
  accessibilityEnabled: boolean;
  connected: boolean;
  pairedAt: string | null;
  lastHeartbeatAt: number;
  lastActivityAt: number;
  commands: CompanionCommandRecord[];
  sseClients: Set<Response>;
}

const sessions = new Map<string, CompanionSession>();
const pairingCodeIndex = new Map<string, string>(); // code -> sessionId
const pairCreateRateLimit = new Map<string, { count: number; resetAt: number }>();

const PAIR_TTL_MS = 10 * 60 * 1000;
const SESSION_IDLE_MS = 24 * 60 * 60 * 1000;
const DEVICE_ONLINE_WINDOW_MS = 25 * 1000;
const MAX_PAIR_ATTEMPTS = 5;
const MAX_COMMANDS_PER_SESSION = 40;
const MAX_TEXT_LENGTH = 600;

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function safeHashEqual(hashA: string, hashB: string): boolean {
  const bufA = Buffer.from(hashA, 'hex');
  const bufB = Buffer.from(hashB, 'hex');
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function extractBearer(req: Request): string {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return '';
  return header.slice(7).trim();
}

function generatePairingCode(): string {
  // 6-digit numeric code generated with CSPRNG
  let code = '';
  for (let i = 0; i < 60; i++) {
    const candidate = String(crypto.randomInt(100000, 1000000));
    if (!pairingCodeIndex.has(candidate)) {
      code = candidate;
      break;
    }
  }
  return code || String(crypto.randomInt(100000, 1000000));
}

function findSessionByWebToken(token: string): CompanionSession | null {
  if (!token || token.length < 24) return null;
  const candidateHash = sha256Hex(token);
  for (const session of sessions.values()) {
    if (safeHashEqual(session.webTokenHash, candidateHash)) {
      return session;
    }
  }
  return null;
}

function findSessionByDeviceToken(token: string): CompanionSession | null {
  if (!token || token.length < 24) return null;
  const candidateHash = sha256Hex(token);
  for (const session of sessions.values()) {
    if (
      session.deviceTokenHash &&
      safeHashEqual(session.deviceTokenHash, candidateHash)
    ) {
      return session;
    }
  }
  return null;
}

function sanitizeString(value: unknown, maxLen = MAX_TEXT_LENGTH): string {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function sanitizeParams(
  action: CompanionActionType,
  raw: unknown
): Record<string, unknown> {
  const src =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};

  switch (action) {
    case 'tap_text':
      return { target: sanitizeString(src.target, 120) };
    case 'tap_xy': {
      const xPct = Number(src.xPct);
      const yPct = Number(src.yPct);
      return {
        xPct: Number.isFinite(xPct) ? Math.max(0, Math.min(100, xPct)) : 50,
        yPct: Number.isFinite(yPct) ? Math.max(0, Math.min(100, yPct)) : 50,
      };
    }
    case 'type_text':
      return {
        text: sanitizeString(src.text, MAX_TEXT_LENGTH),
        replace: Boolean(src.replace),
        submit: false, // Never allow silent auto-submit
      };
    case 'open_app':
      return {
        appKey: sanitizeString(src.appKey, 48).toLowerCase(),
        packageName: sanitizeString(src.packageName, 128),
        label: sanitizeString(src.label, 64),
      };
    case 'send_message':
      return {
        app: sanitizeString(src.app || 'whatsapp', 32),
        recipient: sanitizeString(src.recipient, 80),
        message: sanitizeString(src.message, MAX_TEXT_LENGTH),
      };
    case 'make_call':
      return {
        phone: sanitizeString(src.phone, 24).replace(/[^\d+]/g, ''),
        recipientName: sanitizeString(src.recipientName, 80),
      };
    case 'delete_item':
      return {
        target: sanitizeString(src.target, 120),
      };
    case 'payment':
      return {
        app: sanitizeString(src.app || 'upi', 32),
        recipient: sanitizeString(src.recipient, 80),
        amount: sanitizeString(src.amount, 24),
      };
    default:
      return {};
  }
}

function buildPublicStatus(session: CompanionSession) {
  const now = Date.now();
  const isOnline =
    session.connected &&
    session.lastHeartbeatAt > 0 &&
    now - session.lastHeartbeatAt <= DEVICE_ONLINE_WINDOW_MS;
  const pairingActive =
    Boolean(session.pairingCode) && session.pairingExpiresAt > now;

  return {
    sessionId: session.id,
    paired: session.connected,
    deviceOnline: isOnline,
    pairingCode: pairingActive ? session.pairingCode : null,
    pairingExpiresAt: pairingActive
      ? new Date(session.pairingExpiresAt).toISOString()
      : null,
    deviceName: session.deviceName || null,
    androidVersion: session.androidVersion || null,
    accessibilityEnabled: session.accessibilityEnabled,
    pairedAt: session.pairedAt,
    lastHeartbeatAt: session.lastHeartbeatAt
      ? new Date(session.lastHeartbeatAt).toISOString()
      : null,
    pendingApprovals: session.commands.filter(
      (c) => c.status === 'awaiting_confirmation'
    ),
    recentCommands: session.commands.slice(0, 20),
  };
}

function pushSseUpdate(session: CompanionSession) {
  const payload = `data: ${JSON.stringify(buildPublicStatus(session))}\n\n`;
  for (const res of session.sseClients) {
    try {
      res.write(payload);
    } catch {
      session.sseClients.delete(res);
    }
  }
}

function trimCommands(session: CompanionSession) {
  if (session.commands.length > MAX_COMMANDS_PER_SESSION) {
    session.commands = session.commands.slice(0, MAX_COMMANDS_PER_SESSION);
  }
}

function closeAllSse(session: CompanionSession) {
  for (const res of session.sseClients) {
    try {
      res.end();
    } catch {
      // Ignore closed response stream
    }
  }
  session.sseClients.clear();
}

// Periodically expire stale pairing codes and inactive sessions
setInterval(() => {
  const now = Date.now();
  for (const [code, sessionId] of pairingCodeIndex.entries()) {
    const s = sessions.get(sessionId);
    if (!s || s.pairingExpiresAt <= now) {
      pairingCodeIndex.delete(code);
      if (s && s.pairingCode === code) {
        s.pairingCode = null;
      }
    }
  }
  for (const [id, s] of sessions.entries()) {
    if (now - s.lastActivityAt > SESSION_IDLE_MS) {
      closeAllSse(s);
      if (s.pairingCode) pairingCodeIndex.delete(s.pairingCode);
      sessions.delete(id);
    }
  }
  for (const [ip, entry] of pairCreateRateLimit.entries()) {
    if (entry.resetAt <= now) pairCreateRateLimit.delete(ip);
  }
}, 60 * 1000).unref();

export function registerCompanionRoutes(app: Express): void {
  // 1. Web client creates a secure pairing session & single-use 6-digit code
  app.post('/api/companion/pair/create', (req, res) => {
    const clientIp = String(req.ip || req.socket.remoteAddress || 'unknown');
    const now = Date.now();
    const rate = pairCreateRateLimit.get(clientIp);
    if (rate && rate.resetAt > now && rate.count >= 15) {
      res.status(429).json({
        error: 'Too many pairing requests. Please wait a minute and try again.',
      });
      return;
    }
    if (!rate || rate.resetAt <= now) {
      pairCreateRateLimit.set(clientIp, { count: 1, resetAt: now + 60 * 1000 });
    } else {
      rate.count += 1;
    }

    const existingToken = extractBearer(req);
    const existing = existingToken ? findSessionByWebToken(existingToken) : null;

    if (existing) {
      if (existing.pairingCode) {
        pairingCodeIndex.delete(existing.pairingCode);
      }
      const code = generatePairingCode();
      existing.pairingCode = code;
      existing.pairingExpiresAt = now + PAIR_TTL_MS;
      existing.pairingAttempts = 0;
      existing.lastActivityAt = now;
      pairingCodeIndex.set(code, existing.id);
      pushSseUpdate(existing);

      res.json({
        status: buildPublicStatus(existing),
      });
      return;
    }

    const webToken = crypto.randomBytes(32).toString('base64url');
    const pairingCode = generatePairingCode();
    const session: CompanionSession = {
      id: `jarvis-${crypto.randomBytes(8).toString('hex')}`,
      webTokenHash: sha256Hex(webToken),
      deviceTokenHash: null,
      pairingCode,
      pairingExpiresAt: now + PAIR_TTL_MS,
      pairingAttempts: 0,
      deviceName: '',
      androidVersion: '',
      accessibilityEnabled: false,
      connected: false,
      pairedAt: null,
      lastHeartbeatAt: 0,
      lastActivityAt: now,
      commands: [],
      sseClients: new Set(),
    };
    sessions.set(session.id, session);
    pairingCodeIndex.set(pairingCode, session.id);

    res.status(201).json({
      webToken,
      status: buildPublicStatus(session),
    });
  });

  // 2. Android Companion App claims single-use 6-digit pairing code
  app.post('/api/companion/pair/claim', (req, res) => {
    const rawCode = sanitizeString(req.body?.pairingCode, 12).replace(/[^\d]/g, '');
    if (rawCode.length !== 6) {
      res.status(400).json({ error: 'Enter the valid 6-digit pairing code from Jarvis AI.' });
      return;
    }

    const sessionId = pairingCodeIndex.get(rawCode);
    const session = sessionId ? sessions.get(sessionId) : null;
    if (!session || !session.pairingCode || session.pairingExpiresAt <= Date.now()) {
      res.status(404).json({ error: 'Pairing code expired or invalid. Generate a new code on the website.' });
      return;
    }

    if (session.pairingAttempts >= MAX_PAIR_ATTEMPTS) {
      pairingCodeIndex.delete(rawCode);
      session.pairingCode = null;
      res.status(429).json({ error: 'Pairing code locked after too many attempts. Generate a new code.' });
      return;
    }

    const expectedHash = sha256Hex(session.pairingCode);
    const providedHash = sha256Hex(rawCode);
    if (!safeHashEqual(expectedHash, providedHash)) {
      session.pairingAttempts += 1;
      res.status(401).json({ error: 'Invalid pairing code.' });
      return;
    }

    // Consume single-use pairing code and issue dedicated device bearer token
    pairingCodeIndex.delete(rawCode);
    session.pairingCode = null;
    session.pairingExpiresAt = 0;

    const deviceToken = crypto.randomBytes(32).toString('base64url');
    session.deviceTokenHash = sha256Hex(deviceToken);
    session.connected = true;
    session.deviceName = sanitizeString(req.body?.deviceName || 'Android Device', 64);
    session.androidVersion = sanitizeString(req.body?.androidVersion || '', 24);
    session.accessibilityEnabled = Boolean(req.body?.accessibilityEnabled);
    session.pairedAt = new Date().toISOString();
    session.lastHeartbeatAt = Date.now();
    session.lastActivityAt = Date.now();

    pushSseUpdate(session);

    res.json({
      deviceToken,
      sessionId: session.id,
      pairedAt: session.pairedAt,
    });
  });

  // 3. Web client status snapshot
  app.get('/api/companion/status', (req, res) => {
    const session = findSessionByWebToken(extractBearer(req));
    if (!session) {
      res.status(401).json({ error: 'Unauthorized companion session.' });
      return;
    }
    session.lastActivityAt = Date.now();
    res.json({ status: buildPublicStatus(session) });
  });

  // 4. Web client real-time SSE stream (uses Authorization: Bearer header via fetch stream)
  app.get('/api/companion/stream', (req, res) => {
    const session = findSessionByWebToken(extractBearer(req));
    if (!session) {
      res.status(401).json({ error: 'Unauthorized companion stream.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    session.sseClients.add(res);
    res.write(`data: ${JSON.stringify(buildPublicStatus(session))}\n\n`);

    const pingTimer = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(pingTimer);
        session.sseClients.delete(res);
      }
    }, 15000);

    req.on('close', () => {
      clearInterval(pingTimer);
      session.sseClients.delete(res);
    });
  });

  // 5. Web client sends an automation command (sensitive actions pause for explicit approval)
  app.post('/api/companion/command', (req, res) => {
    const session = findSessionByWebToken(extractBearer(req));
    if (!session) {
      res.status(401).json({ error: 'Not authenticated. Pair your phone first.' });
      return;
    }
    if (!session.connected) {
      res.status(409).json({
        error: 'No Android companion phone is currently connected.',
      });
      return;
    }

    const action = sanitizeString(req.body?.action, 32) as CompanionActionType;
    if (!ALLOWED_COMPANION_ACTIONS.has(action)) {
      res.status(400).json({ error: `Unsupported automation action: ${action}` });
      return;
    }

    const label = sanitizeString(req.body?.label || action.replace(/_/g, ' '), 120);
    const params = sanitizeParams(action, req.body?.params);
    const requiresConfirmation = SENSITIVE_COMPANION_ACTIONS.has(action);
    const nowIso = new Date().toISOString();

    const record: CompanionCommandRecord = {
      id: `cmd-${crypto.randomBytes(6).toString('hex')}`,
      action,
      label,
      params,
      requiresConfirmation,
      status: requiresConfirmation ? 'awaiting_confirmation' : 'queued',
      createdAt: nowIso,
      updatedAt: nowIso,
      resultMessage: requiresConfirmation
        ? 'Waiting for your explicit confirmation before relaying to phone.'
        : 'Queued for Android Companion App.',
    };

    session.commands.unshift(record);
    trimCommands(session);
    session.lastActivityAt = Date.now();
    pushSseUpdate(session);

    res.status(requiresConfirmation ? 202 : 200).json({
      command: record,
      status: buildPublicStatus(session),
    });
  });

  // 6. Web client explicitly approves or rejects a sensitive command
  app.post('/api/companion/approve', (req, res) => {
    const session = findSessionByWebToken(extractBearer(req));
    if (!session) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }

    const commandId = sanitizeString(req.body?.commandId, 48);
    const decision = sanitizeString(req.body?.decision, 16);
    const cmd = session.commands.find((c) => c.id === commandId);
    if (!cmd) {
      res.status(404).json({ error: 'Pending command not found.' });
      return;
    }
    if (cmd.status !== 'awaiting_confirmation') {
      res.status(409).json({ error: 'Command is no longer awaiting approval.' });
      return;
    }

    cmd.updatedAt = new Date().toISOString();
    if (decision === 'approve') {
      if (!session.connected) {
        cmd.status = 'cancelled';
        cmd.resultMessage = 'Phone disconnected before execution.';
      } else {
        cmd.status = 'queued';
        cmd.resultMessage = 'Approved by user — relayed to Android Companion App.';
      }
    } else {
      cmd.status = 'rejected';
      cmd.resultMessage = 'Cancelled by user.';
    }

    session.lastActivityAt = Date.now();
    pushSseUpdate(session);

    res.json({ command: cmd, status: buildPublicStatus(session) });
  });

  // 7. Web client disconnects & revokes tokens anytime
  app.post('/api/companion/disconnect', (req, res) => {
    const session = findSessionByWebToken(extractBearer(req));
    if (!session) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }
    if (session.pairingCode) pairingCodeIndex.delete(session.pairingCode);
    closeAllSse(session);
    sessions.delete(session.id);
    res.json({ disconnected: true });
  });

  // 8. Android Companion heartbeat (updates connection & AccessibilityService status)
  app.post('/api/companion/heartbeat', (req, res) => {
    const session = findSessionByDeviceToken(extractBearer(req));
    if (!session || !session.connected) {
      res.status(401).json({ error: 'Device session revoked or not paired.' });
      return;
    }

    session.deviceName = sanitizeString(req.body?.deviceName || session.deviceName, 64);
    session.androidVersion = sanitizeString(
      req.body?.androidVersion || session.androidVersion,
      24
    );
    if (typeof req.body?.accessibilityEnabled === 'boolean') {
      session.accessibilityEnabled = req.body.accessibilityEnabled;
    }
    session.lastHeartbeatAt = Date.now();
    session.lastActivityAt = Date.now();
    pushSseUpdate(session);

    res.json({ ok: true, serverTime: new Date().toISOString() });
  });

  // 9. Android Companion polls approved queued commands
  app.get('/api/companion/poll', (req, res) => {
    const session = findSessionByDeviceToken(extractBearer(req));
    if (!session || !session.connected) {
      res.status(401).json({ error: 'Device session revoked or not paired.' });
      return;
    }

    session.lastHeartbeatAt = Date.now();
    session.lastActivityAt = Date.now();

    const toDeliver = session.commands
      .filter((c) => c.status === 'queued')
      .slice(-5)
      .reverse();

    const nowIso = new Date().toISOString();
    for (const cmd of toDeliver) {
      cmd.status = 'delivered';
      cmd.updatedAt = nowIso;
      cmd.resultMessage = 'Delivered to phone — awaiting AccessibilityService result.';
    }
    if (toDeliver.length > 0) {
      pushSseUpdate(session);
    }

    res.json({
      commands: toDeliver.map((c) => ({
        id: c.id,
        action: c.action,
        label: c.label,
        params: c.params,
        createdAt: c.createdAt,
      })),
    });
  });

  // 10. Android Companion reports honest execution result
  app.post('/api/companion/ack', (req, res) => {
    const session = findSessionByDeviceToken(extractBearer(req));
    if (!session || !session.connected) {
      res.status(401).json({ error: 'Device session revoked or not paired.' });
      return;
    }

    const commandId = sanitizeString(req.body?.commandId, 48);
    const success = Boolean(req.body?.success);
    const message = sanitizeString(
      req.body?.message || (success ? 'Executed on phone.' : 'Action failed on phone.'),
      240
    );

    const cmd = session.commands.find((c) => c.id === commandId);
    if (!cmd) {
      res.status(404).json({ error: 'Command not found.' });
      return;
    }

    cmd.status = success ? 'executed' : 'failed';
    cmd.resultMessage = message;
    cmd.updatedAt = new Date().toISOString();
    session.lastHeartbeatAt = Date.now();
    session.lastActivityAt = Date.now();
    pushSseUpdate(session);

    res.json({ ok: true });
  });

  // 11. Android Companion disconnects from the phone side
  app.post('/api/companion/device-disconnect', (req, res) => {
    const session = findSessionByDeviceToken(extractBearer(req));
    if (!session) {
      res.status(401).json({ error: 'Device session not found.' });
      return;
    }
    session.connected = false;
    session.deviceTokenHash = null;
    session.accessibilityEnabled = false;
    session.lastHeartbeatAt = 0;
    for (const c of session.commands) {
      if (c.status === 'queued' || c.status === 'awaiting_confirmation') {
        c.status = 'cancelled';
        c.resultMessage = 'Disconnected from Android phone.';
      }
    }
    pushSseUpdate(session);
    res.json({ disconnected: true });
  });
}
