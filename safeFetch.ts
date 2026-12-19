export interface SafeJsonResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  isHtml: boolean;
  errorMessage: string | null;
}

export async function readJsonResponseSafely<T>(
  response: Response
): Promise<SafeJsonResult<T>> {
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  let rawText = '';
  try {
    rawText = await response.text();
  } catch {
    return {
      ok: false,
      status: response.status,
      data: null,
      isHtml: false,
      errorMessage: `Unable to read server response (HTTP ${response.status}).`,
    };
  }

  const trimmed = rawText.trim();
  const looksLikeHtml =
    contentType.includes('text/html') ||
    /^<!doctype\b/i.test(trimmed) ||
    /^<html\b/i.test(trimmed) ||
    trimmed.startsWith('<');

  if (looksLikeHtml) {
    return {
      ok: false,
      status: response.status,
      data: null,
      isHtml: true,
      errorMessage:
        response.status === 404
          ? 'API endpoint returned an HTML page (404). Make sure the Jarvis backend server is running and deployed.'
          : `Server returned an HTML error page instead of JSON (HTTP ${response.status}). Please retry in a moment.`,
    };
  }

  if (!trimmed) {
    return {
      ok: false,
      status: response.status,
      data: null,
      isHtml: false,
      errorMessage: `Server returned an empty response (HTTP ${response.status}).`,
    };
  }

  if (!contentType.includes('application/json')) {
    try {
      const parsed = JSON.parse(trimmed) as T;
      return {
        ok: response.ok,
        status: response.status,
        data: parsed,
        isHtml: false,
        errorMessage: null,
      };
    } catch {
      return {
        ok: false,
        status: response.status,
        data: null,
        isHtml: false,
        errorMessage: `Unexpected response format (${contentType || 'non-JSON'}, HTTP ${response.status}).`,
      };
    }
  }

  try {
    const parsed = JSON.parse(trimmed) as T;
    return {
      ok: response.ok,
      status: response.status,
      data: parsed,
      isHtml: false,
      errorMessage: null,
    };
  } catch {
    return {
      ok: false,
      status: response.status,
      data: null,
      isHtml: false,
      errorMessage: `Received invalid JSON from server (HTTP ${response.status}).`,
    };
  }
}
