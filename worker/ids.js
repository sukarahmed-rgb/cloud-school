// Identifier generation.

export function generateId() {
  return crypto.randomUUID();
}

/**
 * Deterministic id for a client retry: the same user, collection and client
 * mutation id always produce the same row id, so a retried create is a no-op
 * instead of a duplicate.
 * @param {string} userId
 * @param {string} collection
 * @param {string} mutation
 */
export async function mutationId(userId, collection, mutation) {
  const source = `${userId}:${collection}:${mutation}`;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(source));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
