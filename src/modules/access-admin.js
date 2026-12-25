// @ts-check
// The administrator actions: classes, teachers, memberships, guardians, records.
import { field, select, action } from './access-form.js';
import { api } from './access-api.js';

export function addClassAction(container) {
    action(
      container,
      'إنشاء فصل',
      (form) => field(form, 'اسم الفصل', 'name'),
      (data) => api('classes', data),
    );
}

export function addTeacherAction(container, choices) {
    action(
      container,
      'اعتماد أو إيقاف مدرس',
      (form) => {
        select(form, 'المدرس', 'userId', choices('teacher'));
        select(form, 'الحالة', 'approved', [
          ['true', 'اعتماد'],
          ['false', 'إيقاف'],
        ]);
      },
      (data) => api('approve-teacher', { ...data, approved: data.approved === 'true' }),
    );
}

export function addMembershipAction(container, directory, users) {
    action(
      container,
      'تعيين أو إزالة عضو فصل',
      (form) => {
        select(
          form,
          'الفصل',
          'classId',
          directory.classes.map((c) => [c.id, c.name]),
        );
        select(
          form,
          'الطالب أو المدرس',
          'userId',
          users
            .filter((u) => ['student', 'teacher'].includes(u.role))
            .map((u) => [u.id, `${u.name || u.email} (${u.role})`]),
        );
        select(form, 'الإجراء', 'remove', [
          ['false', 'إضافة'],
          ['true', 'إزالة'],
        ]);
      },
      (data) => api('memberships', { ...data, remove: data.remove === 'true' }),
    );
}

export function addGuardianActions(container, choices) {
    action(
      container,
      'إنشاء دعوة ولي أمر',
      (form) => {
        select(form, 'الطالب', 'studentId', choices('student'));
        field(form, 'بريد ولي الأمر المسجل', 'parentEmail', 'email');
      },
      (data) => api('invite-guardian', data),
    );
    action(
      container,
      'إلغاء ربط ولي أمر',
      (form) => {
        select(form, 'الطالب', 'studentId', choices('student'));
        select(form, 'ولي الأمر', 'parentId', choices('parent'));
      },
      (data) => api('revoke-guardian', data),
    );
}

export function addRecordAction(container, directory) {
    action(
      container,
      'تعيين محتوى قديم لفصل',
      (form) => {
        select(form, 'نوع السجل', 'collection', [
          ['curriculum_modules', 'درس'],
          ['assignments', 'واجب'],
          ['students', 'سجل طالب'],
          ['notifications', 'إشعار'],
        ]);
        field(form, 'معرف السجل، من بيانات الإدارة', 'recordId');
        select(
          form,
          'الفصل',
          'classId',
          directory.classes.map((c) => [c.id, c.name]),
        );
      },
      (data) => api('assign-record', data),
    );
}

export function addAdminActions(container, directory) {
    const users = directory.users;
    const choices = (role) =>
      users.filter((u) => u.role === role).map((u) => [u.id, `${u.name || u.email} (${u.email})`]);
  addClassAction(container);
  addTeacherAction(container, choices);
  addMembershipAction(container, directory, users);
  addGuardianActions(container, choices);
  addRecordAction(container, directory);
}
