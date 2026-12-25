// A parent accepting a guardian invitation: the one access operation a
// non-administrator performs, so it lives apart from the admin surface.

import { sha256 } from './hash.js';

/**
 * Accepting an invitation proves the parent controls the invited mailbox: the
 * account must have a verified email and the invitation must still be unused,
 * unexpired and addressed to that same email.
 */
export async function handleGuardianAccept(env, session, body, respond) {
  if (session.role !== 'parent') {
    return respond({ error: 'Parent account required' }, 403);
  }
  const account = await env.DB.prepare('SELECT email, data FROM users WHERE id=?')
    .bind(session.userId)
    .first();
  if (!account || !JSON.parse(account.data || '{}').emailVerified) {
    return respond({ error: 'Verified email required' }, 403);
  }
  const tokenHash = await sha256(String(body.token || ''));
  const invite = await env.DB.prepare(
    'SELECT * FROM guardian_invitations WHERE token_hash=? AND used_at IS NULL AND expires_at>?',
  )
    .bind(tokenHash, Date.now())
    .first();
  if (!invite || invite.parent_email !== account.email.toLowerCase()) {
    return respond({ error: 'Invalid or expired invitation' }, 403);
  }
  await env.DB.prepare(
    'INSERT OR IGNORE INTO guardian_links (parent_id,student_id,confirmed_by,confirmed_at) VALUES (?,?,?,?)',
  )
    .bind(session.userId, invite.student_id, invite.created_by, new Date().toISOString())
    .run();
  await env.DB.prepare('UPDATE guardian_invitations SET used_at=? WHERE token_hash=?')
    .bind(new Date().toISOString(), tokenHash)
    .run();
  return respond({ success: true });
}
