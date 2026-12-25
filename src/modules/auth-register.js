// The registration form: validation, the Firebase account, then the API record.

import { ctx, warn, clearWarning, authErrorMessage } from './auth-context.js';
import { enterApp } from './auth-session.js';
import { MINIMUM_AGE } from './auth-age.js';

function value(id) {
  return /** @type {HTMLInputElement} */ (document.getElementById(id)).value.trim();
}

function readRegistrationInput() {
  return {
    name: value('reg-name'),
    contact: value('reg-contact'),
    role: /** @type {HTMLSelectElement} */ (document.getElementById('reg-role')).value,
    age: parseInt(value('reg-age'), 10),
    plainPassword: /** @type {HTMLInputElement} */ (document.getElementById('reg-password-new'))
      .value,
  };
}

/** The guardian contact a student must give, or the message that stops the form. */
function guardianContact(role, age) {
  if (role !== 'student') {
    return { parentContact: '' };
  }
  if (age < MINIMUM_AGE) {
    return { error: 'registerAgeRestriction' };
  }
  const parentContact = value('reg-parent-contact');
  if (!parentContact) {
    return { error: 'registerParentRequired', focusId: 'reg-parent-contact' };
  }
  return { parentContact };
}

/** Create the Firebase account and send the verification mail. */
async function createFirebaseAccount(name, contact, plainPassword) {
  const cred = await firebase.auth().createUserWithEmailAndPassword(contact, plainPassword);
  await cred.user.updateProfile({ displayName: name });
  if (typeof cred.user.sendEmailVerification === 'function') {
    await cred.user.sendEmailVerification();
  }
  return cred;
}

/** Register on the API; a failure here is fatal to the registration. */
async function registerOnServer(cred, input, parentContact) {
  const idToken = await cred.user.getIdToken();
  const invite =
    /** @type {HTMLInputElement|null} */ (document.getElementById('reg-admin-invite'))?.value || '';
  const user = await ctx.serverRegisterFirebase(
    idToken,
    input.name,
    input.role,
    input.age,
    parentContact,
    invite,
  );
  return {
    name: user.name || input.name,
    contact: user.email || input.contact,
    role: user.role || input.role,
    serverId: user.id || cred.user.uid,
    serverAuth: true,
  };
}

async function completeRegistration(input, parentContact) {
  if (typeof firebase === 'undefined' || !firebase.auth) {
    warn(ctx.__('errorNetwork'));
    return;
  }
  const cred = await createFirebaseAccount(input.name, input.contact, input.plainPassword);
  if (ctx.serverAvailable) {
    try {
      enterApp(await registerOnServer(cred, input, parentContact));
      return;
    } catch (err) {
      console.warn('Proxy registration after Firebase failed:', err.message);
      throw err;
    }
  }
  enterApp({
    name: input.name,
    contact: input.contact,
    role: 'student',
    age: input.age,
    parentContact: parentContact,
    userId: cred.user.uid,
    serverAuth: false,
  });
}

export async function handleRegistrationSubmit(e) {
  if (!ctx) {
    return;
  }
  e.preventDefault();
  const input = readRegistrationInput();
  clearWarning();
  const guardian = guardianContact(input.role, input.age);
  if (guardian.error) {
    warn(ctx.__(guardian.error), guardian.focusId);
    return;
  }
  try {
    await completeRegistration(input, guardian.parentContact);
  } catch (err) {
    console.error('Registration error:', err);
    warn(authErrorMessage(err));
  }
}
