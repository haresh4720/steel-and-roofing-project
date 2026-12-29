/* Shared Admin Sidebar, Auth Guard & Logout */
const AdminUI = (() => {
  async function requireAdminSession() {
    try {
      const res = await SVS.api('/api/auth/me');
      if (!res.user || res.user.role !== 'admin') {
        window.location.href = '/admin/login.html';
        return null;
      }
      return res.user;
    } catch {
      window.location.href = '/admin/login.html';
      return null;
    }
  }

  function renderShell(activeKey, title, user) {
    const links = [
      { key: 'dashboard', href: '/admin/index.html', icon: 'bi-speedometer2', label: 'Dashboard' },
      { key: 'enquiries', href: '/admin/enquiries.html', icon: 'bi-envelope-paper', label: 'Enquiries & Quotes' },
      { key: 'products', href: '/admin/products.html', icon: 'bi-box-seam', label: 'Products' },
      { key: 'categories', href: '/admin/categories.html', icon: 'bi-grid', label: 'Categories' },
      { key: 'customers', href: '/admin/customers.html', icon: 'bi-people', label: 'Customers' },
      { key: 'feedback', href: '/admin/feedback.html', icon: 'bi-star-half', label: 'Feedback' },
      { key: 'settings', href: '/admin/settings.html', icon: 'bi-gear', label: 'Settings' },
    ];

    const sidebar = document.getElementById('adminSidebar');
    if (sidebar) {
      sidebar.innerHTML = `
        <div class="admin-sidebar-brand">
          <a href="/admin/index.html" class="d-flex align-items-center gap-2 text-decoration-none text-white">
            <span class="svs-logo-badge">SVS</span>
            <div class="lh-sm">
              <div class="fw-bold small">Sri Velan Steels</div>
              <div class="text-white-50" style="font-size:0.7rem;">Admin Control Panel</div>
            </div>
          </a>
        </div>
        <nav class="py-3 flex-grow-1" aria-label="Admin sidebar navigation">
          ${links
            .map(
              (l) => `
              <a href="${l.href}" class="admin-nav-link ${activeKey === l.key ? 'active' : ''}">
                <i class="bi ${l.icon}"></i>
                <span>${l.label}</span>
              </a>
            `
            )
            .join('')}
        </nav>
        <div class="p-3 border-top border-secondary border-opacity-25">
          <a href="/index.html" target="_blank" class="btn btn-sm btn-outline-light w-100 mb-2">
            <i class="bi bi-box-arrow-up-right me-1"></i>View Storefront
          </a>
          <button type="button" class="btn btn-sm btn-danger w-100" id="adminLogoutBtn">
            <i class="bi bi-box-arrow-right me-1"></i>Logout
          </button>
        </div>
      `;
    }

    const topbar = document.getElementById('adminTopbar');
    if (topbar) {
      topbar.innerHTML = `
        <div class="d-flex align-items-center gap-3">
          <button class="btn btn-sm btn-outline-secondary d-lg-none" type="button" id="adminMenuToggle" aria-label="Toggle menu">
            <i class="bi bi-list fs-5"></i>
          </button>
          <h1 class="h5 fw-bold mb-0 text-navy">${SVS.escapeHtml(title)}</h1>
        </div>
        <div class="d-flex align-items-center gap-2">
          <span class="badge bg-orange-soft text-orange fw-semibold d-none d-sm-inline-flex align-items-center gap-1 px-2 py-2">
            <i class="bi bi-shield-check"></i>Admin
          </span>
          <span class="small fw-semibold text-secondary">${SVS.escapeHtml(user?.name || 'Admin')}</span>
        </div>
      `;
    }

    const backdrop = document.getElementById('adminBackdrop');
    document.getElementById('adminMenuToggle')?.addEventListener('click', () => {
      sidebar?.classList.toggle('open');
      backdrop?.classList.toggle('open');
    });
    backdrop?.addEventListener('click', () => {
      sidebar?.classList.remove('open');
      backdrop?.classList.remove('open');
    });

    document.getElementById('adminLogoutBtn')?.addEventListener('click', async () => {
      try {
        await SVS.api('/api/auth/logout', { method: 'POST' });
        window.location.href = '/admin/login.html';
      } catch (err) {
        SVS.toast(err.message, 'danger');
      }
    });
  }

  return { requireAdminSession, renderShell };
})();
