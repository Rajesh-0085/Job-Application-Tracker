/**
 * Login & Signup page controllers communicating with /api/auth/login and /api/auth/register.
 */

(() => {
  const { initPasswordToggles, initFormValidation } = window.UIComponents;
  const { login, register, getToken } = window.ApiClient;

  // Redirect already-authenticated users straight to the dashboard
  if (getToken()) {
    window.location.replace('dashboard.html');
    return;
  }

  initPasswordToggles(document);

  function showFormAlert(alertEl, textEl, message) {
    if (!alertEl || !textEl) return;
    textEl.textContent = message;
    alertEl.hidden = false;
  }

  function hideFormAlert(alertEl) {
    if (alertEl) alertEl.hidden = true;
  }

  // LOGIN PAGE
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    const validator = initFormValidation(loginForm);
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const alertBox = document.getElementById('login-alert');
    const alertText = document.getElementById('login-alert-text');
    const submitBtn = loginForm.querySelector('button[type="submit"]');

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideFormAlert(alertBox);

      const emailVal = emailInput.value.trim();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      if (emailVal && !emailRegex.test(emailVal)) {
        validator.setFieldError(emailInput, 'Enter an email address in the format you@example.com.');
      } else {
        validator.setFieldError(emailInput, '');
      }

      if (!validator.validateAll()) {
        showFormAlert(alertBox, alertText, 'Please fix the highlighted fields before logging in.');
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Signing in…';
      }

      try {
        await login({
          email: emailVal,
          password: passwordInput.value,
        });
        window.location.href = 'dashboard.html';
      } catch (err) {
        showFormAlert(alertBox, alertText, err.message || 'Unable to log in. Please try again.');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Log in';
        }
        passwordInput.focus();
      }
    });
  }

  // SIGNUP PAGE
  const signupForm = document.getElementById('signup-form');
  if (signupForm) {
    const validator = initFormValidation(signupForm);
    const nameInput = document.getElementById('full-name');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const confirmInput = document.getElementById('confirm-password');
    const alertBox = document.getElementById('signup-alert');
    const alertText = document.getElementById('signup-alert-text');
    const submitBtn = signupForm.querySelector('button[type="submit"]');

    const syncPasswordMatch = () => {
      if (!confirmInput.value) {
        validator.setFieldError(confirmInput, '');
        return;
      }
      if (confirmInput.value !== passwordInput.value) {
        validator.setFieldError(confirmInput, 'Passwords do not match. Re-enter the same password.');
      } else {
        validator.setFieldError(confirmInput, '');
      }
    };

    passwordInput?.addEventListener('input', syncPasswordMatch);
    confirmInput?.addEventListener('input', syncPasswordMatch);
    confirmInput?.addEventListener('blur', syncPasswordMatch);

    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideFormAlert(alertBox);

      const emailVal = emailInput.value.trim();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      if (emailVal && !emailRegex.test(emailVal)) {
        validator.setFieldError(emailInput, 'Enter an email address in the format you@example.com.');
      } else {
        validator.setFieldError(emailInput, '');
      }

      syncPasswordMatch();

      if (!validator.validateAll()) {
        showFormAlert(alertBox, alertText, 'Please complete all required fields and resolve any validation errors.');
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Creating account…';
      }

      try {
        await register({
          name: nameInput.value.trim(),
          email: emailVal,
          password: passwordInput.value,
        });
        window.location.href = 'dashboard.html';
      } catch (err) {
        showFormAlert(alertBox, alertText, err.message || 'Unable to create account. Please try again.');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Create Account';
        }
      }
    });
  }
})();
