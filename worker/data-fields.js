// Field-level rules applied to every write: which fields a student may set,
// which values are valid, and which keys only an administrator may move.

export const STUDENT_EDITABLE_FIELDS = {
  submissions: [
    'content',
    'file_url',
    'student_name',
    'notes',
    'assignment_id',
    'assignmentId',
    'quizId',
    'quizTitle',
    'studentName',
    'studentAnswer',
    'timestamp',
  ],
  exam_results: ['answers', 'student_notes', 'classId'],
};

// Scope and ownership keys. A teacher edit must never move a record between
// classes, students or owners; only an administrator may do that.
export const SCOPE_KEYS = [
  'quizId',
  'assignmentId',
  'assignment_id',
  'classId',
  'class_id',
  'studentId',
  'student_id',
  'createdBy',
  'created_by',
];

/** Whether this session writes the collection through a writeOwn grant only. */
export function isOwnOnlyWriter(perms, role) {
  return Boolean(perms.writeOwn && perms.writeOwn.includes(role) && !perms.write.includes(role));
}

/** Keep only the fields a student is allowed to set on their own record. */
export function restrictStudentFields(perms, role, collection, body) {
  if (!isOwnOnlyWriter(perms, role) || !STUDENT_EDITABLE_FIELDS[collection]) {
    return body;
  }
  const allowed = new Set(STUDENT_EDITABLE_FIELDS[collection]);
  const filtered = {};
  for (const [key, value] of Object.entries(body)) {
    if (allowed.has(key)) {
      filtered[key] = value;
    }
  }
  return filtered;
}

/** Publication status is a two-value field; anything else is a client bug. */
export function invalidPublicationStatus(collection, body) {
  if (!['curriculum_modules', 'assignments'].includes(collection)) {
    return false;
  }
  return body.publicationStatus !== undefined && !['draft', 'published'].includes(body.publicationStatus);
}

/** A grade is a percentage; reject anything that is not a finite 0-100 number. */
export function invalidGrade(collection, role, body) {
  if (!['submissions', 'exam_results'].includes(collection) || !['teacher', 'admin'].includes(role)) {
    return false;
  }
  return ['initialScore', 'score'].some((field) => {
    if (!Object.prototype.hasOwnProperty.call(body, field)) {
      return false;
    }
    const grade = body[field];
    return typeof grade !== 'number' || !Number.isFinite(grade) || grade < 0 || grade > 100;
  });
}

/** Drop the scope keys a non-admin edit is not allowed to change. */
export function withoutScopeKeys(body) {
  const copy = { ...body };
  for (const key of SCOPE_KEYS) {
    delete copy[key];
  }
  return copy;
}
