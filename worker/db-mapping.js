// Row <-> item mapping between the JSON `data` column, the typed columns and
// the camelCase shape the frontend expects.

import { MAX_STRING_LENGTH } from './limits.js';

export const TABLE_MAP = {
  curriculum_modules: 'curriculum_modules',
  assignments: 'assignments',
  submissions: 'submissions',
  students: 'students',
  notifications: 'notifications',
  exam_results: 'exam_results',
  users: 'users',
};

// Common typed columns per table (subsets of the body keys to extract)
export const EXTRACT_COLUMNS = {
  curriculum_modules: ['class_id', 'title', 'subject', 'grade_level'],
  assignments: ['class_id', 'title', 'subject', 'grade_level'],
  submissions: ['class_id', 'assignment_id', 'student_id', 'student_name', 'status'],
  students: ['class_id', 'name', 'email', 'parent_email', 'grade_level', 'age_group'],
  notifications: ['class_id', 'title', 'category', 'is_read'],
  exam_results: ['class_id', 'student_id', 'exam_title', 'score', 'total'],
  users: ['firebase_uid', 'email', 'name', 'role', 'age_group', 'parent_contact'],
};

export function collectionToTable(name) {
  return TABLE_MAP[name] || name;
}

export function camelToSnake(str) {
  return str.replace(/([A-Z])/g, '_$1').toLowerCase();
}

export function snakeToCamel(str) {
  return str.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}

/** Convert a DB row (data JSON + typed columns) to a frontend item (camelCase). */
export function rowToItem(row) {
  if (!row) {
    return null;
  }
  let data;
  try {
    data = JSON.parse(row.data || '{}');
  } catch (e) {
    data = {};
  }
  return applyTypedColumns({ ...data, id: row.id }, row);
}

/** Copy the typed columns onto the item, in the shape the client expects. */
function applyTypedColumns(item, row) {
  // Typed columns may carry values the client never sent (created_by, timestamps).
  if (row.created_by) {
    item.created_by = row.created_by;
  }
  if (!item.created_at && row.created_at) {
    item.created_at = row.created_at;
  }
  if (!item.updated_at && row.updated_at) {
    item.updated_at = row.updated_at;
  }
  // Expose snake_case columns as camelCase too, so one shape reaches the client.
  for (const [key, value] of Object.entries(row)) {
    if (key === 'id' || key === 'data') {
      continue;
    }
    const camel = snakeToCamel(key);
    if (
      (item[camel] === undefined || ['student_id', 'class_id', 'created_by'].includes(key)) &&
      value !== null
    ) {
      item[camel] = value;
    }
  }
  return item;
}

export function rowsToItems(rows) {
  return (rows || []).map(rowToItem);
}

/** Extract the known typed columns of a body: { column -> value }. */
export function extractTypedFields(table, body) {
  const extracted = {};
  const cols = EXTRACT_COLUMNS[table] || [];
  for (const col of cols) {
    const camelKey = snakeToCamel(col);
    const val = body[camelKey] !== undefined ? body[camelKey] : body[col];
    if (val !== undefined) {
      extracted[col] = typeof val === 'string' ? val.slice(0, MAX_STRING_LENGTH) : val;
    }
  }
  return extracted;
}
