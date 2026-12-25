// /api/auth/firebase-register — create the API account behind a new Firebase user.

import { readJsonObject } from './http.js';
import { generateId } from './ids.js';
import { checkAuthRateLimit, sanitizeString } from './limits.js';
import { constantTimeCompare, markEmailVerified, signInUser } from './session.js';
import { verifyFirebaseToken } from './firebase.js';
import { resolveRole } from './permissions.js';

const ROLES = ['student', 'teacher', 'parent', 'admin'];

/** Age is required for students and must be plausible. */
function invalidAge(role, age) {
  return role === 'student' && (!Number.isInteger(age) || age < 12 || age > 100);
}

/** Admin registration is closed unless the invite code matches. */
async function adminInviteApproved(role, adminInviteCode, env) {
  if (role !== 'admin') {
    return false;
  }
  return constantTimeCompare(adminInviteCode, env.ADMIN_INVITE_CODE || '');
}

/** The age band the school groups accounts by. */
function ageGroupFor(role, age) {
  if (role !== 'student') {
    return 'adult';
  }
  return age < 18 ? '12-17' : '18+';
}

async function insertUser(env, fields) {
  const now = new Date().toISOString();
  const newId = generateId();
  const data = JSON.stringify({
    name: fields.name,
    email: fields.email,
    firebaseUid: fields.firebaseUid,
    role: fields.role,
    ageGroup: fields.ageGroup,
    parentContact: fields.parentContact,
  });
  await env.DB.prepare(
    `INSERT INTO users (id, data, firebase_uid, email, name, role, age_group, parent_contact, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      newId,
      data,
      fields.firebaseUid,
      fields.email,
      fields.name,
      fields.role,
      fields.ageGroup,
      fields.parentContact,
      now,
      now,
    )
    .run();
  return env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(newId).first();
}

/** Every check that can refuse a registration before anything is written. */
async function validate(env, body, respond) {
  const { idToken, name, role, age, parentContact, adminInviteCode } = body;
  if (!ROLES.includes(role)) {
    return { response: respond({ error: 'Valid account role required' }, 400) };
  }
  if (!idToken || typeof idToken !== 'string') {
    return { response: respond({ error: 'Firebase ID token is required' }, 400) };
  }
  const fbUser = await verifyFirebaseToken(idToken, env.FIREBASE_API_KEY || '');
  const email = (fbUser.email || '').toLowerCase();
  const displayName = sanitizeString(name || fbUser.displayName || email.split('@')[0] || 'User');
  if (invalidAge(role, age)) {
    return { response: respond({ error: 'Student age must be between 12 and 100' }, 400) };
  }
  const approved = await adminInviteApproved(role, adminInviteCode, env);
  if (role === 'admin' && !approved) {
    return { response: respond({ error: 'Administrator invitation required' }, 403) };
  }
  return {
    registration: {
      fbUser,
      email,
      displayName,
      userRole: resolveRole(role, approved),
      ageGroup: ageGroupFor(role, age),
      parentContact: sanitizeString(parentContact || ''),
    },
  };
}

/** Refuse a duplicate email, then write the account and sign it in. */
async function createAccount(env, reg, respond) {
  const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?')
    .bind(reg.email)
    .first();
  if (existing) {
    return respond({ error: 'Email already registered' }, 409);
  }
  const user = await insertUser(env, {
    name: reg.displayName,
    email: reg.email,
    firebaseUid: reg.fbUser.localId,
    role: reg.userRole,
    ageGroup: reg.ageGroup,
    parentContact: reg.parentContact,
  });
  if (!user) {
    return respond({ error: 'Registration failed' }, 500);
  }
  await markEmailVerified(env, user, reg.fbUser);
  return (await signInUser(env, user, respond, 201)).response;
}

export async function firebaseRegisterRoute(request, env, respond) {
  if (new URL(request.url).pathname !== '/api/auth/firebase-register' || request.method !== 'POST') {
    return null;
  }
  try {
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (!(await checkAuthRateLimit(env, `reg:${ip}`, 5, 3600))) {
      return respond({ error: 'Registration rate limit exceeded. Try again later.' }, 429);
    }
    const parsed = await readJsonObject(request, respond);
    if (parsed.response) {
      return parsed.response;
    }
    const checked = await validate(env, parsed.body, respond);
    if (checked.response) {
      return checked.response;
    }
    return createAccount(env, checked.registration, respond);
  } catch (err) {
    return respond({ error: 'Firebase registration failed' }, 401);
  }
}
