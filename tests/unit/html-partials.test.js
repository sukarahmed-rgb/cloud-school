import fs from 'fs';

const VIEWS = 'src/views';
const parts = fs
  .readdirSync(VIEWS)
  .filter((name) => name.endsWith('.html'))
  .sort();

const build = () => parts.map((name) => fs.readFileSync(`${VIEWS}/${name}`, 'utf8')).join('');
const lineCount = (name) => fs.readFileSync(`${VIEWS}/${name}`, 'utf8').split('\n').length - 1;

describe('index.html is generated from the src/views partials', () => {
  test('the committed index.html matches the partials exactly', () => {
    expect(fs.readFileSync('index.html', 'utf8')).toBe(build());
  });

  test('the partials are in document order and cover the page once', () => {
    expect(parts[0]).toBe('00-head.html');
    expect(parts[parts.length - 1]).toBe('13-close.html');
    const html = build();
    expect(html.match(/<!DOCTYPE html>/g)).toHaveLength(1);
    expect(html.match(/<html /g)).toHaveLength(1);
    expect(html.match(/<\/html>/g)).toHaveLength(1);
    expect(html.match(/<main id="main-content"/g)).toHaveLength(1);
  });

  test('every partial stays within the 150-line template cap', () => {
    const over = parts.filter((name) => lineCount(name) > 150);
    expect(over).toEqual([]);
  });

  test('the stylesheet links point at files that exist', () => {
    const html = build();
    const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
    expect(links.length).toBeGreaterThanOrEqual(10);
    for (const href of links) {
      const local = href.startsWith('/') ? href.slice(1) : href;
      const candidates = [`public/${local}`, local];
      expect({ href, found: candidates.some((path) => fs.existsSync(path)) }).toEqual({
        href,
        found: true,
      });
    }
  });
});
