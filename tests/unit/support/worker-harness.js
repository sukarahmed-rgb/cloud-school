// Shared harness for the worker route tests: requests, env and D1/KV mocks.
let idCounter = 0;

/** Fresh token numbering for each test. */
export function resetIds() {
  idCounter = 0;
}

export function mockFetch(impl) {
  globalThis.fetch = jest.fn(impl);
}

export function makeRequest(url, opts = {}) {
  return new Request(`http://localhost${url}`, {
    headers: {
      'Content-Type': 'application/json',
      Origin: 'http://localhost:8080',
      Cookie: '',
      ...opts.headers,
    },
    ...opts,
  });
}

export function makeSessionCookie(token) {
  return `cloud_school_sid=${token}`;
}

export function makeToken() {
  idCounter++;
  return `sess-${String(idCounter).padStart(12, '0')}`;
}

export function createEnv(overrides = {}) {
  const defaultEnv = {
    DB: createMockDb(),
    SESSIONS: createMockKv(),
    DATA: createMockKv(),
    CONFIG: createMockKv(),
    GEMINI_API_KEY: '',
    FIREBASE_API_KEY: 'test-fb-key',
    ADMIN_INVITE_CODE: '',
    CORS_ORIGIN: 'http://localhost:8080',
  };
  return { ...defaultEnv, ...overrides };
}

export function createMockDb() {
  let lastSql = '';
  let lastBindings = [];
  const mock = {
    prepare: jest.fn((sql) => {
      if (sql.startsWith('SELECT token_hash FROM revoked_sessions')) {
        return { bind: () => ({ first: async () => null }) };
      }
      if (sql === 'SELECT session_version,suspended FROM account_security WHERE user_id=?') {
        return { bind: () => ({ first: async () => ({ session_version: 0, suspended: 0 }) }) };
      }
      if (sql === 'SELECT role FROM users WHERE id=?') {
        return { bind: () => ({ first: async () => ({ role: mock._securityRole }) }) };
      }
      lastSql = sql;
      lastBindings = [];
      return mock;
    }),
    bind: jest.fn((...args) => {
      lastBindings = args;
      return mock;
    }),
    first: jest.fn().mockResolvedValue(null),
    run: jest.fn().mockResolvedValue({ success: true }),
    all: jest.fn().mockResolvedValue({ results: [] }),
    _getLastSql: () => lastSql,
    _getLastBindings: () => lastBindings,
  };
  return mock;
}

export function createMockKv() {
  const store = new Map();
  return {
    _store: store,
    get: jest.fn(async (key) => store.get(key) ?? null),
    put: jest.fn(async (key, value, opts) => {
      store.set(key, value);
    }),
    delete: jest.fn(async (key) => {
      store.delete(key);
    }),
  };
}

export async function respondJson(resp) {
  return { status: resp.status, body: await resp.json(), headers: resp.headers };
}

export function startServer(session) {
  const token = makeToken();
  if (session) {
    const env = createEnv();
    env.SESSIONS._store.set(`sess:${token}`, JSON.stringify(session));
    env.DB._securityRole = session.role;
    return { env, token };
  }
  return { env: createEnv(), token };
}
