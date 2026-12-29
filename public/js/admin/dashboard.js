document.addEventListener('DOMContentLoaded', async () => {
  const user = await AdminUI.requireAdminSession();
  if (!user) return;
  AdminUI.renderShell('dashboard', 'Dashboard Overview', user);

  try {
    const data = await SVS.api('/api/admin/dashboard');
    const s = data.stats;
    document.getElementById('kpiProducts').textContent = s.totalProducts;
    document.getElementById('kpiCategories').textContent = s.totalCategories;
    document.getElementById('kpiCustomers').textContent = s.totalCustomers;
    document.getElementById('kpiPending').textContent = s.pendingEnquiries;
    document.getElementById('totalEnquiriesBadge').textContent = `${s.totalEnquiries} Total`;

    // Enquiries per month Chart.js bar chart
    const monthly = data.charts.enquiriesPerMonth || [];
    new Chart(document.getElementById('monthlyEnquiriesChart'), {
      type: 'bar',
      data: {
        labels: monthly.map((m) => m.label),
        datasets: [
          {
            label: 'Enquiries',
            data: monthly.map((m) => m.count),
            backgroundColor: '#0F2942',
            hoverBackgroundColor: '#F97316',
            borderRadius: 8,
            maxBarThickness: 44,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#091b2d',
            padding: 10,
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0 },
            grid: { color: '#e2e8f0' },
          },
          x: {
            grid: { display: false },
          },
        },
      },
    });

    // Status breakdown doughnut chart
    const statusData = data.charts.byStatus || [];
    const statusColors = {
      Pending: '#f59e0b',
      'In Review': '#3b82f6',
      Quoted: '#6366f1',
      Approved: '#16a34a',
      Rejected: '#dc2626',
      Completed: '#0d9488',
    };
    new Chart(document.getElementById('statusChart'), {
      type: 'doughnut',
      data: {
        labels: statusData.map((r) => r.status),
        datasets: [
          {
            data: statusData.map((r) => r.count),
            backgroundColor: statusData.map((r) => statusColors[r.status] || '#64748b'),
            borderWidth: 2,
            borderColor: '#fff',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12, padding: 12 } },
        },
      },
    });

    // Recent enquiries table
    const tbody = document.getElementById('recentEnquiriesBody');
    const recent = data.recentEnquiries || [];
    if (!recent.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted">No enquiries yet.</td></tr>';
      return;
    }

    tbody.innerHTML = recent
      .map(
        (e) => `
        <tr>
          <td class="ps-4 fw-semibold text-navy">${SVS.escapeHtml(e.reference_no)}</td>
          <td>
            <div class="fw-semibold small">${SVS.escapeHtml(e.customer_name)}</div>
            <div class="text-muted" style="font-size:0.75rem;">${SVS.escapeHtml(e.customer_phone)}</div>
          </td>
          <td><span class="badge bg-light text-dark border">${SVS.escapeHtml(SVS.typeLabel(e.type))}</span></td>
          <td class="small text-muted">${SVS.formatDate(e.created_at)}</td>
          <td class="tabular-nums fw-semibold">${e.quoted_total ? SVS.formatINR(e.quoted_total) : '—'}</td>
          <td><span class="status-badge ${SVS.statusBadgeClass(e.status)}">${SVS.escapeHtml(e.status)}</span></td>
          <td class="pe-4 text-end">
            <a href="/admin/enquiries.html?open=${e.id}" class="btn btn-sm btn-outline-orange">Review</a>
          </td>
        </tr>
      `
      )
      .join('');
  } catch (err) {
    SVS.toast(err.message, 'danger');
  }
});
