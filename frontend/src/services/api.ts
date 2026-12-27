export const baseUrl =
  import.meta.env?.VITE_API_URL ?? 'http://localhost:3000/api';
export class ApiError extends Error {
  status: number;
  constructor(status: number) {
    super('HTTP ' + status);
    this.status = status;
  }
}
export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string;
  signal?: AbortSignal;
};
export async function request<T>(
  path: string,
  { method = 'GET', body, token, signal }: RequestOptions = {},
): Promise<T> {
  const form = body instanceof FormData;
  // Uploads need more time on slow connections.
  const timeout = AbortSignal.timeout(form ? 60_000 : 10_000);
  const headers: Record<string, string> = {};
  if (body !== undefined && !form) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await fetch(baseUrl + path, {
    method,
    headers,
    body: form || body === undefined ? body : JSON.stringify(body),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!response.ok) throw new ApiError(response.status);
  return response.status === 204 ? (undefined as T) : response.json();
}
export const getJson = <T>(path: string, signal: AbortSignal) =>
  request<T>(path, { signal });
