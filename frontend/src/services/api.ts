const baseUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';
export async function getJson<T>(
  path: string,
  signal: AbortSignal,
): Promise<T> {
  const response = await fetch(baseUrl + path, { signal });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
}
