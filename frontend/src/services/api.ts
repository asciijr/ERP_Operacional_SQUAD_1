/** Cliente HTTP base. Toda chamada à API passa por services/ (Guia 8.2, regra 3). */
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

/** Resposta de erro da API. `messages` traz os textos em português prontos para exibir. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly messages: string[],
    path: string,
  ) {
    super(`Erro ${status} ao chamar ${path}`);
    this.name = 'ApiError';
  }
}

async function readErrorMessages(response: Response): Promise<string[]> {
  // Erros 5xx não trazem mensagem para o usuário ("Internal server error")
  if (response.status >= 500) return [];
  try {
    const body = (await response.json()) as { message?: string | string[] };
    return body.message ? [body.message].flat() : [];
  } catch {
    return [];
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, init);
  if (!response.ok) {
    throw new ApiError(response.status, await readErrorMessages(response), path);
  }
  return (await response.json()) as T;
}

function requestWithBody<T>(
  method: 'POST' | 'PUT' | 'PATCH',
  path: string,
  body: unknown,
): Promise<T> {
  return request<T>(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export const apiGet = <T>(path: string) => request<T>(path);
export const apiPost = <T>(path: string, body: unknown) => requestWithBody<T>('POST', path, body);
export const apiPut = <T>(path: string, body: unknown) => requestWithBody<T>('PUT', path, body);
export const apiPatch = <T>(path: string, body: unknown) => requestWithBody<T>('PATCH', path, body);
