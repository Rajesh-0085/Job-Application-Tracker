/**
 * Add & Edit Application form controller backed by POST/GET/PUT /api/applications.
 */

(() => {
  if (!window.ApiClient.requireAuth()) return;

  const { initAppShell, initFormValidation, toDateInputValue, showToast } = window.UIComponents;

  const form = document.getElementById('application-form');
  if (!form) return;

  const mode = form.dataset.mode === 'edit' ? 'edit' : 'add';
  initAppShell({
    activeNav: mode === 'edit' ? 'applications' : 'add',
    pageTitle: mode === 'edit' ? 'Edit Application' : 'Add Application',
  });

  const validator = initFormValidation(form);
  const companyInput = document.getElementById('company');
  const roleInput = document.getElementById('role');
  const dateInput = document.getElementById('application-date');
  const statusSelect = document.getElementById('status');
  const alertBox = document.getElementById('app-form-alert');
  const alertText = document.getElementById('app-form-alert-text');
  const notFoundBox = document.getElementById('edit-not-found');
  const formCard = document.getElementById('application-form-card');
  const submitBtn = form.querySelector('button[type="submit"]');

  let editingId = null;

  async function initPage() {
    if (mode === 'add') {
      if (dateInput && !dateInput.value) {
        dateInput.value = new Date().toISOString().split('T')[0];
      }
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get('id');

    if (!requestedId) {
      if (formCard) formCard.hidden = true;
      if (notFoundBox) notFoundBox.hidden = false;
      return;
    }

    try {
      const data = await window.ApiClient.getApplicationById(requestedId);
      const record = data.application;
      if (!record) {
        throw new Error('Application not found.');
      }
      editingId = record.id || record._id;
      companyInput.value = record.company || '';
      roleInput.value = record.role || '';
      dateInput.value = toDateInputValue(record.applicationDate);
      statusSelect.value = record.status || 'Applied';
    } catch {
      if (formCard) formCard.hidden = true;
      if (notFoundBox) notFoundBox.hidden = false;
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (alertBox) alertBox.hidden = true;

    if (!validator.validateAll()) {
      if (alertBox && alertText) {
        alertText.textContent = 'Please complete all required application fields.';
        alertBox.hidden = false;
      }
      return;
    }

    const payload = {
      company: companyInput.value.trim(),
      role: roleInput.value.trim(),
      applicationDate: dateInput.value,
      status: statusSelect.value,
    };

    const originalText = submitBtn?.textContent;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = mode === 'add' ? 'Saving…' : 'Updating…';
    }

    try {
      if (mode === 'add') {
        await window.ApiClient.createApplication(payload);
        showToast('Application added.', 'success');
      } else {
        await window.ApiClient.updateApplication(editingId, payload);
        showToast('Application updated.', 'success');
      }
      window.location.href = 'applications.html';
    } catch (err) {
      if (alertBox && alertText) {
        alertText.textContent = err.message || 'Unable to save application.';
        alertBox.hidden = false;
      }
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText || 'Save';
      }
    }
  });

  initPage();
})();
