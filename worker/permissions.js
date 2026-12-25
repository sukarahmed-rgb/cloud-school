// Collection-level permission policy for the data API.
// This module is the single source of truth for who may read and write each
// collection. worker/index.js enforces it and the unit tests import it, so a
// permission change cannot drift away from what the tests assert.

export const SELF_SERVICE_ROLES = ['student', 'teacher', 'parent'];
export const ALL_ROLES = ['student', 'teacher', 'admin', 'parent'];

export const ALLOWED_COLLECTIONS = new Set([
  'curriculum_modules',
  'assignments',
  'submissions',
  'students',
  'notifications',
  'exam_results',
]);

export const COLLECTION_PERMISSIONS = {
  curriculum_modules: {
    read: ['student', 'teacher', 'admin', 'parent'],
    write: ['teacher', 'admin'],
  },
  assignments: { read: ['student', 'teacher', 'admin', 'parent'], write: ['teacher', 'admin'] },
  submissions: {
    read: ['teacher', 'admin', 'parent'],
    readOwn: ['student'],
    writeOwn: ['student'],
    write: ['teacher', 'admin'],
  },
  students: { read: ['teacher', 'admin'], write: ['teacher', 'admin'] },
  notifications: { read: ['student', 'teacher', 'admin', 'parent'], write: ['admin'] },
  exam_results: {
    read: ['teacher', 'admin', 'parent'],
    readOwn: ['student'],
    writeOwn: ['student'],
    write: ['teacher', 'admin'],
  },
};

/**
 * The permission record for one collection, or null when the collection is not
 * part of the data API.
 * @param {string} collection
 */
export function collectionPermissions(collection) {
  return COLLECTION_PERMISSIONS[collection] || null;
}

function grants(list, role) {
  return Array.isArray(list) && list.includes(role);
}

/**
 * Whether this session may read the collection (any row, or only its own).
 * @param {{userId: string, role: string}} session
 * @param {string} collection
 */
export function canRead(session, collection) {
  const perms = collectionPermissions(collection);
  if (!perms || !session) {
    return false;
  }
  return grants(perms.read, session.role) || grants(perms.readOwn, session.role);
}

/**
 * Whether this session may write one row. A writeOwn grant only covers rows the
 * session created, so `item` is required for that path.
 * @param {{userId: string, role: string}} session
 * @param {string} collection
 * @param {{created_by?: string}|null} item
 */
export function canWrite(session, collection, item) {
  const perms = collectionPermissions(collection);
  if (!perms || !session) {
    return false;
  }
  if (grants(perms.write, session.role)) {
    return true;
  }
  if (!grants(perms.writeOwn, session.role) || !item) {
    return false;
  }
  return item.created_by === session.userId;
}

/**
 * Whether this session may create a new row in the collection.
 * @param {{userId: string, role: string}} session
 * @param {string} collection
 */
export function canCreate(session, collection) {
  const perms = collectionPermissions(collection);
  if (!perms || !session) {
    return false;
  }
  return grants(perms.write, session.role) || grants(perms.writeOwn, session.role);
}

/**
 * The role a registration may keep. Admin is granted only after the invite code
 * matched; every other unknown role falls back to student.
 * @param {string} role
 * @param {boolean} adminInviteApproved
 */
export function resolveRole(role, adminInviteApproved) {
  if (role === 'admin') {
    return adminInviteApproved ? 'admin' : 'student';
  }
  return SELF_SERVICE_ROLES.includes(role) ? role : 'student';
}
