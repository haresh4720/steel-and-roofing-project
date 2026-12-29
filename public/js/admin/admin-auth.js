document.addEventListener('DOMContentLoaded', async () => {
  // Redirect if already logged in as admin
  try {
    const res = await SVS.api('/api/auth/me');
    if (res.user?.role === 'admin') {
      window.location.href = '/admin/index.html';
      return;
    }
  } catch {
    // not logged in
  }

  const form = document.getElementById('adminLoginForm');
  const errBox = document.getElementById('adminLoginError');
  const submitBtn = document.getElementById('adminLoginBtn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.classList.add('d-none');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Signing in...';

    try {
      const email = document.getElementById('adminEmail').value.trim();
      const password = document.getElementById('adminPassword').value;
      await SVS.api('/api/auth/admin/login', {
        method: 'POST',
        body: { email, password },
      });
      SVS.toast('Admin login successful!');
      setTimeout(() => (window.location.href = '/admin/index.html'), 350);
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove('d-none');
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="bi bi-shield-lock me-2"></i>Sign In to Dashboard';
    }
  });
});
