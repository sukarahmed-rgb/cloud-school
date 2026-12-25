// @ts-check
// The two element helpers the content studio builds with.
export function el(tag, text, parent) {
  const n = document.createElement(tag);
  if (text) {
    n.textContent = text;
  }
  if (parent) {
    parent.append(n);
  }
  return n;
}
export function btn(text, parent, action) {
  const n = el('button', text, parent);
  n.type = 'button';
  n.className = 'p-3 m-2 border-2 rounded font-bold';
  n.onclick = action;
  return n;
}
