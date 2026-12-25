// Domain rules for writes: teacher approval, class scope, the student's own
// submission rules and the lesson link. Permissions decide whether a role may
// write at all; this module decides whether this particular row is in scope.

import { recordAllowed, teacherApproved } from './access-policy.js';

/** Auto-grade a multiple-choice submission against the assignment answer key. */
function applyAutoGrade(session, assignment, body) {
  const task = JSON.parse(assignment.data || '{}');
  body.quizTitle = task.title || assignment.title || '';
  body.studentName = session.name || '';
  if (task.type === 'mcq' && ['A', 'B', 'C', 'D'].includes(task.correct)) {
    body.initialScore = body.studentAnswer === task.correct ? 100 : 0;
    body.graderFeedback = 'تم التصحيح آليًا على الخادم';
    body.status = 'graded';
    return;
  }
  body.status = 'pending_review';
  body.graderFeedback = 'بانتظار مراجعة المدرس';
}

/** A student submission must point at an assignment their class can see. */
async function applyStudentSubmission(env, session, body, respond) {
  const assignment = await env.DB.prepare('SELECT * FROM assignments WHERE id=?')
    .bind(body.assignment_id)
    .first();
  if (!assignment || !(await recordAllowed(env, session, 'assignments', assignment))) {
    return respond({ error: 'Assignment not available to this student' }, 403);
  }
  body.class_id = assignment.class_id;
  body.classId = assignment.class_id;
  applyAutoGrade(session, assignment, body);
  return null;
}

/** An exam result is only accepted for a class the student belongs to. */
async function applyStudentExamResult(env, session, body, respond) {
  if (!(await recordAllowed(env, session, 'assignments', { class_id: body.classId }))) {
    return respond({ error: 'Class not assigned' }, 403);
  }
  body.class_id = body.classId;
  return null;
}

/** Results written by staff must stay inside the classes they are assigned to. */
async function assertStaffResultScope(env, session, collection, body, respond) {
  if (session.role !== 'teacher') {
    return null;
  }
  const studentId = body.studentId || body.student_id;
  const allowed = await recordAllowed(env, session, collection, {
    student_id: studentId,
    class_id: body.classId || body.class_id,
  });
  return allowed ? null : respond({ error: 'Student outside assigned classes' }, 403);
}

/** Class-scoped collections require the writer to belong to the class. */
async function assertClassScope(env, session, collection, body, respond) {
  const classId = body.classId || body.class_id;
  const allowed = await recordAllowed(env, session, collection, { class_id: classId });
  return allowed ? null : respond({ error: 'Class not assigned' }, 403);
}

/** An assignment may only link a lesson from its own class. */
export async function assertLessonLink(env, session, classId, lessonId, respond) {
  if (typeof lessonId !== 'string') {
    return respond({ error: 'Invalid lesson link' }, 400);
  }
  const lesson = await env.DB.prepare('SELECT * FROM curriculum_modules WHERE id=?')
    .bind(lessonId)
    .first();
  if (!lesson || lesson.class_id !== classId) {
    return respond({ error: 'Lesson must belong to the assignment class' }, 403);
  }
  const allowed = await recordAllowed(env, session, 'curriculum_modules', lesson);
  return allowed ? null : respond({ error: 'Lesson must belong to the assignment class' }, 403);
}

/**
 * Apply every domain rule for a create and return either the adjusted body or
 * the response that refuses it.
 */
export async function applyCreateDomain(ctx, body) {
  const { env, session, collection, respond } = ctx;
  if (session.role === 'teacher' && !(await teacherApproved(env, session.userId))) {
    return { response: respond({ error: 'Teacher approval required' }, 403) };
  }
  if (['submissions', 'exam_results'].includes(collection)) {
    const refused =
      collection === 'submissions' && session.role === 'student'
        ? await applyStudentSubmission(env, session, body, respond)
        : collection === 'exam_results' && session.role === 'student'
          ? await applyStudentExamResult(env, session, body, respond)
          : await assertStaffResultScope(env, session, collection, body, respond);
    if (refused) {
      return { response: refused };
    }
  } else if (session.role !== 'admin') {
    const refused = await assertClassScope(env, session, collection, body, respond);
    if (refused) {
      return { response: refused };
    }
  }
  if (collection === 'assignments' && body.lessonId) {
    const refused = await assertLessonLink(env, session, body.classId, body.lessonId, respond);
    if (refused) {
      return { response: refused };
    }
  }
  return { body };
}
