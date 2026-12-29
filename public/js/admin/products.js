document.addEventListener('DOMContentLoaded', async () => {
  const user = await AdminUI.requireAdminSession();
  if (!user) return;
  AdminUI.renderShell('products', 'Product Management', user);

  const modal = new bootstrap.Modal(document.getElementById('productModal'));
  let categories = [];
  let products = [];

  async function loadCategories() {
    const data = await SVS.api('/api/admin/categories');
    categories = data.categories || [];
    const filterSel = document.getElementById('prodCategoryFilter');
    const formSel = document.getElementById('prodCategory');
    filterSel.innerHTML =
      '<option value="">All Categories</option>' +
      categories.map((c) => `<option value="${c.id}">${SVS.escapeHtml(c.name)}</option>`).join('');
    formSel.innerHTML = categories.map((c) => `<option value="${c.id}">${SVS.escapeHtml(c.name)}</option>`).join('');
  }

  async function loadProducts() {
    try {
      const search = document.getElementById('prodSearch').value.trim();
      const category = document.getElementById('prodCategoryFilter').value;
      const params = new URLSearchParams({ limit: '100' });
      if (search) params.set('search', search);
      if (category) params.set('category', category);

      const data = await SVS.api(`/api/admin/products?${params.toString()}`);
      products = data.products || [];
      const tbody = document.getElementById('productsBody');
      if (!products.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-muted">No products found.</td></tr>';
        return;
      }
      tbody.innerHTML = products
        .map(
          (p) => `
          <tr>
            <td class="ps-4">
              <div class="d-flex align-items-center gap-3">
                <img src="${SVS.escapeHtml(p.primary_image || '/images/cat-structural-steel.jpg')}" alt="${SVS.escapeHtml(p.name)}" class="admin-img-thumb" />
                <div>
                  <div class="fw-semibold text-navy small">${SVS.escapeHtml(p.name)}</div>
                  <div class="text-muted" style="font-size:0.75rem;">${SVS.escapeHtml(p.sku)} &bull; ${p.images?.length || 0} img</div>
                </div>
              </div>
            </td>
            <td class="small">${SVS.escapeHtml(p.category_name)}</td>
            <td class="tabular-nums small"><strong class="text-navy">${SVS.formatINR(p.price)}</strong><div class="text-muted" style="font-size:0.72rem;">${SVS.escapeHtml(p.unit)}</div></td>
            <td><span class="badge ${SVS.stockBadgeClass(p.stock_status)}">${SVS.escapeHtml(p.stock_status)}</span></td>
            <td>
              <div class="form-check form-switch mb-0">
                <input class="form-check-input js-toggle-featured" type="checkbox" data-id="${p.id}" ${p.is_featured ? 'checked' : ''} aria-label="Toggle featured" />
              </div>
            </td>
            <td class="pe-4 text-end text-nowrap">
              <button class="btn btn-sm btn-outline-navy me-1 js-edit-prod" data-id="${p.id}"><i class="bi bi-pencil"></i></button>
              <button class="btn btn-sm btn-outline-danger js-del-prod" data-id="${p.id}"><i class="bi bi-trash"></i></button>
            </td>
          </tr>
        `
        )
        .join('');
    } catch (err) {
      SVS.toast(err.message, 'danger');
    }
  }

  function addSpecRow(key = '', value = '') {
    const row = document.createElement('div');
    row.className = 'row g-2 align-items-center spec-row';
    row.innerHTML = `
      <div class="col-5">
        <input type="text" class="form-control form-control-sm spec-key" placeholder="e.g., Thickness" value="${SVS.escapeHtml(key)}" />
      </div>
      <div class="col-6">
        <input type="text" class="form-control form-control-sm spec-val" placeholder="e.g., 0.50 mm" value="${SVS.escapeHtml(value)}" />
      </div>
      <div class="col-1 text-end">
        <button type="button" class="btn btn-sm btn-outline-danger js-rm-spec" aria-label="Remove spec"><i class="bi bi-x"></i></button>
      </div>
    `;
    row.querySelector('.js-rm-spec').addEventListener('click', () => row.remove());
    document.getElementById('specsContainer').appendChild(row);
  }

  function collectSpecs() {
    const rows = document.querySelectorAll('#specsContainer .spec-row');
    const out = [];
    rows.forEach((r) => {
      const k = r.querySelector('.spec-key').value.trim();
      const v = r.querySelector('.spec-val').value.trim();
      if (k && v) out.push({ spec_key: k, spec_value: v });
    });
    return out;
  }

  function renderExistingImages(product) {
    const wrap = document.getElementById('existingImagesWrap');
    if (!product || !product.images?.length) {
      wrap.innerHTML = '';
      return;
    }
    wrap.innerHTML = product.images
      .map(
        (img) => `
        <div class="position-relative border rounded p-1 bg-light text-center" style="width:105px;">
          <img src="${SVS.escapeHtml(img.image_url)}" alt="Product image" style="width:100%;height:70px;object-fit:cover;border-radius:4px;" />
          <div class="d-flex justify-content-between mt-1 gap-1">
            <button type="button" class="btn btn-sm py-0 px-1 ${img.is_primary ? 'btn-orange' : 'btn-outline-secondary'} js-primary-img"
                    data-prod="${product.id}" data-img="${img.id}" title="Set primary" style="font-size:0.68rem;">
              ${img.is_primary ? 'Main' : 'Set'}
            </button>
            <button type="button" class="btn btn-sm py-0 px-1 btn-outline-danger js-del-img"
                    data-prod="${product.id}" data-img="${img.id}" title="Delete image" style="font-size:0.68rem;">
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </div>
      `
      )
      .join('');
  }

  document.getElementById('addSpecRowBtn').addEventListener('click', () => addSpecRow());

  document.getElementById('addProductBtn').addEventListener('click', () => {
    document.getElementById('productModalTitle').textContent = 'Add New Product';
    document.getElementById('productForm').reset();
    document.getElementById('prodId').value = '';
    document.getElementById('specsContainer').innerHTML = '';
    document.getElementById('existingImagesWrap').innerHTML = '';
    addSpecRow('Size', '');
    addSpecRow('Thickness', '');
    addSpecRow('Grade', '');
    addSpecRow('Length', '');
    modal.show();
  });

  document.getElementById('prodFilterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    loadProducts();
  });

  document.getElementById('productsBody').addEventListener('change', async (e) => {
    const toggle = e.target.closest('.js-toggle-featured');
    if (!toggle) return;
    try {
      await SVS.api(`/api/admin/products/${toggle.dataset.id}`, {
        method: 'PUT',
        body: { is_featured: toggle.checked ? 1 : 0 },
      });
      SVS.toast(toggle.checked ? 'Marked as featured.' : 'Removed from featured.');
    } catch (err) {
      toggle.checked = !toggle.checked;
      SVS.toast(err.message, 'danger');
    }
  });

  document.getElementById('productsBody').addEventListener('click', async (e) => {
    const editBtn = e.target.closest('.js-edit-prod');
    if (editBtn) {
      const p = products.find((x) => x.id === Number(editBtn.dataset.id));
      if (!p) return;
      document.getElementById('productModalTitle').textContent = `Edit Product — ${p.sku}`;
      document.getElementById('prodId').value = p.id;
      document.getElementById('prodName').value = p.name;
      document.getElementById('prodSku').value = p.sku;
      document.getElementById('prodCategory').value = p.category_id;
      document.getElementById('prodPrice').value = p.price;
      document.getElementById('prodUnit').value = p.unit;
      document.getElementById('prodStock').value = p.stock_status;
      document.getElementById('prodFeatured').checked = Boolean(p.is_featured);
      document.getElementById('prodDesc').value = p.description || '';
      document.getElementById('prodImagesInput').value = '';

      const specWrap = document.getElementById('specsContainer');
      specWrap.innerHTML = '';
      if (p.specs?.length) {
        p.specs.forEach((s) => addSpecRow(s.spec_key, s.spec_value));
      } else {
        addSpecRow('Size', '');
      }
      renderExistingImages(p);
      modal.show();
      return;
    }

    const delBtn = e.target.closest('.js-del-prod');
    if (delBtn) {
      if (!confirm('Delete this product permanently?')) return;
      try {
        const res = await SVS.api(`/api/admin/products/${delBtn.dataset.id}`, { method: 'DELETE' });
        SVS.toast(res.message);
        loadProducts();
      } catch (err) {
        SVS.toast(err.message, 'danger');
      }
    }
  });

  document.getElementById('existingImagesWrap').addEventListener('click', async (e) => {
    const primaryBtn = e.target.closest('.js-primary-img');
    if (primaryBtn) {
      try {
        await SVS.api(`/api/admin/products/${primaryBtn.dataset.prod}/images/${primaryBtn.dataset.img}/primary`, {
          method: 'PUT',
        });
        SVS.toast('Primary image updated.');
        await loadProducts();
        const updated = products.find((x) => x.id === Number(primaryBtn.dataset.prod));
        renderExistingImages(updated);
      } catch (err) {
        SVS.toast(err.message, 'danger');
      }
      return;
    }

    const delImgBtn = e.target.closest('.js-del-img');
    if (delImgBtn) {
      if (!confirm('Remove this image?')) return;
      try {
        await SVS.api(`/api/admin/products/${delImgBtn.dataset.prod}/images/${delImgBtn.dataset.img}`, {
          method: 'DELETE',
        });
        SVS.toast('Image removed.');
        await loadProducts();
        const updated = products.find((x) => x.id === Number(delImgBtn.dataset.prod));
        renderExistingImages(updated);
      } catch (err) {
        SVS.toast(err.message, 'danger');
      }
    }
  });

  document.getElementById('productForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const saveBtn = document.getElementById('saveProductBtn');
    saveBtn.disabled = true;

    const id = document.getElementById('prodId').value;
    const files = document.getElementById('prodImagesInput').files;
    const specs = collectSpecs();

    try {
      if (!id) {
        const fd = new FormData();
        fd.append('category_id', document.getElementById('prodCategory').value);
        fd.append('name', document.getElementById('prodName').value.trim());
        fd.append('sku', document.getElementById('prodSku').value.trim());
        fd.append('price', document.getElementById('prodPrice').value);
        fd.append('unit', document.getElementById('prodUnit').value.trim());
        fd.append('stock_status', document.getElementById('prodStock').value);
        fd.append('is_featured', document.getElementById('prodFeatured').checked ? '1' : '0');
        fd.append('description', document.getElementById('prodDesc').value.trim());
        fd.append('specs', JSON.stringify(specs));
        Array.from(files).forEach((f) => fd.append('images', f));

        const res = await SVS.api('/api/admin/products', { method: 'POST', body: fd });
        SVS.toast(res.message);
      } else {
        const payload = {
          category_id: Number(document.getElementById('prodCategory').value),
          name: document.getElementById('prodName').value.trim(),
          sku: document.getElementById('prodSku').value.trim(),
          price: Number(document.getElementById('prodPrice').value),
          unit: document.getElementById('prodUnit').value.trim(),
          stock_status: document.getElementById('prodStock').value,
          is_featured: document.getElementById('prodFeatured').checked ? 1 : 0,
          description: document.getElementById('prodDesc').value.trim(),
          specs,
        };
        const res = await SVS.api(`/api/admin/products/${id}`, { method: 'PUT', body: payload });
        if (files && files.length > 0) {
          const fd = new FormData();
          Array.from(files).forEach((f) => fd.append('images', f));
          await SVS.api(`/api/admin/products/${id}/images`, { method: 'POST', body: fd });
        }
        SVS.toast(res.message);
      }

      modal.hide();
      await loadProducts();
    } catch (err) {
      SVS.toast(err.message, 'danger');
    } finally {
      saveBtn.disabled = false;
    }
  });

  await loadCategories();
  await loadProducts();
});
