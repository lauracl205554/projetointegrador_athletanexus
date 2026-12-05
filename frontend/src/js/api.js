import { getToken } from './auth-storage.js';

const DEFAULT_API_BASE_URL = 'http://localhost:3000/api';

export const API_BASE_URL = import.meta.env.VITE_API_URL || DEFAULT_API_BASE_URL;

export async function apiRequest(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (options.auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(url, { ...options, headers });
  } catch (error) {
    const networkError = new Error('Não foi possível conectar à API. Verifique se o backend está em execução.');
    networkError.cause = error;
    networkError.isNetworkError = true;
    throw networkError;
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const message = (isJson && data?.error?.message) || 'Erro na requisição.';
    const err = new Error(message);
    err.status = response.status;
    err.details = isJson ? data?.error?.details : null;
    err.payload = data;
    throw err;
  }

  return data;
}
