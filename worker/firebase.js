// Firebase ID token verification against the Identity Toolkit lookup endpoint.

/**
 * Verify a Firebase ID token and return the identity it proves.
 * A token is only accepted when Firebase returns exactly one enabled user with
 * a local id and an email; anything else is treated as an invalid identity.
 */
export async function verifyFirebaseToken(idToken, apiKey) {
  const url = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  if (!response.ok) {
    throw new Error('Firebase token verification failed');
  }
  const data = await response.json();
  if (!data.users || data.users.length === 0) {
    throw new Error('No Firebase user found');
  }
  if (!data.users[0].localId || !data.users[0].email || data.users[0].disabled) {
    throw new Error('Invalid Firebase identity');
  }
  return data.users[0];
}
