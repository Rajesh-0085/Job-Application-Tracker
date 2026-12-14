/**
 * Dashboard page controller backed by MongoDB via /api/applications.
 */

(() => {
  if (!window.ApiClient.requireAuth()) return;

  const { initAppShell, renderStatusBadge, formatDate, escapeHtml, showToast, initDeleteDialog, ICONS } =
    window.UIComponents;

  initAppShell({ activeNav: 'dashboard', pageTitle: 'Dashboard' });

  const welcomeHeading = document.getElementById('welcome-heading');
  const kpiTotal = document.getElementById('kpi-total');
  const kpiApplied = document.getElementById('kpi-applied');
  const kpiInterview = document.getElementById('kpi-interview');
  const kpiSelected = document.getElementById('kpi-selected');
  const kpiRejected = document.getElementById('kpi-rejected');
  const statusSummaryEl = document.getElementById('status-summary-list');
  const recentTbody = document.getElementById('recent-applications-body');
  const recentEmpty = document.getElementById('recent-empty-state');
  const recentTableWrap = document.getElementById('recent-table-wrap');
  const errorBanner = document.getElementById('dashboard-error');
  const errorText = document.getElementById('dashboard-error-text');
  const retryBtn = document.getElementById('dashboard-retry-btn');

  let cachedApplications = [];

  const openDeleteDialog = initDeleteDialog(async (id) => {
    try {
      await window.ApiClient.deleteApplication(id);
      showToast('Application deleted.', 'success');
      await loadDashboard();
    } catch (err) {
      showToast(err.message || 'Unable to delete application.', 'error');
    }
  });

  function renderDashboard(summary, applications) {
    const user = window.ApiClient.getUser();
    if (welcomeHeading && user?.name) {
      welcomeHeading.textContent = `Welcome back, ${user.name}`;
    }

    if (kpiTotal) kpiTotal.textContent = String(summary.total ?? 0);
    if (kpiApplied) kpiApplied.textContent = String(summary.Applied ?? 0);
    if (kpiInterview) kpiInterview.textContent = String(summary.Interview ?? 0);
    if (kpiSelected) kpiSelected.textContent = String(summary.Selected ?? 0);
    if (kpiRejected) kpiRejected.textContent = String(summary.Rejected ?? 0);

    if (statusSummaryEl) {
      const total = summary.total || 1;
      statusSummaryEl.innerHTML = window.ApiClient.VALID_STATUSES.map((status) => {
        const count = summary[status] || 0;
        const pct = summary.total ? Math.round((count / total) * 100) : 0;
        return `
          <div class="status-bar-item">
            <div class="status-bar-item__head">
              ${renderStatusBadge(status)}
              <span class="status-bar-item__count">${count} (${pct}%)</span>
            </div>
            <div class="status-bar-track" role="progressbar" aria-label="${escapeHtml(status)} applications" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
              <div class="status-bar-fill status-bar-fill--${escapeHtml(status)}" style="width: ${pct}%"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    const recent = applications.slice(0, 5);
    if (!recent.length) {
      if (recentTableWrap) recentTableWrap.hidden = true;
      if (recentEmpty) recentEmpty.hidden = false;
      return;
    }

    if (recentTableWrap) recentTableWrap.hidden = false;
    if (recentEmpty) recentEmpty.hidden = true;

    if (recentTbody) {
      recentTbody.innerHTML = recent
        .map((app) => {
          const id = app.id || app._id;
          const initial = escapeHtml((app.company || '?').trim().charAt(0).toUpperCase());
          return `
            <tr>
              <th scope="row">
                <div class="company-cell">
                  <span class="company-avatar" aria-hidden="true">${initial}</span>
                  <span>${escapeHtml(app.company)}</span>
                </div>
              </th>
              <td data-label="Role">${escapeHtml(app.role)}</td>
              <td data-label="Applied Date" class="date-cell">${escapeHtml(formatDate(app.applicationDate))}</td>
              <td data-label="Status">${renderStatusBadge(app.status)}</td>
              <td data-label="Actions">
                <div class="row-actions">
                  <a href="edit-application.html?id=${encodeURIComponent(id)}" class="icon-btn" aria-label="Edit ${escapeHtml(app.company)} application" title="Edit">
                    ${ICONS.edit}
                  </a>
                  <button
                    type="button"
                    class="icon-btn icon-btn--danger"
                    data-delete-id="${escapeHtml(id)}"
                    aria-label="Delete ${escapeHtml(app.company)} application"
                    title="Delete"
                  >
                    ${ICONS.trash}
                  </button>
                </div>
              </td>
            </tr>
          `;
        })
        .join('');

      recentTbody.querySelectorAll('[data-delete-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const app = cachedApplications.find((item) => (item.id || item._id) === btn.dataset.deleteId);
          if (app) openDeleteDialog(app);
        });
      });
    }
  }

  async function loadDashboard() {
    if (errorBanner) errorBanner.hidden = true;
    try {
      const data = await window.ApiClient.getApplications();
      cachedApplications = data.applications || [];
      renderDashboard(data.summary || {}, cachedApplications);
    } catch (err) {
      if (errorBanner && errorText) {
        errorText.textContent = err.message || 'Failed to load dashboard data.';
        errorBanner.hidden = false;
      }
    }
  }

  retryBtn?.addEventListener('click', loadDashboard);
  loadDashboard();
})();
