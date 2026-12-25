/**
 * @jest-environment node
 *
 * Drift guard for the data API's access gates.
 *
 * The expectations here are computed from worker/permissions.js, the same module
 * the routes import. Each row drives the real worker over HTTP, so the test fails
 * if a route starts allowing something the matrix denies, or denies something the
 * matrix allows, for any collection and role.
 *
 * The in-memory D1 double answers the domain queries (teacher approval, class
 * membership, guardian links) so that a 403 can only come from the permission
 * gate under test.
 */
import fs from 'fs';
import path from 'path';
import worker from '../../worker/index.js';
import {
  ALLOWED_COLLECTIONS,
  ALL_ROLES,
  canRead,
  canWrite,
  canCreate,
} from '../../worker/permissions.js';

const OWNER = 'user-1';
const ORIGIN = 'http://localhost:8080';

let activeRole = 'student';

function itemRow() {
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

function firstFor(sql) {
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

function createDb() {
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

function createKv() {
  const store = new Map();
  return {
    _store: store,
    get: async (key) => store.get(key) ?? null,
    put: async (key, value) => store.set(key, value),
    delete: async (key) => store.delete(key),
  };
}

function createEnv(role) {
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

function makeSession(role) {
  return {
    userId: OWNER,
    role,
    email: 'user@example.test',
    name: 'Tester',
    createdAt: Date.now(),
    expiresAt: Date.now() + 60000,
  };
}

async function callWorker(env, session, method, pathname, body) {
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

const cases = [];
for (const collection of ALLOWED_COLLECTIONS) {
  for (const role of ALL_ROLES) {
    cases.push([collection, role]);
  }
}

describe('data API gates match the permission matrix', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    globalThis.fetch = jest.fn(async () => new Response('{}', { status: 200 }));
  });

  test.each(cases)('%s as %s', async (collection, role) => {
    const session = makeSession(role);
    const env = createEnv(role);
    const body = { classId: 'class-1', assignmentId: 'assignment-1' };

    const listStatus = await callWorker(env, session, 'GET', `/api/data/${collection}`);
    expect({ action: 'list', status: listStatus }).toEqual({
      action: 'list',
      status: canRead(session, collection) ? 200 : 403,
    });

    const createStatus = await callWorker(env, session, 'POST', `/api/data/${collection}`, body);
    expect({ action: 'create', status: createStatus }).toEqual({
      action: 'create',
      status: canCreate(session, collection) ? 201 : 403,
    });

    const updateStatus = await callWorker(
      env,
      session,
      'PUT',
      `/api/data/${collection}/item-1`,
      body,
    );
    const ownsRow = { created_by: OWNER };
    expect({ action: 'update', status: updateStatus }).toEqual({
      action: 'update',
      status: canWrite(session, collection, ownsRow) ? 200 : 403,
    });
  });
});

describe('no duplicated permission source', () => {
  test('no unit test file declares its own permission matrix', () => {
    const dir = path.join(process.cwd(), 'tests', 'unit');
    const offenders = fs
      .readdirSync(dir)
      .filter((name) => name.endsWith('.js'))
      .filter((name) => /COLLECTION_PERMISSIONS\s*=/.test(fs.readFileSync(path.join(dir, name), 'utf8')));
    expect(offenders).toEqual([]);
  });
});
