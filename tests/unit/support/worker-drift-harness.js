// The D1/KV double and request helper for the data-API drift guard.
import worker from '../../../worker/index.js';
import { ALLOWED_COLLECTIONS, ALL_ROLES } from '../../../worker/permissions.js';

export const OWNER = 'user-1';
export const ORIGIN = 'http://localhost:8080';

let activeRole = 'student';

export function itemRow() {
  return {
    id: 'item-1',
    data: '{}',
    title: 'T',
    class_id: 'class-1',
    created_by: OWNER,
    student_id: OWNER,
    status: 'draft',
  };
}

export function firstFor(sql) {
  if (sql.startsWith('SELECT token_hash FROM revoked_sessions')) {
    return null;
  }
  if (sql.startsWith('SELECT session_version,suspended')) {
    return { session_version: 0, suspended: 0 };
  }
  if (sql === 'SELECT role FROM users WHERE id=?') {
    return { role: activeRole };
  }
  if (sql.startsWith('SELECT COUNT(*)')) {
    return { total: 0 };
  }
  if (sql.startsWith('SELECT * FROM assignments WHERE id=?')) {
    return { ...itemRow(), id: 'assignment-1' };
  }
  if (sql.startsWith('SELECT * FROM ') && sql.includes('WHERE id = ?')) {
    return itemRow();
  }
  if (sql.startsWith('SELECT')) {
    return { user_id: OWNER, student_id: OWNER, id: 'row-1' };
  }
  return null;
}

export function createDb() {
  return {
    prepare(sql) {
      const statement = {
        args: [],
        bind(...args) {
          statement.args = args;
          return statement;
        },
        first: async () => firstFor(sql),
        all: async () => ({ results: [] }),
        run: async () => ({ success: true }),
      };
      return statement;
    },
  };
}

export function createKv() {
  const store = new Map();
  return {
    _store: store,
    get: async (key) => store.get(key) ?? null,
    put: async (key, value) => store.set(key, value),
    delete: async (key) => store.delete(key),
  };
}

export function createEnv(role) {
  activeRole = role;
  return {
    DB: createDb(),
    SESSIONS: createKv(),
    DATA: createKv(),
    CONFIG: createKv(),
    GEMINI_API_KEY: '',
    FIREBASE_API_KEY: 'test-key',
    ADMIN_INVITE_CODE: '',
    CORS_ORIGIN: ORIGIN,
  };
}

export function makeSession(role) {
  return {
    userId: OWNER,
    role,
    email: 'user@example.test',
    name: 'Tester',
    createdAt: Date.now(),
    expiresAt: Date.now() + 60000,
  };
}

export async function callWorker(env, session, method, pathname, body) {
  const token = 'drift-token';
  env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(session));
  const init = {
    method,
    headers: {
      'Content-Type': 'application/json',
      Origin: ORIGIN,
      Cookie: `cloud_school_sid=${token}`,
    },
  };
  if (body) {
    init.body = JSON.stringify(body);
  }
  const request = new Request(`http://localhost${pathname}`, init);
  const response = await worker.fetch(request, env, {
    waitUntil() {},
    passThroughOnException() {},
  });
  return response.status;
}

export const cases = [];
for (const collection of ALLOWED_COLLECTIONS) {
  for (const role of ALL_ROLES) {
    cases.push([collection, role]);
  }
}
