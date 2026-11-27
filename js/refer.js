/**
 * Cheapest SMM — Refer & Earn Dashboard Controller
 * Real-time stats sync, referral link copy, WhatsApp sharing, UPI withdrawal flow
 */

(function() {
  'use strict';

  const API_BASE = 'https://quicksmm-api.tivitji.workers.dev';
  let cachedStats = null;

  function getToken() {
    return localStorage.getItem('cheapest-smm_auth_token') || '';
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    } catch (_) {
      return dateStr;
    }
  }

  async function loadReferralStats() {
    const token = getToken();
    if (!token) return;

    try {
      const res = await fetch(`${API_BASE}/api/referral/stats`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!res.ok) {
        if (res.status === 401) {
          window.location.replace('login.html?session_expired=1');
          return;
        }
        throw new Error('Failed to load referral stats');
      }

      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to load referral data');

      cachedStats = data;
      renderReferralView(data);
    } catch (err) {
      console.error('loadReferralStats error:', err);
    }
  }

  function renderReferralView(data) {
    // 1. Referral Link & WhatsApp Share
    const linkInput = document.getElementById('referral-link-input');
    const waBtn = document.getElementById('btn-whatsapp-share');

    const cleanLink = data.referralLink || `https://cheapest-smm.github.io/signup.html?ref=${data.referralCode}`;
    if (linkInput) linkInput.value = cleanLink;

    if (waBtn) {
      const waText = `Hey! Join Cheapest SMM — India's cheapest SMM panel for Instagram followers, YouTube views & Telegram members. Register here: ${cleanLink}`;
      waBtn.href = `https://api.whatsapp.com/send?text=${encodeURIComponent(waText)}`;
    }

    // 2. Metrics Cards
    const totalRefEl = document.getElementById('stat-total-referred');
    const qualEl = document.getElementById('stat-qualified-count');
    const availEl = document.getElementById('stat-available-balance');
    const paidEl = document.getElementById('stat-total-paid');
    const withdrawBtn = document.getElementById('btn-open-withdraw');

    const availableBal = parseFloat(data.availableBalance || 0);

    if (totalRefEl) totalRefEl.textContent = Number(data.totalReferred || 0).toLocaleString('en-IN');
    if (qualEl) qualEl.textContent = Number(data.qualifiedCount || 0).toLocaleString('en-IN');
    if (availEl) availEl.textContent = `₹${availableBal.toFixed(2)}`;
    if (paidEl) paidEl.textContent = `₹${parseFloat(data.totalPaid || 0).toFixed(2)}`;

    if (withdrawBtn) {
      if (availableBal < 50) {
        withdrawBtn.disabled = true;
        withdrawBtn.title = 'Minimum withdrawal is ₹50 (1 qualified referral)';
      } else {
        withdrawBtn.disabled = false;
        withdrawBtn.title = 'Withdraw to your UPI address';
      }
    }

    // 3. Render Referred Friends List
    const tbody = document.getElementById('referred-users-tbody');
    if (tbody) {
      const users = data.referredUsers || [];
      if (users.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="5" class="empty-state-box">
              <div class="empty-state-icon">👥</div>
              <div style="font-weight:700;color:#1C1917;margin-bottom:4px;">No referred friends yet</div>
              <div style="font-size:0.8rem;max-width:320px;margin:0 auto 14px;">Share your invite link with friends, creators, or clients to earn ₹50 each!</div>
            </td>
          </tr>
        `;
      } else {
        tbody.innerHTML = users.map(u => {
          const spent = parseFloat(u.spent || 0);
          const remains = parseFloat(u.remains || 0);
          const progressPct = Math.min(100, Math.max(0, u.progressPercent || 0));

          let badgeHtml = '';
          if (u.isRewarded) {
            badgeHtml = `<span class="badge-qualified"><span>✅</span> ₹50 Earned</span>`;
          } else {
            badgeHtml = `<span class="badge-pending"><span>⏳</span> Needs ₹${remains.toFixed(2)} more</span>`;
          }

          return `
            <tr>
              <td>
                <div style="font-weight:700;color:#1C1917;">${escapeHtml(u.name)}</div>
                <div style="font-size:0.75rem;color:#A8A29E;">User #${escapeHtml(String(u.id))}</div>
              </td>
              <td style="font-size:0.825rem;color:#78716C;">
                ${formatDate(u.joinedAt)}
              </td>
              <td>
                <div style="font-weight:700;color:#1C1917;">₹${spent.toFixed(2)}</div>
              </td>
              <td>
                <div class="spend-progress-wrap">
                  <div class="spend-progress-bar">
                    <div class="spend-progress-fill" style="width:${progressPct}%;"></div>
                  </div>
                  <div class="spend-progress-text">₹${spent.toFixed(0)} / ₹200 (${progressPct}%)</div>
                </div>
              </td>
              <td>
                ${badgeHtml}
              </td>
            </tr>
          `;
        }).join('');
      }
    }

    // 4. Render Payouts List
    const payoutsTbody = document.getElementById('payouts-tbody');
    if (payoutsTbody) {
      const payouts = data.payouts || [];
      if (payouts.length === 0) {
        payoutsTbody.innerHTML = `
          <tr>
            <td colspan="5" class="empty-state-box">
              <div class="empty-state-icon">💸</div>
              <div style="font-weight:600;color:#78716C;">No withdrawal requests yet.</div>
            </td>
          </tr>
        `;
      } else {
        payoutsTbody.innerHTML = payouts.map(p => {
          const amt = parseFloat(p.amount || 0);
          let statusBadge = '';
          if (p.status === 'PAID') {
            statusBadge = `<span class="badge-qualified"><span>✅</span> Paid</span>`;
          } else if (p.status === 'REJECTED') {
            statusBadge = `<span class="badge-rejected">❌ Rejected (Refunded)</span>`;
          } else {
            statusBadge = `<span class="badge-pending"><span>⏳</span> Processing</span>`;
          }

          return `
            <tr>
              <td style="font-weight:700;color:#57534E;">#${p.id}</td>
              <td style="font-weight:800;color:#22A35A;">₹${amt.toFixed(2)}</td>
              <td><code style="background:#FDEEC9;padding:3px 8px;border-radius:6px;font-size:0.825rem;">${escapeHtml(p.upi_id)}</code></td>
              <td style="font-size:0.825rem;color:#78716C;">${formatDate(p.created_at)}</td>
              <td>${statusBadge}</td>
            </tr>
          `;
        }).join('');
      }
    }
  }

  // Copy Referral Link Event
  function initCopyHandler() {
    const copyBtn = document.getElementById('btn-copy-link');
    const linkInput = document.getElementById('referral-link-input');
    const copyText = document.getElementById('copy-btn-text');

    if (!copyBtn || !linkInput) return;

    copyBtn.addEventListener('click', async function() {
      const link = linkInput.value;
      if (!link) return;

      try {
        await navigator.clipboard.writeText(link);
        if (copyText) copyText.textContent = 'Copied! ✅';
        copyBtn.style.background = '#EAF7EE';
        copyBtn.style.color = '#166534';

        setTimeout(() => {
          if (copyText) copyText.textContent = 'Copy Link';
          copyBtn.style.background = '#FFFFFF';
          copyBtn.style.color = '#14532D';
        }, 2200);
      } catch (_) {
        linkInput.select();
        document.execCommand('copy');
        if (copyText) copyText.textContent = 'Copied! ✅';
        setTimeout(() => {
          if (copyText) copyText.textContent = 'Copy Link';
        }, 2200);
      }
    });
  }

  // UPI Withdrawal Modal Handlers
  function initWithdrawalModal() {
    const openBtn = document.getElementById('btn-open-withdraw');
    const closeBtn = document.getElementById('btn-close-withdraw');
    const modal = document.getElementById('withdraw-modal');
    const form = document.getElementById('withdraw-form');
    const modalBal = document.getElementById('modal-available-balance');
    const amtInput = document.getElementById('withdraw-amount');
    const maxBtn = document.getElementById('btn-set-max');
    const errBox = document.getElementById('withdraw-error');
    const succBox = document.getElementById('withdraw-success');
    const submitBtn = document.getElementById('btn-submit-withdraw');

    if (!modal) return;

    function openModal() {
      const avail = cachedStats ? parseFloat(cachedStats.availableBalance || 0) : 0;
      if (modalBal) modalBal.textContent = `₹${avail.toFixed(2)}`;
      if (amtInput) {
        amtInput.value = avail >= 50 ? Math.floor(avail) : 50;
        amtInput.max = Math.floor(avail);
      }
      if (errBox) errBox.style.display = 'none';
      if (succBox) succBox.style.display = 'none';
      modal.classList.add('active');
    }

    function closeModal() {
      modal.classList.remove('active');
    }

    if (openBtn) openBtn.addEventListener('click', openModal);
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    modal.addEventListener('click', function(e) {
      if (e.target === modal) closeModal();
    });

    if (maxBtn && amtInput) {
      maxBtn.addEventListener('click', function() {
        const avail = cachedStats ? parseFloat(cachedStats.availableBalance || 0) : 0;
        amtInput.value = Math.floor(avail);
      });
    }

    if (form) {
      form.addEventListener('submit', async function(e) {
        e.preventDefault();
        const token = getToken();
        if (!token) return;

        const amt = parseFloat(amtInput?.value || 0);
        const upiId = (document.getElementById('withdraw-upi-id')?.value || '').trim();

        if (isNaN(amt) || amt < 50) {
          if (errBox) {
            errBox.textContent = 'Minimum withdrawal amount is ₹50.';
            errBox.style.display = 'block';
          }
          return;
        }

        const upiPattern = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
        if (!upiId || !upiPattern.test(upiId)) {
          if (errBox) {
            errBox.textContent = 'Please enter a valid UPI ID (e.g. yourname@okhdfcbank or 9876543210@paytm).';
            errBox.style.display = 'block';
          }
          return;
        }

        if (errBox) errBox.style.display = 'none';
        if (succBox) succBox.style.display = 'none';

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Processing request...';
        }

        try {
          const res = await fetch(`${API_BASE}/api/referral/withdraw-upi`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              amount: amt,
              upi_id: upiId
            })
          });

          const data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error(data.error || 'Failed to submit withdrawal request.');
          }

          if (succBox) {
            succBox.innerHTML = `<strong>Success!</strong> ${escapeHtml(data.message)}`;
            succBox.style.display = 'block';
          }

          form.reset();
          setTimeout(() => {
            closeModal();
            loadReferralStats();
          }, 1800);
        } catch (err) {
          if (errBox) {
            errBox.textContent = err.message;
            errBox.style.display = 'block';
          }
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Submit Withdrawal';
          }
        }
      });
    }
  }

  // Refresh Button Handler
  function initRefreshHandler() {
    const btn = document.getElementById('btn-refresh-stats');
    if (!btn) return;
    btn.addEventListener('click', function() {
      btn.textContent = 'Refreshing...';
      btn.disabled = true;
      loadReferralStats().finally(() => {
        btn.textContent = '🔄 Refresh';
        btn.disabled = false;
      });
    });
  }

  // Initialize
  document.addEventListener('DOMContentLoaded', function() {
    initCopyHandler();
    initWithdrawalModal();
    initRefreshHandler();
    loadReferralStats();
  });
})();

