/**
 * Unit tests for the worker's pure request helpers.
 * The helpers are imported from the worker itself, never copied, so a change in
 * the worker shows up here instead of passing against a stale duplicate.
 */
import { sanitizeString, stripMetaFields } from '../../worker/limits.js';
import { parseCookies, setCookie, clearCookie } from '../../worker/http.js';
import { generateId } from '../../worker/ids.js';

describe('sanitizeString', () => {
  test('removes HTML special chars', () => {
    expect(sanitizeString('<script>alert(1)</script>')).toBe('scriptalert(1)/script');
  });

  test('trims whitespace', () => {
    expect(sanitizeString('  hello  ')).toBe('hello');
  });

  test('truncates long strings', () => {
    expect(sanitizeString('x'.repeat(20000)).length).toBe(10000);
  });

  test('returns empty for non-string', () => {
    expect(sanitizeString(123)).toBe('');
    expect(sanitizeString(null)).toBe('');
  });

  test('preserves safe characters', () => {
    expect(sanitizeString('Hello, world! 123')).toBe('Hello, world! 123');
  });
});

describe('stripMetaFields', () => {
  test('removes underscore-prefixed keys', () => {
    const result = stripMetaFields({
      name: 'test',
      _secret: 'hidden',
      _createdBy: 'admin',
      data: 'value',
    });
    expect(result).toEqual({ name: 'test', data: 'value' });
  });

  test('removes id field', () => {
    expect(stripMetaFields({ id: 'abc123', name: 'test' })).toEqual({ name: 'test' });
  });

  test('truncates long string values', () => {
    expect(stripMetaFields({ name: 'x'.repeat(20000) }).name.length).toBe(10000);
  });

  test('preserves non-string types', () => {
    const result = stripMetaFields({ count: 42, active: true, tags: ['a', 'b'] });
    expect(result).toEqual({ count: 42, active: true, tags: ['a', 'b'] });
  });
});

describe('parseCookies', () => {
  test('parses single cookie', () => {
    expect(parseCookies('foo=bar')).toEqual({ foo: 'bar' });
  });

  test('parses multiple cookies', () => {
    expect(parseCookies('a=1; b=2')).toEqual({ a: '1', b: '2' });
  });

  test('handles URL-encoded values', () => {
    expect(parseCookies('name=hello%20world')).toEqual({ name: 'hello world' });
  });

  test('returns empty object for empty header', () => {
    expect(parseCookies('')).toEqual({});
    expect(parseCookies(null)).toEqual({});
  });
});

describe('session cookies', () => {
  test('setCookie carries the hardening flags', () => {
    const cookie = setCookie('sid', 'abc', { httpOnly: true, secure: true, sameSite: 'None' });
    expect(cookie).toContain('sid=abc');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    expect(cookie).toContain('SameSite=None');
  });

  test('clearCookie expires the cookie', () => {
    const cookie = clearCookie('sid');
    expect(cookie).toContain('sid=');
    expect(cookie).toContain('Max-Age=0');
  });
});

describe('generateId', () => {
  test('generates UUID format', () => {
    expect(generateId()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  });

  test('generates unique IDs', () => {
    const ids = new Set(Array.from({ length: 50 }, () => generateId()));
    expect(ids.size).toBe(50);
  });
});
