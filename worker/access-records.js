// Administrator operations on records, guardian invitations and links.

import { sha256 } from './hash.js';

const ASSIGNABLE_TABLES = {
  curriculum_modules: 'curriculum_modules',
  assignments: 'assignments',
  students: 'students',
  notifications: 'notifications',
  submissions: 'submissions',
  exam_results: 'exam_results',
};

/** Move one record into a class; the JSON copy and the column must agree. */
async function handleAssignRecord(env, body, respond) {
  const table = ASSIGNABLE_TABLES[body.collection];
  const cls = await env.DB.prepare('SELECT id FROM school_classes WHERE id=?')
    .bind(body.classId)
    .first();
  if (!table || !cls) {
    return respond({ error: 'Valid collection and class required' }, 400);
  }
  const row = await env.DB.prepare(`SELECT id,data FROM ${table} WHERE id=?`)
    .bind(body.recordId)
    .first();
  if (!row) {
    return respond({ error: 'Record not found' }, 404);
  }
  const data = JSON.parse(row.data || '{}');
  data.classId = body.classId;
  delete data.class_id;
  await env.DB.prepare(`UPDATE ${table} SET class_id=?,data=? WHERE id=?`)
    .bind(body.classId, JSON.stringify(data), body.recordId)
    .run();
  return respond({ success: true });
}

/** Invite a parent by email; only the hash of the token is stored. */
async function handleInviteGuardian(env, session, body, respond) {
  const student = await env.DB.prepare('SELECT role FROM users WHERE id=?')
    .bind(body.studentId)
    .first();
  const email = String(body.parentEmail || '')
    .trim()
    .toLowerCase();
  if (student?.role !== 'student' || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return respond({ error: 'Valid student and parent email required' }, 400);
  }
  const token = crypto.randomUUID() + crypto.randomUUID();
  await env.DB.prepare(
    'INSERT INTO guardian_invitations (token_hash,student_id,parent_email,created_by,expires_at) VALUES (?,?,?,?,?)',
  )
    .bind(await sha256(token), body.studentId, email, session.userId, Date.now() + 7 * 86400000)
    .run();
  return respond({ token, expiresInDays: 7 }, 201);
}

async function handleRevokeGuardian(env, body, respond) {
  await env.DB.prepare('DELETE FROM guardian_links WHERE parent_id=? AND student_id=?')
    .bind(body.parentId, body.studentId)
    .run();
  return respond({ success: true });
}

/** Returns a response for a record or guardian operation, or null. */
export async function handleRecordAccess(path, env, session, body, respond) {
  if (path === '/api/access/assign-record') {
    return handleAssignRecord(env, body, respond);
  }
  if (path === '/api/access/invite-guardian') {
    return handleInviteGuardian(env, session, body, respond);
  }
  if (path === '/api/access/revoke-guardian') {
    return handleRevokeGuardian(env, body, respond);
  }
  return respond({ error: 'Unknown access operation' }, 404);
}
