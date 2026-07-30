/**
 * LifeAssist AI — Client-Side Route Protection Guard
 * Verifies authentication state and redirects unauthenticated users to login.html.
 */

import { authService } from "../services/auth.js";

export function requireAuth() {
  if (!authService.isAuthenticated()) {
    console.warn("[Auth Guard] Unauthenticated access attempt. Redirecting to /login");
    const currentPath = encodeURIComponent(window.location.pathname);
    window.location.href = `/login?redirect=${currentPath}`;
    return false;
  }
  return true;
}

// Automatically enforce auth check on script execution unless explicitly on public pages
const currentPath = window.location.pathname;
const publicPages = ["/login", "/register", "/signup"];

if (!publicPages.includes(currentPath)) {
  requireAuth();
}
