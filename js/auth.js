/**
 * Cheapest SMM Frontend Authentication Controller
 * Connects login.html and signup.html directly to Cloudflare Edge Worker API
 */

(function() {
  'use strict';

  // Cloudflare Worker Edge API URL
  const API_BASE = 'https://quicksmm-api.tivitji.workers.dev';

  function getRedirectTarget() {
    try {
      var params = new URLSearchParams(window.location.search);
      var dest = params.get('redirect');
      if (dest) {
        dest = decodeURIComponent(dest);
        if ((dest.startsWith('/') && !dest.startsWith('//')) || /^[a-zA-Z0-9_-]+\.html/i.test(dest)) {
          return dest;
        }
      }
    } catch (e) {}
    return 'dashboard.html';
  }

  // If already logged in, redirect straight to intended destination or dashboard
  try {
    if (localStorage.getItem('cheapest-smm_auth_token') && localStorage.getItem('cheapest-smm_user')) {
      window.location.replace(getRedirectTarget());
      return;
    }
  } catch (e) {}

  // Check for session_expired alert
  try {
    var urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('session_expired') === '1') {
      window.addEventListener('DOMContentLoaded', function() {
        var err = document.getElementById('login-error');
        if (err) {
          err.textContent = 'Your session has expired. Please sign in again.';
          err.classList.remove('hidden');
        }
      });
    }
  } catch (e) {}

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // REFERRAL TRACKING & BANNER (signup.html)
  // ==========================================================================
  (function initReferralTracking() {
    try {
      var urlParams = new URLSearchParams(window.location.search);
      var queryRef = urlParams.get('ref') || urlParams.get('referral') || urlParams.get('ref_code');
      if (queryRef) {
        queryRef = queryRef.trim().toUpperCase();
        localStorage.setItem('cheapest-smm_ref_code', queryRef);
        document.cookie = 'cheapest-smm_ref=' + encodeURIComponent(queryRef) + '; path=/; max-age=2592000; SameSite=Lax';
      }

      var activeRef = (queryRef || localStorage.getItem('cheapest-smm_ref_code') || '').trim().toUpperCase();
      if (!activeRef) return;

      var banner = document.getElementById('referral-banner');
      var refText = document.getElementById('referral-text');
      if (!banner || !refText) return;

      fetch(`${API_BASE}/api/referral/lookup?code=${encodeURIComponent(activeRef)}`)
        .then(function(res) { return res.json(); })
        .then(function(data) {
          if (data && data.success && data.referrerName) {
            refText.innerHTML = 'Referred by <strong>' + escapeHtml(data.referrerName) + '</strong>';
            banner.style.display = 'flex';
          }
        })
        .catch(function() {});
    } catch (_) {}
  })();

  // ==========================================================================
  // SIGNUP CONTROLLER
  // ==========================================================================
  const signupForm = document.getElementById('signup-form');
  if (signupForm) {
    signupForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      const btn = document.getElementById('signup-submit');
      const err = document.getElementById('signup-error');

      const firstname = (document.getElementById('signup-firstname')?.value || '').trim();
      const lastname = (document.getElementById('signup-lastname')?.value || '').trim();
      const email = (document.getElementById('signup-email')?.value || '').trim().toLowerCase();
      const password = document.getElementById('signup-password')?.value || '';
      const whatsapp = (document.getElementById('signup-whatsapp')?.value || '').trim();
      const terms = document.getElementById('signup-terms')?.checked;

      // Validation
      if (!email || !password) {
        showError(err, 'Please fill in all required fields.');
        return;
      }

      if (password.length < 8) {
        showError(err, 'Password must be at least 8 characters long.');
        return;
      }

      if (!terms) {
        showError(err, 'Please agree to the Terms of Service and Privacy Policy.');
        return;
      }

      // UI Loading State
      btn.textContent = 'Creating account...';
      btn.disabled = true;
      hideError(err);

      try {
        const response = await fetch(`${API_BASE}/api/auth/signup`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            email,
            password,
            firstname,
            lastname,
            whatsapp,
            referral_code: (localStorage.getItem('cheapest-smm_ref_code') || '').trim().toUpperCase() || undefined
          })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error || 'Failed to create account. Please try again.');
        }

        // Save session credentials
        localStorage.removeItem('cheapest-smm_ref_code');
        localStorage.setItem('cheapest-smm_auth_token', data.token);
        localStorage.setItem('cheapest-smm_user', JSON.stringify(data.user));
        localStorage.setItem('cheapest-smm_wallet_balance', Number(data.user.balance || 0).toFixed(2));

        // Track GA4 sign_up event
        if (typeof window.gtag === 'function') {
          try {
            if (data.user && data.user.id) {
              window.gtag('set', 'user_id', String(data.user.id));
            }
            window.gtag('event', 'sign_up', { method: 'email' });
          } catch (_) {}
        }

        btn.textContent = 'Account Created! Redirecting...';
        btn.style.background = '#22A35A';

        setTimeout(function() {
          window.location.href = getRedirectTarget();
        }, 600);

      } catch (error) {
        showError(err, error.message);
        btn.textContent = 'Create Free Account';
        btn.disabled = false;
      }
    });
  }

  // ==========================================================================
  // LOGIN CONTROLLER
  // ==========================================================================
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      const btn = document.getElementById('login-submit');
      const err = document.getElementById('login-error');

      const email = (document.getElementById('login-email')?.value || '').trim().toLowerCase();
      const password = document.getElementById('login-password')?.value || '';

      if (!email || !password) {
        showError(err, 'Please enter your email and password.');
        return;
      }

      // UI Loading State
      btn.textContent = 'Signing in...';
      btn.disabled = true;
      hideError(err);

      try {
        const response = await fetch(`${API_BASE}/api/auth/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error || 'Invalid email or password.');
        }

        // Save session credentials
        localStorage.setItem('cheapest-smm_auth_token', data.token);
        localStorage.setItem('cheapest-smm_user', JSON.stringify(data.user));
        localStorage.setItem('cheapest-smm_wallet_balance', Number(data.user.balance || 0).toFixed(2));

        // Track GA4 login event
        if (typeof window.gtag === 'function') {
          try {
            if (data.user && data.user.id) {
              window.gtag('set', 'user_id', String(data.user.id));
            }
            window.gtag('event', 'login', { method: 'email' });
          } catch (_) {}
        }

        btn.textContent = 'Success! Opening Dashboard...';
        btn.style.background = '#22A35A';

        setTimeout(function() {
          window.location.href = getRedirectTarget();
        }, 500);

      } catch (error) {
        showError(err, error.message);
        btn.textContent = 'Sign In to Dashboard';
        btn.disabled = false;
      }
    });
  }

  
  // Helper UI functions
  function showError(el, message) {
    if (!el) return;
    el.textContent = message;
    el.classList.remove('hidden');
  }

  function hideError(el) {
    if (!el) return;
    el.textContent = '';
    el.classList.add('hidden');
  }

})();
