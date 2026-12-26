/**
 * STS FINTECH - Centralized API Client
 * Manages base URL, Bearer JWT & session credentials, CSRF token handling,
 * cold-start timeouts/warmup, and unauthorized session redirects.
 */

const PRODUCTION_API_URL = 'https://expensetrack1-f37v.onrender.com';
export const AUTH_TOKEN_STORAGE_KEY = 'sts_auth_token';
const DEFAULT_REQUEST_TIMEOUT_MS = 30000;
const AUTH_REQUEST_TIMEOUT_MS = 120000;
const COLD_START_RETRY_DELAYS_MS = [2000, 3000, 3500, 5000, 6500];
const TRANSIENT_COLD_START_STATUSES = new Set([502, 503, 504]);

const isLocalHostname = (hostname) => {
  if (!hostname) return false;
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') {
    return true;
  }
  return (
    /^192\.168\.\d+\.\d+$/.test(hostname) ||
    /^10\.\d+\.\d+\.\d+$/.test(hostname) ||
    /^172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+$/.test(hostname)
  );
};

const getApiBaseUrl = () => {
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl && typeof envUrl === 'string' && envUrl.trim()) {
    return envUrl.trim().replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location && window.location.hostname) {
    if (isLocalHostname(window.location.hostname)) {
      return `http://${window.location.hostname}:5000`;
    }
    return PRODUCTION_API_URL;
  }
  return PRODUCTION_API_URL;
};

export const API_BASE_URL = getApiBaseUrl();

let csrfToken = null;
let memoryAuthToken = null;
let unauthorizedHandler = null;
let activeCsrfPromise = null;
let activeWarmupPromise = null;
let lastWarmupAt = 0;
let warmupAttempted = false;

export function setCsrfToken(token) {
  csrfToken = token || null;
}

export function getCsrfToken() {
  return csrfToken;
}

export function setAuthToken(token) {
  const normalized = typeof token === 'string' && token.trim() ? token.trim() : null;
  memoryAuthToken = normalized;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      if (normalized) {
        window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, normalized);
      } else {
        window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
        window.localStorage.removeItem('sts_token');
      }
    }
  } catch (err) {
    console.warn('[STS FINTECH] Unable to persist auth token:', err.message);
  }
}

export function getAuthToken() {
  if (memoryAuthToken) return memoryAuthToken;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const token =
        window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) ||
        window.localStorage.getItem('sts_token');
      if (token && token.trim()) {
        memoryAuthToken = token.trim();
        return memoryAuthToken;
      }
      const userStr = window.localStorage.getItem('sts_user');
      if (userStr) {
        const user = JSON.parse(userStr);
        if (user && typeof user.token === 'string' && user.token.trim()) {
          memoryAuthToken = user.token.trim();
          return memoryAuthToken;
        }
      }
    }
  } catch (err) {
    console.warn('[STS FINTECH] Unable to read auth token:', err.message);
  }
  return null;
}

export function clearAuthToken() {
  setAuthToken(null);
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

const isTransientColdStartError = (err, externalSignal) => {
  if (!err || externalSignal?.aborted) return false;
  const msg = String(err.message || '');
  return (
    err.name === 'TypeError' ||
    /failed to fetch|networkerror|network request failed|load failed|waking up/i.test(msg)
  );
};

const sleepWithSignal = (ms, signal) =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) {
      const abortErr = new Error('The operation was aborted.');
      abortErr.name = 'AbortError';
      reject(abortErr);
      return;
    }
    let timer = null;
    const onAbort = () => {
      if (timer) clearTimeout(timer);
      const abortErr = new Error('The operation was aborted.');
      abortErr.name = 'AbortError';
      reject(abortErr);
    };
    timer = setTimeout(() => {
      if (signal) {
        signal.removeEventListener('abort', onAbort);
      }
      resolve();
    }, ms);
    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true });
    }
  });

/**
 * Health check with exponential backoff on Render 503 / CORS-masked cold-start failures
 */
export async function checkHealthWithRetry({
  maxAttempts = 6,
  signal,
  delays = COLD_START_RETRY_DELAYS_MS,
} = {}) {
  let lastError = null;
  let lastStatus = null;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    if (signal?.aborted) {
      return { ok: false, aborted: true, status: lastStatus, error: 'Aborted' };
    }

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let timeoutId = null;
    const onExternalAbort = () => controller?.abort();
    if (controller && signal) {
      signal.addEventListener('abort', onExternalAbort, { once: true });
    }
    if (controller) {
      timeoutId = setTimeout(() => controller.abort(), 12000);
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/health`, {
        method: 'GET',
        cache: 'no-store',
        signal: controller ? controller.signal : signal,
      });

      if (res.ok) {
        const data = await res.json().catch(() => ({ status: 'ok' }));
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('sts_backend_ready', { detail: data }));
        }
        return { ok: true, data };
      }

      lastStatus = res.status;
      lastError = `HTTP ${res.status}`;
      if (res.status === 429 || !TRANSIENT_COLD_START_STATUSES.has(res.status)) {
        return { ok: false, status: res.status, error: lastError };
      }
    } catch (err) {
      if (signal?.aborted) {
        return { ok: false, aborted: true, status: lastStatus, error: 'Aborted' };
      }
      lastError = err?.message || 'Network error';
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      if (controller && signal) {
        signal.removeEventListener('abort', onExternalAbort);
      }
    }

    if (attempt < maxAttempts - 1) {
      const delayMs = delays[Math.min(attempt, delays.length - 1)] || 3000;
      try {
        await sleepWithSignal(delayMs, signal);
      } catch {
        return { ok: false, aborted: true, status: lastStatus, error: 'Aborted' };
      }
    }
  }

  return { ok: false, status: lastStatus, error: lastError || 'Server unavailable' };
}

/**
 * Silent fire-and-forget warmup ping to wake Render server and Neon PostgreSQL
 * Runs once per mount/session (never retries on failure or repeated renders)
 */
export async function warmUpBackend() {
  const now = Date.now();
  if (activeWarmupPromise) {
    return activeWarmupPromise;
  }
  if (warmupAttempted && now - lastWarmupAt < 300000) {
    return false;
  }

  warmupAttempted = true;
  lastWarmupAt = now;

  activeWarmupPromise = (async () => {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), AUTH_REQUEST_TIMEOUT_MS) : null;
    try {
      const res = await fetch(`${API_BASE_URL}/api/warmup`, {
        method: 'GET',
        cache: 'no-store',
        signal: controller ? controller.signal : undefined,
      });
      if (res.ok) {
        return true;
      }
    } catch {
      // Silent warmup failure — do not retry aggressively
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      activeWarmupPromise = null;
    }
    return false;
  })();

  return activeWarmupPromise;
}

/**
 * Fetch a fresh CSRF token from backend (deduplicating concurrent calls)
 */
export async function fetchCsrfToken() {
  if (activeCsrfPromise) {
    return activeCsrfPromise;
  }

  activeCsrfPromise = (async () => {
    try {
      const token = getAuthToken();
      const headers = {
        Accept: 'application/json',
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch(`${API_BASE_URL}/api/auth/csrf`, {
        method: 'GET',
        credentials: 'include',
        headers,
      });

      if (res.ok) {
        const data = await res.json();
        if (data && data.csrfToken) {
          setCsrfToken(data.csrfToken);
          return data.csrfToken;
        }
      }
    } catch (err) {
      console.warn('[STS FINTECH] Unable to fetch CSRF token:', err.message);
    } finally {
      activeCsrfPromise = null;
    }
    return null;
  })();

  return activeCsrfPromise;
}

/**
 * Core authenticated fetch wrapper
 */
export async function apiFetch(endpoint, options = {}) {
  const url = endpoint.startsWith('http')
    ? endpoint
    : `${API_BASE_URL}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;

  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers || {});

  // Attach Bearer JWT token when available (cross-device / Safari / iOS fallback)
  const authToken = getAuthToken();
  if (authToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  // Skip pre-login CSRF round-trip on login & register (both are CSRF-exempt and return csrfToken)
  const isLoginOrRegister =
    endpoint.includes('/api/auth/login') ||
    endpoint.includes('/api/auth/register');

  // Mutating requests require CSRF token for cookie-only sessions
  const isMutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
  if (isMutating && !isLoginOrRegister && !headers.has('X-CSRF-Token')) {
    if (!csrfToken) {
      await fetchCsrfToken();
    }
    if (csrfToken) {
      headers.set('X-CSRF-Token', csrfToken);
    }
  }

  // Handle JSON body
  let body = options.body;
  if (
    body &&
    typeof body === 'object' &&
    !(body instanceof FormData) &&
    !(body instanceof Blob) &&
    !(body instanceof URLSearchParams)
  ) {
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    body = JSON.stringify(body);
  }

  // Timeout protection (2-minute window for auth & cold starts)
  const isAuthEndpoint = endpoint.includes('/api/auth/');
  const timeoutMs =
    typeof options.timeout === 'number'
      ? options.timeout
      : isAuthEndpoint
      ? AUTH_REQUEST_TIMEOUT_MS
      : DEFAULT_REQUEST_TIMEOUT_MS;

  const canRetryColdStart = method === 'GET' && options.retryOnColdStart !== false;
  const maxAttempts = canRetryColdStart ? COLD_START_RETRY_DELAYS_MS.length + 1 : 1;
  const startedAt = Date.now();

  let response = null;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let didTimeout = false;
    let timeoutId = null;

    const onExternalAbort = () => controller?.abort();
    if (controller && options.signal) {
      if (options.signal.aborted) {
        controller.abort();
      } else {
        options.signal.addEventListener('abort', onExternalAbort, { once: true });
      }
    }

    if (controller && timeoutMs > 0) {
      timeoutId = setTimeout(() => {
        didTimeout = true;
        controller.abort();
      }, timeoutMs);
    }

    const fetchOptions = {
      ...options,
      method,
      headers,
      credentials: 'include', // Ensure session cookies are always included when supported
      body,
      signal: controller ? controller.signal : options.signal,
    };
    delete fetchOptions.timeout;
    delete fetchOptions.retryOnColdStart;

    try {
      response = await fetch(url, fetchOptions);

      if (response.status === 429) {
        break;
      }

      if (
        canRetryColdStart &&
        TRANSIENT_COLD_START_STATUSES.has(response.status) &&
        attempt < maxAttempts - 1
      ) {
        const delayMs = COLD_START_RETRY_DELAYS_MS[attempt] || 3000;
        await sleepWithSignal(delayMs, options.signal);
        continue;
      }

      if (attempt > 0 && response.ok && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sts_backend_ready', { detail: { fromRetry: true } }));
      }
      break;
    } catch (err) {
      if (options.signal?.aborted) {
        throw err;
      }

      const elapsed = Date.now() - startedAt;
      const shouldRetryError =
        canRetryColdStart &&
        attempt < maxAttempts - 1 &&
        ((didTimeout && elapsed < 20000) || (!didTimeout && isTransientColdStartError(err, options.signal)));

      if (shouldRetryError) {
        const delayMs = COLD_START_RETRY_DELAYS_MS[attempt] || 3000;
        await sleepWithSignal(delayMs, options.signal);
        continue;
      }

      if (didTimeout || (canRetryColdStart && isTransientColdStartError(err, options.signal))) {
        throw new Error('Server took too long to respond while waking up. Please try again.');
      }
      throw err;
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      if (controller && options.signal) {
        options.signal.removeEventListener('abort', onExternalAbort);
      }
    }
  }

  // Check for session invalidation (401 Unauthorized)
  if (response.status === 401) {
    const isAuthMe = endpoint.includes('/api/auth/me');
    let isDemoMode = false;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        if (window.localStorage.getItem('sts_demo_mode') === 'true') {
          isDemoMode = true;
        } else {
          const userStr = window.localStorage.getItem('sts_user');
          if (userStr && JSON.parse(userStr)?.isDemo) {
            isDemoMode = true;
          }
        }
      }
    } catch {
      isDemoMode = false;
    }

    if (isDemoMode) {
      return response;
    }

    if (!isLoginOrRegister) {
      clearAuthToken();
    }

    if (!isLoginOrRegister && !isAuthMe) {
      if (unauthorizedHandler) {
        unauthorizedHandler();
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sts_unauthorized'));
      }
    }
  }

  return response;
}

export const apiClient = {
  get: (endpoint, options = {}) =>
    apiFetch(endpoint, { ...options, method: 'GET' }),

  post: (endpoint, body, options = {}) =>
    apiFetch(endpoint, { ...options, method: 'POST', body }),

  put: (endpoint, body, options = {}) =>
    apiFetch(endpoint, { ...options, method: 'PUT', body }),

  patch: (endpoint, body, options = {}) =>
    apiFetch(endpoint, { ...options, method: 'PATCH', body }),

  delete: (endpoint, options = {}) =>
    apiFetch(endpoint, { ...options, method: 'DELETE' }),

  setCsrfToken,
  getCsrfToken,
  fetchCsrfToken,
  setAuthToken,
  getAuthToken,
  clearAuthToken,
  warmUpBackend,
  checkHealthWithRetry,
  setUnauthorizedHandler,
  API_BASE_URL,
};

export default apiClient;
