document.addEventListener('DOMContentLoaded', async () => {
  const user = await AdminUI.requireAdminSession();
  if (!user) return;
  AdminUI.renderShell('enquiries', 'Enquiry & Quotation Management', user);

  const modal = new bootstrap.Modal(document.getElementById('enquiryModal'));
  let enquiries = [];

  async function loadEnquiries() {
    try {
      const params = new URLSearchParams();
      const s = document.getElementById('enqSearch').value.trim();
      const t = document.getElementById('enqType').value;
      const st = document.getElementById('enqStatus').value;
      if (s) params.set('search', s);
      if (t) params.set('type', t);
      if (st) params.set('status', st);

      const data = await SVS.api(`/api/admin/enquiries?${params.toString()}`);
      enquiries = data.enquiries || [];
      const tbody = document.getElementById('enquiriesBody');
      if (!enquiries.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted">No enquiries match your filters.</td></tr>';
        return;
      }

      tbody.innerHTML = enquiries
        .map((e) => {
          const summary =
            e.type === 'custom_size'
              ? `${e.custom_product_type} (${e.custom_dimensions})`
              : e.items?.length
              ? `${e.items[0].product_name_snapshot}${e.items.length > 1 ? ` +${e.items.length - 1} more` : ''}`
              : e.message?.slice(0, 40) || '—';

          return `
            <tr>
              <td class="ps-4">
                <div class="fw-bold text-navy small">${SVS.escapeHtml(e.reference_no)}</div>
                <div class="text-muted" style="font-size:0.72rem;">${SVS.formatDate(e.created_at)}</div>
              </td>
              <td>
                <div class="fw-semibold small">${SVS.escapeHtml(e.customer_name)}</div>
                <div class="text-muted" style="font-size:0.72rem;">${SVS.escapeHtml(e.customer_phone)}</div>
              </td>
              <td><span class="badge bg-light text-dark border">${SVS.typeLabel(e.type)}</span></td>
              <td class="small text-muted" style="max-width:240px;">${SVS.escapeHtml(summary)}</td>
              <td class="tabular-nums small fw-semibold">${e.quoted_total ? SVS.formatINR(e.quoted_total) : '—'}</td>
              <td><span class="status-badge ${SVS.statusBadgeClass(e.status)}">${SVS.escapeHtml(e.status)}</span></td>
              <td class="pe-4 text-end">
                <button class="btn btn-sm btn-orange js-open-enq" data-id="${e.id}">View / Reply</button>
              </td>
            </tr>
          `;
        })
        .join('');
    } catch (err) {
      SVS.toast(err.message, 'danger');
    }
  }

  function openEnquiryModal(e) {
    document.getElementById('enqModalTitle').textContent = `${e.reference_no} — ${SVS.typeLabel(e.type)}`;
    document.getElementById('replyEnqId').value = e.id;
    document.getElementById('replyQuotedPrice').value = e.quoted_total || '';
    document.getElementById('replyStatus').value = e.status === 'Pending' ? 'Quoted' : e.status;
    document.getElementById('replyMessage').value = '';

    const itemsHtml =
      e.items?.length > 0
        ? `
        <h3 class="h6 fw-bold mt-3 mb-2">Requested Products</h3>
        <div class="table-responsive">
          <table class="table table-sm table-bordered mb-0">
            <thead class="table-light small"><tr><th>Product</th><th>Qty</th><th>Unit</th><th>Indicative Rate</th></tr></thead>
            <tbody>
              ${e.items
                .map(
                  (it) => `<tr>
                    <td class="small fw-semibold">${SVS.escapeHtml(it.product_name_snapshot)}</td>
                    <td class="small tabular-nums">${it.quantity}</td>
                    <td class="small">${SVS.escapeHtml(it.unit)}</td>
                    <td class="small tabular-nums">${it.unit_price_snapshot ? SVS.formatINR(it.unit_price_snapshot) : '—'}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>`
        : '';

    const customHtml =
      e.type === 'custom_size'
        ? `
        <div class="alert alert-info py-2 px-3 small mt-3 mb-0">
          <strong>Custom Size Request:</strong> ${SVS.escapeHtml(e.custom_product_type)}<br/>
          <strong>Dimensions:</strong> ${SVS.escapeHtml(e.custom_dimensions)}<br/>
          <strong>Quantity:</strong> ${e.custom_quantity || '—'} ${SVS.escapeHtml(e.custom_unit || '')}
        </div>`
        : '';

    const repliesHtml =
      e.replies?.length > 0
        ? e.replies
            .map(
              (r) => `
              <div class="border rounded-3 p-3 bg-light mb-2">
                <div class="d-flex justify-content-between align-items-center small mb-1">
                  <strong class="text-navy">${SVS.escapeHtml(r.admin_name || 'Admin')}</strong>
                  <span class="text-muted">${SVS.formatDate(r.created_at)}</span>
                </div>
                <p class="small mb-1">${SVS.escapeHtml(r.message)}</p>
                <div class="d-flex gap-2 align-items-center">
                  ${r.quoted_price ? `<span class="badge bg-success">Quoted: ${SVS.formatINR(r.quoted_price)}</span>` : ''}
                  ${r.status_after ? `<span class="status-badge ${SVS.statusBadgeClass(r.status_after)}">${SVS.escapeHtml(r.status_after)}</span>` : ''}
                </div>
              </div>
            `
            )
            .join('')
        : '<p class="small text-muted mb-0">No replies sent yet.</p>';

    document.getElementById('enqModalBody').innerHTML = `
      <div class="d-flex flex-wrap justify-content-between gap-2 pb-2 border-bottom">
        <div>
          <div class="fw-bold text-navy">${SVS.escapeHtml(e.customer_name)}</div>
          <div class="small text-muted">${SVS.escapeHtml(e.customer_phone)} &bull; ${SVS.escapeHtml(e.customer_email)}</div>
          ${e.delivery_location ? `<div class="small"><i class="bi bi-geo-alt text-orange me-1"></i>${SVS.escapeHtml(e.delivery_location)}</div>` : ''}
          ${e.required_date ? `<div class="small"><i class="bi bi-calendar text-orange me-1"></i>Required by: ${SVS.escapeHtml(e.required_date)}</div>` : ''}
        </div>
        <div class="text-end">
          <span class="status-badge ${SVS.statusBadgeClass(e.status)}">${SVS.escapeHtml(e.status)}</span>
          ${e.quoted_total ? `<div class="fw-bold text-success mt-1 tabular-nums">${SVS.formatINR(e.quoted_total)}</div>` : ''}
        </div>
      </div>

      ${e.message ? `<div class="mt-3"><div class="small fw-bold text-muted">Customer Message:</div><p class="small mb-0">${SVS.escapeHtml(e.message)}</p></div>` : ''}
      ${itemsHtml}
      ${customHtml}

      <div class="mt-4 pt-3 border-top">
        <h3 class="h6 fw-bold mb-2">Reply History</h3>
        ${repliesHtml}
      </div>
    `;

    modal.show();
  }

  document.getElementById('enqFilterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    loadEnquiries();
  });

  document.getElementById('enquiriesBody').addEventListener('click', (e) => {
    const btn = e.target.closest('.js-open-enq');
    if (!btn) return;
    const enq = enquiries.find((x) => x.id === Number(btn.dataset.id));
    if (enq) openEnquiryModal(enq);
  });

  document.getElementById('replyForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('replyEnqId').value;
    const btn = document.getElementById('sendReplyBtn');
    btn.disabled = true;
    try {
      const payload = {
        message: document.getElementById('replyMessage').value.trim(),
        quoted_price: document.getElementById('replyQuotedPrice').value || null,
        status: document.getElementById('replyStatus').value,
      };
      const res = await SVS.api(`/api/admin/enquiries/${id}/reply`, { method: 'POST', body: payload });
      SVS.toast(res.message);
      await loadEnquiries();
      openEnquiryModal(res.enquiry);
    } catch (err) {
      SVS.toast(err.message, 'danger');
    } finally {
      btn.disabled = false;
    }
  });

  await loadEnquiries();

  const openId = new URLSearchParams(window.location.search).get('open');
  if (openId) {
    const target = enquiries.find((x) => x.id === Number(openId));
    if (target) openEnquiryModal(target);
  }
});
