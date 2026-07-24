/**
 * LifeAssist AI — Component: Unified Sidebar & Navigation
 * Standardizes navigation active state, mobile sidebar toggles, and Logout Confirmation dialog across all pages.
 */

import { authService } from "../services/auth.js";

/**
 * Displays modern Logout Confirmation Modal.
 */
export function promptLogout() {
  let modalEl = document.getElementById("logoutConfirmModal");
  if (!modalEl) {
    modalEl = document.createElement("div");
    modalEl.id = "logoutConfirmModal";
    modalEl.className = "modal fade";
    modalEl.setAttribute("tabindex", "-1");
    modalEl.setAttribute("aria-hidden", "true");
    modalEl.style.zIndex = "10000";
    modalEl.innerHTML = `
      <div class="modal-dialog modal-dialog-centered modal-sm">
        <div class="modal-content text-center p-3 border-0 shadow-lg" style="border-radius: 16px; background: var(--surface, #ffffff);">
          <div class="modal-body py-3">
            <div class="mb-3" style="width: 48px; height: 48px; border-radius: 50%; background: #FEF2F2; color: #EF4444; display: flex; align-items: center; justify-content: center; font-size: 22px; margin: 0 auto;">
              <i class="bi bi-box-arrow-right"></i>
            </div>
            <h5 class="fw-bold mb-2" style="font-size: 16px; color: var(--text-primary, #1e293b);">Log Out</h5>
            <p class="text-muted mb-4" style="font-size: 13.5px;">Are you sure you want to logout?</p>
            <div class="d-flex gap-2">
              <button type="button" class="btn btn-light w-50 fw-semibold" data-bs-dismiss="modal" id="cancelLogoutBtn" style="border-radius: 10px; font-size: 13.5px;">Cancel</button>
              <button type="button" class="btn btn-danger w-50 fw-semibold" id="confirmLogoutBtn" style="border-radius: 10px; font-size: 13.5px; background: #EF4444; border-color: #EF4444;">Logout</button>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modalEl);
  }

  const confirmBtn = document.getElementById("confirmLogoutBtn");
  if (confirmBtn) {
    confirmBtn.onclick = (e) => {
      e.preventDefault();
      authService.logout();
    };
  }

  if (typeof bootstrap !== "undefined" && bootstrap.Modal) {
    const bsModal = bootstrap.Modal.getOrCreateInstance(modalEl);
    bsModal.show();
  } else {
    if (confirm("Are you sure you want to logout?")) {
      authService.logout();
    }
  }
}

export async function initNavbar() {
  // Sync user info if available
  let user = authService.getCurrentUser();
  if (authService.isAuthenticated()) {
    try {
      user = await authService.fetchUserProfile();
    } catch (e) {
      console.warn("[Navbar] Using cached profile info.");
    }
  }

  if (user) {
    const fullName = user.name || user.full_name || "User";
    const email = user.email || "";

    document.querySelectorAll("#welcomeUserName, .welcome-user-name, .user-full-name, .sidebar-user-name").forEach((el) => {
      el.textContent = fullName;
    });

    document.querySelectorAll("#sidebarUserEmail, .sidebar-user-email, .user-email").forEach((el) => {
      el.textContent = email;
    });
  }

  // 1. Highlight active navigation link dynamically based on location
  const currentPath = window.location.pathname.split("/").pop() || "index.html";
  const navLinks = document.querySelectorAll(".side-link");
  navLinks.forEach((link) => {
    const href = link.getAttribute("href");
    if (
      href === currentPath ||
      (currentPath === "" && href === "index.html") ||
      (currentPath === "dashboard.html" && href === "index.html")
    ) {
      link.classList.add("active");
    } else if (href && href !== "#" && !href.includes(currentPath)) {
      link.classList.remove("active");
    }
  });

  // 2. Attach Unified Logout Click Handler to all logout buttons
  document.querySelectorAll("#logoutBtn, .logout-btn, .logout").forEach((btn) => {
    btn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      promptLogout();
    };
  });

  // 3. Mobile Sidebar Toggle Handlers
  const burger = document.getElementById("hamburgerBtn");
  const sideClose = document.getElementById("sidebarClose");
  const overlay = document.getElementById("sidebarOverlay");
  const side = document.getElementById("sidebar");

  if (burger && side && overlay) {
    burger.onclick = () => {
      side.classList.add("open", "show");
      overlay.classList.add("show");
    };
  }

  if (sideClose && side && overlay) {
    sideClose.onclick = () => {
      side.classList.remove("open", "show");
      overlay.classList.remove("show");
    };
  }

  if (overlay && side) {
    overlay.onclick = () => {
      side.classList.remove("open", "show");
      overlay.classList.remove("show");
    };
  }
}

// Auto initialize when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initNavbar);
} else {
  initNavbar();
}
