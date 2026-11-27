/**
 * Cheapest SMM - Real-Time User Profile Controller
 * Strictly authenticated & isolated via Cloudflare Workers & Cloudflare D1
 * Zero cross-user data leakage - 100% server-side verified via JWT
 */

(function() {
  'use strict';

  var API_BASE = 'https://quicksmm-api.tivitji.workers.dev';
  var rawApiKey = '';
  var isKeyMasked = true;

  function getAuthToken() {
    return localStorage.getItem('cheapest-smm_auth_token') || null;
  }

  // Enforce strict login gate: unauthorized visitors are redirected immediately
  function requireAuth() {
    var token = getAuthToken();
    if (!token) {
      window.location.replace('login.html');
      return false;
    }
    return token;
  }

  // Format currency
  function formatINR(val) {
    var num = parseFloat(val) || 0;
    return 'Rs.' + num.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  // Extract initials from full name or email
  function getInitials(name, email) {
    if (name && name.trim()) {
      var parts = name.trim().split(/\s+/);
      if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
      }
      return parts[0].substring(0, 2).toUpperCase();
    }
    if (email) {
      return email.substring(0, 2).toUpperCase();
    }
    return 'QS';
  }

  // Format date helper (e.g. "Oct 2026")
  function formatJoinedDate(dateStr) {
    if (!dateStr) return 'Active Member';
    try {
      var d = new Date(dateStr);
      if (isNaN(d.getTime())) {
        // Try replacing spaces with T if SQLite timestamp
        d = new Date(dateStr.replace(' ', 'T') + 'Z');
      }
      if (isNaN(d.getTime())) return dateStr;
      var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return months[d.getMonth()] + ' ' + d.getFullYear();
    } catch(e) {
      return 'Active Member';
    }
  }

  // Update API Key Mask
  function renderApiKey() {
    var input = document.getElementById('api-key-input');
    var toggleBtn = document.getElementById('btn-toggle-key');
    if (!input) return;

    if (isKeyMasked) {
      input.value = rawApiKey ? '••••••••••••••••••••••••••••••••' : 'Loading key...';
      if (toggleBtn) toggleBtn.textContent = 'Show';
    } else {
      input.value = rawApiKey || '';
      if (toggleBtn) toggleBtn.textContent = 'Hide';
    }
  }

  function renderUserProfileUI(user) {
    if (!user) return;
    rawApiKey = user.api_key || '';
    renderApiKey();

    var avatarEl = document.getElementById('profile-avatar-initials');
    if (avatarEl) avatarEl.textContent = getInitials(user.full_name, user.email);

    var nameEl = document.getElementById('profile-name');
    if (nameEl) nameEl.textContent = user.full_name || (user.email ? user.email.split('@')[0] : 'Valued Member');

    var emailEl = document.getElementById('profile-email');
    if (emailEl) emailEl.textContent = user.email || '';

    var balEl = document.getElementById('profile-balance');
    if (balEl) balEl.textContent = formatINR(user.balance);

    var tierEl = document.getElementById('profile-tier');
    if (tierEl) {
      var roleText = (user.role || '').toUpperCase();
      if (roleText === 'ADMIN') {
        tierEl.textContent = 'Platform Admin';
        tierEl.style.color = '#8B5CF6';
      } else if (parseFloat(user.balance) > 500) {
        tierEl.textContent = 'VIP Gold';
        tierEl.style.color = '#F59E0B';
      } else {
        tierEl.textContent = 'VIP Silver';
        tierEl.style.color = '#22A35A';
      }
    }

    var discEl = document.getElementById('profile-discount');
    if (discEl) {
      discEl.textContent = user.discount_percent ? (user.discount_percent + '%') : '0%';
    }

    var joinedEl = document.getElementById('profile-joined');
    if (joinedEl) {
      joinedEl.textContent = formatJoinedDate(user.created_at);
    }

    var nameInput = document.getElementById('input-name');
    if (nameInput) nameInput.value = user.full_name || '';

    var emailInput = document.getElementById('input-email');
    if (emailInput) emailInput.value = user.email || '';
  }

  // Fetch real user profile from Cloudflare Worker & D1
  async function loadUserProfile(force) {
    var token = requireAuth();
    if (!token) return;

    // 1. Instant cached render from CheapestSMMCache (0ms latency!)
    var cachedUser = window.CheapestSMMCache ? window.CheapestSMMCache.getAny('cheapest-smm_user_profile') : null;
    if (!cachedUser) {
      try { cachedUser = JSON.parse(localStorage.getItem('cheapest-smm_user')); } catch(e) {}
    }
    if (cachedUser) {
      renderUserProfileUI(cachedUser);
    }

    // Also render cached order stats immediately
    loadUserOrderStats(token, false);

    // 2. If profile cache is fresh (< 120s), SKIP network call!
    if (!force && window.CheapestSMMCache && window.CheapestSMMCache.isFresh('cheapest-smm_user_profile', 120000)) {
      return;
    }

    try {
      var res = await fetch(API_BASE + '/api/auth/me', {
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json'
        }
      });

      if (res.status === 401) {
        localStorage.removeItem('cheapest-smm_auth_token');
        localStorage.removeItem('cheapest-smm_user');
        localStorage.removeItem('cheapest-smm_wallet_balance');
        if (window.CheapestSMMCache) {
          window.CheapestSMMCache.invalidate('cheapest-smm_user_profile');
          window.CheapestSMMCache.invalidate('cheapest-smm_orders_history');
        }
        window.location.replace('login.html');
        return;
      }

      var data = await res.json();
      if (!res.ok || !data.success || !data.user) {
        throw new Error(data.error || 'Failed to load user profile');
      }

      var user = data.user;
      if (window.CheapestSMMCache) {
        window.CheapestSMMCache.set('cheapest-smm_user_profile', user);
      }
      localStorage.setItem('cheapest-smm_user', JSON.stringify(user));
      localStorage.setItem('cheapest-smm_wallet_balance', Number(user.balance || 0).toFixed(2));

      renderUserProfileUI(user);
      loadUserOrderStats(token, false);

    } catch (err) {
      console.error('Profile fetch error:', err);
    }
  }

  // Fetch real order statistics from Cloudflare D1
  async function loadUserOrderStats(token, force) {
    // 1. Check cache first for 0ms instant display!
    var cachedOrders = window.CheapestSMMCache ? window.CheapestSMMCache.getAny('cheapest-smm_orders_history') : null;
    if (cachedOrders && Array.isArray(cachedOrders)) {
      var ordersCount = cachedOrders.length;
      var ordersEl = document.getElementById('profile-orders-count');
      if (ordersEl) ordersEl.textContent = String(ordersCount);

      var spentTotal = cachedOrders.reduce(function(acc, o) {
        return acc + (parseFloat(o.charge) || 0);
      }, 0);

      var spentEl = document.getElementById('profile-total-spent');
      if (spentEl) spentEl.textContent = formatINR(spentTotal);
    }

    // 2. If fresh (< 120s), SKIP network call!
    if (!force && window.CheapestSMMCache && window.CheapestSMMCache.isFresh('cheapest-smm_orders_history', 120000)) {
      return;
    }

    try {
      var res = await fetch(API_BASE + '/api/orders/history', {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      if (res.ok) {
        var data = await res.json();
        if (data.success && Array.isArray(data.orders)) {
          if (window.CheapestSMMCache) {
            window.CheapestSMMCache.set('cheapest-smm_orders_history', data.orders);
          }
          var ordersCount = data.orders.length;
          var ordersEl = document.getElementById('profile-orders-count');
          if (ordersEl) ordersEl.textContent = String(ordersCount);

          var spentTotal = data.orders.reduce(function(acc, o) {
            return acc + (parseFloat(o.charge) || 0);
          }, 0);

          var spentEl = document.getElementById('profile-total-spent');
          if (spentEl) spentEl.textContent = formatINR(spentTotal);
        }
      }
    } catch(e) {
      console.warn('Orders count sync failed:', e);
    }
  }

  // Setup Event Handlers
  function initHandlers() {
    // 1. Toggle Show / Hide API Key
    var toggleBtn = document.getElementById('btn-toggle-key');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function() {
        isKeyMasked = !isKeyMasked;
        renderApiKey();
      });
    }

    // 2. Copy API Key
    var copyBtn = document.getElementById('btn-copy-api');
    var copyToast = document.getElementById('copy-toast');
    if (copyBtn) {
      copyBtn.addEventListener('click', function() {
        if (!rawApiKey) return;
        navigator.clipboard.writeText(rawApiKey).then(function() {
          if (copyToast) {
            copyToast.style.display = 'block';
            setTimeout(function() {
              copyToast.style.display = 'none';
            }, 3000);
          }
        }).catch(function() {
          var input = document.getElementById('api-key-input');
          if (input) {
            input.select();
            document.execCommand('copy');
            if (copyToast) {
              copyToast.style.display = 'block';
              setTimeout(function() { copyToast.style.display = 'none'; }, 3000);
            }
          }
        });
      });
    }

    // 3. Regenerate API Key via Cloudflare Worker
    var regenBtn = document.getElementById('btn-regenerate-api');
    if (regenBtn) {
      regenBtn.addEventListener('click', async function() {
        var token = getAuthToken();
        if (!token) return;

        var confirmed = confirm('⚠️ Are you sure you want to regenerate your Reseller API Key?\n\nYour current API key will be permanently invalidated immediately. Any automated panel, bot, or cron job using the old key will stop working until you update it.');
        if (!confirmed) return;

        regenBtn.textContent = 'Generating...';
        regenBtn.disabled = true;

        try {
          var res = await fetch(API_BASE + '/api/auth/api-key', {
            method: 'POST',
            headers: {
              'Authorization': 'Bearer ' + token,
              'Content-Type': 'application/json'
            }
          });

          var data = await res.json();
          if (!res.ok || !data.success || !data.api_key) {
            throw new Error(data.error || 'Failed to regenerate API key');
          }

          rawApiKey = data.api_key;
          isKeyMasked = false; // Reveal new key to user
          renderApiKey();

          alert('✅ New Reseller API Key Generated Successfully!\n\nPlease make sure to update your external SMM panel or integration with this new key.');
        } catch(e) {
          alert('❌ Error: ' + e.message);
        } finally {
          regenBtn.textContent = 'Regenerate';
          regenBtn.disabled = false;
        }
      });
    }

    // 4. Save Telegram / Notification Preferences
    var saveNotifBtn = document.getElementById('btn-save-notifications');
    if (saveNotifBtn) {
      saveNotifBtn.addEventListener('click', function() {
        var teleInput = document.getElementById('profile-telegram');
        var teleVal = teleInput ? teleInput.value.trim().replace(/^@/, '') : '';
        if (teleVal) {
          localStorage.setItem('cheapest-smm_telegram_handle', teleVal);
        }
        var toast = document.getElementById('notif-toast');
        if (toast) {
          toast.style.display = 'block';
          setTimeout(function() { toast.style.display = 'none'; }, 3000);
        } else {
          alert('✅ Notification preferences saved successfully!');
        }
      });
    }

    // 5. Logout
    var logoutBtns = [
      document.getElementById('btn-logout'),
      document.getElementById('btn-logout-mobile')
    ];
    logoutBtns.forEach(function(btn) {
      if (!btn) return;
      btn.addEventListener('click', function(e) {
        if (window.logoutUser) {
          window.logoutUser(e);
        } else {
          e.preventDefault();
          localStorage.removeItem('cheapest-smm_auth_token');
          localStorage.removeItem('cheapest-smm_user');
          localStorage.removeItem('cheapest-smm_wallet_balance');
          window.location.replace('login.html?logged_out=1');
        }
      });
    });
  }

  // Initialize on DOM load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
      loadUserProfile();
      initHandlers();
    });
  } else {
    loadUserProfile();
    initHandlers();
  }
})();
