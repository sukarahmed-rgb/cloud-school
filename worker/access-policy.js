// Server-side school access policy. All grants are administrator-controlled.
export async function teacherApproved(env, id) {
  return !!(await env.DB.prepare(
    'SELECT user_id FROM teacher_approvals WHERE user_id = ? AND approved = 1',
  )
    .bind(id)
    .first());
}
export async function classAllowed(env, session, classId) {
  if (session.role === 'admin') {
    return true;
  }
  if (!classId) {
    return false;
  }
  if (session.role === 'teacher' && !(await teacherApproved(env, session.userId))) {
    return false;
  }
  return !!(await env.DB.prepare(
    'SELECT user_id FROM class_memberships WHERE class_id = ? AND user_id = ? AND member_role = ?',
  )
    .bind(classId, session.userId, session.role)
    .first());
}
export async function guardianAllowed(env, parentId, studentId) {
  return !!(await env.DB.prepare(
    'SELECT student_id FROM guardian_links WHERE parent_id = ? AND student_id = ?',
  )
    .bind(parentId, studentId)
    .first());
}
export async function studentAllowed(env, session, studentId) {
  if (session.role === 'admin') {
    return true;
  }
  if (session.role === 'student') {
    return studentId === session.userId;
  }
  if (session.role === 'parent') {
    return guardianAllowed(env, session.userId, studentId);
  }
  if (session.role !== 'teacher' || !(await teacherApproved(env, session.userId))) {
    return false;
  }
  return !!(await env.DB.prepare(
    `SELECT s.user_id FROM class_memberships s JOIN class_memberships t ON t.class_id = s.class_id
    WHERE s.user_id = ? AND s.member_role = 'student' AND t.user_id = ? AND t.member_role = 'teacher'`,
  )
    .bind(studentId, session.userId)
    .first());
}

/** Draft curriculum and assignments are invisible to students and parents. */
function draftHidden(session, collection, row) {
  if (!['student', 'parent'].includes(session.role)) {
    return false;
  }
  if (!['curriculum_modules', 'assignments'].includes(collection)) {
    return false;
  }
  try {
    return JSON.parse(row.data || '{}').publicationStatus === 'draft';
  } catch {
    return true;
  }
}

/** A result row belongs to one student; a teacher must also teach that class. */
async function resultAllowed(env, session, row) {
  if (session.role === 'student') {
    return row.created_by === session.userId;
  }
  if (session.role === 'teacher') {
    if (!(await classAllowed(env, session, row.class_id))) {
      return false;
    }
    const workStudent = await env.DB.prepare(
      "SELECT user_id FROM class_memberships WHERE user_id=? AND class_id=? AND member_role='student'",
    )
      .bind(row.student_id, row.class_id)
      .first();
    if (!workStudent) {
      return false;
    }
  }
  return studentAllowed(env, session, row.student_id);
}

/** A parent may read content in the classes their children belong to. */
async function parentClassAllowed(env, session, row) {
  return !!(await env.DB.prepare(
    'SELECT m.user_id FROM class_memberships m JOIN guardian_links g ON g.student_id=m.user_id WHERE g.parent_id=? AND m.class_id=?',
  )
    .bind(session.userId, row.class_id)
    .first());
}

/** Whether this session may read this one row of this collection. */
export async function recordAllowed(env, session, collection, row) {
  if (session.role === 'admin') {
    return true;
  }
  if (draftHidden(session, collection, row)) {
    return false;
  }
  if (['submissions', 'exam_results'].includes(collection)) {
    return resultAllowed(env, session, row);
  }
  if (session.role === 'parent') {
    return parentClassAllowed(env, session, row);
  }
  return classAllowed(env, session, row.class_id);
}
