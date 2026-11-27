// Cheapest SMM - Real-Time Automated Deposit & Balance System
// 100% Server-Side Verified with Zero Client Trust (Edge Worker + Cloudflare D1)

(function() {
  'use strict';

  var API_BASE = 'https://quicksmm-api.tivitji.workers.dev';
  var selectedAmount = 250;
  var currentOrder = null;
  var timerInterval = null;
  var pollInterval = null;
  var timerDuration = 600; // 10 minutes in seconds
  var timerRemaining = 600;

  function getAuthToken() {
    try {
      return localStorage.getItem('cheapest-smm_auth_token') || null;
    } catch(e) {
      return null;
    }
  }

  var ACTIVE_DEPOSIT_STORAGE_KEY = 'cheapest-smm_active_deposit';

  function saveActiveDeposit(orderData) {
    try {
      if (orderData && orderData.orderId && orderData.expiresAt) {
        localStorage.setItem(ACTIVE_DEPOSIT_STORAGE_KEY, JSON.stringify(orderData));
      }
    } catch (_) {}
  }

  function getSavedActiveDeposit() {
    try {
      var raw = localStorage.getItem(ACTIVE_DEPOSIT_STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (parsed && parsed.orderId && parsed.expiresAt) {
        return parsed;
      }
    } catch (_) {}
    return null;
  }

  function clearActiveDeposit() {
    try {
      localStorage.removeItem(ACTIVE_DEPOSIT_STORAGE_KEY);
    } catch (_) {}
  }

  // Fetch real balance from database
  async function syncDatabaseBalance() {
    var token = getAuthToken();
    if (!token) return;

    try {
      var res = await fetch(API_BASE + '/api/auth/me', {
        method: 'GET',
        headers: {
          'Authorization': 'Bearer ' + token
        }
      });
      if (res.ok) {
        var data = await res.json();
        if (data.success && data.user) {
          var realBal = parseFloat(data.user.balance || 0);
          if (window.setWalletBalance) {
            window.setWalletBalance(realBal);
          } else {
            localStorage.setItem('cheapest-smm_user_balance', realBal.toFixed(2));
          }
          var balEl = document.getElementById('deposit-current-balance');
          if (balEl) {
            balEl.textContent = 'Rs.' + realBal.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2});
          }
        }
      }
    } catch(e) {
      console.warn('Balance sync error:', e);
    }
  }

  // Fetch real deposit history from Cloudflare D1
  async function fetchDepositHistory() {
    var tbody = document.getElementById('deposits-tbody');
    if (!tbody) return;

    var token = getAuthToken();
    if (!token) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:24px;color:#A8A29E;">Please <a href="login.html" style="color:#166534;font-weight:600;">sign in</a> to view your deposit history.</td></tr>';
      return;
    }

    try {
      var res = await fetch(API_BASE + '/api/deposit/history', {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      if (!res.ok) throw new Error('Failed to fetch history');
      var data = await res.json();

      var deposits = data.deposits || [];
      if (deposits.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:24px;color:#A8A29E;">No deposit history found. Add funds above to get started!</td></tr>';
        return;
      }

      var html = '';
      deposits.forEach(function(item) {
        var dateObj = new Date(item.created_at);
        var dateFormatted = !isNaN(dateObj.getTime())
          ? dateObj.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) + ', ' + dateObj.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
          : (item.created_at || 'Just now');

        var statusBadge = '';
        if (item.status === 'PAID') {
          statusBadge = '<span class="status-badge-success" title="UTR: ' + (item.bank_utr || 'Auto-Verified') + '">&#10003; Success</span>';
        } else if (item.status === 'PENDING' || item.status === 'EXPIRED') {
          statusBadge = '<div style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
            '<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:9999px;font-size:0.75rem;font-weight:700;background:#FEF3C7;color:#D97706;"><span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:#D97706;animation:pulse 1.5s infinite;"></span> Pending</span>' +
            '<button type="button" class="btn-verify-history-row" data-order-id="' + item.order_id + '" style="padding:4px 10px;font-size:0.75rem;border-radius:6px;font-weight:700;background:#166534;color:#fff;border:none;cursor:pointer;">Verify</button>' +
          '</div>';
        } else {
          statusBadge = '<span style="display:inline-block;padding:3px 8px;border-radius:9999px;font-size:0.75rem;font-weight:700;background:#FDEEC9;color:#78716C;">Expired</span>';
        }

        var amountDisplay = parseFloat(item.amount_to_pay || item.base_amount || 0).toLocaleString('en-IN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        });

        html += '<tr>' +
          '<td style="font-weight:700;color:#166534;font-family:monospace;font-size:0.8rem;">#' + item.order_id + '</td>' +
          '<td style="font-size:0.825rem;color:#57534E;">' + dateFormatted + '</td>' +
          '<td style="font-weight:800;color:#22A35A;">+ Rs.' + amountDisplay + '</td>' +
          '<td><span style="font-weight:600;font-size:0.8rem;color:#334155;">Instant UPI</span></td>' +
          '<td>' + statusBadge + '</td>' +
        '</tr>';
      });

      tbody.innerHTML = html;

      // Attach click events for manual verification from deposit history
      tbody.querySelectorAll('.btn-verify-history-row').forEach(function(btn) {
        btn.addEventListener('click', function(e) {
          e.preventDefault();
          var oId = this.getAttribute('data-order-id');
          if (oId) verifySpecificOrder(oId, this);
        });
      });
    } catch(err) {
      console.warn('History error:', err);
    }
  }

  function setAmountError(hasError, message) {
    var errorEl = document.getElementById('amount-error-msg');
    var inputEl = document.getElementById('custom-amount-input');
    if (errorEl) {
      if (hasError) {
        if (message) {
          var span = errorEl.querySelector('span');
          if (span) span.textContent = message;
        }
        errorEl.style.display = 'flex';
      } else {
        errorEl.style.display = 'none';
      }
    }
    if (inputEl) {
      if (hasError) {
        inputEl.classList.add('has-error');
      } else {
        inputEl.classList.remove('has-error');
      }
    }
  }

  function updateAmountUI(amt, autoFillInput) {
    selectedAmount = amt;
    var formatted = 'Rs.' + (amt ? amt.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2}) : '0.00');

    var summaryAmt = document.getElementById('preview-amount');
    var summaryCredit = document.getElementById('preview-credit');
    var payBtnText = document.getElementById('btn-pay-text');

    if (summaryAmt) summaryAmt.textContent = formatted;
    if (summaryCredit) summaryCredit.textContent = formatted;
    if (payBtnText) {
      if (amt && amt >= 5 && amt <= 100000) {
        payBtnText.textContent = 'Proceed to Pay ' + formatted + ' via UPI QR';
      } else {
        payBtnText.textContent = 'Enter minimum Rs.5 to proceed';
      }
    }

    var customInput = document.getElementById('custom-amount-input');
    if (customInput && autoFillInput !== false) {
      customInput.value = amt ? amt : '';
    }

    if (!amt || amt < 5) {
      setAmountError(true, 'Minimum deposit amount is ₹5');
    } else if (amt > 100000) {
      setAmountError(true, 'Maximum deposit amount is ₹1,00,000');
    } else {
      setAmountError(false);
    }

    document.querySelectorAll('.chip-btn').forEach(function(btn) {
      var btnAmt = parseInt(btn.getAttribute('data-amount'), 10);
      if (btnAmt === amt) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  function formatTime(seconds) {
    var m = Math.floor(seconds / 60);
    var s = seconds % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function clearTimers() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    if (pollInterval) {
      clearInterval(pollInterval);
      pollInterval = null;
    }
  }

  // Start Countdown Timer (10 Minutes with Wall-Clock Resilience)
  function start5MinuteTimer(durationSecs) {
    timerDuration = durationSecs || 600;
    timerRemaining = timerDuration;

    var timerEl = document.getElementById('qr-timer-text');
    var barFill = document.getElementById('timer-bar-fill');
    var expiredOverlay = document.getElementById('qr-expired-overlay');

    if (expiredOverlay) expiredOverlay.style.display = 'none';
    if (timerEl) timerEl.textContent = formatTime(timerRemaining);
    if (barFill) {
      barFill.style.width = '100%';
      barFill.style.background = 'linear-gradient(90deg, #F87171 0%, #DC2626 100%)';
    }

    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(function() {
      if (currentOrder && currentOrder.expiresAt) {
        timerRemaining = Math.max(0, Math.round((currentOrder.expiresAt - Date.now()) / 1000));
      } else {
        timerRemaining--;
      }
      if (timerEl) timerEl.textContent = formatTime(timerRemaining);

      if (barFill) {
        var pct = Math.max(0, (timerRemaining / timerDuration) * 100);
        barFill.style.width = pct + '%';
        if (timerRemaining <= 60) {
          barFill.style.background = '#DC2626';
        }
      }

      if (timerRemaining <= 0) {
        clearTimers();
        if (expiredOverlay) expiredOverlay.style.display = 'flex';
        var statusBox = document.getElementById('poll-status-indicator');
        if (statusBox) {
          statusBox.innerHTML = '<span style="color:#DC2626;font-weight:600;">⚠️ 10-minute payment timer ended. Click verify if transferred.</span>';
        }
      }
    }, 1000);
  }

  // Prevent background freezing when user switches to PhonePe/GPay app
  document.addEventListener('visibilitychange', function() {
    if (!document.hidden && currentOrder && currentOrder.expiresAt) {
      var rem = Math.max(0, Math.round((currentOrder.expiresAt - Date.now()) / 1000));
      timerRemaining = rem;
      var timerEl = document.getElementById('qr-timer-text');
      if (timerEl) timerEl.textContent = formatTime(rem);
      var barFill = document.getElementById('timer-bar-fill');
      if (barFill) {
        var pct = Math.max(0, (rem / timerDuration) * 100);
        barFill.style.width = pct + '%';
      }
    }
  });

  // Real-Time Server-Side Polling Loop
  function startPaymentPolling(orderId) {
    if (pollInterval) clearInterval(pollInterval);

    var statusBox = document.getElementById('poll-status-indicator');
    var statusText = document.getElementById('poll-status-text');
    var pollCount = 0;

    pollInterval = setInterval(async function() {
      var token = getAuthToken();
      if (!token || !orderId) {
        clearTimers();
        return;
      }

      pollCount++;
      if (statusText) {
        var dots = '.'.repeat((pollCount % 4) + 1);
        statusText.textContent = 'Verifying payment' + dots;
      }

      try {
        var res = await fetch(API_BASE + '/api/deposit/status/' + encodeURIComponent(orderId), {
          method: 'GET',
          headers: {
            'Authorization': 'Bearer ' + token
          }
        });

        if (!res.ok) return;
        var data = await res.json();

        // 100% Server-Side Verified & Credited in Cloudflare D1
        if (data.success && data.status === 'PAID') {
          clearTimers();
          handlePaymentSuccess(data);
          return;
        }

        if (data.status === 'EXPIRED') {
          clearTimers();
          clearActiveDeposit();
          var expiredOverlay = document.getElementById('qr-expired-overlay');
          if (expiredOverlay) expiredOverlay.style.display = 'flex';
          if (statusBox) {
            statusBox.innerHTML = '<span style="color:#DC2626;font-weight:600;">⚠️ Payment window timed out.</span>';
          }
        }
      } catch(err) {
        console.warn('Poll error:', err);
      }
    }, 2500); // Check every 2.5 seconds for instant credit response
  }

  // Instant Manual Verification Trigger
  async function triggerVerification() {
    if (!currentOrder || !currentOrder.orderId) return;
    var orderId = currentOrder.orderId;
    var token = getAuthToken();
    if (!token) return;

    var verifyBtn = document.getElementById('btn-manual-verify');
    var verifyText = document.getElementById('btn-verify-text');
    var verifyExpiredBtn = document.getElementById('btn-verify-expired');

    if (verifyBtn) verifyBtn.disabled = true;
    if (verifyExpiredBtn) verifyExpiredBtn.disabled = true;
    if (verifyText) verifyText.textContent = 'Verifying payment...';

    try {
      var res = await fetch(API_BASE + '/api/deposit/status/' + encodeURIComponent(orderId), {
        method: 'GET',
        headers: {
          'Authorization': 'Bearer ' + token
        }
      });
      if (res.ok) {
        var data = await res.json();
        if (data.success && data.status === 'PAID') {
          clearTimers();
          handlePaymentSuccess(data);
          return;
        } else if (data.status === 'EXPIRED') {
          alert('Payment not detected yet. If you have already transferred, please wait 10-15 seconds for your bank to sync and click verify again.');
        } else {
          var statusBox = document.getElementById('poll-status-indicator');
          if (statusBox) {
            statusBox.innerHTML = '<span style="color:#D97706;font-weight:600;">⏳ Awaiting UPI bank clearance...</span>';
          }
        }
      }
    } catch(err) {
      console.warn('Manual verify error:', err);
    } finally {
      if (verifyBtn) verifyBtn.disabled = false;
      if (verifyExpiredBtn) verifyExpiredBtn.disabled = false;
      if (verifyText) verifyText.textContent = 'Paid? Click to Verify Now';
    }
  }

  // Verify specific order by ID (called from Deposit History or Pending Banner)
  async function verifySpecificOrder(orderId, btnEl) {
    var token = getAuthToken();
    if (!token || !orderId) return;

    var origText = btnEl ? btnEl.textContent : 'Verify';
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = 'Verifying...';
    }

    try {
      var res = await fetch(API_BASE + '/api/deposit/status/' + encodeURIComponent(orderId), {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      if (!res.ok) throw new Error('Verification request failed');
      var data = await res.json();
      if (data.success && data.status === 'PAID') {
        alert('Payment Verified! Rs.' + parseFloat(data.amountCredited).toFixed(2) + ' added to your balance.');
        syncDatabaseBalance();
        fetchDepositHistory();
        // Remove pending banner
        var b = document.getElementById('pending-deposit-banner');
        if (b) b.remove();
        var gb = document.getElementById('global-pending-deposit-banner');
        if (gb) gb.remove();
      } else {
        alert('Payment not detected yet. If you have already transferred via UPI, please wait 15-30 seconds for bank clearance and click Verify again.');
      }
    } catch(err) {
      alert('Error verifying payment: ' + (err.message || 'Please try again.'));
    } finally {
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.textContent = origText;
      }
    }
  }

  // Create Order and Open QR Modal
  async function handleProceedToPay() {
    var token = getAuthToken();
    if (!token) {
      if (confirm('Please sign in to add funds to your wallet.\n\nClick OK to go to Login.')) {
        window.location.href = 'login.html';
      }
      return;
    }

    if (!selectedAmount || selectedAmount < 5) {
      setAmountError(true, 'Minimum deposit amount is ₹5');
      var input = document.getElementById('custom-amount-input');
      if (input) {
        input.focus();
        input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    if (selectedAmount > 100000) {
      setAmountError(true, 'Maximum deposit amount is ₹1,00,000');
      var input = document.getElementById('custom-amount-input');
      if (input) input.focus();
      return;
    }

    setAmountError(false);

    var payBtn = document.getElementById('btn-fund-submit');
    var payBtnText = document.getElementById('btn-pay-text');
    var originalText = payBtnText ? payBtnText.textContent : 'Proceed to Pay';

    if (payBtn) {
      payBtn.disabled = true;
      if (payBtnText) payBtnText.textContent = 'Generating Secure UPI QR Code...';
    }

    try {
      var res = await fetch(API_BASE + '/api/deposit/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({ amount: selectedAmount })
      });

      var data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to initialize deposit order');
      }

      currentOrder = data;
      saveActiveDeposit(data);
      displayAndStartQrModal(data, data.validForSeconds || 300);

      // Track GA4 begin_checkout event
      if (typeof window.gtag === 'function') {
        try {
          window.gtag('event', 'begin_checkout', {
            currency: 'INR',
            value: data.amountToPay || selectedAmount,
            items: [{
              item_id: 'wallet_deposit',
              item_name: 'Wallet Deposit',
              price: data.amountToPay || selectedAmount,
              quantity: 1
            }]
          });
        } catch (_) {}
      }

    } catch(err) {
      alert('Error creating deposit: ' + err.message);
    } finally {
      if (payBtn) {
        payBtn.disabled = false;
        if (payBtnText) payBtnText.textContent = originalText;
      }
    }
  }

  // Display QR Modal & Start Countdown + Polling
  function displayAndStartQrModal(data, customRemainingSecs) {
    if (!data || !data.orderId) return;
    currentOrder = data;

    // Populate Modal Fields
    var modalAmt = document.getElementById('modal-amount-display');
    var modalRef = document.getElementById('modal-ref-display');
    var upiDisplay = document.getElementById('display-upi-id');
    var copyBtn = document.getElementById('btn-copy-upi');
    var microNotice = document.getElementById('micro-offset-notice');
    var microExactSpan = document.getElementById('micro-exact-amount');
    var statusBox = document.getElementById('poll-status-indicator');

    var finalAmount = parseFloat(data.amountToPay || data.baseAmount || 0);
    var finalAmountFormatted = 'Rs.' + finalAmount.toFixed(2);
    if (modalAmt) modalAmt.textContent = finalAmountFormatted;
    if (modalRef) modalRef.textContent = 'Order ID: ' + data.orderId;
    if (upiDisplay) upiDisplay.textContent = data.upiVpa || '';

    if (copyBtn) {
      copyBtn.textContent = 'Copy UPI ID';
      copyBtn.classList.remove('copied');
    }

    // Handle collision avoidance micro-paise alert
    if (microNotice) {
      if (data.hasCollisionAvoidance && data.offsetPaise > 0) {
        if (microExactSpan) microExactSpan.textContent = '₹' + finalAmount.toFixed(2);
        microNotice.style.display = 'block';
      } else {
        microNotice.style.display = 'none';
      }
    }

    if (statusBox) {
      statusBox.innerHTML = '<span class="status-pulse-dot"></span> <span id="poll-status-text">Awaiting UPI confirmation...</span>';
    }

    // Render QR Code
    var qrContainer = document.getElementById('qr-img-container');
    var qrPayload = data.upiLink || (data.upiVpa ? ('upi://pay?pa=' + encodeURIComponent(data.upiVpa) + '&pn=Cheapest SMM&am=' + finalAmount.toFixed(2)) : '');
    if (qrContainer) {
      qrContainer.innerHTML = '';
      if (typeof QRCode !== 'undefined') {
        new QRCode(qrContainer, {
          text: qrPayload,
          width: 200,
          height: 200,
          colorDark: '#000000',
          colorLight: '#ffffff',
          correctLevel: QRCode.CorrectLevel.M
        });
      } else {
        var fallbackImg = document.createElement('img');
        fallbackImg.className = 'qr-img-element';
        fallbackImg.id = 'modal-qr-img';
        fallbackImg.src = data.qrCodeUrl || ('https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=8&data=' + encodeURIComponent(qrPayload));
        fallbackImg.alt = 'UPI QR Code';
        qrContainer.appendChild(fallbackImg);
      }
    }

    // Open Modal
    var overlay = document.getElementById('qr-modal-overlay');
    if (overlay) {
      overlay.classList.add('open');
      document.body.style.overflow = 'hidden';
    }

    // Determine remaining seconds
    var remaining = customRemainingSecs;
    if (!remaining || remaining <= 0) {
      if (data.expiresAt) {
        remaining = Math.max(1, Math.round((data.expiresAt - Date.now()) / 1000));
      } else {
        remaining = data.validForSeconds || 300;
      }
    }

    start5MinuteTimer(remaining);
    startPaymentPolling(data.orderId);
  }

  // Render Pending Deposit Banner on Deposit Page
  function renderDepositPagePendingBanner(order) {
    if (!order || !order.orderId) return;
    var container = document.getElementById('pending-deposit-banner-wrap');
    if (!container) {
      container = document.createElement('div');
      container.id = 'pending-deposit-banner-wrap';
      var fundCard = document.querySelector('.fund-card');
      if (fundCard && fundCard.parentNode) {
        fundCard.parentNode.insertBefore(container, fundCard);
      }
    }
    if (!container) return;

    var amt = parseFloat(order.amountToPay || order.baseAmount || 0).toFixed(2);
    container.innerHTML =
      '<div id="pending-deposit-banner" style="background:#FFFBEB;border:1px solid #FCD34D;border-radius:12px;padding:14px 18px;margin-bottom:18px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;box-shadow:0 2px 8px rgba(217,119,6,0.08);">' +
        '<div style="display:flex;align-items:center;gap:12px;">' +
          '<span style="font-size:1.5rem;display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;background:#FEF3C7;border-radius:10px;color:#D97706;">⏳</span>' +
          '<div>' +
            '<div style="font-weight:700;font-size:0.925rem;color:#92400E;display:flex;align-items:center;gap:8px;">' +
              '<span>Pending Deposit: Rs.' + amt + '</span>' +
              '<span style="font-size:0.75rem;padding:2px 8px;background:#FDE68A;border-radius:999px;font-weight:700;color:#78350F;">Awaiting Payment</span>' +
            '</div>' +
            '<div style="font-size:0.8rem;color:#B45309;margin-top:2px;">' +
              'Order #' + order.orderId + ' · If you transferred via UPI, click Verify Payment.' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;">' +
          '<button type="button" class="btn btn-primary btn-sm btn-verify-pending-banner" data-order-id="' + order.orderId + '" style="padding:8px 16px;font-size:0.825rem;font-weight:700;border-radius:8px;background:#D97706;border:none;color:#fff;cursor:pointer;">Verify Payment</button>' +
          '<button type="button" class="btn btn-secondary btn-sm btn-view-qr-pending-banner" style="padding:8px 14px;font-size:0.825rem;font-weight:600;border-radius:8px;background:#FEF3C7;color:#92400E;border:1px solid #FCD34D;cursor:pointer;">View QR</button>' +
        '</div>' +
      '</div>';

    var verifyBtn = container.querySelector('.btn-verify-pending-banner');
    if (verifyBtn) {
      verifyBtn.addEventListener('click', function(e) {
        e.preventDefault();
        verifySpecificOrder(order.orderId, this);
      });
    }

    var viewQrBtn = container.querySelector('.btn-view-qr-pending-banner');
    if (viewQrBtn) {
      viewQrBtn.addEventListener('click', function(e) {
        e.preventDefault();
        var rem = Math.max(0, Math.round((order.expiresAt - Date.now()) / 1000));
        displayAndStartQrModal(order, rem);
      });
    }
  }

  // Auto-resume active pending payment order on page load or phone tab switch
  async function checkAndResumeActiveOrder() {
    var token = getAuthToken();
    if (!token) return;

    var overlay = document.getElementById('qr-modal-overlay');
    if (overlay && overlay.classList.contains('open')) {
      // Modal is already open — update timer display without auto-triggering verification
      return;
    }

    var now = Date.now();
    var savedOrder = getSavedActiveDeposit();

    // 1. Check local storage
    if (savedOrder && savedOrder.expiresAt && (savedOrder.createdAt ? (now - savedOrder.createdAt < 1800000) : (savedOrder.expiresAt > now))) {
      currentOrder = savedOrder;
      renderDepositPagePendingBanner(savedOrder);
      return;
    }

    // 2. Fallback: Check backend for active pending deposit (within 30 minutes)
    try {
      var res = await fetch(API_BASE + '/api/deposit/active', {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      if (res.ok) {
        var result = await res.json();
        if (result.success && result.activeOrder) {
          currentOrder = result.activeOrder;
          saveActiveDeposit(result.activeOrder);
          renderDepositPagePendingBanner(result.activeOrder);
        }
      }
    } catch (_) {}
  }

  // Close QR Modal
  function closeQrModal() {
    clearTimers();
    clearActiveDeposit();
    var overlay = document.getElementById('qr-modal-overlay');
    if (overlay) {
      overlay.classList.remove('open');
      document.body.style.overflow = '';
    }
  }

  // Payment Success Handler (100% Server-Side Verified)
  function handlePaymentSuccess(data) {
    clearTimers();
    clearActiveDeposit();
    closeQrModal();

    var b = document.getElementById('pending-deposit-banner');
    if (b) b.remove();
    var gb = document.getElementById('global-pending-deposit-banner');
    if (gb) gb.remove();

    var amountCredited = parseFloat(data.amountCredited || selectedAmount);
    var newBalance = parseFloat(data.newBalance || 0);

    // Track GA4 payment success events
    if (typeof window.gtag === 'function') {
      try {
        window.gtag('event', 'add_payment_info', {
          currency: 'INR',
          value: amountCredited,
          payment_type: 'UPI_QR'
        });
        window.gtag('event', 'deposit_success', {
          currency: 'INR',
          value: amountCredited,
          transaction_id: data.orderId || (data.deposit && data.deposit.order_id) || ''
        });
      } catch (_) {}
    }

    // Synchronize UI Wallet Balance globally
    if (window.setWalletBalance) {
      window.setWalletBalance(newBalance);
    } else {
      localStorage.setItem('cheapest-smm_user_balance', newBalance.toFixed(2));
      if (window.syncWalletBalanceUI) window.syncWalletBalanceUI();
    }

    var depBal = document.getElementById('deposit-current-balance');
    if (depBal) {
      depBal.textContent = 'Rs.' + newBalance.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2});
    }

    // Refresh Real D1 Deposit History Table
    fetchDepositHistory();

    // Populate and open Success Modal
    var sucAmt = document.getElementById('success-amount-display');
    var sucSub = document.getElementById('success-sub-text');
    var sucTxn = document.getElementById('success-txn-id');
    var sucDate = document.getElementById('success-date-time');
    var sucNet = document.getElementById('success-net-credited');
    var sucBal = document.getElementById('success-new-balance');

    var formattedAmt = 'Rs.' + amountCredited.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2});
    var formattedBal = 'Rs.' + newBalance.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2});
    var now = new Date();
    var dateStr = now.toLocaleDateString('en-IN', {month: 'short', day: 'numeric', year: 'numeric'}) + ', ' +
                  now.toLocaleTimeString('en-IN', {hour: '2-digit', minute: '2-digit'});

    if (sucAmt) sucAmt.textContent = '+ ' + formattedAmt;
    if (sucSub) sucSub.textContent = formattedAmt + ' has been credited to your Cheapest SMM wallet.';
    if (sucTxn) sucTxn.textContent = data.bankUtr ? 'UTR: ' + data.bankUtr : ('#' + data.orderId);
    if (sucDate) sucDate.textContent = dateStr;
    if (sucNet) sucNet.textContent = formattedAmt;
    if (sucBal) sucBal.textContent = formattedBal;

    var sucOverlay = document.getElementById('success-modal-overlay');
    if (sucOverlay) {
      sucOverlay.classList.add('open');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeSuccessModal() {
    var sucOverlay = document.getElementById('success-modal-overlay');
    if (sucOverlay) {
      sucOverlay.classList.remove('open');
      document.body.style.overflow = '';
    }
    updateAmountUI(250, true);
  }

  // Copy UPI ID
  function copyUpiId() {
    var upiId = currentOrder && currentOrder.upiVpa ? currentOrder.upiVpa : '';
    if (!upiId) return;
    var btn = document.getElementById('btn-copy-upi');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(upiId).then(function() {
        if (btn) {
          btn.textContent = 'Copied! ✓';
          btn.classList.add('copied');
          setTimeout(function() {
            btn.textContent = 'Copy UPI ID';
            btn.classList.remove('copied');
          }, 2500);
        }
      }).catch(function() {
        fallbackCopy(upiId, btn);
      });
    } else {
      fallbackCopy(upiId, btn);
    }
  }

  function fallbackCopy(text, btn) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      if (btn) {
        btn.textContent = 'Copied! ✓';
        btn.classList.add('copied');
        setTimeout(function() {
          btn.textContent = 'Copy UPI ID';
          btn.classList.remove('copied');
        }, 2500);
      }
    } catch(err) {}
    document.body.removeChild(ta);
  }

  // Initialize Page Event Listeners
  function initDepositPage() {
    // Sync balance from server and load database history
    syncDatabaseBalance();
    fetchDepositHistory();

    try {
      var uStr = localStorage.getItem('cheapest-smm_user');
      var uObj = uStr ? JSON.parse(uStr) : {};
      var manBtn = document.getElementById('btn-manual-deposit');
      if (manBtn) {
        var ident = uObj.email ? (uObj.email + (uObj.id ? ' (ID: #' + uObj.id + ')' : '')) : (uObj.id ? 'User #' + uObj.id : '');
        var prefilled = 'Hi, I want to add funds manually (Min $5).' + (ident ? ' My Cheapest SMM Account: ' + ident : '');
        manBtn.href = 'https://t.me/instaji?text=' + encodeURIComponent(prefilled);
      }
    } catch (_) {}

    var chipBtns = document.querySelectorAll('.chip-btn');
    var customInput = document.getElementById('custom-amount-input');

    chipBtns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        var amt = parseInt(btn.getAttribute('data-amount'), 10);
        updateAmountUI(amt, true);
      });
    });

    if (customInput) {
      customInput.addEventListener('input', function() {
        var val = parseInt(this.value, 10);
        if (val && val > 0) {
          updateAmountUI(val, false);
        } else {
          updateAmountUI(0, false);
        }
      });
    }

    var payBtn = document.getElementById('btn-fund-submit');
    if (payBtn) {
      payBtn.addEventListener('click', function(e) {
        e.preventDefault();
        handleProceedToPay();
      });
    }

    var copyBtn = document.getElementById('btn-copy-upi');
    if (copyBtn) {
      copyBtn.addEventListener('click', copyUpiId);
    }

    var closeQrBtn = document.getElementById('btn-close-qr-modal');
    if (closeQrBtn) {
      closeQrBtn.addEventListener('click', closeQrModal);
    }

    var cancelQrBtn = document.getElementById('btn-cancel-payment');
    if (cancelQrBtn) {
      cancelQrBtn.addEventListener('click', closeQrModal);
    }

    var regenBtn = document.getElementById('btn-regen-qr');
    if (regenBtn) {
      regenBtn.addEventListener('click', function() {
        closeQrModal();
        handleProceedToPay();
      });
    }

    var manualVerifyBtn = document.getElementById('btn-manual-verify');
    if (manualVerifyBtn) {
      manualVerifyBtn.addEventListener('click', function() {
        triggerVerification();
      });
    }

    var verifyExpiredBtn = document.getElementById('btn-verify-expired');
    if (verifyExpiredBtn) {
      verifyExpiredBtn.addEventListener('click', function() {
        triggerVerification();
      });
    }

    var doneBtn = document.getElementById('btn-success-done');
    if (doneBtn) {
      doneBtn.addEventListener('click', closeSuccessModal);
    }

    var qrOverlay = document.getElementById('qr-modal-overlay');
    if (qrOverlay) {
      qrOverlay.addEventListener('click', function(e) {
        if (e.target === qrOverlay) {
          closeQrModal();
        }
      });
    }

    var sucOverlay = document.getElementById('success-modal-overlay');
    if (sucOverlay) {
      sucOverlay.addEventListener('click', function(e) {
        if (e.target === sucOverlay) {
          closeSuccessModal();
        }
      });
    }

    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') {
        if (qrOverlay && qrOverlay.classList.contains('open')) closeQrModal();
        if (sucOverlay && sucOverlay.classList.contains('open')) closeSuccessModal();
      }
    });

    updateAmountUI(250, true);

    // Auto-resume any active pending deposit order if page refreshed or returned from banking app
    checkAndResumeActiveOrder();
  }

  // Mobile App Switch Wakeup: trigger verification immediately when user returns from phone banking app
  document.addEventListener('visibilitychange', function() {
    if (!document.hidden) {
      checkAndResumeActiveOrder();
    }
  });

  window.addEventListener('focus', function() {
    checkAndResumeActiveOrder();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDepositPage);
  } else {
    initDepositPage();
  }
})();
