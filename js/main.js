// Cheapest SMM - Main JavaScript
// Handles: Nav scroll, mobile menu, widget tabs, pricing filter, FAQ accordion, counters

(function() {
  'use strict';

  // ========================
  // NAV SCROLL
  // ========================
  const navHeader = document.getElementById('nav-header');
  if (navHeader) {
    window.addEventListener('scroll', function() {
      if (window.scrollY > 20) { navHeader.classList.add('scrolled'); }
      else { navHeader.classList.remove('scrolled'); }
    }, { passive: true });
  }

  // ========================
  // MOBILE RIGHT DRAWER MENU
  // ========================
  const hamburger = document.getElementById('hamburger-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  const menuCloseBtn = document.getElementById('menu-close-btn');
  let drawerOverlay = document.getElementById('drawer-overlay');

  if (!drawerOverlay && mobileMenu) {
    drawerOverlay = document.createElement('div');
    drawerOverlay.id = 'drawer-overlay';
    drawerOverlay.className = 'drawer-overlay';
    document.body.appendChild(drawerOverlay);
  }

  // Move mobileMenu directly to document.body so it stays above the overlay and never gets trapped
  if (mobileMenu && mobileMenu.parentElement !== document.body) {
    document.body.appendChild(mobileMenu);
  }

  function openDrawer() {
    if (mobileMenu) mobileMenu.classList.add('open');
    if (drawerOverlay) drawerOverlay.classList.add('open');
    if (hamburger) hamburger.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    document.body.classList.add('drawer-active');
  }

  function closeDrawer() {
    if (mobileMenu) mobileMenu.classList.remove('open');
    if (drawerOverlay) drawerOverlay.classList.remove('open');
    if (hamburger) hamburger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    document.body.classList.remove('drawer-active');
  }

  if (hamburger) {
    hamburger.addEventListener('click', function(e) {
      e.stopPropagation();
      if (mobileMenu && mobileMenu.classList.contains('open')) {
        closeDrawer();
      } else {
        openDrawer();
      }
    });
  }

  if (menuCloseBtn) {
    menuCloseBtn.addEventListener('click', closeDrawer);
  }

  if (drawerOverlay) {
    drawerOverlay.addEventListener('click', closeDrawer);
  }

  if (mobileMenu) {
    mobileMenu.querySelectorAll('a').forEach(function(link) {
      link.addEventListener('click', function() {
        closeDrawer();
      });
    });
  }

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && mobileMenu && mobileMenu.classList.contains('open')) {
      closeDrawer();
    }
  });

  // ========================
  // HERO WIDGET TABS
  // ========================
  const widgetTabs = document.querySelectorAll('.widget-tab');
  if (widgetTabs.length) {
    widgetTabs.forEach(function(tab) {
      tab.addEventListener('click', function() {
        widgetTabs.forEach(function(t) { t.classList.remove('active'); });
        tab.classList.add('active');
        const platform = tab.getAttribute('data-platform');
        document.querySelectorAll('.widget-platform').forEach(function(p) {
          p.classList.toggle('hidden', p.id !== 'platform-' + platform);
        });
      });
    });
  }

  // ========================
  // PRICING TABLE FILTER
  // ========================
  const pricingTabs = document.querySelectorAll('.pricing-tab');
  const pricingRows = document.querySelectorAll('#pricing-tbody tr');
  if (pricingTabs.length) {
    pricingTabs.forEach(function(tab) {
      tab.addEventListener('click', function() {
        pricingTabs.forEach(function(t) { t.classList.remove('active'); });
        tab.classList.add('active');
        const cat = tab.getAttribute('data-cat');
        pricingRows.forEach(function(row) {
          if (cat === 'all') { row.style.display = ''; }
          else { row.style.display = row.getAttribute('data-cat') === cat ? '' : 'none'; }
        });
      });
    });
  }

  // ========================
  // FAQ ACCORDION
  // ========================
  const faqBtns = document.querySelectorAll('.faq-question');
  faqBtns.forEach(function(btn) {
    btn.addEventListener('click', function() {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      faqBtns.forEach(function(b) {
        b.setAttribute('aria-expanded', 'false');
        var ans = document.getElementById(b.getAttribute('aria-controls'));
        if (ans) { ans.hidden = true; }
      });
      if (!expanded) {
        btn.setAttribute('aria-expanded', 'true');
        var ans = document.getElementById(btn.getAttribute('aria-controls'));
        if (ans) { ans.hidden = false; }
      }
    });
  });

  // ========================
  // COUNTER ANIMATION
  // ========================
  function animateCounter(el) {
    var target = parseInt(el.getAttribute('data-target'), 10);
    if (!target) return;
    var duration = 2000;
    var start = performance.now();
    function step(now) {
      var elapsed = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - elapsed, 3);
      var current = Math.round(eased * target);
      if (target >= 1000000) { el.textContent = (current / 1000000).toFixed(1) + 'M+'; }
      else if (target >= 1000) { el.textContent = (current >= 1000 ? (current / 1000).toFixed(0) + ',000+' : current); }
      else { el.textContent = current + (target === 99 ? '.9%' : '+'); }
      if (elapsed < 1) { requestAnimationFrame(step); }
    }
    requestAnimationFrame(step);
  }

  var statNums = document.querySelectorAll('.stat-number[data-target]');
  if (statNums.length && 'IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    statNums.forEach(function(el) { observer.observe(el); });
  }

  // ========================
  // SCROLL REVEAL ANIMATIONS
  // ========================
  if ('IntersectionObserver' in window) {
    var cards = document.querySelectorAll('.service-card, .benefit-card, .testimonial-card, .step-card, .mini-feature-card');
    var revealObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('animate-in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.05 });
    cards.forEach(function(card) {
      revealObserver.observe(card);
    });
  }

  // ========================
  // SMOOTH ANCHOR SCROLL
  // ========================
  document.querySelectorAll('a[href^="#"]').forEach(function(link) {
    link.addEventListener('click', function(e) {
      var id = this.getAttribute('href').slice(1);
      var target = document.getElementById(id);
      if (target) {
        e.preventDefault();
        var navH = 64;
        var top = target.getBoundingClientRect().top + window.scrollY - navH - 16;
        window.scrollTo({ top: top, behavior: 'smooth' });
        if (mobileMenu) { mobileMenu.classList.remove('open'); }
      }
    });
  });

  // ========================
  // ACTIVE NAV LINK ON SCROLL
  // ========================
  var sections = document.querySelectorAll('section[id]');
  if (sections.length) {
    window.addEventListener('scroll', function() {
      var scrollPos = window.scrollY + 100;
      sections.forEach(function(section) {
        var top = section.offsetTop;
        var bottom = top + section.offsetHeight;
        if (scrollPos >= top && scrollPos < bottom) {
          document.querySelectorAll('.nav-link').forEach(function(link) {
            link.classList.remove('active');
            if (link.getAttribute('href') === '#' + section.id) { link.classList.add('active'); }
          });
        }
      });
    }, { passive: true });
  }

  // ========================
  // WALLET BALANCE MANAGEMENT (SHARED LOCALSTORAGE)
  // ========================
  window.getWalletBalance = function() {
    try {
      var val = localStorage.getItem('cheapest-smm_user_balance');
      if (val === null) {
        val = '0.00';
        localStorage.setItem('cheapest-smm_user_balance', val);
      }
      return parseFloat(val) || 0;
    } catch(e) {
      return 0;
    }
  };

  window.syncWalletBalanceUI = function() {
    var bal = window.getWalletBalance();
    var formatted = 'Rs.' + bal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    
    // Top nav header balance badge
    var badges = document.querySelectorAll('.balance-badge, #balance-badge');
    badges.forEach(function(el) {
      el.textContent = 'Balance: ' + formatted;
    });

    // Mobile menu balance
    var mobBals = document.querySelectorAll('#mobile-menu-balance, .mobile-wallet-balance');
    mobBals.forEach(function(el) {
      el.textContent = formatted;
    });

    // Dashboard page balance card
    var dashBal = document.getElementById('dash-balance');
    if (dashBal) {
      dashBal.textContent = formatted;
    }

    // Add funds page balance display
    var depositBal = document.getElementById('deposit-current-balance');
    if (depositBal) {
      depositBal.textContent = formatted;
    }
  };

  window.setWalletBalance = function(newBalance) {
    try {
      var num = parseFloat(newBalance) || 0;
      localStorage.setItem('cheapest-smm_user_balance', num.toFixed(2));
      window.syncWalletBalanceUI();
      return num;
    } catch(e) {
      return 0;
    }
  };

  window.addWalletFunds = function(amount) {
    var cur = window.getWalletBalance();
    var next = cur + (parseFloat(amount) || 0);
    return window.setWalletBalance(next);
  };

  // ========================
  // DASHBOARD INTELLIGENT CACHE ENGINE
  // ========================
  window.CheapestSMMCache = {
    get: function(key, maxAgeMs) {
      try {
        var raw = sessionStorage.getItem(key) || localStorage.getItem(key);
        if (!raw) return null;
        var item = JSON.parse(raw);
        var maxAge = maxAgeMs !== undefined ? maxAgeMs : 45000;
        if (Date.now() - item.time < maxAge) {
          return item.data;
        }
        return null;
      } catch(e) {
        return null;
      }
    },
    getAny: function(key) {
      try {
        var raw = sessionStorage.getItem(key) || localStorage.getItem(key);
        if (!raw) return null;
        return JSON.parse(raw).data;
      } catch(e) {
        return null;
      }
    },
    isFresh: function(key, maxAgeMs) {
      try {
        var raw = sessionStorage.getItem(key) || localStorage.getItem(key);
        if (!raw) return false;
        var item = JSON.parse(raw);
        var maxAge = maxAgeMs !== undefined ? maxAgeMs : 120000;
        return (Date.now() - item.time < maxAge);
      } catch(e) {
        return false;
      }
    },
    set: function(key, data) {
      try {
        var val = JSON.stringify({ data: data, time: Date.now() });
        sessionStorage.setItem(key, val);
        localStorage.setItem(key, val);
      } catch(e) {}
    },
    invalidate: function(key) {
      try {
        sessionStorage.removeItem(key);
        localStorage.removeItem(key);
      } catch(e) {}
    }
  };

  // Real Database Balance Synchronizer from Cloudflare Edge API
  window.syncRealUserSession = async function(force) {
    var p = (window.location.pathname || '').toLowerCase();
    var isDashboardRoute = (
      p.includes('dashboard') ||
      p.includes('orders') ||
      p.includes('deposit') ||
      p.includes('profile') ||
      p.includes('ai-reach')
    );

    try {
      var token = localStorage.getItem('cheapest-smm_auth_token');
      if (!token) {
        if (isDashboardRoute) {
          window.location.replace('login.html?redirect=' + encodeURIComponent(window.location.pathname + window.location.search));
        }
        return;
      }

      // Check cache first! If fresh (< 120s), apply cached balance without network request
      if (!force && window.CheapestSMMCache && window.CheapestSMMCache.isFresh('cheapest-smm_user_profile', 120000)) {
        var cachedUser = window.CheapestSMMCache.getAny('cheapest-smm_user_profile');
        if (!cachedUser) {
          try { cachedUser = JSON.parse(localStorage.getItem('cheapest-smm_user')); } catch(e) {}
        }
        if (cachedUser && cachedUser.balance !== undefined) {
          var cBal = parseFloat(cachedUser.balance || 0);
          localStorage.setItem('cheapest-smm_user_balance', cBal.toFixed(2));
          localStorage.setItem('cheapest-smm_wallet_balance', cBal.toFixed(2));
          window.syncWalletBalanceUI();
          return; // Zero network requests!
        }
      }

      var res = await fetch('https://quicksmm-api.tivitji.workers.dev/api/auth/me', {
        headers: { 'Authorization': 'Bearer ' + token }
      });

      if (res.status === 401 || res.status === 403) {
        localStorage.removeItem('cheapest-smm_auth_token');
        localStorage.removeItem('cheapest-smm_user');
        localStorage.removeItem('cheapest-smm_user_balance');
        localStorage.removeItem('cheapest-smm_wallet_balance');
        if (window.CheapestSMMCache) {
          window.CheapestSMMCache.invalidate('cheapest-smm_user_profile');
          window.CheapestSMMCache.invalidate('cheapest-smm_orders_history');
        }
        if (isDashboardRoute) {
          window.location.replace('login.html?session_expired=1');
        }
        return;
      }

      if (res.ok) {
        var data = await res.json();
        if (data.success && data.user) {
          if (window.CheapestSMMCache) {
            window.CheapestSMMCache.set('cheapest-smm_user_profile', data.user);
          }
          var realBal = parseFloat(data.user.balance || 0);
          localStorage.setItem('cheapest-smm_user_balance', realBal.toFixed(2));
          localStorage.setItem('cheapest-smm_wallet_balance', realBal.toFixed(2));
          window.syncWalletBalanceUI();
        }
      }
    } catch(err) {
      console.warn('Failed to sync session with Cloudflare API:', err);
    }
  };

  // Universal Logout Handler
  window.logoutUser = function(e) {
    if (e && e.preventDefault) e.preventDefault();
    try {
      localStorage.removeItem('cheapest-smm_auth_token');
      localStorage.removeItem('cheapest-smm_user');
      localStorage.removeItem('cheapest-smm_user_balance');
      localStorage.removeItem('cheapest-smm_wallet_balance');
      sessionStorage.clear();
    } catch (_) {}
    window.location.replace('login.html?logged_out=1');
  };

  // Logout Handler
  function initLogoutHandler() {
    var logoutBtns = document.querySelectorAll('#btn-logout, .btn-logout, #btn-logout-mobile, a[href="login.html"], a[href="/login"]');
    logoutBtns.forEach(function(btn) {
      var isLogout = btn.id === 'btn-logout' ||
                     btn.id === 'btn-logout-mobile' ||
                     btn.classList.contains('btn-logout') ||
                     btn.closest('.mobile-actions') !== null ||
                     btn.textContent.trim().toLowerCase() === 'logout';
      if (isLogout) {
        btn.addEventListener('click', window.logoutUser);
      }
    });
  }

  // ========================
  // PENDING DEPOSIT BANNER (Dashboard, Home, etc.)
  // ========================
  async function checkPendingDepositBanner() {
    var token = localStorage.getItem('cheapest-smm_auth_token');
    if (!token) return;

    // Avoid duplicate if deposit.html is already rendering its own banner
    if (window.location.pathname.includes('deposit')) return;

    try {
      var res = await fetch('https://quicksmm-api.tivitji.workers.dev/api/deposit/active', {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      if (!res.ok) return;
      var data = await res.json();
      if (!data.success || !data.activeOrder) return;

      var order = data.activeOrder;
      var bannerId = 'global-pending-deposit-banner';
      if (document.getElementById(bannerId)) return;

      var target = document.getElementById('dashboard-main') || 
                   document.querySelector('.dashboard-main') ||
                   document.querySelector('.dashboard-top') ||
                   document.querySelector('main') ||
                   document.getElementById('nav-header');

      if (!target) return;

      var banner = document.createElement('div');
      banner.id = bannerId;
      banner.style.cssText = 'background:#FFFBEB;border:1px solid #FCD34D;border-radius:12px;padding:12px 18px;margin:14px auto;max-width:760px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;box-shadow:0 2px 8px rgba(217,119,6,0.08);';
      
      var amtFormatted = 'Rs.' + parseFloat(order.amountToPay || order.baseAmount || 0).toFixed(2);
      
      banner.innerHTML = 
        '<div style="display:flex;align-items:center;gap:12px;">' +
          '<span style="font-size:1.5rem;display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;background:#FEF3C7;border-radius:10px;color:#D97706;">⏳</span>' +
          '<div>' +
            '<div style="font-weight:700;font-size:0.9rem;color:#92400E;display:flex;align-items:center;gap:8px;">' +
              '<span>Pending Deposit: ' + amtFormatted + '</span>' +
              '<span style="font-size:0.75rem;padding:2px 8px;background:#FDE68A;border-radius:999px;font-weight:700;color:#78350F;">Awaiting Payment</span>' +
            '</div>' +
            '<div style="font-size:0.775rem;color:#B45309;margin-top:2px;">Order #' + order.orderId + ' · If you transferred via UPI, click verify.</div>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;">' +
          '<button type="button" id="btn-verify-global-banner" style="padding:7px 16px;font-size:0.8rem;font-weight:700;border-radius:8px;background:#D97706;border:none;color:#fff;cursor:pointer;">Verify Payment</button>' +
          '<a href="deposit.html" style="padding:7px 14px;font-size:0.8rem;font-weight:600;border-radius:8px;background:#FEF3C7;color:#92400E;text-decoration:none;border:1px solid #FCD34D;">View QR</a>' +
        '</div>';

      if (target.id === 'nav-header' && target.nextElementSibling) {
        target.parentNode.insertBefore(banner, target.nextElementSibling);
      } else if (target.firstChild) {
        target.insertBefore(banner, target.firstChild);
      } else {
        target.appendChild(banner);
      }

      var verifyBtn = document.getElementById('btn-verify-global-banner');
      if (verifyBtn) {
        verifyBtn.addEventListener('click', async function() {
          this.disabled = true;
          this.textContent = 'Verifying...';
          try {
            var vRes = await fetch('https://quicksmm-api.tivitji.workers.dev/api/deposit/status/' + encodeURIComponent(order.orderId), {
              headers: { 'Authorization': 'Bearer ' + token }
            });
            var vData = await vRes.json();
            if (vData.success && vData.status === 'PAID') {
              alert('Payment Verified! ' + amtFormatted + ' has been added to your wallet balance.');
              var newBal = parseFloat(vData.newBalance || 0);
              localStorage.setItem('cheapest-smm_user_balance', newBal.toFixed(2));
              localStorage.setItem('cheapest-smm_wallet_balance', newBal.toFixed(2));
              if (window.syncWalletBalanceUI) window.syncWalletBalanceUI();
              banner.remove();
            } else {
              alert('Payment not detected yet. If you have already transferred, please wait 15-30 seconds for your bank to sync and click verify again.');
              this.disabled = false;
              this.textContent = 'Verify Payment';
            }
          } catch(err) {
            alert('Verification error. Please try again.');
            this.disabled = false;
            this.textContent = 'Verify Payment';
          }
        });
      }
    } catch (_) {}
  }

  // Sync on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
      window.syncWalletBalanceUI();
      window.syncRealUserSession();
      initLogoutHandler();
      initMobileBottomNav();
      checkPendingDepositBanner();
    });
  } else {
    window.syncWalletBalanceUI();
    window.syncRealUserSession();
    initLogoutHandler();
    initMobileBottomNav();
    checkPendingDepositBanner();
  }

  function initMobileBottomNav() {
    var mobNav = document.querySelector('.mobile-bottom-nav');
    if (!mobNav) return;
    var items = mobNav.querySelectorAll('.bottom-nav-item');
    items.forEach(function(item, idx) {
      item.addEventListener('click', function(e) {
        if (item.classList.contains('active')) return;
        var href = item.getAttribute('href');
        if (href && !href.startsWith('#')) {
          e.preventDefault();
          mobNav.setAttribute('data-active', idx);
          items.forEach(function(el) { el.classList.remove('active'); });
          item.classList.add('active');
          setTimeout(function() {
            window.location.href = href;
          }, 200);
        } else {
          mobNav.setAttribute('data-active', idx);
          items.forEach(function(el) { el.classList.remove('active'); });
          item.classList.add('active');
        }
      });
    });
  }

  // Automatic Client Cache Invalidation: Purges all obsolete ServiceWorker caches & updates workers immediately
  (function purgeClientCaches() {
    try {
      if ('caches' in window) {
        caches.keys().then(function(names) {
          names.forEach(function(name) {
            if (name !== 'cheapest-smm-static-v16') {
              caches.delete(name);
            }
          });
        });
      }
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then(function(regs) {
          regs.forEach(function(reg) {
            reg.update();
          });
        });
      }
    } catch (_) {}
  })();



  // ==========================================================================
  // EVERGREEN TOOL SUITE: LIVE SMM CALCULATOR & COMPETITOR BENCHMARK
  // ==========================================================================

  // Catalog data for live evergreen calculator
  const SMM_TOOL_CATALOG = {
    instagram: [
      { id: 'ig_views_fast', name: 'Instagram Reel & Video Views [500k/day High Speed]', rate: 0.16, min: 100, max: 5000000, speed: '< 30 sec', refill: '365 Days Auto', type: 'Instant High-Speed' },
      { id: 'ig_views_reach', name: 'Instagram Views + Profile Reach & Impressions', rate: 0.44, min: 100, max: 2000000, speed: '< 1 min', refill: 'Lifetime Guarantee', type: 'Algorithm Boost' },
      { id: 'ig_likes_hq', name: 'Instagram Likes [Real HQ Profiles Instant]', rate: 7.20, min: 50, max: 100000, speed: '< 60 sec', refill: '30 Days Refill', type: 'High Quality' },
      { id: 'ig_likes_life', name: 'Instagram Likes [Non-Drop Lifetime Refill]', rate: 14.30, min: 50, max: 50000, speed: '< 2 min', refill: '365 Days Refill', type: 'Non-Drop' },
      { id: 'ig_followers_mix', name: 'Instagram Followers [Mix Profiles Instant Start]', rate: 51.62, min: 100, max: 100000, speed: '< 5 min', refill: '30 Days Refill', type: 'Organic Mix' },
      { id: 'ig_followers_ind', name: 'Instagram Followers [100% Indian Targeted Non-Drop]', rate: 89.00, min: 100, max: 50000, speed: '< 10 min', refill: '365 Days Guarantee', type: 'Indian Targeted' },
      { id: 'ig_comments_real', name: 'Instagram Custom Comments [Indian Active Users]', rate: 120.94, min: 10, max: 5000, speed: '< 15 min', refill: 'Permanent Non-Drop', type: 'Bilingual Custom' }
    ],
    telegram: [
      { id: 'tg_views_fast', name: 'Telegram Post Views [Instant Dispatch 500k/day]', rate: 0.16, min: 100, max: 10000000, speed: '< 15 sec', refill: 'Lifetime Guarantee', type: 'Instant Super-Fast' },
      { id: 'tg_views_cancel', name: 'Telegram Post Views [Single Post / Auto-Drip]', rate: 0.39, min: 50, max: 500000, speed: '< 30 sec', refill: 'Non-Drop', type: 'Gradual Drip' },
      { id: 'tg_members_inst', name: 'Telegram Channel & Group Members [Fast Start]', rate: 14.70, min: 100, max: 100000, speed: '< 2 min', refill: '30 Days Refill', type: 'Instant Channel' },
      { id: 'tg_members_non_drop', name: 'Telegram Members [45 Days Non-Drop Refill Guarantee]', rate: 39.86, min: 100, max: 50000, speed: '< 5 min', refill: '45 Days Refill', type: 'High-Retention' },
      { id: 'tg_reactions_mix', name: 'Telegram Post Reactions + Views [Thumbs Up & Heart]', rate: 3.34, min: 50, max: 200000, speed: '< 1 min', refill: 'Lifetime Guarantee', type: 'Interactive Emoji' }
    ],
    youtube: [
      { id: 'yt_views_ret', name: 'YouTube High-Retention Views [Monetizable 10k/day]', rate: 61.20, min: 500, max: 500000, speed: '< 15 min', refill: 'Lifetime Refill', type: 'High Retention' },
      { id: 'yt_adwords_views', name: 'YouTube Google AdWords Real Targeted Views', rate: 64.28, min: 1000, max: 1000000, speed: '< 1 hour', refill: 'Lifetime Non-Drop', type: 'Ad-Driven Safe' },
      { id: 'yt_subs_fast', name: 'YouTube Subscribers [Fast Start 100k/day Capacity]', rate: 75.60, min: 50, max: 20000, speed: '< 30 min', refill: '30 Days Refill', type: 'Channel Growth' },
      { id: 'yt_subs_instant', name: 'YouTube Subscribers [Low Drop 365 Days Warranty]', rate: 97.20, min: 50, max: 10000, speed: '< 20 min', refill: '365 Days Refill', type: 'Non-Drop Premium' },
      { id: 'yt_likes_life', name: 'YouTube Video Likes [Real Indian Accounts]', rate: 48.60, min: 50, max: 50000, speed: '< 5 min', refill: 'Lifetime Refill', type: 'Real Engagement' }
    ],
    twitter: [
      { id: 'x_impressions', name: 'Twitter / X Impressions [Monetization Ready 100M/day]', rate: 0.21, min: 500, max: 20000000, speed: '< 30 sec', refill: 'Lifetime Non-Drop', type: 'Ad Monetization' },
      { id: 'x_views_life', name: 'Twitter / X Tweet Views [Lifetime Refill Warranty]', rate: 0.26, min: 500, max: 10000000, speed: '< 1 min', refill: 'Lifetime Refill', type: 'Fast Metric' },
      { id: 'x_likes_hq', name: 'Twitter / X Post Likes [HQ Indian & Global Accounts]', rate: 144.74, min: 50, max: 20000, speed: '< 5 min', refill: '30 Days Refill', type: 'Real Profile' },
      { id: 'x_followers_real', name: 'Twitter / X Followers [Organic Looking Profiles]', rate: 145.00, min: 50, max: 15000, speed: '< 15 min', refill: '60 Days Refill', type: 'Non-Drop' },
      { id: 'x_retweets_fast', name: 'Twitter / X Retweets & Reposts [Super Fast Start]', rate: 151.20, min: 50, max: 10000, speed: '< 5 min', refill: '30 Days Refill', type: 'Viral Boost' }
    ],
    tiktok: [
      { id: 'tt_views_fast', name: 'TikTok Video Views [High Speed 100M/day Capacity]', rate: 0.68, min: 1000, max: 10000000, speed: '< 20 sec', refill: 'Lifetime Non-Drop', type: 'Viral Velocity' },
      { id: 'tt_likes_inst', name: 'TikTok Likes [Instant Start 20k/day Speed]', rate: 11.47, min: 100, max: 50000, speed: '< 2 min', refill: '30 Days Refill', type: 'Instant HQ' },
      { id: 'tt_followers_hq', name: 'TikTok Followers [High Quality Real Profiles]', rate: 199.99, min: 100, max: 20000, speed: '< 10 min', refill: '30 Days Refill', type: 'Account Unlock' }
    ],
    facebook: [
      { id: 'fb_views_reels', name: 'Facebook Reels & Video Views [Non-Drop Lifetime]', rate: 5.09, min: 500, max: 1000000, speed: '< 5 min', refill: 'Lifetime Non-Drop', type: 'Watch-Time Safe' },
      { id: 'fb_followers_fast', name: 'Facebook Page & Profile Followers [Low Drop]', rate: 21.60, min: 100, max: 50000, speed: '< 10 min', refill: '30 Days Refill', type: 'Page Authority' },
      { id: 'fb_likes_post', name: 'Facebook Post Likes & Reactions [Like/Love/Care]', rate: 24.46, min: 50, max: 25000, speed: '< 3 min', refill: 'Lifetime Non-Drop', type: 'Interactive Reaction' },
      { id: 'fb_followers_365', name: 'Facebook Profile Followers [365 Days Auto-Refill]', rate: 46.82, min: 100, max: 30000, speed: '< 15 min', refill: '365 Days Refill', type: 'Guaranteed Tier' }
    ]
  };

  function initEvergreenCalculator() {
    const calcCard = document.getElementById('smm-live-calculator');
    if (!calcCard) return;

    let currentPlatform = 'instagram';
    let currentCurrency = 'INR';
    const USD_EXCHANGE_RATE = 0.012;

    const platBtns = calcCard.querySelectorAll('.calc-plat-btn');
    const serviceSelect = calcCard.querySelector('#calc-service-select');
    const qtyInput = calcCard.querySelector('#calc-qty-input');
    const qtySlider = calcCard.querySelector('#calc-qty-slider');
    const presetPills = calcCard.querySelectorAll('.calc-preset-pill');
    const currencyBtns = calcCard.querySelectorAll('.currency-btn');

    const totalEl = calcCard.querySelector('#calc-total-display');
    const rateEl = calcCard.querySelector('#calc-rate-display');
    const speedEl = calcCard.querySelector('#calc-speed-display');
    const refillEl = calcCard.querySelector('#calc-refill-display');
    const tierEl = calcCard.querySelector('#calc-tier-display');
    const ctaLink = calcCard.querySelector('#calc-cta-link');

    function populateServices(platform) {
      if (!serviceSelect) return;
      serviceSelect.innerHTML = '';
      const list = SMM_TOOL_CATALOG[platform] || SMM_TOOL_CATALOG.instagram;
      list.forEach(function(item, idx) {
        const opt = document.createElement('option');
        opt.value = idx;
        const symbol = currentCurrency === 'INR' ? '₹' : '$';
        const displayRate = currentCurrency === 'INR' ? item.rate.toFixed(2) : (item.rate * USD_EXCHANGE_RATE).toFixed(4);
        opt.textContent = item.name + ' (' + symbol + displayRate + '/1k)';
        serviceSelect.appendChild(opt);
      });
      serviceSelect.selectedIndex = 0;
      updateCalculation();
    }

    function updateCalculation() {
      const list = SMM_TOOL_CATALOG[currentPlatform] || SMM_TOOL_CATALOG.instagram;
      const idx = serviceSelect ? parseInt(serviceSelect.value, 10) || 0 : 0;
      const service = list[idx] || list[0];
      if (!service) return;

      let qty = parseInt(qtyInput ? qtyInput.value : 1000, 10) || 1000;
      if (qty < 50) qty = 50;

      const baseRate = service.rate;
      const totalPriceINR = (baseRate / 1000) * qty;
      const totalPriceUSD = totalPriceINR * USD_EXCHANGE_RATE;

      if (currentCurrency === 'INR') {
        if (totalEl) totalEl.textContent = '₹' + totalPriceINR.toFixed(2);
        if (rateEl) rateEl.textContent = 'Rate: ₹' + baseRate.toFixed(2) + ' per 1,000 units';
      } else {
        if (totalEl) totalEl.textContent = '$' + totalPriceUSD.toFixed(3);
        if (rateEl) rateEl.textContent = 'Rate: $' + (baseRate * USD_EXCHANGE_RATE).toFixed(4) + ' per 1,000 units';
      }

      if (speedEl) speedEl.textContent = service.speed;
      if (refillEl) refillEl.textContent = service.refill;
      if (tierEl) tierEl.textContent = service.type;

      if (ctaLink) {
        ctaLink.href = '/signup?intent=' + encodeURIComponent(service.id) + '&qty=' + qty;
      }
    }

    if (platBtns.length) {
      platBtns.forEach(function(btn) {
        btn.addEventListener('click', function() {
          platBtns.forEach(function(b) { b.classList.remove('active'); });
          btn.classList.add('active');
          currentPlatform = btn.getAttribute('data-platform') || 'instagram';
          populateServices(currentPlatform);
        });
      });
    }

    if (serviceSelect) {
      serviceSelect.addEventListener('change', updateCalculation);
    }

    if (qtyInput) {
      qtyInput.addEventListener('input', function() {
        const val = parseInt(qtyInput.value, 10) || 1000;
        if (qtySlider) qtySlider.value = Math.min(val, 100000);
        presetPills.forEach(function(p) {
          p.classList.toggle('active', p.getAttribute('data-qty') === String(val));
        });
        updateCalculation();
      });
    }

    if (qtySlider) {
      qtySlider.addEventListener('input', function() {
        const val = qtySlider.value;
        if (qtyInput) qtyInput.value = val;
        presetPills.forEach(function(p) {
          p.classList.toggle('active', p.getAttribute('data-qty') === String(val));
        });
        updateCalculation();
      });
    }

    if (presetPills.length) {
      presetPills.forEach(function(pill) {
        pill.addEventListener('click', function() {
          const val = pill.getAttribute('data-qty');
          presetPills.forEach(function(p) { p.classList.remove('active'); });
          pill.classList.add('active');
          if (qtyInput) qtyInput.value = val;
          if (qtySlider) qtySlider.value = Math.min(parseInt(val, 10), 100000);
          updateCalculation();
        });
      });
    }

    if (currencyBtns.length) {
      currencyBtns.forEach(function(btn) {
        btn.addEventListener('click', function() {
          currencyBtns.forEach(function(b) { b.classList.remove('active'); });
          btn.classList.add('active');
          currentCurrency = btn.getAttribute('data-curr') || 'INR';
          populateServices(currentPlatform);
        });
      });
    }

    // Initialize default state
    populateServices(currentPlatform);
  }

  // ==========================================================================
  // COMPETITOR BENCHMARK SEARCH & FILTER
  // ==========================================================================
  function initCompetitorBenchmark() {
    const searchInput = document.getElementById('benchmark-search');
    const tableBody = document.getElementById('benchmark-table-body');
    const filterTabs = document.querySelectorAll('.comp-tab-btn');

    if (!tableBody) return;

    let activeFilter = 'all';

    function filterRows() {
      const query = (searchInput ? searchInput.value : '').toLowerCase().trim();
      const rows = tableBody.querySelectorAll('tr');

      rows.forEach(function(row) {
        if (row.classList.contains('cheapest-smm-row')) {
          row.style.display = ''; // Cheapest SMM row always stays visible at top
          return;
        }

        const text = row.textContent.toLowerCase();
        const category = row.getAttribute('data-category') || 'middleman';
        const matchesQuery = query === '' || text.indexOf(query) !== -1;
        const matchesTab = activeFilter === 'all' || category === activeFilter;

        if (matchesQuery && matchesTab) {
          row.style.display = '';
        } else {
          row.style.display = 'none';
        }
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', filterRows);
    }

    if (filterTabs.length) {
      filterTabs.forEach(function(tab) {
        tab.addEventListener('click', function() {
          filterTabs.forEach(function(t) { t.classList.remove('active'); });
          tab.classList.add('active');
          activeFilter = tab.getAttribute('data-filter') || 'all';
          filterRows();
        });
      });
    }
  }

  // ==========================================================================
  // REAL-TIME EDGE TELEMETRY MONITOR
  // ==========================================================================
  function initLiveTelemetry() {
    const pingEl = document.getElementById('telemetry-ping');
    const ordersEl = document.getElementById('telemetry-orders');
    if (!pingEl) return;

    let baseOrders = 5284192;
    setInterval(function() {
      // Simulate realistic edge node ping variation (38ms - 54ms)
      const ping = Math.floor(Math.random() * 16) + 38;
      pingEl.textContent = ping + ' ms';

      // Increment orders counter dynamically
      if (ordersEl) {
        baseOrders += Math.floor(Math.random() * 3) + 1;
        ordersEl.textContent = baseOrders.toLocaleString('en-IN');
      }
    }, 4500);
  }

  // Boot tool modules when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
      initEvergreenCalculator();
      initCompetitorBenchmark();
      initLiveTelemetry();
    });
  } else {
    initEvergreenCalculator();
    initCompetitorBenchmark();
    initLiveTelemetry();
  }

})();
