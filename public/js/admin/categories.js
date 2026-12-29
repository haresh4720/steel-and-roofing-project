document.addEventListener('DOMContentLoaded', async () => {
  const user = await AdminUI.requireAdminSession();
  if (!user) return;
  AdminUI.renderShell('categories', 'Category Management', user);

  const modal = new bootstrap.Modal(document.getElementById('categoryModal'));
  let categories = [];

  async function load() {
    try {
      const data = await SVS.api('/api/admin/categories');
      categories = data.categories || [];
      const tbody = document.getElementById('categoriesBody');
      if (!categories.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-muted">No categories yet.</td></tr>';
        return;
      }
      tbody.innerHTML = categories
        .map(
          (c) => `
          <tr>
            <td class="ps-4">
              <img src="${SVS.escapeHtml(c.image_url || '/images/cat-structural-steel.jpg')}" alt="${SVS.escapeHtml(c.name)}" class="admin-img-thumb" />
            </td>
            <td class="fw-semibold text-navy">${SVS.escapeHtml(c.name)}<div class="small text-muted fw-normal">${SVS.escapeHtml(c.slug)}</div></td>
            <td class="small text-muted" style="max-width:320px;">${SVS.escapeHtml(c.description || '—')}</td>
            <td><span class="badge bg-light text-dark border">${c.product_count} products</span></td>
            <td class="small">${c.sort_order}</td>
            <td class="pe-4 text-end">
              <button class="btn btn-sm btn-outline-navy me-1 js-edit-cat" data-id="${c.id}"><i class="bi bi-pencil"></i></button>
              <button class="btn btn-sm btn-outline-danger js-del-cat" data-id="${c.id}"><i class="bi bi-trash"></i></button>
            </td>
          </tr>
        `
        )
        .join('');
    } catch (err) {
      SVS.toast(err.message, 'danger');
    }
  }

  document.getElementById('addCategoryBtn').addEventListener('click', () => {
    document.getElementById('categoryModalTitle').textContent = 'Add Category';
    document.getElementById('categoryForm').reset();
    document.getElementById('catId').value = '';
    modal.show();
  });

  document.getElementById('categoriesBody').addEventListener('click', async (e) => {
    const editBtn = e.target.closest('.js-edit-cat');
    if (editBtn) {
      const cat = categories.find((c) => c.id === Number(editBtn.dataset.id));
      if (!cat) return;
      document.getElementById('categoryModalTitle').textContent = 'Edit Category';
      document.getElementById('catId').value = cat.id;
      document.getElementById('catName').value = cat.name;
      document.getElementById('catDesc').value = cat.description || '';
      document.getElementById('catImg').value = cat.image_url || '';
      document.getElementById('catOrder').value = cat.sort_order || 0;
      modal.show();
      return;
    }

    const delBtn = e.target.closest('.js-del-cat');
    if (delBtn) {
      const id = Number(delBtn.dataset.id);
      if (!confirm('Are you sure you want to delete this category?')) return;
      try {
        const res = await SVS.api(`/api/admin/categories/${id}`, { method: 'DELETE' });
        SVS.toast(res.message);
        load();
      } catch (err) {
        SVS.toast(err.message, 'danger');
      }
    }
  });

  document.getElementById('categoryForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('catId').value;
    const payload = {
      name: document.getElementById('catName').value.trim(),
      description: document.getElementById('catDesc').value.trim(),
      image_url: document.getElementById('catImg').value.trim(),
      sort_order: parseInt(document.getElementById('catOrder').value, 10) || 0,
    };
    try {
      const res = id
        ? await SVS.api(`/api/admin/categories/${id}`, { method: 'PUT', body: payload })
        : await SVS.api('/api/admin/categories', { method: 'POST', body: payload });
      SVS.toast(res.message);
      modal.hide();
      load();
    } catch (err) {
      SVS.toast(err.message, 'danger');
    }
  });

  load();
});
