document.addEventListener('DOMContentLoaded', async () => {
  const user = await AdminUI.requireAdminSession();
  if (!user) return;
  AdminUI.renderShell('customers', 'Customer Management', user);

  const modal = new bootstrap.Modal(document.getElementById('customerModal'));

  async function load(search = '') {
    try {
      const qs = search ? `?search=${encodeURIComponent(search)}` : '';
      const data = await SVS.api(`/api/admin/customers${qs}`);
      const list = data.customers || [];
      const tbody = document.getElementById('customersBody');
      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-muted">No customers found.</td></tr>';
        return;
      }
      tbody.innerHTML = list
        .map(
          (c) => `
          <tr>
            <td class="ps-4 fw-semibold text-navy">${SVS.escapeHtml(c.name)}</td>
            <td class="small">${SVS.escapeHtml(c.company_name || '—')}</td>
            <td class="small">
              <div><i class="bi bi-envelope text-muted me-1"></i>${SVS.escapeHtml(c.email)}</div>
              <div><i class="bi bi-telephone text-muted me-1"></i>${SVS.escapeHtml(c.phone)}</div>
            </td>
            <td><span class="badge bg-orange-soft text-orange fw-semibold">${c.enquiry_count}</span></td>
            <td class="small text-muted">${SVS.formatDate(c.created_at)}</td>
            <td class="pe-4 text-end">
              <button class="btn btn-sm btn-outline-navy js-view-cust" data-id="${c.id}">View</button>
            </td>
          </tr>
        `
        )
        .join('');
    } catch (err) {
      SVS.toast(err.message, 'danger');
    }
  }

  document.getElementById('custSearchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    load(document.getElementById('custSearchInput').value.trim());
  });

  document.getElementById('customersBody').addEventListener('click', async (e) => {
    const btn = e.target.closest('.js-view-cust');
    if (!btn) return;
    try {
      const data = await SVS.api(`/api/admin/customers/${btn.dataset.id}`);
      const c = data.customer;
      const enqs = data.enquiries || [];
      document.getElementById('customerModalBody').innerHTML = `
        <div class="row g-3 mb-4">
          <div class="col-md-6">
            <div class="small text-muted">Full Name</div>
            <div class="fw-bold text-navy">${SVS.escapeHtml(c.name)}</div>
          </div>
          <div class="col-md-6">
            <div class="small text-muted">Company</div>
            <div class="fw-semibold">${SVS.escapeHtml(c.company_name || '—')}</div>
          </div>
          <div class="col-md-6">
            <div class="small text-muted">Email</div>
            <div>${SVS.escapeHtml(c.email)}</div>
          </div>
          <div class="col-md-6">
            <div class="small text-muted">Phone</div>
            <div>${SVS.escapeHtml(c.phone)}</div>
          </div>
          <div class="col-12">
            <div class="small text-muted">Address</div>
            <div>${SVS.escapeHtml(c.address || '—')}</div>
          </div>
        </div>
        <h3 class="h6 fw-bold border-top pt-3 mb-2">Enquiry History (${enqs.length})</h3>
        ${
          enqs.length
            ? `<div class="table-responsive"><table class="table table-sm align-middle mb-0">
                <thead><tr class="small text-muted"><th>Ref</th><th>Type</th><th>Date</th><th>Quoted</th><th>Status</th></tr></thead>
                <tbody>
                  ${enqs
                    .map(
                      (q) => `<tr>
                        <td class="fw-semibold"><a href="/admin/enquiries.html?open=${q.id}">${SVS.escapeHtml(q.reference_no)}</a></td>
                        <td class="small">${SVS.typeLabel(q.type)}</td>
                        <td class="small text-muted">${SVS.formatDate(q.created_at)}</td>
                        <td class="tabular-nums small">${q.quoted_total ? SVS.formatINR(q.quoted_total) : '—'}</td>
                        <td><span class="status-badge ${SVS.statusBadgeClass(q.status)}">${SVS.escapeHtml(q.status)}</span></td>
                      </tr>`
                    )
                    .join('')}
                </tbody>
              </table></div>`
            : '<p class="small text-muted mb-0">No enquiries submitted yet.</p>'
        }
      `;
      modal.show();
    } catch (err) {
      SVS.toast(err.message, 'danger');
    }
  });

  load();
});
