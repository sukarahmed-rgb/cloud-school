// @ts-check
// The studio section that lists lessons and assignments, with publish toggles.
import { localData, getAccountStorageKey } from './app-state.js';
import { saveLocalData } from './local-data.js';
import { getProxyBase } from './gemini-client.js';
import { contentPath } from './journey-state.js';
import { el, btn } from './content-dom.js';
import { addDemoButtons } from './content-demo.js';

/** The preview button: shows the record's text under the card. */
function addPreview(card, item) {
  btn('معاينة', card, () => {
    const box = el('div', '', card);
    el('p', item.content || item.question || '', box);
    if (item.options) {
      for (const [key, value] of Object.entries(item.options)) {
        el('p', `${key}: ${value}`, box);
      }
    }
    btn('إغلاق المعاينة', box, () => box.remove());
  });
}

/** Save the new state on the server; a refusal is an error for the teacher. */
async function putPublication(collection, id, publicationStatus) {
  const response = await fetch(
    `${getProxyBase()}/api/data/${collection}/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ publicationStatus }),
    },
  );
  if (!response.ok) {
    throw Error('لم يحفظ تغيير النشر. تحقق من الاتصال وصلاحية الفصل.');
  }
  await response.json();
}

/** Flip one record between draft and published, on the server when signed in. */
async function togglePublication(item, collection, session, owner, status, button) {
  if (getAccountStorageKey() !== owner) {
    return;
  }
  button.disabled = true;
  const publicationStatus = item.publicationStatus === 'draft' ? 'published' : 'draft';
  try {
    if (session.serverAuth) {
      await putPublication(collection, item.id, publicationStatus);
    }
    if (getAccountStorageKey() !== owner) {
      return;
    }
    item.publicationStatus = publicationStatus;
    saveLocalData();
    session.rerender();
  } catch (error) {
    if (getAccountStorageKey() === owner) {
      status.textContent = error.message;
    }
  } finally {
    button.disabled = false;
  }
}

/** One record: its path, id, publication state and the two buttons. */
function renderItemCard(section, item, label, collection, session, owner) {
  const card = el('article', '', section);
  card.className = 'p-3 my-3 border rounded';
  el('h3', `${label}: ${item.title}`, card);
  el('p', contentPath(item), card);
  el('p', `المعرف: ${item.id}`, card);
  const status = el('p', item.publicationStatus === 'draft' ? 'مسودة خاصة' : 'منشور للفصل', card);
  status.setAttribute('role', 'status');
  addPreview(card, item);
  const publish = btn(
    item.publicationStatus === 'draft' ? 'نشر للفصل' : 'إرجاع لمسودة',
    card,
    () => togglePublication(item, collection, session, owner, status, publish),
  );
}

/** Every record, grouped by its curriculum path. */
function renderRecords(section, session, owner) {
  for (const [key, collection, label] of [
    ['books', 'curriculum_modules', 'درس'],
    ['assignments', 'assignments', 'واجب'],
  ]) {
    const ordered = [...localData[key]].sort((a, b) =>
      contentPath(a).localeCompare(contentPath(b), 'ar'),
    );
    let previousPath = null;
    for (const item of ordered) {
      const path = contentPath(item);
      if (path !== previousPath) {
        el('h3', path, section).className = 'text-xl font-bold my-4';
        previousPath = path;
      }
      renderItemCard(section, item, label, collection, session, owner);
    }
  }
}

export function buildStudioSection(session, rerender) {
  const view = document.getElementById(`view-${session.role}`);
  if (!view) {
    return;
  }
  const section = el('section', '', view);
  section.id = 'content-studio';
  section.className = 'card p-6 my-4 border-2 rounded';
  el('h2', 'تنظيم الدروس والواجبات', section).className = 'text-2xl font-bold';
  el(
    'p',
    'المسودة لا تظهر للطالب أو ولي الأمر. النشر والتعديل على الخادم يحتاجان اتصالا وصلاحية الفصل. معرف الدرس يستخدم لربط الواجب.',
    section,
  );
  const owner = getAccountStorageKey();
  renderRecords(section, { ...session, rerender }, owner);
  addDemoButtons(section, session, rerender);
}
