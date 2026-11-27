// Cheapest SMM - Mobile App Installation Banner & Native Chrome PWA Install Integration
(function() {
  'use strict';

  var deferredPrompt = null;

  // Function to check if the web app is running in installed / standalone mode or has been installed
  function isInstalledOrInApp() {
    // 1. Check if opened via installed PWA standalone / fullscreen / minimal-ui
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
    if (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches) return true;
    if (window.matchMedia && window.matchMedia('(display-mode: minimal-ui)').matches) return true;

    // 2. iOS standalone web clip check
    if (window.navigator.standalone === true) return true;

    // 3. Android TWA / APK referrer check
    if (document.referrer && document.referrer.indexOf('android-app://') !== -1) return true;

    // 4. LocalStorage flag set when user installed the app
    if (localStorage.getItem('cheapest-smm_app_installed') === 'true') return true;

    return false;
  }

  // 1. Capture Chrome's pre-built beforeinstallprompt event
  window.addEventListener('beforeinstallprompt', function(e) {
    // If already installed or opened inside app, do nothing
    if (isInstalledOrInApp()) {
      return;
    }
    e.preventDefault();
    deferredPrompt = e;
    window.__cheapest_smmDeferredPrompt = e;
    console.log('[PWA] Chrome native beforeinstallprompt captured.');
  });

  // Event fired when Chrome / Android completes installation
  window.addEventListener('appinstalled', function() {
    console.log('[PWA] Cheapest SMM installed successfully as an app.');
    try {
      localStorage.setItem('cheapest-smm_app_installed', 'true');
    } catch (_) {}
    deferredPrompt = null;
    window.__cheapest_smmDeferredPrompt = null;
    var banner = document.getElementById('pwa-mobile-install-banner');
    if (banner) banner.style.display = 'none';
    var guide = document.getElementById('pwa-guide-modal');
    if (guide) guide.style.display = 'none';
  });

  // Listen for display-mode changes dynamically
  if (window.matchMedia) {
    window.matchMedia('(display-mode: standalone)').addEventListener('change', function(e) {
      if (e.matches) {
        try {
          localStorage.setItem('cheapest-smm_app_installed', 'true');
        } catch (_) {}
        var banner = document.getElementById('pwa-mobile-install-banner');
        if (banner) banner.style.display = 'none';
      }
    });
  }

  // Check getInstalledRelatedApps API in Chrome
  if ('getInstalledRelatedApps' in navigator) {
    navigator.getInstalledRelatedApps().then(function(apps) {
      if (apps && apps.length > 0) {
        try {
          localStorage.setItem('cheapest-smm_app_installed', 'true');
        } catch (_) {}
        var banner = document.getElementById('pwa-mobile-install-banner');
        if (banner) banner.style.display = 'none';
      }
    }).catch(function() {});
  }

  // 2. Register Service Worker with seamless instant auto-update for PWA
  if ('serviceWorker' in navigator) {
    var isReloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', function() {
      if (!isReloading) {
        isReloading = true;
        window.location.reload();
      }
    });
    navigator.serviceWorker.addEventListener('message', function(event) {
      if (event.data && event.data.type === 'SW_UPDATED') {
        if (!isReloading) {
          isReloading = true;
          window.location.reload();
        }
      }
    });

    window.addEventListener('load', function() {
      navigator.serviceWorker.register('/sw.js').then(function(reg) {
        reg.update().catch(function() {});
        console.log('[PWA] Service Worker active:', reg.scope);
      }).catch(function(err) {
        console.warn('[PWA] Service Worker registration note:', err);
      });
    });
  }

  // 3. Render Top Mobile Banner on DOMContentLoaded
  function initInstallBanner() {
    // Do NOT show if app is installed or being used from installed app
    // Reset install flag if app is not actually installed
    if (!isInstalledOrInApp()) {
      try { localStorage.removeItem('cheapest-smm_app_installed'); } catch (_) {}
    }
    if (isInstalledOrInApp()) {
      return;
    }

    if (document.getElementById('pwa-mobile-install-banner')) {
      return; // Already inserted
    }

    // Inject CSS for the top banner
    var style = document.createElement('style');
    style.id = 'pwa-install-banner-style';
    style.textContent = `
      #pwa-mobile-install-banner {
        position: -webkit-sticky;
        position: sticky;
        top: 0;
        left: 0;
        right: 0;
        width: 100%;
        background: linear-gradient(135deg, #1C1917 0%, #1E1B4B 100%);
        border-bottom: 1.5px solid rgba(99, 102, 241, 0.35);
        color: #FFFFFF;
        padding: 9px 12px;
        box-shadow: 0 4px 18px rgba(0, 0, 0, 0.3);
        z-index: 99990 !important;
        display: none;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        box-sizing: border-box;
        animation: pwaBannerSlideDown 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      }
      @keyframes pwaBannerSlideDown {
        from { transform: translateY(-100%); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
      }
      @media (max-width: 768px) {
        #pwa-mobile-install-banner {
          display: flex !important;
        }
      }
      .pwa-banner-left {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
        flex: 1;
      }
      .pwa-app-icon {
        width: 38px;
        height: 38px;
        border-radius: 9px;
        flex-shrink: 0;
        background: linear-gradient(135deg, #22A35A 0%, #14532D 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 8px rgba(22, 101, 52, 0.4);
        border: 1px solid rgba(255, 255, 255, 0.2);
      }
      .pwa-banner-text {
        min-width: 0;
        display: flex;
        flex-direction: column;
      }
      .pwa-banner-title {
        font-size: 0.82rem;
        font-weight: 800;
        color: #FFFFFF;
        letter-spacing: -0.01em;
        line-height: 1.25;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .pwa-banner-subtitle {
        font-size: 0.70rem;
        color: #C7D2FE;
        line-height: 1.25;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        margin-top: 1px;
      }
      .pwa-banner-actions {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
      }
      .btn-pwa-install {
        background: linear-gradient(135deg, #9333EA 0%, #7C3AED 100%);
        color: #FFFFFF;
        font-size: 0.75rem;
        font-weight: 800;
        padding: 6px 14px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.25);
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        box-shadow: 0 2px 10px rgba(79, 70, 229, 0.45);
        transition: transform 0.15s ease, opacity 0.15s ease;
        white-space: nowrap;
        -webkit-tap-highlight-color: transparent;
      }
      .btn-pwa-install:active {
        transform: scale(0.96);
      }
      .btn-pwa-dismiss {
        background: rgba(255, 255, 255, 0.1);
        border: none;
        color: #A8A29E;
        font-size: 1.15rem;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        line-height: 1;
        transition: all 0.15s ease;
        -webkit-tap-highlight-color: transparent;
      }
      .btn-pwa-dismiss:active {
        background: rgba(255, 255, 255, 0.2);
        color: #FFFFFF;
      }

      /* Native Chrome Install Guidance Modal (fallback if beforeinstallprompt is pending) */
      #pwa-guide-modal {
        position: fixed;
        top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(15, 23, 42, 0.8);
        backdrop-filter: blur(4px);
        z-index: 100010 !important;
        display: none;
        align-items: flex-end;
        justify-content: center;
        padding: 16px;
        box-sizing: border-box;
      }
      .pwa-guide-card {
        background: #FFFFFF;
        border-radius: 20px 20px 16px 16px;
        width: 100%;
        max-width: 440px;
        padding: 22px 20px 20px 20px;
        box-sizing: border-box;
        box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.3);
        animation: pwaSlideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1);
        text-align: left;
      }
      @keyframes pwaSlideUp {
        from { transform: translateY(100%); }
        to { transform: translateY(0); }
      }
    `;
    document.head.appendChild(style);

    // Create Banner Element
    var banner = document.createElement('div');
    banner.id = 'pwa-mobile-install-banner';
    banner.setAttribute('role', 'banner');
    banner.innerHTML = `
      <div class="pwa-banner-left">
        <div class="pwa-app-icon" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M35 8 L19 33 L31 33 L25 56 L47 27 L33 27 Z" fill="#FDE047"/>
          </svg>
        </div>
        <div class="pwa-banner-text">
          <span class="pwa-banner-title">Install Cheapest SMM App</span>
          <span class="pwa-banner-subtitle">Fast 1-tap orders &amp; instant notifications</span>
        </div>
      </div>
      <div class="pwa-banner-actions">
        <button type="button" class="btn-pwa-install" id="btn-pwa-install-app">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          Install
        </button>
        <button type="button" class="btn-pwa-dismiss" id="btn-pwa-dismiss-banner" aria-label="Dismiss banner">&times;</button>
      </div>
    `;

    // Always insert at the very top of body
    document.body.insertBefore(banner, document.body.firstChild);

    // Create Guidance Modal for browsers where deferredPrompt needs manual trigger
    var guideModal = document.createElement('div');
    guideModal.id = 'pwa-guide-modal';
    guideModal.innerHTML = `
      <div class="pwa-guide-card">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
          <div style="width:42px;height:42px;border-radius:10px;background:linear-gradient(135deg, #22A35A 0%, #14532D 100%);display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(22,101,52,0.3);">
            <svg width="24" height="24" viewBox="0 0 64 64" fill="none"><path d="M35 8 L19 33 L31 33 L25 56 L47 27 L33 27 Z" fill="#FDE047"/></svg>
          </div>
          <div>
            <h4 style="margin:0;font-size:1.05rem;font-weight:800;color:#1C1917;">Install Cheapest SMM App</h4>
            <p style="margin:2px 0 0;font-size:0.75rem;color:#78716C;">Add to your device home screen</p>
          </div>
        </div>
        <div style="background:#FFF6E5;border:1px solid #EADFC8;border-radius:12px;padding:12px 14px;font-size:0.83rem;color:#334155;line-height:1.5;margin-bottom:16px;">
          <div style="margin-bottom:8px;font-weight:700;color:#292524;">To install in Chrome on Android:</div>
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
            <span style="background:#EEF2FF;color:#9333EA;font-weight:800;border-radius:50%;width:20px;height:20px;display:inline-flex;align-items:center;justify-content:center;font-size:0.75rem;flex-shrink:0;">1</span>
            <span>Tap the <strong>three dots (&vellip;)</strong> menu in Chrome.</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="background:#EEF2FF;color:#9333EA;font-weight:800;border-radius:50%;width:20px;height:20px;display:inline-flex;align-items:center;justify-content:center;font-size:0.75rem;flex-shrink:0;">2</span>
            <span>Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>).</span>
          </div>
        </div>
        <button type="button" id="btn-close-pwa-guide" style="width:100%;padding:12px;background:#9333EA;color:#FFFFFF;border:none;border-radius:10px;font-weight:700;font-size:0.9rem;cursor:pointer;">
          Got It
        </button>
      </div>
    `;
    document.body.appendChild(guideModal);

    // Attach Event Listeners
    var btnInstall = document.getElementById('btn-pwa-install-app');
    var btnDismiss = document.getElementById('btn-pwa-dismiss-banner');
    var btnCloseGuide = document.getElementById('btn-close-pwa-guide');

    // Dismiss button: hides for this session without saving to localStorage ("comes on every refresh")
    if (btnDismiss) {
      btnDismiss.addEventListener('click', function(e) {
        e.stopPropagation();
        banner.style.display = 'none';
      });
    }

    // Install button: trigger Chrome's pre-built install feature
    if (btnInstall) {
      btnInstall.addEventListener('click', async function(e) {
        e.stopPropagation();
        var promptEvent = deferredPrompt || window.__cheapest_smmDeferredPrompt;
        if (promptEvent) {
          try {
            promptEvent.prompt();
            var result = await promptEvent.userChoice;
            console.log('[PWA] User choice outcome:', result ? result.outcome : 'unknown');
            if (result && result.outcome === 'accepted') {
              try {
                localStorage.setItem('cheapest-smm_app_installed', 'true');
              } catch (_) {}
              banner.style.display = 'none';
            }
            deferredPrompt = null;
            window.__cheapest_smmDeferredPrompt = null;
          } catch (err) {
            console.warn('[PWA] Error launching native prompt:', err);
            guideModal.style.display = 'flex';
          }
        } else {
          // If browser hasn't fired beforeinstallprompt yet or iOS/other browser
          guideModal.style.display = 'flex';
        }
      });
    }

    if (btnCloseGuide) {
      btnCloseGuide.addEventListener('click', function() {
        guideModal.style.display = 'none';
      });
    }

    if (guideModal) {
      guideModal.addEventListener('click', function(e) {
        if (e.target === guideModal) {
          guideModal.style.display = 'none';
        }
      });
    }
  }

  // Globally ensure phone taskbar and phone bottom buttons (recent, back, home) are white
  function enforceWhitePhoneBars() {
    try {
      // 1. Enable viewport-fit=cover so page covers system navigation bar
      var vp = document.querySelector('meta[name="viewport"]');
      if (vp && !vp.content.includes('viewport-fit=cover')) {
        vp.content = vp.content + ', viewport-fit=cover';
      }

      // 2. Ensure theme-color is #FFFFFF
      var themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.content = '#FFFFFF';
      }

      // 3. Ensure navigation-bar-color is #FFFFFF
      var navMeta = document.querySelector('meta[name="navigation-bar-color"]');
      if (!navMeta) {
        navMeta = document.createElement('meta');
        navMeta.name = 'navigation-bar-color';
        navMeta.content = '#FFFFFF';
        document.head.appendChild(navMeta);
      } else {
        navMeta.content = '#FFFFFF';
      }

      // 4. White bottom safe area fill
      if (!document.getElementById('android-sys-nav-fill')) {
        var navFill = document.createElement('div');
        navFill.id = 'android-sys-nav-fill';
        navFill.className = 'android-sys-nav-bar-fill';
        if (document.body) {
          document.body.appendChild(navFill);
        }
      }
    } catch (_) {}
  }

  // Run immediately and on DOMContentLoaded
  enforceWhitePhoneBars();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
      enforceWhitePhoneBars();
      initInstallBanner();
    });
  } else {
    enforceWhitePhoneBars();
    initInstallBanner();
  }
})();
