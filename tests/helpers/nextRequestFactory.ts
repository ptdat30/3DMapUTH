import { NextRequest } from 'next/server';

export function createJsonNextRequest(
  url: string,
  method: 'GET' | 'POST' | 'DELETE' | 'PATCH' | 'PUT',
  body?: unknown,
  headers: Record<string, string> = {}
): NextRequest {
  const init: {
    method: string;
    headers: Record<string, string>;
    body?: string;
  } = {
    method,
    headers: {
      'content-type': 'application/json',
      ...headers,
    },
  };

  if (body !== undefined && method !== 'GET') {
    init.body = JSON.stringify(body);
  }

  return new NextRequest(url, init);
}
