// @ts-check
// One call to the access API.
import { getProxyBase } from './gemini-client.js';

export async function api(path, body) {
  const response = await fetch(`${getProxyBase()}/api/access/${path}`, {
    credentials: 'include',
    ...(body === undefined
      ? {}
      : {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
  });
  const value = await response.json();
  if (!response.ok) {
    throw new Error(value.error || 'تعذر تنفيذ الطلب');
  }
  return value;
}
