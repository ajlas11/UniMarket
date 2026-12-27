export const baseUrl =
  import.meta.env?.VITE_API_URL ?? 'http://localhost:3000/api';
export class ApiError extends Error {
  status: number;
  constructor(status: number) {
    super('HTTP ' + status);
    this.status = status;
  }
}
export async function getJson<T>(
  path: string,
  signal: AbortSignal,
): Promise<T> {
  const response = await fetch(baseUrl + path, { signal });
  if (!response.ok) throw new ApiError(response.status);
  return response.json();
}
