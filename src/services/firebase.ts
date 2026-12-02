import { initializeApp, onLog, setLogLevel as setAppLogLevel } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  disableNetwork,
  doc,
  enableNetwork,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  setLogLevel as setFirestoreLogLevel,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  deleteLocalMeta,
  loadLocalMetaNumber,
  saveLocalMetaNumber,
} from './localDeviceSaves';

const app = initializeApp(firebaseConfig);
function createFirestoreInstance() {
  try {
    return initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}
export const db = createFirestoreInstance();
// Silence all @firebase/* internal console.error spam on transient offline/WebChannel drops.
// Note: onLog({ level: 'warn' }) below overrides instance.logLevel via customLogLevel so quota detection still runs.
setAppLogLevel('silent');
setFirestoreLogLevel('silent');
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const QUOTA_PAUSE_STORAGE_KEY = 'aethercraft_firestore_quota_paused_until_v2';
let memoryQuotaPausedUntil = 0;
let networkDisabledForQuota = false;
const quotaListeners = new Set<(paused: boolean) => void>();

/**
 * Firestore free-tier daily quotas reset at midnight Pacific Time (America/Los_Angeles).
 * Compute the next reset timestamp (+5 min buffer), clamped between 1h and 24h.
 */
function computeNextFirestoreQuotaResetMs(): number {
  const now = Date.now();
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Los_Angeles',
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).formatToParts(new Date(now));
    const h = Number(parts.find((p) => p.type === 'hour')?.value ?? '0') % 24;
    const m = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
    const s = Number(parts.find((p) => p.type === 'second')?.value ?? '0');
    const elapsedTodayMs = (h * 3600 + m * 60 + s) * 1000;
    const remainingMs = 24 * 3600 * 1000 - elapsedTodayMs + 5 * 60 * 1000;
    return now + Math.max(60 * 60 * 1000, Math.min(24 * 3600 * 1000, remainingMs));
  } catch {
    return now + 12 * 60 * 60 * 1000;
  }
}

function readStoredQuotaPauseUntil(): number {
  try {
    const raw =
      localStorage.getItem(QUOTA_PAUSE_STORAGE_KEY) ||
      sessionStorage.getItem(QUOTA_PAUSE_STORAGE_KEY);
    if (!raw) return 0;
    const until = Number(raw);
    return Number.isFinite(until) ? until : 0;
  } catch {
    return 0;
  }
}

export function isFirestoreQuotaError(error: unknown): boolean {
  if (!error) return false;
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '').toLowerCase()
      : '';
  if (code === 'resource-exhausted') return true;
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    msg.includes('resource-exhausted') ||
    msg.includes('quota limit exceeded') ||
    msg.includes('quota exceeded') ||
    msg.includes('using maximum backoff delay')
  );
}

export function isOfflineOrUnavailableError(error: unknown): boolean {
  if (!error) return false;
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '').toLowerCase()
      : '';
  if (
    code === 'unavailable' ||
    code === 'failed-precondition' ||
    code === 'deadline-exceeded' ||
    code === 'aborted' ||
    code === 'cancelled' ||
    code === 'internal'
  ) {
    return true;
  }
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    msg.includes('client is offline') ||
    msg.includes('offline') ||
    msg.includes('unavailable') ||
    msg.includes('could not reach cloud firestore') ||
    msg.includes('operation could not be completed') ||
    msg.includes('network')
  );
}

export function isCloudWritePaused(): boolean {
  const now = Date.now();
  if (memoryQuotaPausedUntil > now) return true;
  const stored = readStoredQuotaPauseUntil();
  if (stored > now) {
    memoryQuotaPausedUntil = stored;
    return true;
  }
  if (stored > 0) {
    try {
      localStorage.removeItem(QUOTA_PAUSE_STORAGE_KEY);
      sessionStorage.removeItem(QUOTA_PAUSE_STORAGE_KEY);
    } catch {
      // Ignore
    }
    void deleteLocalMeta(QUOTA_PAUSE_STORAGE_KEY);
  }
  return false;
}

export function getCloudQuotaResetTime(): Date | null {
  if (!isCloudWritePaused()) return null;
  return new Date(memoryQuotaPausedUntil);
}

export function subscribeCloudWritePaused(listener: (paused: boolean) => void): () => void {
  quotaListeners.add(listener);
  return () => {
    quotaListeners.delete(listener);
  };
}

function notifyQuotaListeners(paused: boolean): void {
  quotaListeners.forEach((fn) => {
    try {
      fn(paused);
    } catch {
      // Ignore listener errors
    }
  });
}

export function pauseCloudWritesForQuota(haltWriteStream = true): void {
  const wasPaused = isCloudWritePaused();
  const until = computeNextFirestoreQuotaResetMs();
  memoryQuotaPausedUntil = Math.max(memoryQuotaPausedUntil, until);

  // Silence Firestore SDK's internal backoff/retry spam immediately while in local-device mode
  setFirestoreLogLevel('silent');

  try {
    localStorage.setItem(QUOTA_PAUSE_STORAGE_KEY, String(memoryQuotaPausedUntil));
    sessionStorage.setItem(QUOTA_PAUSE_STORAGE_KEY, String(memoryQuotaPausedUntil));
  } catch {
    // Ignore storage access errors
  }
  void saveLocalMetaNumber(QUOTA_PAUSE_STORAGE_KEY, memoryQuotaPausedUntil);

  // Immediately close Firestore's retrying write stream so the SDK stops emitting
  // resource-exhausted / maximum backoff delay errors in the background.
  if (haltWriteStream && !networkDisabledForQuota) {
    networkDisabledForQuota = true;
    void disableNetwork(db).catch(() => {
      // Ignore disableNetwork errors
    });
  }

  if (!wasPaused) {
    notifyQuotaListeners(true);
  }
}

export async function retryCloudSyncNow(): Promise<void> {
  memoryQuotaPausedUntil = 0;
  try {
    localStorage.removeItem(QUOTA_PAUSE_STORAGE_KEY);
    sessionStorage.removeItem(QUOTA_PAUSE_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
  await deleteLocalMeta(QUOTA_PAUSE_STORAGE_KEY);
  setFirestoreLogLevel('silent');
  if (networkDisabledForQuota) {
    networkDisabledForQuota = false;
    try {
      await enableNetwork(db);
    } catch {
      // Ignore
    }
  }
  notifyQuotaListeners(false);
}

// Hydrate quota-pause state from IndexedDB on startup (in case localStorage was cleared)
void loadLocalMetaNumber(QUOTA_PAUSE_STORAGE_KEY).then((storedUntil) => {
  if (storedUntil > Date.now() && !isCloudWritePaused()) {
    memoryQuotaPausedUntil = storedUntil;
    setFirestoreLogLevel('silent');
    try {
      localStorage.setItem(QUOTA_PAUSE_STORAGE_KEY, String(storedUntil));
    } catch {
      // Ignore
    }
    notifyQuotaListeners(true);
  }
});

// If already quota-paused on page load, keep Firestore logger quiet until daily reset or manual retry
if (isCloudWritePaused()) {
  setFirestoreLogLevel('silent');
}

/**
 * Intercepts @firebase/firestore internal stream error logs.
 * Firestore Web SDK treats RESOURCE_EXHAUSTED on the write stream as a retryable error
 * and does NOT reject setDoc/updateDoc promises — instead it retries indefinitely with
 * maximum backoff. Detecting it here lets us immediately silence the SDK logger,
 * disable the write stream, persist local-device-only mode until the daily quota reset,
 * and resolve pending saves cleanly.
 */
onLog(
  (logData) => {
    if (logData.level !== 'error' && logData.level !== 'warn') return;
    const fullText = [
      logData.message || '',
      ...((logData.args || []).map((a) => (a instanceof Error ? a.message : String(a ?? '')))),
    ]
      .join(' ')
      .toLowerCase();

    if (
      fullText.includes('resource-exhausted') ||
      fullText.includes('quota limit exceeded') ||
      fullText.includes('quota exceeded') ||
      fullText.includes('using maximum backoff delay')
    ) {
      pauseCloudWritesForQuota(true);
    }
  },
  { level: 'warn' }
);

/**
 * Races a Firestore write promise against the quota circuit-breaker signal and a timeout.
 * If a write stalls without ack (e.g. Firestore write stream backing off on quota exhaustion),
 * we trip the circuit breaker and switch to automatic local-device saves immediately so the
 * SDK cannot keep retrying in the background.
 */
export async function runCloudWriteWithQuotaGuard<T>(
  writePromise: Promise<T>,
  timeoutMs = 8000
): Promise<{ ok: boolean; quotaPaused: boolean; value?: T }> {
  if (isCloudWritePaused()) {
    return { ok: false, quotaPaused: true };
  }

  return new Promise<{ ok: boolean; quotaPaused: boolean; value?: T }>((resolve, reject) => {
    let settled = false;
    const finish = (cb: () => void) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      unsub();
      cb();
    };

    const unsub = subscribeCloudWritePaused((paused) => {
      if (paused) {
        finish(() => resolve({ ok: false, quotaPaused: true }));
      }
    });

    const timer = window.setTimeout(() => {
      pauseCloudWritesForQuota(true);
      finish(() => resolve({ ok: false, quotaPaused: true }));
    }, timeoutMs);

    writePromise.then(
      (value) => {
        finish(() => resolve({ ok: true, quotaPaused: false, value }));
      },
      (err) => {
        if (isFirestoreQuotaError(err)) {
          pauseCloudWritesForQuota(true);
          finish(() => resolve({ ok: false, quotaPaused: true }));
          return;
        }
        if (isCloudWritePaused()) {
          finish(() => resolve({ ok: false, quotaPaused: true }));
          return;
        }
        finish(() => reject(err));
      }
    );
  });
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;

export async function testFirestoreConnection(): Promise<boolean> {
  if (connectionTested) return true;
  connectionTested = true;
  setAppLogLevel('silent');
  setFirestoreLogLevel('silent');
  if (isCloudWritePaused()) return true;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }
  try {
    await Promise.race([
      getDocFromServer(doc(db, 'test', 'connection')),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('unavailable')), 3500)
      ),
    ]);
    return true;
  } catch (error) {
    if (isFirestoreQuotaError(error)) {
      pauseCloudWritesForQuota(true);
      return true;
    }
    const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
    if (msg.includes('the client is offline') || msg.includes('unavailable')) {
      if (!firebaseConfig.projectId || firebaseConfig.projectId === 'remixed-project-id') {
        console.error('Please check your Firebase configuration.');
      }
      return false;
    }
    // Permission denied on /test/connection is expected under default-deny rules and confirms online reachability.
    return true;
  }
}
