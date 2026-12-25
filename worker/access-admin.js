// Administrator operations on classes, teacher approvals and memberships.

import { handleRecordAccess } from './access-records.js';

async function handleClasses(env, session, body, respond) {
  const name = String(body.name || '')
    .trim()
    .slice(0, 200);
  if (!name) {
    return respond({ error: 'Class name required' }, 400);
  }
  const id = crypto.randomUUID();
  await env.DB.prepare(
    'INSERT INTO school_classes (id,name,created_by,created_at) VALUES (?,?,?,?)',
  )
    .bind(id, name, session.userId, new Date().toISOString())
    .run();
  return respond({ id, name }, 201);
}

async function handleApproveTeacher(env, session, body, respond) {
  const user = await env.DB.prepare('SELECT role FROM users WHERE id=?').bind(body.userId).first();
  if (user?.role !== 'teacher') {
    return respond({ error: 'Teacher not found' }, 400);
  }
  await env.DB.prepare(
    'INSERT INTO teacher_approvals (user_id,approved,approved_by,updated_at) VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET approved=excluded.approved,approved_by=excluded.approved_by,updated_at=excluded.updated_at',
  )
    .bind(body.userId, body.approved === true ? 1 : 0, session.userId, new Date().toISOString())
    .run();
  return respond({ success: true });
}

async function handleMemberships(env, body, respond) {
  const user = await env.DB.prepare('SELECT role FROM users WHERE id=?').bind(body.userId).first();
  const cls = await env.DB.prepare('SELECT id FROM school_classes WHERE id=?')
    .bind(body.classId)
    .first();
  if (!cls || !['student', 'teacher'].includes(user?.role)) {
    return respond({ error: 'Valid class and student/teacher required' }, 400);
  }
  if (body.remove === true) {
    await env.DB.prepare('DELETE FROM class_memberships WHERE class_id=? AND user_id=?')
      .bind(body.classId, body.userId)
      .run();
  } else {
    await env.DB.prepare(
      'INSERT OR REPLACE INTO class_memberships (class_id,user_id,member_role) VALUES (?,?,?)',
    )
      .bind(body.classId, body.userId, user.role)
      .run();
  }
  return respond({ success: true });
}

/** Returns a response for an administrator access operation, or null. */
export async function handleAdminAccess(path, env, session, body, respond) {
  if (path === '/api/access/classes') {
    return handleClasses(env, session, body, respond);
  }
  if (path === '/api/access/approve-teacher') {
    return handleApproveTeacher(env, session, body, respond);
  }
  if (path === '/api/access/memberships') {
    return handleMemberships(env, body, respond);
  }
  return handleRecordAccess(path, env, session, body, respond);
}
