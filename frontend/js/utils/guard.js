/**
 * LifeAssist AI — Client-Side Route Protection Guard
 * Verifies authentication state and redirects unauthenticated users to login.html.
 */

import { authService } from "../services/auth.js";

export function requireAuth() {
  if (!authService.isAuthenticated()) {
    console.warn("[Auth Guard] Unauthenticated access attempt. Redirecting to login.html");
    const currentPath = encodeURIComponent(window.location.pathname);
    window.location.href = `login.html?redirect=${currentPath}`;
    return false;
  }
  return true;
}

// Automatically enforce auth check on script execution unless explicitly on public pages
const currentFile = window.location.pathname.split("/").pop();
const publicPages = ["login.html", "register.html", "signup.html"];

if (!publicPages.includes(currentFile)) {
  requireAuth();
}
