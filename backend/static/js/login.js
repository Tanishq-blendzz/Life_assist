import { authService } from "./services/auth.js";

(function () {
  "use strict";

  // Redirect to dashboard if already authenticated
  if (authService.isAuthenticated()) {
    window.location.href = "/";
  }

  /* ---------------------------------------------------------
     Password visibility toggle
  --------------------------------------------------------- */
  const pwdInput = document.getElementById("password");
  const pwdToggle = document.getElementById("pwdToggle");

  if (pwdInput && pwdToggle) {
    pwdToggle.addEventListener("click", function () {
      const isHidden = pwdInput.type === "password";
      pwdInput.type = isHidden ? "text" : "password";

      const icon = pwdToggle.querySelector("i");
      if (icon) {
        icon.classList.toggle("bi-eye-fill", !isHidden);
        icon.classList.toggle("bi-eye-slash-fill", isHidden);
      }

      pwdToggle.setAttribute("aria-pressed", String(isHidden));
      pwdToggle.setAttribute(
        "aria-label",
        isHidden ? "Hide password" : "Show password"
      );
    });
  }

  /* ---------------------------------------------------------
     Theme toggle
  --------------------------------------------------------- */
  const themeToggle = document.getElementById("themeToggle");
  const LS_DARK_MODE = "lifeassist-dark-mode";

  function applyTheme(isDark) {
    document.body.classList.toggle("dark-mode", isDark);
    if (!themeToggle) return;
    const label = themeToggle.querySelector("span");
    const icon = themeToggle.querySelector("i");
    if (label) label.textContent = isDark ? "Dark Mode" : "Light Mode";
    if (icon) {
      icon.classList.toggle("bi-sun-fill", !isDark);
      icon.classList.toggle("bi-moon-stars-fill", isDark);
    }
    themeToggle.setAttribute(
      "aria-label",
      isDark ? "Switch to light mode" : "Switch to dark mode"
    );
  }

  applyTheme(localStorage.getItem(LS_DARK_MODE) === "true");

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      const isDark = !document.body.classList.contains("dark-mode");
      localStorage.setItem(LS_DARK_MODE, isDark ? "true" : "false");
      applyTheme(isDark);
      themeToggle.classList.add("is-pressed");
      window.setTimeout(function () {
        themeToggle.classList.remove("is-pressed");
      }, 180);
    });
  }

  /* ---------------------------------------------------------
     Button ripple effect
  --------------------------------------------------------- */
  function attachRipple(button) {
    button.addEventListener("click", function (event) {
      const rect = button.getBoundingClientRect();
      const ripple = document.createElement("span");
      const size = Math.max(rect.width, rect.height);

      ripple.className = "ripple";
      ripple.style.width = ripple.style.height = size + "px";
      ripple.style.left = event.clientX - rect.left - size / 2 + "px";
      ripple.style.top = event.clientY - rect.top - size / 2 + "px";

      button.appendChild(ripple);
      window.setTimeout(function () {
        ripple.remove();
      }, 600);
    });
  }

  const submitBtn = document.getElementById("submitBtn");
  if (submitBtn) attachRipple(submitBtn);

  /* ---------------------------------------------------------
     Form validation + Authentication Submission
  --------------------------------------------------------- */
  const form = document.getElementById("loginForm");
  const emailInput = document.getElementById("email");
  const statusMessage = document.getElementById("statusMessage");

  function setFieldValidity(input, valid) {
    input.classList.toggle("is-invalid", !valid);
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  if (form) {
    emailInput.addEventListener("input", function () {
      if (emailInput.classList.contains("is-invalid")) {
        setFieldValidity(emailInput, isValidEmail(emailInput.value));
      }
    });

    pwdInput.addEventListener("input", function () {
      if (pwdInput.classList.contains("is-invalid")) {
        setFieldValidity(pwdInput, pwdInput.value.length >= 6);
      }
    });

    form.addEventListener("submit", async function (event) {
      event.preventDefault();

      const emailValid = isValidEmail(emailInput.value.trim());
      const pwdValid = pwdInput.value.length >= 6;

      setFieldValidity(emailInput, emailValid);
      setFieldValidity(pwdInput, pwdValid);

      statusMessage.textContent = "";
      statusMessage.classList.remove("success", "error");

      if (!emailValid || !pwdValid) {
        if (!emailValid) {
          emailInput.focus();
        } else {
          pwdInput.focus();
        }
        return;
      }

      // Authentication loading state
      submitBtn.classList.add("is-loading");
      submitBtn.disabled = true;

      try {
        await authService.login(emailInput.value.trim(), pwdInput.value);
        statusMessage.textContent = "Welcome back! Redirecting to your dashboard…";
        statusMessage.classList.remove("error");
        statusMessage.classList.add("success");
        window.setTimeout(function () {
          window.location.href = "/";
        }, 600);
      } catch (error) {
        submitBtn.classList.remove("is-loading");
        submitBtn.disabled = false;
        statusMessage.textContent = error.message || "Invalid email or password. Please try again.";
        statusMessage.classList.remove("success");
        statusMessage.classList.add("error");
      }
    });
  }

})();
