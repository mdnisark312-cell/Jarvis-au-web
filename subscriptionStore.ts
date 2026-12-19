import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_DIR = path.resolve(__dirname, '.data');
const STORE_FILE = path.join(STORE_DIR, 'jarvis-subscriptions.json');

export const PREMIUM_PRICE_INR = 50;
export const PREMIUM_PRICE_PAISE = 5000;
export const PREMIUM_DURATION_DAYS = 30;
export const PREMIUM_DURATION_MS = PREMIUM_DURATION_DAYS * 24 * 60 * 60 * 1000;

export type SubscriptionPlan = 'free' | 'premium';
export type SubscriptionStatus = 'free' | 'active' | 'expired' | 'cancelled';

export interface StoredSubscription {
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

export interface StoredOrder {
  orderId: string;
  email: string;
  amountPaise: number;
  currency: string;
  status: 'created' | 'verified';
  createdAt: string;
  paymentId: string | null;
}

export interface StoredPayment {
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

export interface StoredAdminAuth {
  salt: string;
  hash: string;
  claimedAt: string;
}

interface StoreData {
  subscriptions: Record<string, StoredSubscription>;
  orders: Record<string, StoredOrder>;
  payments: StoredPayment[];
  adminAuth: StoredAdminAuth | null;
}

const DEFAULT_DATA: StoreData = {
  subscriptions: {},
  orders: {},
  payments: [],
  adminAuth: null,
};

let writeQueue: Promise<void> = Promise.resolve();

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 160;
}

async function readStore(): Promise<StoreData> {
  try {
    const raw = await fs.readFile(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      subscriptions: parsed.subscriptions ?? {},
      orders: parsed.orders ?? {},
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      adminAuth: parsed.adminAuth ?? null,
    };
  } catch {
    return {
      subscriptions: {},
      orders: {},
      payments: [],
      adminAuth: null,
    };
  }
}

async function writeStore(data: StoreData): Promise<void> {
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(STORE_DIR, { recursive: true });
    const tmpFile = `${STORE_FILE}.${process.pid}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), 'utf8');
    await fs.rename(tmpFile, STORE_FILE);
  });
  await writeQueue;
}

function resolveExpiry(sub: StoredSubscription): {
  record: StoredSubscription;
  changed: boolean;
} {
  if (
    sub.plan === 'premium' &&
    sub.status === 'active' &&
    sub.expiryDate &&
    Date.now() > Date.parse(sub.expiryDate)
  ) {
    return {
      changed: true,
      record: {
        ...sub,
        plan: 'free',
        status: 'expired',
        updatedAt: new Date().toISOString(),
      },
    };
  }
  return { changed: false, record: sub };
}

export function buildFreeSubscription(email: string): StoredSubscription {
  return {
    email,
    plan: 'free',
    status: 'free',
    startDate: null,
    expiryDate: null,
    paymentId: null,
    orderId: null,
    amountInr: 0,
    updatedAt: new Date().toISOString(),
  };
}

export async function getEffectiveSubscription(
  rawEmail: string
): Promise<{ subscription: StoredSubscription; payments: StoredPayment[] }> {
  const email = normalizeEmail(rawEmail);
  const store = await readStore();
  const existing = store.subscriptions[email];
  let subscription = existing ?? buildFreeSubscription(email);

  if (existing) {
    const resolved = resolveExpiry(existing);
    subscription = resolved.record;
    if (resolved.changed) {
      store.subscriptions[email] = subscription;
      await writeStore(store);
    }
  }

  const userPayments = store.payments
    .filter((p) => p.email === email)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  return { subscription, payments: userPayments };
}

export async function recordPendingOrder(
  orderId: string,
  rawEmail: string,
  amountPaise: number,
  currency: string
): Promise<void> {
  const email = normalizeEmail(rawEmail);
  const store = await readStore();
  store.orders[orderId] = {
    orderId,
    email,
    amountPaise,
    currency,
    status: 'created',
    createdAt: new Date().toISOString(),
    paymentId: null,
  };
  await writeStore(store);
}

export async function getPendingOrder(
  orderId: string
): Promise<StoredOrder | null> {
  const store = await readStore();
  return store.orders[orderId] ?? null;
}

export async function activateVerifiedPremium(params: {
  email: string;
  orderId: string;
  paymentId: string;
}): Promise<{ subscription: StoredSubscription; payment: StoredPayment }> {
  const email = normalizeEmail(params.email);
  const store = await readStore();

  const existingPayment = store.payments.find(
    (p) => p.paymentId === params.paymentId
  );
  if (existingPayment) {
    const resolved = resolveExpiry(
      store.subscriptions[email] ?? buildFreeSubscription(email)
    );
    return { subscription: resolved.record, payment: existingPayment };
  }

  const nowMs = Date.now();
  const current = store.subscriptions[email];
  const baseStartMs =
    current &&
    current.plan === 'premium' &&
    current.status === 'active' &&
    current.expiryDate &&
    Date.parse(current.expiryDate) > nowMs
      ? Date.parse(current.expiryDate)
      : nowMs;

  const startDate =
    current &&
    current.plan === 'premium' &&
    current.status === 'active' &&
    current.startDate &&
    Date.parse(current.expiryDate || '') > nowMs
      ? current.startDate
      : new Date(nowMs).toISOString();

  const expiryDate = new Date(baseStartMs + PREMIUM_DURATION_MS).toISOString();
  const nowIso = new Date(nowMs).toISOString();

  const subscription: StoredSubscription = {
    email,
    plan: 'premium',
    status: 'active',
    startDate,
    expiryDate,
    paymentId: params.paymentId,
    orderId: params.orderId,
    amountInr: PREMIUM_PRICE_INR,
    updatedAt: nowIso,
  };

  const payment: StoredPayment = {
    id: `payrec-${nowMs}-${crypto.randomBytes(3).toString('hex')}`,
    orderId: params.orderId,
    paymentId: params.paymentId,
    email,
    amountInr: PREMIUM_PRICE_INR,
    currency: 'INR',
    plan: 'premium',
    status: 'verified',
    startDate,
    expiryDate,
    createdAt: nowIso,
  };

  if (store.orders[params.orderId]) {
    store.orders[params.orderId] = {
      ...store.orders[params.orderId],
      status: 'verified',
      paymentId: params.paymentId,
    };
  }
  store.subscriptions[email] = subscription;
  store.payments.unshift(payment);
  await writeStore(store);

  return { subscription, payment };
}

export async function cancelSubscriptionForUser(
  rawEmail: string
): Promise<StoredSubscription> {
  const email = normalizeEmail(rawEmail);
  const store = await readStore();
  const existing = store.subscriptions[email] ?? buildFreeSubscription(email);
  const updated: StoredSubscription = {
    ...existing,
    plan: 'free',
    status: 'cancelled',
    updatedAt: new Date().toISOString(),
  };
  store.subscriptions[email] = updated;
  await writeStore(store);
  return updated;
}

export async function getAdminAuthRecord(): Promise<StoredAdminAuth | null> {
  const store = await readStore();
  return store.adminAuth;
}

export async function claimFirstAdminPasscode(
  passcode: string
): Promise<{ ok: boolean; error?: string }> {
  const store = await readStore();
  if (store.adminAuth) {
    return { ok: false, error: 'Admin passcode has already been claimed.' };
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(passcode, salt, 64).toString('hex');
  store.adminAuth = {
    salt,
    hash,
    claimedAt: new Date().toISOString(),
  };
  await writeStore(store);
  return { ok: true };
}

export async function verifyPasscodeAgainstStore(
  candidate: string
): Promise<boolean> {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode) {
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(envPasscode).digest();
    return crypto.timingSafeEqual(a, b);
  }

  const store = await readStore();
  if (!store.adminAuth) return false;
  const derived = crypto.scryptSync(candidate, store.adminAuth.salt, 64);
  const expected = Buffer.from(store.adminAuth.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export async function getAdminOverview(): Promise<{
  stats: {
    totalSubscribers: number;
    activePremiumCount: number;
    expiredCount: number;
    totalRevenueInr: number;
    verifiedPaymentsCount: number;
  };
  subscriptions: StoredSubscription[];
  payments: StoredPayment[];
}> {
  const store = await readStore();
  let mutated = false;
  const resolvedSubs: StoredSubscription[] = [];

  for (const [email, sub] of Object.entries(store.subscriptions)) {
    const res = resolveExpiry(sub);
    if (res.changed) {
      store.subscriptions[email] = res.record;
      mutated = true;
    }
    resolvedSubs.push(res.record);
  }

  if (mutated) {
    await writeStore(store);
  }

  resolvedSubs.sort(
    (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)
  );
  const sortedPayments = [...store.payments].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );

  const activePremiumCount = resolvedSubs.filter(
    (s) => s.plan === 'premium' && s.status === 'active'
  ).length;
  const expiredCount = resolvedSubs.filter(
    (s) => s.status === 'expired'
  ).length;
  const totalRevenueInr = sortedPayments.reduce(
    (sum, p) => sum + Number(p.amountInr || 0),
    0
  );

  return {
    stats: {
      totalSubscribers: resolvedSubs.length,
      activePremiumCount,
      expiredCount,
      totalRevenueInr,
      verifiedPaymentsCount: sortedPayments.length,
    },
    subscriptions: resolvedSubs,
    payments: sortedPayments,
  };
}
