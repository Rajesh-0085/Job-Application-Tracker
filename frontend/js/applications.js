/**
 * Application Management page controller backed by /api/applications.
 * Supports server-side status filtering, search by company or role,
 * table/card view toggling, edit/delete actions, empty state, and error handling.
 */

(() => {
  if (!window.ApiClient.requireAuth()) return;

  const { initAppShell, renderStatusBadge, formatDate, escapeHtml, showToast, initDeleteDialog, ICONS } =
    window.UIComponents;

  initAppShell({ activeNav: 'applications', pageTitle: 'Applications' });

  const searchInput = document.getElementById('search-input');
  const statusFilter = document.getElementById('status-filter');
  const clearFiltersBtn = document.getElementById('clear-filters-btn');
  const resultsCountEl = document.getElementById('results-count');
  const tableViewBtn = document.getElementById('view-table-btn');
  const cardsViewBtn = document.getElementById('view-cards-btn');
  const tableWrap = document.getElementById('applications-table-wrap');
  const tableBody = document.getElementById('applications-table-body');
  const cardsGrid = document.getElementById('applications-cards-grid');
  const emptyState = document.getElementById('applications-empty-state');
  const emptyTitle = document.getElementById('empty-state-title');
  const emptyDesc = document.getElementById('empty-state-desc');
  const emptyActionBtn = document.getElementById('empty-reset-btn');
  const errorBanner = document.getElementById('applications-error');
  const errorText = document.getElementById('applications-error-text');
  const retryLoadBtn = document.getElementById('retry-load-btn');

  let viewMode = 'table';
  let currentApplications = [];
  let totalCount = 0;
  let searchDebounceTimer;

  const openDeleteDialog = initDeleteDialog(async (id) => {
    try {
      await window.ApiClient.deleteApplication(id);
      showToast('Application deleted.', 'success');
      await fetchAndRender();
    } catch (err) {
      showToast(err.message || 'Unable to delete application.', 'error');
    }
  });

  function bindDeleteButtons(container) {
    container?.querySelectorAll('[data-delete-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const app = currentApplications.find((item) => (item.id || item._id) === btn.dataset.deleteId);
        if (app) openDeleteDialog(app);
      });
    });
  }

  function renderApplications() {
    const hasFilters = Boolean((searchInput?.value || '').trim()) || (statusFilter?.value || 'All') !== 'All';

    if (resultsCountEl) {
      resultsCountEl.textContent = `Showing ${currentApplications.length} of ${totalCount} application${totalCount === 1 ? '' : 's'}`;
    }

    if (clearFiltersBtn) {
      clearFiltersBtn.hidden = !hasFilters;
    }

    if (!currentApplications.length) {
      if (tableWrap) tableWrap.hidden = true;
      if (cardsGrid) cardsGrid.hidden = true;
      if (emptyState) emptyState.hidden = false;

      if (totalCount === 0 && !hasFilters) {
        if (emptyTitle) emptyTitle.textContent = 'No job applications recorded';
        if (emptyDesc) emptyDesc.textContent = 'Add your first application to start tracking companies, roles, and interview stages.';
        if (emptyActionBtn) emptyActionBtn.hidden = true;
      } else {
        if (emptyTitle) emptyTitle.textContent = 'No matching applications found';
        if (emptyDesc) emptyDesc.textContent = 'Try adjusting your search keywords or clearing the active status filter.';
        if (emptyActionBtn) emptyActionBtn.hidden = false;
      }
      return;
    }

    if (emptyState) emptyState.hidden = true;

    if (viewMode === 'table') {
      if (tableWrap) tableWrap.hidden = false;
      if (cardsGrid) cardsGrid.hidden = true;

      tableBody.innerHTML = currentApplications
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
              <td data-label="Job Role">${escapeHtml(app.role)}</td>
              <td data-label="Application Date" class="date-cell">${escapeHtml(formatDate(app.applicationDate))}</td>
              <td data-label="Status">${renderStatusBadge(app.status)}</td>
              <td data-label="Actions">
                <div class="row-actions">
                  <a href="edit-application.html?id=${encodeURIComponent(id)}" class="btn btn-secondary btn-sm">
                    ${ICONS.edit}
                    <span>Edit</span>
                  </a>
                  <button
                    type="button"
                    class="btn btn-danger-outline btn-sm"
                    data-delete-id="${escapeHtml(id)}"
                  >
                    ${ICONS.trash}
                    <span>Delete</span>
                  </button>
                </div>
              </td>
            </tr>
          `;
        })
        .join('');

      bindDeleteButtons(tableBody);
    } else {
      if (tableWrap) tableWrap.hidden = true;
      if (cardsGrid) cardsGrid.hidden = false;

      cardsGrid.innerHTML = currentApplications
        .map((app) => {
          const id = app.id || app._id;
          return `
            <article class="app-card">
              <div class="app-card__top">
                <div>
                  <h3 class="app-card__company">${escapeHtml(app.company)}</h3>
                  <p class="app-card__role">${escapeHtml(app.role)}</p>
                </div>
                ${renderStatusBadge(app.status)}
              </div>
              <div class="date-cell">Applied: ${escapeHtml(formatDate(app.applicationDate))}</div>
              <div class="app-card__footer">
                <a href="edit-application.html?id=${encodeURIComponent(id)}" class="btn btn-secondary btn-sm">
                  ${ICONS.edit}
                  <span>Edit</span>
                </a>
                <button
                  type="button"
                  class="btn btn-danger-outline btn-sm"
                  data-delete-id="${escapeHtml(id)}"
                >
                  ${ICONS.trash}
                  <span>Delete</span>
                </button>
              </div>
            </article>
          `;
        })
        .join('');

      bindDeleteButtons(cardsGrid);
    }
  }

  async function fetchAndRender() {
    if (errorBanner) errorBanner.hidden = true;
    try {
      const data = await window.ApiClient.getApplications({
        status: statusFilter?.value || 'All',
        search: searchInput?.value || '',
      });
      currentApplications = data.applications || [];
      totalCount = data.summary?.total ?? currentApplications.length;
      renderApplications();
    } catch (err) {
      if (errorBanner && errorText) {
        errorText.textContent = err.message || 'Unable to load applications right now.';
        errorBanner.hidden = false;
      }
    }
  }

  function resetFilters() {
    if (searchInput) searchInput.value = '';
    if (statusFilter) statusFilter.value = 'All';
    fetchAndRender();
    searchInput?.focus();
  }

  searchInput?.addEventListener('input', () => {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(fetchAndRender, 200);
  });

  statusFilter?.addEventListener('change', fetchAndRender);
  clearFiltersBtn?.addEventListener('click', resetFilters);
  emptyActionBtn?.addEventListener('click', resetFilters);

  document.getElementById('filter-search-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(searchDebounceTimer);
    fetchAndRender();
  });

  tableViewBtn?.addEventListener('click', () => {
    viewMode = 'table';
    tableViewBtn.setAttribute('aria-pressed', 'true');
    cardsViewBtn?.setAttribute('aria-pressed', 'false');
    renderApplications();
  });

  cardsViewBtn?.addEventListener('click', () => {
    viewMode = 'cards';
    cardsViewBtn.setAttribute('aria-pressed', 'true');
    tableViewBtn?.setAttribute('aria-pressed', 'false');
    renderApplications();
  });

  retryLoadBtn?.addEventListener('click', fetchAndRender);

  fetchAndRender();
})();
