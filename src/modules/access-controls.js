// @ts-check
// The administrator and guardian panels inside the school view.
import { getCurrentUserSession } from './app-state.js';
import { api } from './access-api.js';
import { field, select, action } from './access-form.js';
import { addAdminActions } from './access-admin.js';

/** The empty section the panels are built into. */
function buildContainer() {
  const container = document.createElement('section');
  container.id = 'school-access-controls';
  container.className = 'card p-6 my-4';
  const heading = document.createElement('h2');
  heading.textContent = 'إدارة الفصول والصلاحيات';
  container.append(heading);
  return container;
}

export function renderTeacherStatus(session, status, container) {
    if (session.role === 'teacher') {
      const text = document.createElement('p');
      text.setAttribute('role', 'status');
      text.textContent = status.teacherApproved
        ? 'الحساب معتمد. المحتوى والطلاب متاحون في فصولك فقط.'
        : 'حسابك بانتظار موافقة الإدارة. لا توجد صلاحية لبيانات الطلاب حتى الاعتماد وتعيين فصل.';
      container.append(text);
    }
}

export async function addClassFields(session, status) {
  const classes = session.role === 'admin' ? (await api('directory')).classes : status.classes;
  for (const id of ['teacher-book-title', 'teacher-quiz-title']) {
    const form = document.getElementById(id)?.closest('form');
    if (!form) {
      continue;
    }
    form.querySelector('[data-class-field]')?.remove();
    const group = document.createElement('div');
    group.dataset.classField = 'true';
    select(
      group,
      'الفصل',
      'classId',
      classes.map((c) => [c.id, c.name]),
    );
    form.prepend(group);
  }
}

export function addParentActions(container) {
  action(
    container,
    'قبول دعوة ربط الطالب',
    (form) => field(form, 'رمز الدعوة من إدارة المدرسة', 'token'),
    (data) => api('accept-guardian', data),
  );
}

export function addRefreshButton(container) {
    const refresh = document.createElement('button');
    refresh.type = 'button';
    refresh.textContent = 'تحديث قائمة الفصول والحسابات';
    refresh.className = 'p-3 rounded';
    refresh.addEventListener('click', () => refreshAccessControls());
    container.append(refresh);
}

export function showAccessError(container, error) {
  const text = document.createElement('p');
  text.setAttribute('role', 'alert');
  text.textContent = error.message;
  container.append(text);
}

/** Draw the panels this role is allowed to use. */
async function renderRoleControls(session, status, container) {
  if (['teacher', 'admin'].includes(session.role)) {
    await addClassFields(session, status);
  }
  if (session.role === 'parent') {
    addParentActions(container);
    return;
  }
  if (session.role !== 'admin') {
    return;
  }
  const directory = await api('directory');
  if (getCurrentUserSession() !== session) {
    container.remove();
    return;
  }
  addAdminActions(container, directory);
  addRefreshButton(container);
}

export async function refreshAccessControls() {
  const session = getCurrentUserSession();
  document.getElementById('school-access-controls')?.remove();
  if (!session?.serverAuth) {
    return;
  }
  const container = buildContainer();
  const view = document.getElementById(`view-${session.role}`);
  if (!view) {
    return;
  }
  view.append(container);
  try {
    const status = await api('status');
    if (getCurrentUserSession() !== session) {
      container.remove();
      return;
    }
    if (session.role === 'teacher') {
      renderTeacherStatus(session, status, container);
    }
    await renderRoleControls(session, status, container);
  } catch (error) {
    showAccessError(container, error);
  }
}
