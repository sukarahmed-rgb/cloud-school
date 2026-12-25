// @ts-check
// Click handlers that load their module only when the control is used.
export function onLazyClick(selector, loader, run) {
  document.querySelector(selector)?.addEventListener('click', async () => {
    const m = await loader();
    run(m);
  });
}

/** The module for one of the lazily loaded panels. */
export function loader(path) {
  return () => import(path);
}
