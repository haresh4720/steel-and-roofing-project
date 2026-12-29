document.addEventListener('DOMContentLoaded', async () => {
  const user = await AdminUI.requireAdminSession();
  if (!user) return;
  AdminUI.renderShell('feedback', 'Feedback Moderation', user);

  let currentFilter = '';

  async function load() {
    try {
      const qs = currentFilter ? `?status=${currentFilter}` : '';
      const data = await SVS.api(`/api/admin/feedback${qs}`);
      const rows = data.feedback || [];
      const tbody = document.getElementById('feedbackBody');
      if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-muted">No reviews found in this filter.</td></tr>';
        return;
      }
      tbody.innerHTML = rows
        .map(
          (f) => `
          <tr>
            <td class="ps-4">
              <div class="fw-semibold small text-navy">${SVS.escapeHtml(f.customer_name)}</div>
              <div class="text-muted" style="font-size:0.75rem;">${SVS.escapeHtml(f.company_name || f.customer_email)}</div>
            </td>
            <td class="small">
              <span class="badge bg-light text-dark border text-capitalize">${SVS.escapeHtml(f.feedback_type)}</span>
              ${f.product_name ? `<div class="mt-1 text-muted">${SVS.escapeHtml(f.product_name)}</div>` : ''}
            </td>
            <td>${SVS.starsHtml(f.rating)}</td>
            <td class="small" style="max-width:340px;">${SVS.escapeHtml(f.comment)}</td>
            <td>
              ${
                f.is_approved
                  ? '<span class="badge bg-success-subtle text-success">Approved</span>'
                  : '<span class="badge bg-warning-subtle text-warning-emphasis">Pending / Hidden</span>'
              }
            </td>
            <td class="pe-4 text-end text-nowrap">
              <button class="btn btn-sm ${f.is_approved ? 'btn-outline-secondary' : 'btn-success'} me-1 js-toggle-fb"
                      data-id="${f.id}" data-approve="${f.is_approved ? 0 : 1}">
                ${f.is_approved ? '<i class="bi bi-eye-slash"></i> Hide' : '<i class="bi bi-check-lg"></i> Approve'}
              </button>
              <button class="btn btn-sm btn-outline-danger js-del-fb" data-id="${f.id}" title="Delete review">
                <i class="bi bi-trash"></i>
              </button>
            </td>
          </tr>
        `
        )
        .join('');
    } catch (err) {
      SVS.toast(err.message, 'danger');
    }
  }

  document.querySelectorAll('.js-fb-filter').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.js-fb-filter').forEach((b) => {
        b.classList.remove('active', 'btn-navy');
        b.classList.add('btn-outline-navy');
      });
      btn.classList.add('active', 'btn-navy');
      btn.classList.remove('btn-outline-navy');
      currentFilter = btn.dataset.status;
      load();
    });
  });

  document.getElementById('feedbackBody').addEventListener('click', async (e) => {
    const toggleBtn = e.target.closest('.js-toggle-fb');
    if (toggleBtn) {
      try {
        const res = await SVS.api(`/api/admin/feedback/${toggleBtn.dataset.id}`, {
          method: 'PATCH',
          body: { is_approved: Number(toggleBtn.dataset.approve) },
        });
        SVS.toast(res.message);
        load();
      } catch (err) {
        SVS.toast(err.message, 'danger');
      }
      return;
    }

    const delBtn = e.target.closest('.js-del-fb');
    if (delBtn) {
      if (!confirm('Delete this review permanently?')) return;
      try {
        const res = await SVS.api(`/api/admin/feedback/${delBtn.dataset.id}`, { method: 'DELETE' });
        SVS.toast(res.message);
        load();
      } catch (err) {
        SVS.toast(err.message, 'danger');
      }
    }
  });

  load();
});
