// The fake IndexedDB the offline-sync tests run against.
let rows = [];

/** The rows the fake database currently holds. */
export function mockDbStore() {
  return rows;
}

/** One IndexedDB request that settles on the next tick. */
function makeRequest(result, shouldFail = false) {
  const req = { onsuccess: null, onerror: null, onupgradeneeded: null };
  Object.defineProperty(req, 'target', { get: () => req });
  req.result = result;
  setTimeout(() => {
    if (shouldFail) {
      req.onerror?.({ target: { error: new Error('mock error') } });
    } else {
      req.onsuccess?.({ target: { result } });
    }
  }, 0);
  return req;
}

/** The object store, backed by the rows array. */
function makeStore() {
  return {
    add: jest.fn((item) => {
      const id = rows.length + 1;
      rows.push({ ...item, id });
      return makeRequest(id);
    }),
    getAll: jest.fn(() => makeRequest([...rows])),
    delete: jest.fn((id) => {
      rows = rows.filter((i) => i.id !== id);
      return makeRequest(true);
    }),
  };
}

/** A database whose one transaction hands out the store. */
function makeDb() {
  const store = makeStore();
  return {
    objectStoreNames: { contains: jest.fn(() => true) },
    createObjectStore: jest.fn(),
    transaction: jest.fn(() => ({ objectStore: jest.fn(() => store) })),
  };
}

export function createMockIndexedDB() {
  rows = [];
  return { open: jest.fn(() => makeRequest(makeDb())) };
}
