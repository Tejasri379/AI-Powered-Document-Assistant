const DEFAULT_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'
).replace(/\/+$/, '');

export function getStoredBaseUrl() {
  try {
    const saved = localStorage.getItem('documind_api_base_url');
    return (saved || DEFAULT_BASE_URL).replace(/\/+$/, '');
  } catch {
    return DEFAULT_BASE_URL;
  }
}

export function setStoredBaseUrl(url) {
  const clean = (url || DEFAULT_BASE_URL).trim().replace(/\/+$/, '');
  try {
    localStorage.setItem('documind_api_base_url', clean);
  } catch {
    // Ignore storage errors in restricted contexts
  }
  return clean;
}

/**
 * Sends a request to the DocuMind backend and returns { data, logEntry }.
 * Always captures timing, HTTP status, and raw response for the API Inspector.
 */
async function requestJson(baseUrl, path, options = {}, onLog) {
  const url = `${baseUrl.replace(/\/+$/, '')}${path}`;
  const method = options.method || 'GET';
  const startedAt = performance.now();

  try {
    const response = await fetch(url, options);
    const durationMs = Math.round(performance.now() - startedAt);
    const data = await response.json().catch(() => ({
      success: false,
      error: `Invalid JSON response (HTTP ${response.status})`,
    }));

    const logEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toLocaleTimeString(),
      method,
      path,
      status: response.status,
      ok: response.ok,
      durationMs,
      response: data,
    };
    onLog?.(logEntry);

    if (!response.ok || data?.success === false) {
      throw new Error(data?.error || `Request failed with status ${response.status}`);
    }

    return data;
  } catch (error) {
    if (error.name === 'TypeError') {
      const durationMs = Math.round(performance.now() - startedAt);
      const logEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toLocaleTimeString(),
        method,
        path,
        status: 0,
        ok: false,
        durationMs,
        response: { error: `Network error: cannot reach ${url}` },
      };
      onLog?.(logEntry);
      throw new Error(`Cannot reach backend at ${baseUrl}. Make sure the backend server is running.`);
    }
    throw error;
  }
}

export const documindApi = {
  checkHealth(baseUrl, onLog) {
    return requestJson(baseUrl, '/api/health', { method: 'GET' }, onLog);
  },

  getActiveDocument(baseUrl, onLog) {
    return requestJson(baseUrl, '/api/documents/active', { method: 'GET' }, onLog);
  },

  uploadDocument(baseUrl, { file, incognito = false }, onLog) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('incognito', String(Boolean(incognito)));

    return requestJson(
      baseUrl,
      '/api/documents/upload',
      {
        method: 'POST',
        body: formData,
      },
      onLog
    );
  },

  clearActiveDocument(baseUrl, onLog) {
    return requestJson(baseUrl, '/api/documents/active', { method: 'DELETE' }, onLog);
  },

  sendChat(baseUrl, { documentId, question, language, incognito }, onLog) {
    return requestJson(
      baseUrl,
      '/api/chat',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId,
          question,
          ...(language ? { language } : {}),
          incognito: Boolean(incognito),
        }),
      },
      onLog
    );
  },

  generateInsights(baseUrl, { documentId, language }, onLog) {
    return requestJson(
      baseUrl,
      '/api/documents/insights',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId,
          ...(language ? { language } : {}),
        }),
      },
      onLog
    );
  },
};
