// Session state for the whole client: who is signed in, and the token that
// proves it. Replaces Firebase Auth's onAuthStateChanged.
//
// The shape deliberately mirrors what the components already used — a value
// that starts unresolved and settles — because the bug being fixed here is
// that the old code did *not* wait for it. ProtectedRoute read
// auth.currentUser synchronously, and Firebase restores a session
// asynchronously, so on any page refresh the check ran against null and
// bounced a signed-in user to /login (D12).
//
// The token is kept in localStorage. That is readable by any script on the
// page, so it is only as safe as the app is free of cross-site scripting; the
// alternative, an httpOnly cookie, needs CSRF handling that a local demo does
// not otherwise require. The README states this rather than leaving it implied.
import { useEffect, useState } from "react";

const TOKEN_KEY = "devdeakin.token";

let currentUser = null;
let resolved = false;
const listeners = new Set();

function notify() {
  for (const listener of listeners) listener();
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    // Safari in private mode throws rather than returning null.
    return null;
  }
}

function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Without storage the session simply does not survive a reload.
  }
}

export function setSession(token, user) {
  setToken(token);
  currentUser = user;
  resolved = true;
  notify();
}

export function clearSession() {
  setToken(null);
  currentUser = null;
  resolved = true;
  notify();
}

export function getCurrentUser() {
  return currentUser;
}

// Restores the session once per page load. Imported for its effect by
// useCurrentUser, so no component has to remember to call it.
let restoring = null;

function restore() {
  if (restoring) return restoring;

  const token = getToken();
  if (!token) {
    // notify() matters here as much as in the network path below. Without it a
    // visitor with no token resolves to "anonymous" but nothing re-renders, so
    // every guarded page sits on its loading state for ever.
    resolved = true;
    notify();
    restoring = Promise.resolve();
    return restoring;
  }

  // Imported lazily: api.js imports this module for getToken, and a static
  // import in both directions is a cycle.
  restoring = import("./api.js")
    .then(({ api }) => api.me())
    .then(({ user }) => {
      currentUser = user;
    })
    .catch(() => {
      // An expired or tampered token is simply not a session.
      setToken(null);
      currentUser = null;
    })
    .finally(() => {
      resolved = true;
      notify();
    });

  return restoring;
}

/**
 * The hook every component uses to ask who is signed in.
 *
 * Returns { user, loading }. While loading is true nothing is known yet, and a
 * caller must not conclude the visitor is anonymous — that conclusion is
 * exactly defect D12.
 */
export function useCurrentUser() {
  const [, forceRender] = useState(0);

  useEffect(() => {
    const listener = () => forceRender((n) => n + 1);
    listeners.add(listener);
    restore();
    return () => listeners.delete(listener);
  }, []);

  return { user: currentUser, loading: !resolved };
}

// Convenience wrappers so components never touch the token directly.
export async function signIn(email, password) {
  const { api } = await import("./api.js");
  const { token, user } = await api.login(email, password);
  setSession(token, user);
  return user;
}

export function signOut() {
  clearSession();
}

// After an action that changes the stored user — granting premium, say — this
// refreshes what the app believes without a page reload.
export async function refreshCurrentUser() {
  const { api } = await import("./api.js");
  try {
    const { user } = await api.me();
    currentUser = user;
    notify();
    return user;
  } catch {
    clearSession();
    return null;
  }
}
