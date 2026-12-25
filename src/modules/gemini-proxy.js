// @ts-check
// One call to the proxy, with the key only when there is no server session.
import { getGeminiKey } from './proxy.js';
import { serverAvailable } from './server-backend.js';
import { getProxyBase } from './gemini-config.js';

export async function proxyFetch(endpoint, payload) {
  const url = `${getProxyBase()}/api/gemini/${endpoint}`;
  const headers = { 'Content-Type': 'application/json' };

  if (!serverAvailable) {
    const apiKey = getGeminiKey();
    if (apiKey) {
      headers['x-api-key'] = apiKey;
    }
  }
  const response = await fetch(url, {
    method: 'POST',
    credentials: 'include',
    headers: headers,
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Proxy error (${response.status}): ${errText}`);
  }

  return response.json();
}
