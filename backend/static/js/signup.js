import { authService } from "./services/auth.js";

(() => {
  'use strict';

  // Redirect to dashboard if already logged in
  if (authService.isAuthenticated()) {
    window.location.href = "/";
  }

  const form = document.getElementById('signup-form');
  if (!form) return;

  const fields = {
    fullName: document.getElementById('fullName'),
    email: document.getElementById('email'),
    password: document.getElementById('password'),
    confirmPassword: document.getElementById('confirmPassword'),
  };
  const terms = document.getElementById('terms');
  const submitBtn = document.getElementById('submitBtn');
  const strengthMeter = document.querySelector('.strength-meter');
  const statusMessage = document.getElementById('statusMessage');

  /* Password visibility toggles */
  document.querySelectorAll('.toggle-visibility').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      const input = document.getElementById(targetId);
      if (!input) return;
      const icon = btn.querySelector('i');
      const showing = input.type === 'text';

      input.type = showing ? 'password' : 'text';
      if (icon) {
        icon.classList.toggle('fa-eye', showing);
        icon.classList.toggle('fa-eye-slash', !showing);
      }
      btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
    });
  });

  function showStatusAlert(msg, isSuccess = false) {
    if (!statusMessage) return;
    statusMessage.textContent = msg;
    statusMessage.className = `alert ${isSuccess ? 'alert-success' : 'alert-danger'} d-block`;
  }

  function hideStatusAlert() {
    if (!statusMessage) return;
    statusMessage.className = 'alert d-none';
  }

  function setStatus(input, statusEl, helpEl, valid, message) {
    input.classList.toggle('is-valid', valid === true);
    input.classList.toggle('is-invalid', valid === false);
    if (statusEl) {
      statusEl.classList.toggle('is-valid', valid === true);
      statusEl.classList.toggle('is-invalid', valid === false);
    }
    if (helpEl) {
      helpEl.textContent = valid === false ? message : (helpEl.dataset.default || '');
      helpEl.classList.toggle('is-error', valid === false);
    }
  }

  function statusFor(input) {
    return input.closest('.input-wrap')?.querySelector('.input-status');
  }

  function helpFor(input) {
    const helpId = input.getAttribute('aria-describedby');
    if (!helpId) return null;
    const help = document.getElementById(helpId);
    if (help && help.dataset.default === undefined) {
      help.dataset.default = help.textContent;
    }
    return help;
  }

  function validateFullName() {
    const val = fields.fullName.value.trim();
    const valid = val.length >= 2;
    setStatus(fields.fullName, statusFor(fields.fullName), helpFor(fields.fullName),
      val ? valid : null, 'Please enter your full name.');
    return valid;
  }

  function validateEmail() {
    const val = fields.email.value.trim();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
    setStatus(fields.email, statusFor(fields.email), helpFor(fields.email),
      val ? valid : null, 'Please enter a valid email address.');
    return valid;
  }

  function passwordScore(val) {
    let score = 0;
    if (val.length >= 6) score++;
    if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
    if (/\d/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;
    return score;
  }

  function validatePassword() {
    const val = fields.password.value;
    const score = passwordScore(val);
    if (strengthMeter) {
      strengthMeter.className = 'strength-meter' + (val ? ` level-${score}` : '');
    }
    const valid = val.length >= 6;
    setStatus(fields.password, null, helpFor(fields.password),
      val ? valid : null, 'Password must be at least 6 characters.');
    if (fields.confirmPassword.value) validateConfirm();
    return valid;
  }

  function validateConfirm() {
    const val = fields.confirmPassword.value;
    const valid = val.length > 0 && val === fields.password.value;
    setStatus(fields.confirmPassword, statusFor(fields.confirmPassword), helpFor(fields.confirmPassword),
      val ? valid : null, 'Passwords do not match.');
    return valid;
  }

  fields.fullName.addEventListener('input', validateFullName);
  fields.email.addEventListener('input', validateEmail);
  fields.password.addEventListener('input', validatePassword);
  fields.confirmPassword.addEventListener('input', validateConfirm);

  /* Submit handler */
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideStatusAlert();

    const validName = validateFullName();
    const validEmail = validateEmail();
    const validPassword = validatePassword();
    const validConfirm = validateConfirm();

    if (terms && !terms.checked) {
      showStatusAlert('Please accept the Terms of Service to continue.');
      terms.focus();
      return;
    }

    if (!(validName && validEmail && validPassword && validConfirm)) {
      showStatusAlert('Please correct the errors above.');
      return;
    }

    submitBtn.classList.add('is-loading');
    submitBtn.disabled = true;

    try {
      await authService.signup(
        fields.fullName.value.trim(),
        fields.email.value.trim(),
        fields.password.value
      );
      showStatusAlert('Account created successfully! Redirecting to login…', true);
      setTimeout(() => {
        window.location.href = '/login';
      }, 1000);
    } catch (err) {
      submitBtn.classList.remove('is-loading');
      submitBtn.disabled = false;
      showStatusAlert(err.message || 'Registration failed. Email may already be in use.');
    }
  });

  /* Theme toggle */
  const themeToggle = document.getElementById('themeToggle');
  const LS_DARK_MODE = 'lifeassist-dark-mode';

  function applyTheme(isDark) {
    document.body.classList.toggle('dark-mode', isDark);
    if (!themeToggle) return;
    const label = themeToggle.querySelector('span');
    const icon = themeToggle.querySelector('i');
    if (label) label.textContent = isDark ? 'Dark Mode' : 'Light Mode';
    if (icon) {
      icon.classList.toggle('fa-sun', !isDark);
      icon.classList.toggle('fa-moon', isDark);
    }
    themeToggle.setAttribute(
      'aria-label',
      isDark ? 'Switch to light mode' : 'Switch to dark mode'
    );
  }

  applyTheme(localStorage.getItem(LS_DARK_MODE) === 'true');

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const isDark = !document.body.classList.contains('dark-mode');
      localStorage.setItem(LS_DARK_MODE, isDark ? 'true' : 'false');
      applyTheme(isDark);
    });
  }
})();
