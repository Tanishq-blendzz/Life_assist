/**
 * LifeAssist AI — Component: Top Navbar & User Profile Dropdown
 * Renders user details, profile menu, and handles logout functionality dynamically across all pages.
 */

import { authService } from "../services/auth.js";

export async function initNavbar() {
  // Fetch fresh user info from GET /users/me, falling back to cached profile
  let user = authService.getCurrentUser();

  if (authService.isAuthenticated()) {
    try {
      user = await authService.fetchUserProfile();
    } catch (e) {
      console.warn("[Navbar] Using cached profile info.");
    }
  }

  if (!user) return;

  const fullName = user.name || user.full_name || "User";
  const email = user.email || "";

  // 1. Update Welcome Header text elements if they exist
  document.querySelectorAll("#welcomeUserName, .welcome-user-name, .user-full-name, .sidebar-user-name").forEach((el) => {
    el.textContent = fullName;
  });

  document.querySelectorAll("#sidebarUserEmail, .sidebar-user-email, .user-email").forEach((el) => {
    el.textContent = email;
  });

  // 2. Inject or update User Profile Dropdown in navbar if navbar container exists
  const navbarUserContainer = document.getElementById("navbarUserContainer") || document.querySelector(".navbar-user-area");
  
  if (navbarUserContainer) {
    const userInitials = fullName
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);

    navbarUserContainer.innerHTML = `
      <div class="dropdown">
        <button class="btn btn-link p-0 text-decoration-none d-flex align-items-center gap-2 border-0 bg-transparent dropdown-toggle" 
                type="button" id="userMenuDropdown" data-bs-toggle="dropdown" aria-expanded="false">
          <div class="avatar-circle rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold" 
               style="width: 38px; height: 38px; font-size: 14px; background: linear-gradient(135deg, #6366f1, #8b5cf6) !important;">
            ${userInitials}
          </div>
          <div class="user-info text-start d-none d-md-block">
            <div class="fw-semibold text-dark lh-sm" style="font-size: 14px;">${fullName}</div>
            <div class="text-muted small" style="font-size: 11px;">${email}</div>
          </div>
        </button>
        <ul class="dropdown-menu dropdown-menu-end shadow-sm border-0 mt-2 p-2 rounded-3" aria-labelledby="userMenuDropdown" style="min-width: 200px;">
          <li class="px-2 py-1 text-muted small border-bottom mb-1">
            <strong>${fullName}</strong><br/>${email}
          </li>
          <li><a class="dropdown-item rounded-2 py-2" href="#"><i class="bi bi-person me-2"></i> Profile</a></li>
          <li><a class="dropdown-item rounded-2 py-2 text-muted disabled" href="#"><i class="bi bi-gear me-2"></i> Settings <span class="badge bg-secondary ms-1">Soon</span></a></li>
          <li><hr class="dropdown-divider"></li>
          <li><button class="dropdown-item rounded-2 py-2 text-danger" id="logoutBtn"><i class="bi bi-box-arrow-right me-2"></i> Logout</button></li>
        </ul>
      </div>
    `;

    // Attach Logout Click Listener
    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", (e) => {
        e.preventDefault();
        authService.logout();
      });
    }
  }
}

// Auto initialize navbar when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initNavbar);
} else {
  initNavbar();
}
