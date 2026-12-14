/**
 * Reusable UI components, accessible form validation, shell navigation,
 * status rendering, and native <dialog> confirmation controls.
 */

(() => {
  const ICONS = {
    logo: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/></svg>`,
    dashboard: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>`,
    list: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/></svg>`,
    plus: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14"/><path d="M5 12h14"/></svg>`,
    logout: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
    menu: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>`,
    close: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
    edit: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
    trash: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`,
  };

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getInitials(name) {
    const parts = String(name || 'U')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }

  function toDateInputValue(isoDate) {
    if (!isoDate) return '';
    return String(isoDate).slice(0, 10);
  }

  function formatDate(isoDate) {
    if (!isoDate) return '—';
    const ymd = toDateInputValue(isoDate);
    const parsed = new Date(`${ymd}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return ymd;
    return parsed.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  function renderStatusBadge(status) {
    const safeStatus = escapeHtml(status);
    return `<span class="status-badge status-badge--${safeStatus}">${safeStatus}</span>`;
  }

  /**
   * Renders the shared sidebar and sticky topbar inside authenticated pages.
   */
  function initAppShell({ activeNav = 'dashboard', pageTitle = 'Dashboard' } = {}) {
    const sidebarContainer = document.getElementById('app-sidebar');
    const topbarContainer = document.getElementById('app-topbar');
    const user = window.ApiClient?.getUser() || { name: 'Account', email: '' };

    const navItems = [
      { id: 'dashboard', label: 'Dashboard', href: 'dashboard.html', icon: ICONS.dashboard },
      { id: 'applications', label: 'Applications', href: 'applications.html', icon: ICONS.list },
      { id: 'add', label: 'Add Application', href: 'add-application.html', icon: ICONS.plus },
    ];

    if (sidebarContainer) {
      sidebarContainer.innerHTML = `
        <div class="sidebar__header">
          <a href="dashboard.html" class="brand">
            <span class="brand__logo">${ICONS.logo}</span>
            <span>ApplyTrack</span>
          </a>
          <button type="button" id="sidebar-close-btn" class="icon-btn sidebar__close" aria-label="Close navigation menu">
            ${ICONS.close}
          </button>
        </div>

        <nav aria-label="Primary">
          <ul class="sidebar-nav__list">
            ${navItems
              .map(
                (item) => `
              <li>
                <a
                  href="${item.href}"
                  class="sidebar-nav__link"
                  ${activeNav === item.id ? 'aria-current="page"' : ''}
                >
                  ${item.icon}
                  <span>${item.label}</span>
                </a>
              </li>`
              )
              .join('')}
          </ul>
        </nav>

        <div class="sidebar__footer">
          <div class="user-pill">
            <div class="user-pill__avatar" aria-hidden="true">${escapeHtml(getInitials(user.name))}</div>
            <div class="user-pill__meta">
              <div class="user-pill__name">${escapeHtml(user.name)}</div>
              <div class="user-pill__email">${escapeHtml(user.email)}</div>
            </div>
          </div>
          <button type="button" id="logout-btn" class="btn btn-secondary btn-sm btn-block">
            ${ICONS.logout}
            <span>Log out</span>
          </button>
        </div>
      `;
    }

    if (topbarContainer) {
      topbarContainer.innerHTML = `
        <div class="topbar__left">
          <button
            type="button"
            id="menu-toggle-btn"
            class="icon-btn menu-toggle"
            aria-label="Open navigation menu"
            aria-controls="app-sidebar"
            aria-expanded="false"
          >
            ${ICONS.menu}
          </button>
          <h1 class="topbar__title">${escapeHtml(pageTitle)}</h1>
        </div>
        <div class="topbar__actions">
          <a href="add-application.html" class="btn btn-primary btn-sm">
            ${ICONS.plus}
            <span>Add Application</span>
          </a>
        </div>
      `;
    }

    const logoutBtn = document.getElementById('logout-btn');
    logoutBtn?.addEventListener('click', () => {
      window.ApiClient?.clearSession();
      window.location.href = 'login.html';
    });

    const backdrop = document.getElementById('sidebar-backdrop');
    const menuBtn = document.getElementById('menu-toggle-btn');
    const closeBtn = document.getElementById('sidebar-close-btn');

    function setDrawerOpen(open) {
      if (!sidebarContainer) return;
      sidebarContainer.classList.toggle('is-open', open);
      if (backdrop) backdrop.hidden = !open;
      if (menuBtn) menuBtn.setAttribute('aria-expanded', String(open));
      if (open && closeBtn) closeBtn.focus();
      if (!open && menuBtn && document.activeElement === closeBtn) menuBtn.focus();
    }

    menuBtn?.addEventListener('click', () => setDrawerOpen(true));
    closeBtn?.addEventListener('click', () => setDrawerOpen(false));
    backdrop?.addEventListener('click', () => setDrawerOpen(false));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && sidebarContainer?.classList.contains('is-open')) {
        setDrawerOpen(false);
      }
    });
  }

  /**
   * Accessible toast notifications rendered in a polite live region.
   */
  function showToast(message, variant = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast--${variant}`;
    toast.setAttribute('role', 'status');
    toast.innerHTML = `
      <span>${escapeHtml(message)}</span>
      <button type="button" class="btn-ghost" aria-label="Dismiss notification" style="color:#fff;padding:2px 6px;border:0;background:transparent;cursor:pointer;">✕</button>
    `;

    const dismissBtn = toast.querySelector('button');
    const remove = () => toast.remove();
    dismissBtn?.addEventListener('click', remove);
    container.appendChild(toast);
    setTimeout(remove, 4200);
  }

  /**
   * Accessible password visibility toggle (uses aria-pressed).
   */
  function initPasswordToggles(root = document) {
    root.querySelectorAll('[data-password-toggle]').forEach((btn) => {
      const targetId = btn.getAttribute('data-password-toggle');
      const input = document.getElementById(targetId);
      if (!input) return;

      btn.addEventListener('click', () => {
        const isShown = btn.getAttribute('aria-pressed') === 'true';
        const nextShown = !isShown;
        input.type = nextShown ? 'text' : 'password';
        btn.setAttribute('aria-pressed', String(nextShown));
        btn.setAttribute('aria-label', nextShown ? 'Hide password' : 'Show password');
        btn.textContent = nextShown ? 'Hide' : 'Show';
      });
    });
  }

  /**
   * Accessible form validation synchronized with :user-invalid / :user-valid,
   * aria-invalid, dynamic aria-describedby error linking, and polite live announcement.
   */
  function initFormValidation(form) {
    if (!form) return;

    const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
    const dirtyState = new WeakMap();
    const flagged = new WeakSet();
    const announced = new WeakSet();

    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.className = 'visually-hidden';
    document.body.appendChild(announcer);
    let announceTimer;

    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    const announceError = (el) => {
      const errorEl = document.getElementById(el.dataset.error);
      if (!errorEl) return;
      const label = el.labels?.[0]?.textContent?.replace('*', '').trim();
      clearTimeout(announceTimer);
      announcer.textContent = '';
      announceTimer = setTimeout(() => {
        announcer.textContent = label ? `${label}: ${errorEl.textContent.trim()}` : errorEl.textContent.trim();
      }, 300);
    };

    const isFieldInvalid = (el) => {
      if (supportsUserInvalid) {
        return el.matches(':user-invalid') || (el.getAttribute('aria-invalid') === 'true' && !el.validity.valid);
      }
      const state = dirtyState.get(el);
      return Boolean(state?.hasBlurred && !el.validity.valid);
    };

    const syncField = (el, announce = false) => {
      if (!el.matches?.('input, select, textarea')) return;

      const invalid = isFieldInvalid(el);
      if (!supportsUserInvalid && dirtyState.get(el)?.hasBlurred) {
        el.classList.toggle('user-invalid-fallback', !el.validity.valid);
        el.classList.toggle('user-valid-fallback', el.validity.valid);
      }

      if (invalid || (!el.validity.valid && el.dataset.forceInvalid === 'true')) {
        el.setAttribute('aria-invalid', 'true');
        linkError(el, true);
        flagged.add(el);
        if (announce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
      } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
        el.setAttribute('aria-invalid', 'false');
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
      }
    };

    form.querySelectorAll('input, select, textarea').forEach((el) => {
      el.setAttribute('aria-invalid', 'false');
    });

    form.addEventListener(
      'blur',
      (e) => {
        const el = e.target;
        if (!el.matches?.('input, select, textarea')) return;
        const state = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
        state.hasBlurred = true;
        dirtyState.set(el, state);
        syncField(el, true);
      },
      true
    );

    form.addEventListener('input', (e) => {
      const el = e.target;
      if (!el.matches?.('input, select, textarea')) return;
      delete el.dataset.forceInvalid;
      const state = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
      state.hasInteracted = true;
      dirtyState.set(el, state);
      syncField(el, false);
    });

    form.addEventListener('change', (e) => {
      const el = e.target;
      if (!el.matches?.('input, select, textarea')) return;
      delete el.dataset.forceInvalid;
      const state = dirtyState.get(el) || { hasInteracted: true, hasBlurred: true };
      state.hasBlurred = true;
      dirtyState.set(el, state);
      syncField(el, true);
    });

    form.addEventListener(
      'invalid',
      (e) => {
        const el = e.target;
        dirtyState.set(el, { hasInteracted: true, hasBlurred: true });
        el.dataset.forceInvalid = 'true';
        announced.add(el);
        syncField(el, false);
      },
      true
    );

    return {
      validateAll() {
        const controls = [...form.querySelectorAll('input, select, textarea')];
        let firstInvalid = null;

        for (const el of controls) {
          dirtyState.set(el, { hasInteracted: true, hasBlurred: true });
          if (!el.checkValidity()) {
            el.dataset.forceInvalid = 'true';
            syncField(el, false);
            if (!firstInvalid) firstInvalid = el;
          } else {
            delete el.dataset.forceInvalid;
            syncField(el, false);
          }
        }

        if (firstInvalid) {
          firstInvalid.focus();
          return false;
        }
        return true;
      },
      setFieldError(el, message) {
        const errorEl = document.getElementById(el.dataset.error);
        if (errorEl && message) {
          errorEl.innerHTML = `<span role="img" aria-label="Error">⚠</span> ${escapeHtml(message)}`;
        }
        el.setCustomValidity(message || '');
        if (message) {
          el.dataset.forceInvalid = 'true';
          syncField(el, true);
        } else {
          delete el.dataset.forceInvalid;
          syncField(el, false);
        }
      },
    };
  }

  /**
   * Native <dialog> delete confirmation controller.
   */
  function initDeleteDialog(onConfirm) {
    const dialog = document.getElementById('delete-confirm-dialog');
    if (!dialog) return () => {};

    const targetLabel = document.getElementById('delete-dialog-target');
    let pendingId = null;

    dialog.addEventListener('close', () => {
      const action = dialog.returnValue;
      dialog.returnValue = '';
      if (action === 'delete' && pendingId && typeof onConfirm === 'function') {
        onConfirm(pendingId);
      }
      pendingId = null;
    });

    return (app) => {
      pendingId = app.id || app._id;
      if (targetLabel) {
        targetLabel.textContent = `${app.role} at ${app.company}`;
      }
      dialog.showModal();
    };
  }

  window.UIComponents = {
    ICONS,
    escapeHtml,
    toDateInputValue,
    formatDate,
    renderStatusBadge,
    initAppShell,
    showToast,
    initPasswordToggles,
    initFormValidation,
    initDeleteDialog,
  };
})();
