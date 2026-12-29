document.addEventListener('DOMContentLoaded', async () => {
  const wrap = document.getElementById('compareTableWrap');
  const sel = document.getElementById('compareAddSelect');

  // Populate dropdown with all products
  try {
    const all = await SVS.api('/api/products?limit=100&sort=name_asc');
    sel.innerHTML =
      '<option value="">Select a product to add...</option>' +
      (all.products || [])
        .map(
          (p) =>
            `<option value="${p.id}">${SVS.escapeHtml(p.name)} (${SVS.escapeHtml(p.category_name)} — ${SVS.formatINR(p.price)} ${SVS.escapeHtml(p.unit)})</option>`
        )
        .join('');
  } catch {
    // ignore
  }

  async function renderComparison() {
    const ids = SVS.getCompareIds();
    if (!ids.length) {
      wrap.innerHTML = `
        <div class="svs-empty-state">
          <i class="bi bi-arrow-left-right"></i>
          <h2 class="h5 fw-bold text-navy">No products selected for comparison</h2>
          <p class="small text-muted mb-3">Pick up to 3 products using the dropdown above or click the compare icon on any product card.</p>
          <a href="/products.html" class="btn btn-orange btn-sm">Browse Products</a>
        </div>
      `;
      return;
    }

    try {
      const data = await SVS.api(`/api/products/compare?ids=${ids.join(',')}`);
      const products = data.products || [];
      const specKeys = data.specKeys || [];

      if (!products.length) {
        SVS.setCompareIds([]);
        renderComparison();
        return;
      }

      const specVal = (p, key) => {
        const found = (p.specs || []).find((s) => s.spec_key === key);
        return found ? SVS.escapeHtml(found.spec_value) : '<span class="text-muted">—</span>';
      };

      wrap.innerHTML = `
        <div class="svs-card overflow-hidden">
          <div class="table-responsive">
            <table class="table table-bordered align-middle mb-0">
              <thead class="bg-light">
                <tr>
                  <th style="width:200px;" class="p-3 text-navy">Product</th>
                  ${products
                    .map(
                      (p) => `
                    <th class="p-3 text-center" style="min-width:220px;">
                      <div class="text-end mb-1">
                        <button type="button" class="btn btn-sm btn-link text-danger p-0 js-rm-cmp" data-id="${p.id}" title="Remove">
                          <i class="bi bi-x-circle fs-6"></i>
                        </button>
                      </div>
                      <img src="${SVS.escapeHtml(p.primary_image)}" alt="${SVS.escapeHtml(p.name)}" class="rounded mb-2" style="width:140px;height:98px;object-fit:cover;" />
                      <div class="small text-orange fw-semibold">${SVS.escapeHtml(p.category_name)}</div>
                      <div class="fw-bold text-navy"><a href="/product-detail.html?id=${p.id}" class="text-decoration-none text-navy">${SVS.escapeHtml(p.name)}</a></div>
                    </th>
                  `
                    )
                    .join('')}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th class="bg-light small ps-3">Indicative Price</th>
                  ${products
                    .map(
                      (p) => `<td class="text-center"><span class="fs-5 fw-bold text-navy tabular-nums">${SVS.formatINR(p.price)}</span><div class="small text-muted">${SVS.escapeHtml(p.unit)}</div></td>`
                    )
                    .join('')}
                </tr>
                <tr>
                  <th class="bg-light small ps-3">Availability</th>
                  ${products
                    .map(
                      (p) => `<td class="text-center"><span class="badge ${SVS.stockBadgeClass(p.stock_status)}">${SVS.escapeHtml(p.stock_status)}</span></td>`
                    )
                    .join('')}
                </tr>
                <tr>
                  <th class="bg-light small ps-3">SKU</th>
                  ${products.map((p) => `<td class="text-center small fw-semibold">${SVS.escapeHtml(p.sku)}</td>`).join('')}
                </tr>
                ${specKeys
                  .map(
                    (key) => `
                  <tr>
                    <th class="bg-light small ps-3">${SVS.escapeHtml(key)}</th>
                    ${products.map((p) => `<td class="text-center small">${specVal(p, key)}</td>`).join('')}
                  </tr>
                `
                  )
                  .join('')}
                <tr>
                  <th class="bg-light small ps-3">Action</th>
                  ${products
                    .map(
                      (p) => `<td class="text-center p-3">
                        <a href="/request-quote.html?product=${p.id}" class="btn btn-sm btn-orange w-100 mb-1"><i class="bi bi-file-earmark-text me-1"></i>Request Quote</a>
                        <a href="/product-detail.html?id=${p.id}" class="btn btn-sm btn-outline-navy w-100">View Details</a>
                      </td>`
                    )
                    .join('')}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      `;

      wrap.querySelectorAll('.js-rm-cmp').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = Number(btn.dataset.id);
          SVS.setCompareIds(SVS.getCompareIds().filter((x) => x !== id));
          renderComparison();
        });
      });
    } catch (err) {
      wrap.innerHTML = `<div class="alert alert-danger">${SVS.escapeHtml(err.message)}</div>`;
    }
  }

  document.getElementById('compareAddBtn').addEventListener('click', () => {
    const id = Number(sel.value);
    if (!id) {
      SVS.toast('Please select a product first.', 'warning');
      return;
    }
    const ids = SVS.getCompareIds();
    if (ids.includes(id)) {
      SVS.toast('Product is already in comparison.', 'info');
      return;
    }
    if (ids.length >= 3) {
      SVS.toast('Maximum 3 products can be compared at once.', 'warning');
      return;
    }
    SVS.setCompareIds([...ids, id]);
    sel.value = '';
    renderComparison();
  });

  document.getElementById('compareClearBtn').addEventListener('click', () => {
    SVS.setCompareIds([]);
    renderComparison();
  });

  renderComparison();
});
