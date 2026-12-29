document.addEventListener('DOMContentLoaded', async () => {
  const user = await SVS.getCurrentUser();

  // =========================================================================
  // Enquiry Submission Forms (Quotation / Bulk Order / Custom Size)
  // =========================================================================
  const form = document.getElementById('enquiryForm');
  if (form) {
    const type = form.dataset.enquiryType;
    const authBox = document.getElementById('authPromptBox');
    const submitBtn = document.getElementById('submitEnqBtn');

    if (!user) {
      authBox?.classList.remove('d-none');
    } else {
      document.getElementById('enqName').value = user.name || '';
      document.getElementById('enqPhone').value = user.phone || '';
      document.getElementById('enqEmail').value = user.email || '';
      if (document.getElementById('enqLocation') && user.address) {
        document.getElementById('enqLocation').value = user.address;
      }
    }

    let catalog = [];
    const itemsList = document.getElementById('enqItemsList');

    function addProductRow(selectedId = '', qty = 100) {
      if (!itemsList) return;
      const row = document.createElement('div');
      row.className = 'row g-2 align-items-center enq-item-row p-2 bg-light rounded border';
      row.innerHTML = `
        <div class="col-md-7">
          <select class="form-select form-select-sm enq-prod-select" required>
            <option value="">Choose a product...</option>
            ${catalog
              .map(
                (p) =>
                  `<option value="${p.id}" data-unit="${SVS.escapeHtml(p.unit)}" ${Number(selectedId) === p.id ? 'selected' : ''}>
                    ${SVS.escapeHtml(p.name)} — ${SVS.formatINR(p.price)} ${SVS.escapeHtml(p.unit)}
                  </option>`
              )
              .join('')}
          </select>
        </div>
        <div class="col-7 col-md-3">
          <div class="input-group input-group-sm">
            <input type="number" step="0.01" min="1" class="form-control enq-prod-qty" value="${qty}" required placeholder="Qty" />
            <span class="input-group-text enq-prod-unit">qty</span>
          </div>
        </div>
        <div class="col-5 col-md-2 text-end">
          <button type="button" class="btn btn-sm btn-outline-danger js-rm-item w-100"><i class="bi bi-trash"></i></button>
        </div>
      `;

      const sel = row.querySelector('.enq-prod-select');
      const unitSpan = row.querySelector('.enq-prod-unit');
      const syncUnit = () => {
        const opt = sel.selectedOptions[0];
        unitSpan.textContent = (opt?.dataset.unit || 'qty').replace(/^per\s+/i, '');
      };
      sel.addEventListener('change', syncUnit);
      syncUnit();

      row.querySelector('.js-rm-item').addEventListener('click', () => {
        if (itemsList.querySelectorAll('.enq-item-row').length > 1) {
          row.remove();
        } else {
          SVS.toast('At least one product row is required.', 'warning');
        }
      });

      itemsList.appendChild(row);
    }

    if (itemsList) {
      try {
        const data = await SVS.api('/api/products?limit=100&sort=name_asc');
        catalog = data.products || [];
      } catch {
        catalog = [];
      }

      const params = new URLSearchParams(window.location.search);
      const preselectId = params.get('product');
      const fromWishlist = params.get('from') === 'wishlist';

      if (fromWishlist && user) {
        try {
          const wData = await SVS.api('/api/wishlist');
          if (wData.items?.length) {
            wData.items.forEach((it) => addProductRow(it.id, 100));
          } else {
            addProductRow('', 100);
          }
        } catch {
          addProductRow('', 100);
        }
      } else {
        addProductRow(preselectId || '', preselectId ? 100 : 100);
      }

      document.getElementById('addEnqItemBtn')?.addEventListener('click', () => addProductRow('', 50));
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!user) {
        SVS.toast('Please log in first to submit your enquiry.', 'warning');
        setTimeout(() => {
          window.location.href = `/login.html?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
        }, 650);
        return;
      }

      const payload = {
        type,
        customer_name: document.getElementById('enqName').value.trim(),
        customer_phone: document.getElementById('enqPhone').value.trim(),
        customer_email: document.getElementById('enqEmail').value.trim(),
        delivery_location: document.getElementById('enqLocation')?.value.trim() || '',
        required_date: document.getElementById('enqReqDate')?.value || null,
        message: document.getElementById('enqMessage')?.value.trim() || '',
      };

      if (type === 'quotation' || type === 'bulk_order') {
        const items = [];
        document.querySelectorAll('.enq-item-row').forEach((r) => {
          const pid = Number(r.querySelector('.enq-prod-select').value);
          const qty = Number(r.querySelector('.enq-prod-qty').value);
          if (pid && qty > 0) items.push({ product_id: pid, quantity: qty });
        });
        if (!items.length) {
          SVS.toast('Please select at least one valid product and quantity.', 'warning');
          return;
        }
        payload.items = items;
      } else {
        payload.custom_product_type = document.getElementById('customProductType').value;
        payload.custom_dimensions = document.getElementById('customDimensions').value.trim();
        payload.custom_quantity = Number(document.getElementById('customQuantity').value);
        payload.custom_unit = document.getElementById('customUnit').value;
      }

      submitBtn.disabled = true;
      try {
        const res = await SVS.api('/api/enquiries', { method: 'POST', body: payload });
        SVS.toast(res.message);
        setTimeout(() => (window.location.href = '/my-enquiries.html'), 700);
      } catch (err) {
        SVS.toast(err.message, 'danger');
        submitBtn.disabled = false;
      }
    });
  }

  // =========================================================================
  // My Enquiries Tracker Page
  // =========================================================================
  const myList = document.getElementById('myEnquiriesList');
  if (myList) {
    if (!user) {
      myList.innerHTML = `
        <div class="svs-empty-state">
          <i class="bi bi-clock-history"></i>
          <h2 class="h5 fw-bold text-navy">Log in to track your enquiries</h2>
          <p class="small text-muted mb-3">View quotations, admin replies, and live status updates.</p>
          <a href="/login.html?next=/my-enquiries.html" class="btn btn-orange btn-sm">Login / Register</a>
        </div>`;
      return;
    }

    const STEPS = ['Pending', 'In Review', 'Quoted', 'Approved', 'Completed'];
    let typeFilter = '';

    function renderStepper(status) {
      if (status === 'Rejected') {
        return `
          <div class="svs-stepper">
            <div class="svs-step done"><div class="svs-step-dot"><i class="bi bi-check"></i></div><div class="svs-step-label">Pending</div></div>
            <div class="svs-step done"><div class="svs-step-dot"><i class="bi bi-check"></i></div><div class="svs-step-label">In Review</div></div>
            <div class="svs-step rejected"><div class="svs-step-dot"><i class="bi bi-x-lg"></i></div><div class="svs-step-label text-danger">Rejected</div></div>
          </div>`;
      }
      const curIdx = STEPS.indexOf(status);
      return `
        <div class="svs-stepper" aria-label="Status tracker">
          ${STEPS.map((st, idx) => {
            const cls = idx < curIdx ? 'done' : idx === curIdx ? 'current' : '';
            const icon = idx < curIdx ? '<i class="bi bi-check"></i>' : idx + 1;
            return `<div class="svs-step ${cls}">
              <div class="svs-step-dot">${icon}</div>
              <div class="svs-step-label">${st}</div>
            </div>`;
          }).join('')}
        </div>`;
    }

    async function loadMine() {
      try {
        const qs = typeFilter ? `?type=${typeFilter}` : '';
        const data = await SVS.api(`/api/enquiries/mine${qs}`);
        const list = data.enquiries || [];
        if (!list.length) {
          myList.innerHTML = `
            <div class="svs-empty-state">
              <i class="bi bi-envelope-paper"></i>
              <h2 class="h5 fw-bold text-navy">No enquiries found</h2>
              <p class="small text-muted mb-3">Submit a quotation, bulk order, or custom size request to track it here.</p>
              <a href="/request-quote.html" class="btn btn-orange btn-sm">Request Quotation</a>
            </div>`;
          return;
        }

        myList.innerHTML = list
          .map(
            (e) => `
          <article class="svs-card p-3 p-md-4 mb-4">
            <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 pb-3 border-bottom">
              <div>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                  <span class="fw-bold text-navy fs-6">${SVS.escapeHtml(e.reference_no)}</span>
                  <span class="badge bg-light text-dark border">${SVS.typeLabel(e.type)}</span>
                  <span class="status-badge ${SVS.statusBadgeClass(e.status)}">${SVS.escapeHtml(e.status)}</span>
                </div>
                <div class="small text-muted mt-1">
                  Submitted on ${SVS.formatDate(e.created_at)}
                  ${e.delivery_location ? ` &bull; <i class="bi bi-geo-alt"></i> ${SVS.escapeHtml(e.delivery_location)}` : ''}
                  ${e.required_date ? ` &bull; Required: ${SVS.escapeHtml(e.required_date)}` : ''}
                </div>
              </div>
              <div class="text-md-end">
                ${
                  e.quoted_total
                    ? `<div class="small text-muted">Quoted Total</div><div class="fs-5 fw-bold text-success tabular-nums">${SVS.formatINR(e.quoted_total)}</div>`
                    : '<span class="small text-muted fst-italic">Awaiting Quote</span>'
                }
              </div>
            </div>

            ${renderStepper(e.status)}

            ${
              e.items?.length
                ? `<div class="table-responsive mt-3">
                    <table class="table table-sm table-bordered mb-0">
                      <thead class="table-light small"><tr><th>Product</th><th>Quantity</th><th>Unit</th></tr></thead>
                      <tbody>
                        ${e.items
                          .map(
                            (it) => `<tr class="small">
                              <td class="fw-semibold">${SVS.escapeHtml(it.product_name_snapshot)}</td>
                              <td class="tabular-nums">${it.quantity}</td>
                              <td>${SVS.escapeHtml(it.unit)}</td>
                            </tr>`
                          )
                          .join('')}
                      </tbody>
                    </table>
                  </div>`
                : ''
            }

            ${
              e.type === 'custom_size'
                ? `<div class="bg-light rounded p-3 mt-3 small border">
                    <strong>Custom Material:</strong> ${SVS.escapeHtml(e.custom_product_type)}<br/>
                    <strong>Dimensions:</strong> ${SVS.escapeHtml(e.custom_dimensions)}<br/>
                    <strong>Quantity:</strong> ${e.custom_quantity || '—'} ${SVS.escapeHtml(e.custom_unit || '')}
                  </div>`
                : ''
            }

            ${e.message ? `<div class="small text-secondary mt-3"><strong>Your note:</strong> ${SVS.escapeHtml(e.message)}</div>` : ''}

            ${
              e.replies?.length
                ? `<div class="mt-3 pt-3 border-top">
                    <div class="small fw-bold text-navy mb-2"><i class="bi bi-chat-dots text-orange me-1"></i>Replies from Sri Velan Steels</div>
                    ${e.replies
                      .map(
                        (r) => `
                        <div class="bg-orange-soft border border-warning border-opacity-25 rounded-3 p-3 mb-2">
                          <div class="d-flex justify-content-between small mb-1">
                            <strong class="text-navy">${SVS.escapeHtml(r.admin_name || 'Sales Desk')}</strong>
                            <span class="text-muted">${SVS.formatDate(r.created_at)}</span>
                          </div>
                          <p class="small mb-1">${SVS.escapeHtml(r.message)}</p>
                          ${r.quoted_price ? `<span class="badge bg-success">Quoted Price: ${SVS.formatINR(r.quoted_price)}</span>` : ''}
                        </div>
                      `
                      )
                      .join('')}
                  </div>`
                : ''
            }
          </article>
        `
          )
          .join('');
      } catch (err) {
        myList.innerHTML = `<div class="alert alert-danger">${SVS.escapeHtml(err.message)}</div>`;
      }
    }

    document.querySelectorAll('.js-my-filter').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.js-my-filter').forEach((b) => {
          b.classList.remove('active', 'btn-navy');
          b.classList.add('btn-outline-navy');
        });
        btn.classList.add('active', 'btn-navy');
        btn.classList.remove('btn-outline-navy');
        typeFilter = btn.dataset.type;
        loadMine();
      });
    });

    loadMine();
  }
});
