// @ts-check
// The two element helpers the learning journey builds with.

export function node(tag, text, parent) {
  const el = document.createElement(tag);
  if (text) {
    el.textContent = text;
  }
  if (parent) {
    parent.append(el);
  }
  return el;
}
export function button(text, parent, action) {
  const el = node('button', text, parent);
  el.type = 'button';
  el.className = 'p-3 m-2 border-2 rounded font-bold';
  el.addEventListener('click', action);
  return el;
}
