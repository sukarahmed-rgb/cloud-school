/**
 * Unit tests for the collection permission policy.
 * Everything here is imported from worker/permissions.js, the same module the
 * routes enforce, so these assertions describe real access, not a copy of it.
 */
import {
  ALLOWED_COLLECTIONS,
  COLLECTION_PERMISSIONS,
  ALL_ROLES,
  canRead,
  canWrite,
  canCreate,
  resolveRole,
  collectionPermissions,
} from '../../worker/permissions.js';

const session = (role, userId = 'user-1') => ({ userId, role });

describe('permission matrix shape', () => {
  test('every allowed collection has a permission record', () => {
    for (const collection of ALLOWED_COLLECTIONS) {
      expect(collectionPermissions(collection)).not.toBeNull();
    }
  });

  test('every listed role is a known role', () => {
    for (const perms of Object.values(COLLECTION_PERMISSIONS)) {
      for (const list of [perms.read, perms.readOwn, perms.write, perms.writeOwn]) {
        for (const role of list || []) {
          expect(ALL_ROLES).toContain(role);
        }
      }
    }
  });

  test('unknown collections are refused', () => {
    expect(collectionPermissions('secrets')).toBeNull();
    expect(canRead(session('admin'), 'secrets')).toBe(false);
    expect(canWrite(session('admin'), 'secrets', { created_by: 'user-1' })).toBe(false);
    expect(canCreate(session('admin'), 'secrets')).toBe(false);
  });
});

describe('curriculum_modules', () => {
  test('students read but do not write', () => {
    expect(canRead(session('student'), 'curriculum_modules')).toBe(true);
    expect(canCreate(session('student'), 'curriculum_modules')).toBe(false);
  });

  test('teachers read and write', () => {
    expect(canRead(session('teacher'), 'curriculum_modules')).toBe(true);
    expect(canCreate(session('teacher'), 'curriculum_modules')).toBe(true);
  });
});

describe('submissions', () => {
  test('teachers read everything', () => {
    expect(canRead(session('teacher'), 'submissions')).toBe(true);
    expect(canWrite(session('teacher'), 'submissions', { created_by: 'other' })).toBe(true);
  });

  test('students own their submissions', () => {
    expect(canRead(session('student'), 'submissions')).toBe(true);
    expect(canCreate(session('student'), 'submissions')).toBe(true);
    expect(canWrite(session('student'), 'submissions', { created_by: 'user-1' })).toBe(true);
    expect(canWrite(session('student'), 'submissions', { created_by: 'user-2' })).toBe(false);
  });

  test('parents read but never write', () => {
    expect(canRead(session('parent'), 'submissions')).toBe(true);
    expect(canWrite(session('parent'), 'submissions', { created_by: 'user-1' })).toBe(false);
  });
});

describe('students and notifications', () => {
  test('student records are staff-only', () => {
    expect(canRead(session('student'), 'students')).toBe(false);
    expect(canRead(session('teacher'), 'students')).toBe(true);
    expect(canWrite(session('student'), 'students', { created_by: 'user-1' })).toBe(false);
  });

  test('only admins write notifications', () => {
    expect(canRead(session('parent'), 'notifications')).toBe(true);
    expect(canCreate(session('student'), 'notifications')).toBe(false);
    expect(canCreate(session('teacher'), 'notifications')).toBe(false);
    expect(canCreate(session('admin'), 'notifications')).toBe(true);
  });
});

describe('resolveRole', () => {
  test('admin needs the invite code', () => {
    expect(resolveRole('admin', true)).toBe('admin');
    expect(resolveRole('admin', false)).toBe('student');
  });

  test('self-service roles are kept', () => {
    expect(resolveRole('teacher', false)).toBe('teacher');
    expect(resolveRole('student', false)).toBe('student');
  });

  test('unknown roles fall back to student', () => {
    expect(resolveRole('root', false)).toBe('student');
    expect(resolveRole('', false)).toBe('student');
  });
});
