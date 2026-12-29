document.addEventListener('DOMContentLoaded', async () => {
  const user = await AdminUI.requireAdminSession();
  if (!user) return;
  AdminUI.renderShell('settings', 'Business Settings', user);

  const FIELDS = [
    'business_name',
    'brand_short',
    'tagline',
    'phone_primary',
    'phone_secondary',
    'whatsapp_number',
    'email',
    'address',
    'business_hours',
    'gst_number',
    'about_summary',
    'map_embed_url',
  ];

  try {
    const data = await SVS.api('/api/admin/settings');
    const s = data.settings || {};
    FIELDS.forEach((f) => {
      const el = document.getElementById(f);
      if (el && s[f] !== undefined) el.value = s[f];
    });
  } catch (err) {
    SVS.toast(err.message, 'danger');
  }

  document.getElementById('settingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('saveSettingsBtn');
    btn.disabled = true;
    const payload = {};
    FIELDS.forEach((f) => {
      payload[f] = document.getElementById(f).value.trim();
    });
    try {
      const res = await SVS.api('/api/admin/settings', { method: 'PUT', body: payload });
      SVS.toast(res.message);
    } catch (err) {
      SVS.toast(err.message, 'danger');
    } finally {
      btn.disabled = false;
    }
  });
});
