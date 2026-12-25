// Delete handler for the data API.

import { canWrite } from './permissions.js';
import { recordAllowed } from './access-policy.js';

export async function handleDelete(ctx) {
  const { env, session, collection, table, id, respond } = ctx;
  const existing = await env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(id).first();
  if (!existing) {
    return respond({ error: 'Item not found' }, 404);
  }
  const allowed =
    canWrite(session, collection, existing) &&
    (await recordAllowed(env, session, collection, existing));
  if (!allowed) {
    return respond({ error: 'Forbidden' }, 403);
  }
  await env.DB.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(id).run();
  return respond({ success: true });
}
