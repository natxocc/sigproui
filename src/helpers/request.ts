/**
 * HTTP fetch helper. GET when `data` is null/undefined, POST otherwise.
 * Handles JSON, FormData, Blob and URLSearchParams bodies.
 */
export const request = async <T = unknown>(
  url: string,
  data: unknown = null,
  loading: ((state: boolean) => void) | null = null,
  abortSignal: AbortSignal | null = null,
): Promise<T | null> => {
  if (loading) loading(true);
  try {
    const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
    const isBlob = typeof Blob !== "undefined" && data instanceof Blob;
    const isParams =
      typeof URLSearchParams !== "undefined" && data instanceof URLSearchParams;
    const raw = isFormData || isBlob || isParams;

    const res = await fetch(url, {
      method: data != null ? "POST" : "GET",
      headers: raw ? undefined : { "Content-Type": "application/json" },
      body: data == null ? undefined : raw ? (data as BodyInit) : JSON.stringify(data),
      credentials: "include",
      signal: abortSignal ?? undefined,
    });

    if (!res.ok) {
      throw Object.assign(new Error(`HTTP ${res.status}`), {
        status: res.status,
        statusText: res.statusText,
      });
    }
    if (res.status === 204 || res.status === 205) return null;
    return (await res.json()) as T;
  } finally {
    if (loading) loading(false);
  }
};

/** Alias for request(). */
export const db = request;
