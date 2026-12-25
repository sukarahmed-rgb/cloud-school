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
import { canRead, canWrite, canCreate } from '../../worker/permissions.js';
import {
  OWNER,
  cases,
  createEnv,
  makeSession,
  callWorker,
} from './support/worker-drift-harness.js';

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
      .filter((name) =>
        /COLLECTION_PERMISSIONS\s*=/.test(fs.readFileSync(path.join(dir, name), 'utf8')),
      );
    expect(offenders).toEqual([]);
  });
});
