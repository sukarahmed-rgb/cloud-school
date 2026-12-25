// The SQL fragment that limits a collection to the rows a session may see.

const TEACHER_APPROVED_SQL = 'EXISTS (SELECT 1 FROM teacher_approvals WHERE user_id = ? AND approved = 1)';

const TEACHER_CLASS_SQL = "class_id IN (SELECT class_id FROM class_memberships WHERE user_id=? AND member_role='teacher')";

function teacherResultsSql(collection) {
  return `${TEACHER_APPROVED_SQL} AND student_id IN (SELECT s.user_id FROM class_memberships s JOIN class_memberships t ON s.class_id=t.class_id WHERE s.member_role='student' AND t.member_role='teacher' AND t.user_id=?) AND class_id IN (SELECT class_id FROM class_memberships WHERE user_id=? AND member_role='teacher') AND EXISTS (SELECT 1 FROM class_memberships work_student WHERE work_student.user_id=student_id AND work_student.class_id=${collection}.class_id AND work_student.member_role='student')`;
}

const PARENT_RESULTS_SQL = 'student_id IN (SELECT student_id FROM guardian_links WHERE parent_id=?)';

const PARENT_CLASS_SQL = 'class_id IN (SELECT class_id FROM class_memberships WHERE user_id IN (SELECT student_id FROM guardian_links WHERE parent_id=?))';

const STUDENT_CLASS_SQL = "class_id IN (SELECT class_id FROM class_memberships WHERE user_id=? AND member_role='student')";

/** A teacher sees their own classes, and results only for their own students. */
function teacherScope(session, results, collection) {
  if (results) {
    return { sql: teacherResultsSql(collection), args: [session.userId, session.userId, session.userId] };
  }
  return { sql: `${TEACHER_APPROVED_SQL} AND ${TEACHER_CLASS_SQL}`, args: [session.userId, session.userId] };
}

/** A parent sees their linked children, and only content in those classes. */
function parentScope(session, results) {
  if (results) {
    return { sql: PARENT_RESULTS_SQL, args: [session.userId] };
  }
  return { sql: PARENT_CLASS_SQL, args: [session.userId] };
}

/** A student sees their own rows, and content in the classes they belong to. */
function studentScope(session, results) {
  if (results) {
    return { sql: 'created_by=?', args: [session.userId] };
  }
  return { sql: STUDENT_CLASS_SQL, args: [session.userId] };
}

/** The SQL fragment that limits a collection to the rows this session may see. */
export function scopeFilter(session, collection) {
  if (session.role === 'admin') {
    return { sql: '1=1', args: [] };
  }
  const results = ['submissions', 'exam_results'].includes(collection);
  if (session.role === 'teacher') {
    return teacherScope(session, results, collection);
  }
  if (session.role === 'parent') {
    return parentScope(session, results);
  }
  return studentScope(session, results);
}
