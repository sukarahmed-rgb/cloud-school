// Public surface of the auth flow. The steps live in the sibling modules:
// the age policy, the login form, the registration form and the app shell.

export { configureAuth } from './auth-context.js';
export { checkAgeLimitations } from './auth-age.js';
export { handleLoginSubmit } from './auth-login.js';
export { handleRegistrationSubmit } from './auth-register.js';
export { enterApp, logout } from './auth-session.js';
