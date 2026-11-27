/**
 * Cheapest SMM — AI Drip Feed Virality & Organic Pacing Engine 2.0
 * 5-Step Intuitive Wizard Flow: Platform -> Service & Link -> Amount & Engagement -> Delivery & 20 Organic Graphs -> Review & Launch
 */

(function() {
  'use strict';

  var API_BASE = 'https://quicksmm-api.tivitji.workers.dev';

  function getAuthToken() {
    return localStorage.getItem('cheapest-smm_auth_token') || null;
  }

  function isServiceDisabled(svc) {
    if (!svc) return false;
    return Boolean(svc.status === 'DISABLED' || svc.disabled || svc.heavyTraffic);
  }

  // Configurable list of services flagged as not working in UI (add service IDs here in future)
  var NOT_WORKING_SERVICE_IDS = [];

  function isServiceNotWorking(svc) {
    if (!svc) return false;
    return Boolean(svc.notWorking || (svc.id && NOT_WORKING_SERVICE_IDS.includes(String(svc.id))));
  }

  function isServiceVerySlow(svc) {
    if (!svc) return false;
    var idStr = String(svc.id || '');
    if (idStr === '3' || idStr === '50') return true;
    var avg = String(svc.average_time || '').toLowerCase();
    var spd = String(svc.speed || '').toLowerCase();
    return avg.includes('very slow') || spd.includes('very slow');
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sortByRateAsc(list) {
    return (list || []).slice().sort(function(a, b) {
      return parseFloat(a.rate || 0) - parseFloat(b.rate || 0);
    });
  }

  // Master Services Catalog
  var allServices = (typeof window !== 'undefined' && window.CheapestSMMServices && Array.isArray(window.CheapestSMMServices))
    ? window.CheapestSMMServices.filter(function(s) { return !isServiceDisabled(s); })
    : [];

  // =========================================================================
  // 20 ORGANIC ALGORITHM CURVES
  // =========================================================================
  var ORGANIC_CURVES = [
    { id: 'SNOWBALL', name: 'Organic S-Curve (Snowball)', tag: 'Recommended', desc: 'Natural algorithmic compounding: gradual warm-up seeding, exponential climb, smooth plateau.', pts: [0.08, 0.15, 0.28, 0.52, 0.80, 0.95] },
    { id: 'VIRAL_BELL', name: 'Viral Bell Curve', tag: 'Fast Trend', desc: 'Standard algorithmic exploration: natural warm-up, viral crest, gentle taper.', pts: [0.12, 0.35, 0.88, 0.65, 0.30, 0.12] },
    { id: 'EARLY_SPIKE', name: 'Early Morning Surge', tag: 'High Virality', desc: 'Immediate explosive spike followed by steady sustained tail.', pts: [0.85, 0.70, 0.45, 0.28, 0.18, 0.10] },
    { id: 'PRIMETIME_WAVES', name: 'Primetime Double Peak', tag: 'Twin Crests', desc: 'Twin engagement crests matching midday lunch and evening primetime.', pts: [0.45, 0.25, 0.75, 0.35, 0.85, 0.20] },
    { id: 'FRONT_LOADED', name: 'Front-Loaded Burst', tag: 'Fast Launch', desc: 'Accelerated start with rapid early velocity for instant algorithmic traction.', pts: [0.92, 0.60, 0.35, 0.22, 0.14, 0.08] },
    { id: 'STEADY_FLOW', name: 'Steady Organic Flow', tag: 'Safe & Linear', desc: 'Continuous flat delivery with subtle organic variance across duration.', pts: [0.42, 0.45, 0.44, 0.46, 0.43, 0.45] },
    { id: 'WEEKEND_WAVE', name: 'Weekend Viral Wave', tag: 'Climax Push', desc: 'Steady warmup escalating to a heavy climax at mid-to-late campaign.', pts: [0.18, 0.28, 0.50, 0.75, 0.92, 0.60] },
    { id: 'LATE_SURGE', name: 'Late Night Escalation', tag: 'Night Buzz', desc: 'Slow initial seeding compounding into massive late-night engagement.', pts: [0.10, 0.20, 0.32, 0.55, 0.88, 0.72] },
    { id: 'SPIKE_ECHO', name: 'Algorithm Spike & Echo', tag: 'Echo Waves', desc: 'Powerful initial spike with harmonic secondary waves for high retention.', pts: [0.90, 0.30, 0.68, 0.25, 0.52, 0.18] },
    { id: 'TRIPLE_PULSE', name: 'Triple Crest Pulse', tag: '3-Wave Cycle', desc: 'Three rhythmic organic pulses matching natural multi-day user cycles.', pts: [0.65, 0.25, 0.78, 0.30, 0.85, 0.28] },
    { id: 'SUNSET_BURST', name: 'Sunset Prime Burst', tag: 'Peak Hours', desc: 'Gentle morning crawl culminating into explosive evening primetime.', pts: [0.15, 0.25, 0.40, 0.70, 0.94, 0.45] },
    { id: 'HIGH_PLATEAU', name: 'High-Retention Plateau', tag: 'Max Duration', desc: 'Swift climb into an extended high-volume plateau before soft descent.', pts: [0.25, 0.82, 0.85, 0.84, 0.80, 0.35] },
    { id: 'MICRO_RIPPLE', name: 'Micro-Burst Ripple', tag: 'Anti-Bot Stealth', desc: 'Frequent micro-oscillations designed for 100% natural algorithmic footprints.', pts: [0.55, 0.35, 0.60, 0.38, 0.58, 0.32] },
    { id: 'DEEP_RAMP', name: 'Deep Algorithm Ramp', tag: 'Explore Surge', desc: 'Extended subtle seeding followed by steep vertical breakout.', pts: [0.06, 0.10, 0.22, 0.42, 0.75, 0.92] },
    { id: 'DUAL_BALANCED', name: 'Dual Balanced Waves', tag: 'Twin Surges', desc: 'Two symmetrical surges separated by a natural algorithmic cooldown.', pts: [0.72, 0.28, 0.22, 0.75, 0.30, 0.15] },
    { id: 'SECOND_WIND', name: 'Post-Release Second Wind', tag: 'Re-engagement', desc: 'Strong launch followed by quiet midday lull and a massive second peak.', pts: [0.80, 0.40, 0.20, 0.35, 0.78, 0.45] },
    { id: 'EXPONENTIAL_VIRAL', name: 'Exponential Discovery', tag: 'Ultra Viral', desc: 'Exponential acceleration curve designed for Explore / For You page breakthrough.', pts: [0.05, 0.12, 0.25, 0.48, 0.78, 0.98] },
    { id: 'SINE_WAVE', name: 'Algorithmic Sine Wave', tag: 'Rhythmic Pacing', desc: 'Smooth alternating waves creating continuous engagement rhythm.', pts: [0.30, 0.70, 0.32, 0.75, 0.35, 0.68] },
    { id: 'GRADUAL_ASCENT', name: 'Gradual Linear Incline', tag: 'Consistent Climb', desc: 'Smooth, predictable upward slope for authentic organic account trust.', pts: [0.15, 0.30, 0.46, 0.62, 0.78, 0.90] },
    { id: 'RANDOM_JITTER', name: 'Randomized Organic Jitter', tag: 'Zero Pattern', desc: 'Non-linear randomized velocity designed for stringent anti-spam algorithms.', pts: [0.40, 0.78, 0.32, 0.65, 0.88, 0.50] }
  ];

  // State Variables
  var currentStep = 1;
  var selectedPlatform = 'Whop';
  var selectedNetwork = 'Instagram';
  var viewsService = null;
  var viewsServicesList = [];
  var interactionConfigs = [];
  var activeRatioMode = 'percent'; // 'percent' | 'exact'
  var activeRatioPreset = 'recommended'; // 'light' | 'recommended' | 'viral' | 'custom'
  var selectedDurationHours = 24;
  var currentCurvePreset = 'SNOWBALL';
  var curvePoints = [0.08, 0.15, 0.28, 0.52, 0.80, 0.95];
  var latestPreviewResult = null;

  // Ratios table for presets (% of views)
  var PRESET_RATIOS = {
    light: { likes: 3.0, comments: 0.2, shares: 0.5, saves: 0.5, reposts: 0.3, followers: 0.5 },
    recommended: { likes: 5.0, comments: 0.5, shares: 1.0, saves: 1.0, reposts: 0.8, followers: 1.0 },
    viral: { likes: 8.0, comments: 1.0, shares: 2.0, saves: 2.0, reposts: 1.5, followers: 1.5 },
    custom: { likes: 5.0, comments: 0.5, shares: 1.0, saves: 1.0, reposts: 0.8, followers: 1.0 }
  };

  // DOM References
  var linkInput = document.getElementById('campaign-link');
  var viewsInput = document.getElementById('campaign-views');
  var durationSelect = document.getElementById('campaign-duration');
  var alertBanner = document.getElementById('wizard-alert-banner');
  var canvas = document.getElementById('organic-curve-canvas');
  var ctx = canvas ? canvas.getContext('2d') : null;
  var balanceBadge = document.getElementById('balance-badge');
  var mobileMenuBal = document.getElementById('mobile-menu-balance');
  var campaignsTbody = document.getElementById('campaigns-table-body');
  var btnRefreshCampaigns = document.getElementById('btn-refresh-campaigns');
  var btnLogout = document.getElementById('btn-logout');

  // =========================================================================
  // STEPPER NAVIGATION ENGINE
  // =========================================================================
  function goToStep(step) {
    if (step < 1 || step > 4) return;
    currentStep = step;

    // Show active pane, hide others
    for (var i = 1; i <= 4; i++) {
      var pane = document.getElementById('wizard-pane-' + i);
      if (pane) {
        pane.classList.toggle('active', i === currentStep);
      }
      var node = document.getElementById('step-node-' + i);
      if (node) {
        node.classList.toggle('active', i === currentStep);
        node.classList.toggle('completed', i < currentStep);
      }
      var line = document.getElementById('step-line-' + (i - 1));
      if (line) {
        line.classList.toggle('active', i <= currentStep);
      }
    }

    // Scroll to top of wizard smoothly
    var wizardCard = document.querySelector('.wizard-card');
    if (wizardCard && window.innerWidth < 768) {
      wizardCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (currentStep === 4) {
      generateAndRenderReview();
    }
  }

  // Stepper Header Node Click Handlers
  document.querySelectorAll('.step-node').forEach(function(node) {
    node.addEventListener('click', function() {
      var targetStep = parseInt(node.getAttribute('data-step'), 10);
      if (!isNaN(targetStep) && targetStep <= currentStep) {
        goToStep(targetStep);
      }
    });
  });

  // Alert Banner Helper
  function showBanner(msg, type) {
    if (!alertBanner) return;
    alertBanner.textContent = msg;
    alertBanner.className = 'wizard-alert ' + (type || 'danger');
    alertBanner.style.display = 'block';
    setTimeout(function() {
      if (alertBanner) alertBanner.style.display = 'none';
    }, 6000);
  }

  // =========================================================================
  // STEP 1: PLATFORM SELECTION
  // =========================================================================
  function initStep1() {
    var cards = document.querySelectorAll('#clipping-platforms-grid .platform-card, .platform-card');
    var otherContainer = document.getElementById('other-platform-container');
    var otherInput = document.getElementById('other-platform-input');
    var otherError = document.getElementById('other-platform-error');

    cards.forEach(function(card) {
      card.addEventListener('click', function() {
        cards.forEach(function(c) { c.classList.remove('active'); });
        card.classList.add('active');
        var plat = card.getAttribute('data-platform') || 'Whop';

        if (plat === 'Other') {
          if (otherContainer) otherContainer.style.display = 'block';
          if (otherError) otherError.style.display = 'none';
          if (otherInput) {
            otherInput.focus();
            var typed = otherInput.value.trim();
            selectedPlatform = typed || 'Other';
          } else {
            selectedPlatform = 'Other';
          }
          applyPlatform(selectedPlatform);
        } else {
          if (otherContainer) otherContainer.style.display = 'none';
          if (otherError) otherError.style.display = 'none';
          selectedPlatform = plat;
          applyPlatform(selectedPlatform);
        }
      });
    });

    if (otherInput) {
      otherInput.addEventListener('input', function() {
        if (otherError) otherError.style.display = 'none';
        var typed = otherInput.value.trim();
        if (typed) {
          selectedPlatform = typed;
          applyPlatform(selectedPlatform);
        }
      });
    }

    var btnStep1Next = document.getElementById('btn-step1-continue');
    if (btnStep1Next) {
      btnStep1Next.addEventListener('click', function() {
        var activeCard = document.querySelector('#clipping-platforms-grid .platform-card.active');
        var isOther = activeCard && activeCard.getAttribute('data-platform') === 'Other';

        if (isOther) {
          var typed = otherInput ? otherInput.value.trim() : '';
          if (!typed) {
            if (otherError) otherError.style.display = 'block';
            if (otherInput) otherInput.focus();
            return;
          }
          selectedPlatform = typed;
        }

        applyPlatform(selectedPlatform);
        goToStep(2);
      });
    }
  }

  // =========================================================================
  // STEP 2: SERVICE & LINK
  // =========================================================================
  function updateLinkPlaceholderAndHelper(network) {
    var net = network || 'Instagram';
    var linkHelper = document.getElementById('link-helper-text');
    if (linkHelper) linkHelper.textContent = 'Paste your ' + net + ' link.';

    if (linkInput) {
      if (net === 'TikTok') linkInput.placeholder = 'https://www.tiktok.com/@username/video/...';
      else if (net === 'YouTube') linkInput.placeholder = 'https://www.youtube.com/shorts/...';
      else if (net === 'Twitter') linkInput.placeholder = 'https://x.com/username/status/...';
      else if (net === 'Facebook') linkInput.placeholder = 'https://www.facebook.com/reel/...';
      else linkInput.placeholder = 'https://www.instagram.com/reel/...';
    }
  }

  function updateAiReachServiceDetails(s) {
    var detailsBox = document.getElementById('ai-reach-service-details-box');
    var timeWrap = document.getElementById('ai-service-avg-time-wrap');
    var timeVal = document.getElementById('ai-service-avg-time');
    var descWrap = document.getElementById('ai-service-desc-wrap');
    var descVal = document.getElementById('ai-service-description');
    if (!detailsBox) return;

    if (!s) {
      detailsBox.style.display = 'none';
      return;
    }

    var hasTime = Boolean(s.average_time && s.average_time.trim());
    var hasDesc = Boolean(s.description && s.description.trim());

    if (hasTime || hasDesc) {
      detailsBox.style.display = 'block';
      if (timeWrap && timeVal) {
        timeWrap.style.display = 'flex';
        timeVal.textContent = hasTime ? s.average_time : 'Instant delivery';
      }
      if (descWrap && descVal) {
        if (hasDesc) {
          descWrap.style.display = 'block';
          descVal.textContent = s.description;
        } else {
          descWrap.style.display = 'none';
        }
      }
    } else {
      detailsBox.style.display = 'none';
    }
  }

  function renderServicesRadioList(servicesList, chosenSvc) {
    var container = document.getElementById('services-radio-container');
    if (!container) return;
    container.innerHTML = '';

    if (!servicesList || servicesList.length === 0) {
      container.innerHTML = '<div style="padding:16px;color:#A8A29E;text-align:center;">No views services available for this selection.</div>';
      updateAiReachServiceDetails(null);
      return;
    }

    var activeId = chosenSvc ? String(chosenSvc.id) : null;

    servicesList.forEach(function(s) {
      var isChosen = activeId ? (String(s.id) === activeId) : false;
      if (isChosen) {
        viewsService = s;
      }
      var card = document.createElement('div');
      card.className = 'service-radio-card' + (isChosen ? ' active' : '');
      card.setAttribute('data-id', s.id);
      card.setAttribute('data-network', s.network);

      var rateVal = parseFloat(s.rate || 0).toFixed(2);
      var minVal = parseInt(s.min || 10, 10).toLocaleString('en-IN');
      var maxVal = s.max ? parseInt(s.max, 10).toLocaleString('en-IN') : '100M';

      // Badge for Very Slow services (e.g. Service ID 3, 50, or flagged)
      var slowBadge = isServiceVerySlow(s) ? ' <span class="badge-very-slow" style="display:inline-flex;align-items:center;background:#FEE2E2;color:#DC2626;border:1px solid #FECACA;font-size:0.75rem;padding:2px 8px;border-radius:12px;font-weight:700;margin-left:6px;">⚠️ Very Slow</span>' : '';

      // Avg time badge
      var avgTimeBadge = (s.average_time && s.average_time.trim()) ? ' <span class="badge-avg-time" style="display:inline-flex;align-items:center;gap:3px;background:#EAF7EE;color:#166534;border:1px solid #BFE6CB;font-size:0.75rem;padding:2px 8px;border-radius:12px;font-weight:600;margin-left:6px;">⏱️ ' + escapeHtml(s.average_time) + '</span>' : '';

      card.innerHTML =
        '<div class="service-left">' +
          '<div class="radio-circle"></div>' +
          '<div class="service-info">' +
            '<div class="service-title-text" style="display:flex;align-items:center;flex-wrap:wrap;gap:4px;">' + escapeHtml(s.name) + slowBadge + avgTimeBadge + '</div>' +
            '<div class="service-min-meta">Min ' + minVal + (s.max && s.max < 100000000 ? ' · Max ' + maxVal : '') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="service-rate-badge">₹' + rateVal + ' <span style="font-size:0.75rem;font-weight:600;color:#78716C;">/ 1K</span></div>';

      card.addEventListener('click', function() {
        container.querySelectorAll('.service-radio-card').forEach(function(c) { c.classList.remove('active'); });
        card.classList.add('active');
        viewsService = s;
        updateAiReachServiceDetails(s);
        if (s.network) {
          selectedNetwork = s.network;
          updateLinkPlaceholderAndHelper(selectedNetwork);
          buildInteractionsForNetwork(selectedNetwork);
        }
        updateStep3ViewsDisplay();
        calculateBreakdown();
        var inlineErr = document.getElementById('step2-inline-error');
        if (inlineErr) inlineErr.style.display = 'none';
      });

      container.appendChild(card);
    });

    if (viewsService) {
      updateAiReachServiceDetails(viewsService);
    } else {
      updateAiReachServiceDetails(null);
    }
  }

  function initStep2() {
    var btnStep2Back = document.getElementById('btn-step2-back');
    if (btnStep2Back) {
      btnStep2Back.addEventListener('click', function() { goToStep(1); });
    }

    var btnStep2Next = document.getElementById('btn-step2-continue');
    if (btnStep2Next) {
      btnStep2Next.addEventListener('click', function() {
        if (!viewsService) {
          var inlineErr = document.getElementById('step2-inline-error');
          if (inlineErr) {
            inlineErr.textContent = 'Please select a views service above to continue.';
            inlineErr.style.display = 'block';
          }
          var container = document.getElementById('services-radio-container');
          if (container) container.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }

        var rawLink = (linkInput ? linkInput.value : '').trim();
        var inlineErr = document.getElementById('step2-inline-error');
        if (inlineErr) inlineErr.style.display = 'none';

        if (rawLink) {
          if (!/^https?:\/\//i.test(rawLink)) {
            rawLink = 'https://' + rawLink;
            if (linkInput) linkInput.value = rawLink;
          }
          var urlPattern = /^https?:\/\/\S+$/i;
          if (!urlPattern.test(rawLink)) {
            if (inlineErr) {
              inlineErr.textContent = 'Please enter a valid link (e.g. https://instagram.com/reel/...)';
              inlineErr.style.display = 'block';
            }
            showBanner('Please enter a valid URL starting with http:// or https://', 'danger');
            if (linkInput) linkInput.focus();
            return;
          }
        }

        // Guarantee viewsService is populated
        if (!viewsService && viewsServicesList && viewsServicesList.length > 0) {
          viewsService = viewsServicesList[1] || viewsServicesList[0];
        }

        updateStep3ViewsDisplay();
        calculateBreakdown();
        goToStep(3);
      });
    }

    var btnPaste = document.getElementById('btn-paste-link');
    if (btnPaste && linkInput) {
      btnPaste.addEventListener('click', async function() {
        try {
          if (navigator.clipboard && navigator.clipboard.readText) {
            var text = await navigator.clipboard.readText();
            if (text) {
              var clean = text.trim();
              if (clean && !/^https?:\/\//i.test(clean)) {
                clean = 'https://' + clean;
              }
              linkInput.value = clean;
              showBanner('Link pasted from clipboard.', 'success');
              var inlineErr = document.getElementById('step2-inline-error');
              if (inlineErr) inlineErr.style.display = 'none';
            }
          } else {
            linkInput.focus();
          }
        } catch (_) {
          linkInput.focus();
        }
      });
    }

    if (linkInput) {
      linkInput.addEventListener('input', function() {
        var inlineErr = document.getElementById('step2-inline-error');
        if (inlineErr) inlineErr.style.display = 'none';
      });
    }
  }

  // =========================================================================
  // APPLY PLATFORM & CONFIGURE SERVICES
  // =========================================================================
  function applyPlatform(platformName) {
    selectedPlatform = platformName || 'Whop';

    var sub2 = document.getElementById('step2-subtitle');
    if (sub2) sub2.textContent = selectedPlatform + ': choose a service, then paste your link.';

    // Show active views services: #62 (HQ viewers with instant start)
    var allowedViewIds = ['62'];
    var matchedViews = [];
    allowedViewIds.forEach(function(targetId) {
      var found = allServices.find(function(s) { return String(s.id) === targetId && s.status !== 'DISABLED'; });
      if (found) {
        matchedViews.push(found);
      }
    });

    if (matchedViews.length === 0) {
      matchedViews = allServices.filter(function(s) {
        return allowedViewIds.includes(String(s.id)) && s.status !== 'DISABLED';
      });
    }

    var finalViewsList = matchedViews;

    // Map each service with platform prefix
    viewsServicesList = finalViewsList.map(function(s) {
      var displayName = s.name;
      if (!displayName.toLowerCase().includes(selectedPlatform.toLowerCase())) {
        displayName = selectedPlatform + ' — ' + s.name;
      }
      return {
        id: s.id,
        network: 'Instagram',
        name: displayName,
        rate: parseFloat(s.rate || 0),
        min: parseInt(s.min || 100, 10),
        max: s.max ? parseInt(s.max, 10) : 10000000,
        average_time: s.average_time || '',
        description: s.description || '',
        rawService: s
      };
    });

    // NONE selected by default
    viewsService = null;
    selectedNetwork = 'Instagram';

    updateLinkPlaceholderAndHelper(selectedNetwork);
    renderServicesRadioList(viewsServicesList, null);
    buildInteractionsForNetwork(selectedNetwork);
  }

  function buildInteractionsForNetwork(network) {
    var pLower = (network || 'instagram').toLowerCase();
    var platformServices = allServices.filter(function(s) {
      if (isServiceDisabled(s)) return false;
      var cat = (s.category || '').toLowerCase();
      var name = (s.name || '').toLowerCase();
      return cat.includes(pLower) || name.includes(pLower);
    });

    var intCats = [];

    // 1. Likes (strictly Service 64: Instagram Likes Real Quality)
    var likesList = allServices.filter(function(s) {
      return String(s.id) === '64' && !isServiceDisabled(s);
    });
    if (likesList.length > 0) {
      intCats.push({
        key: 'likes',
        label: 'Likes',
        icon: '❤️',
        benchmark: 'Real posts: 3–6% · sent in organic drops of 1–10 likes',
        defaultPercent: 5.0,
        services: likesList,
        service: likesList[0],
        enabled: true
      });
    }

    // 2. Comments
    var commentsList = sortByRateAsc(platformServices.filter(function(s) {
      var cat = (s.category || '').toLowerCase();
      var name = (s.name || '').toLowerCase();
      return (cat.includes('comment') || name.includes('comment')) && !cat.includes('like') && !name.includes('like');
    }));
    if (commentsList.length > 0) {
      intCats.push({
        key: 'comments',
        label: 'Comments',
        icon: '💬',
        benchmark: 'Real posts: 0.05–0.1% · suggested 5 · sent in drops of 5 (minimum batch size)',
        defaultPercent: 0.5,
        services: commentsList,
        service: null, // Not auto-selected
        enabled: true  // Checked by default
      });
    }

    // 3. Shares
    var sharesList = sortByRateAsc(platformServices.filter(function(s) {
      var cat = (s.category || '').toLowerCase();
      var name = (s.name || '').toLowerCase();
      return cat.includes('share') || name.includes('share');
    }));
    if (sharesList.length > 0) {
      intCats.push({
        key: 'shares',
        label: 'Shares',
        icon: '↗️',
        benchmark: 'Real posts: 0.3–0.8% · suggested 10 · sent in drops of 10–19',
        defaultPercent: 1.0,
        services: sharesList,
        service: null, // Not auto-selected
        enabled: true  // Checked by default
      });
    }

    // 4. Saves
    var savesList = sortByRateAsc(platformServices.filter(function(s) {
      var cat = (s.category || '').toLowerCase();
      var name = (s.name || '').toLowerCase();
      return cat.includes('save') || name.includes('save');
    }));
    if (savesList.length > 0) {
      intCats.push({
        key: 'saves',
        label: 'Saves',
        icon: '📁',
        benchmark: 'Real posts: 0.5–1% · suggested 10 · sent in drops of 5 (minimum batch size)',
        defaultPercent: 1.5,
        services: savesList,
        service: null, // Not auto-selected
        enabled: true  // Checked by default
      });
    }

    // 5. Reposts
    var repostsList = sortByRateAsc(platformServices.filter(function(s) {
      var cat = (s.category || '').toLowerCase();
      var name = (s.name || '').toLowerCase();
      return (cat.includes('repost') || name.includes('repost')) && !cat.includes('save') && !name.includes('save');
    }));
    if (repostsList.length > 0) {
      intCats.push({
        key: 'reposts',
        label: 'Reposts',
        icon: '🔁',
        benchmark: 'Real posts: 0.3–0.8% · suggested 10 · sent in drops of 10–19',
        defaultPercent: 0.8,
        services: repostsList,
        service: null, // Not auto-selected
        enabled: true  // Checked by default
      });
    }

    // 6. Followers Growth
    var followersList = sortByRateAsc(platformServices.filter(function(s) {
      var cat = (s.category || '').toLowerCase();
      var name = (s.name || '').toLowerCase();
      return (cat.includes('follower') || name.includes('follower') || cat.includes('subscriber') || name.includes('subscriber')) && !cat.includes('unfollow') && !name.includes('unfollow');
    }));
    if (followersList.length > 0) {
      intCats.push({
        key: 'followers',
        label: network === 'YouTube' ? 'Subscribers' : 'Followers',
        icon: '👥',
        benchmark: 'Real accounts: 0.5–1.5% · gradual profile follower growth',
        defaultPercent: 1.0,
        services: followersList,
        service: null, // Not auto-selected
        enabled: true  // Checked by default
      });
    }

    interactionConfigs = intCats;
    renderInteractionsList();
    calculateBreakdown();
  }

  // =========================================================================
  // STEP 3: AMOUNT & ENGAGEMENT
  // =========================================================================
  function updateStep3ViewsDisplay() {
    if (!viewsService) return;
    var step3Title = document.getElementById('step3-service-title');
    if (step3Title) step3Title.textContent = selectedPlatform + ' — ' + viewsService.name;

    var rateLabel = document.getElementById('views-rate-label');
    var effectiveMin = Math.max(10000, parseInt(viewsService.min || 100, 10));
    if (rateLabel) {
      var minVal = effectiveMin.toLocaleString('en-IN');
      var maxVal = viewsService.max ? parseInt(viewsService.max, 10).toLocaleString('en-IN') : '100M';
      rateLabel.textContent = 'Min ' + minVal + ' · Up to ' + maxVal + ' · Rate: ₹' + parseFloat(viewsService.rate || 0).toFixed(2) + ' / 1K';
    }
    if (viewsInput && viewsService) {
      viewsInput.min = effectiveMin;
      if (parseInt(viewsInput.value, 10) < effectiveMin) {
        viewsInput.value = effectiveMin;
      }
    }
  }

  function renderInteractionsList() {
    var container = document.getElementById('interactions-grid');
    if (!container) return;
    container.innerHTML = '';

    var views = parseInt(viewsInput ? viewsInput.value : 1000, 10) || 1000;

    interactionConfigs.forEach(function(item) {
      var card = document.createElement('div');
      card.className = 'interaction-card' + (item.enabled ? ' enabled' : '');
      card.id = 'int-card-' + item.key;

      var currentVal = activeRatioMode === 'percent'
        ? (item.currentPercent !== undefined ? item.currentPercent : item.defaultPercent)
        : (item.currentCount !== undefined ? item.currentCount : Math.max(item.service ? item.service.min : 10, Math.round(views * (item.defaultPercent / 100))));

      var count = activeRatioMode === 'percent'
        ? Math.max(item.service ? item.service.min : 10, Math.round(views * (parseFloat(currentVal) / 100)))
        : parseInt(currentVal, 10);

      var price = item.service ? ((count / 1000) * parseFloat(item.service.rate || 0) * 1.20) : 0;
      var countDisplay = item.service ? ('= ' + count.toLocaleString('en-IN') + ' ' + escapeHtml(item.label.toLowerCase())) : ('= ' + escapeHtml(item.label.toLowerCase()));
      var priceDisplay = item.service ? ('₹' + price.toFixed(2)) : 'Select service';

      var commentsBoxHtml = '';

      var svcDropdownHtml = '';
      if (item.services && item.services.length > 0) {
        var placeholderOption = '<option value="" ' + (!item.service ? 'selected' : '') + ' disabled>-- Select a Service --</option>';
        var optionsHtml = placeholderOption + item.services.map(function(svc) {
          var isSelected = (item.service && String(item.service.id) === String(svc.id)) ? 'selected' : '';
          var rateStr = '₹' + parseFloat(svc.rate || 0).toFixed(2) + '/1k';
          var timeStr = (svc.average_time && svc.average_time.trim()) ? ' [⏱️ ' + svc.average_time + ']' : '';
          var notWorkingStr = isServiceNotWorking(svc) ? ' [⚠️ Not Working Currently]' : '';
          var slowStr = isServiceVerySlow(svc) ? ' [⚠️ Very Slow]' : '';
          return '<option value="' + svc.id + '" ' + isSelected + '>#' + svc.id + ' - ' + escapeHtml(svc.name) + notWorkingStr + slowStr + ' — ' + rateStr + timeStr + '</option>';
        }).join('');

        var currentMin = item.service ? parseInt(item.service.min || 10, 10).toLocaleString('en-IN') : null;
        var currentMax = (item.service && item.service.max) ? parseInt(item.service.max, 10).toLocaleString('en-IN') : null;
        var notWorkingBadge = isServiceNotWorking(item.service)
          ? ' <span class="badge-not-working" style="display:inline-flex;align-items:center;background:#FEE2E2;color:#DC2626;border:1px solid #FECACA;font-size:0.75rem;padding:2px 8px;border-radius:12px;font-weight:700;margin-left:6px;">⚠️ Not Working Currently</span>'
          : '';
        var slowBadge = isServiceVerySlow(item.service)
          ? ' <span class="badge-very-slow" style="display:inline-flex;align-items:center;background:#FEE2E2;color:#DC2626;border:1px solid #FECACA;font-size:0.75rem;padding:2px 8px;border-radius:12px;font-weight:700;margin-left:6px;">⚠️ Very Slow</span>'
          : '';
        var metaText = item.service ? ('Min: ' + currentMin + ' · Max: ' + currentMax + notWorkingBadge + slowBadge) : '<span style="color:#DC2626;">⚠️ Please select service</span>';

        svcDropdownHtml =
          '<div class="interaction-service-selector-wrap" id="int-svc-wrap-' + item.key + '" style="margin-top:10px;padding-top:10px;border-top:1px dashed #EADFC8;display:' + (item.enabled ? 'block' : 'none') + ';">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">' +
              '<label style="font-size:0.75rem;font-weight:700;color:#78716C;text-transform:uppercase;letter-spacing:0.04em;">Selected Service:</label>' +
              '<span class="int-svc-minmax" id="int-svc-meta-' + item.key + '" style="font-size:0.75rem;color:#0284C7;font-weight:600;">' + metaText + '</span>' +
            '</div>' +
            '<select class="form-control interaction-service-select" data-key="' + item.key + '" style="font-size:0.82rem;padding:7px 10px;height:auto;border-radius:8px;background:#FFFFFF;cursor:pointer;border:1px solid ' + (item.service ? '#D8C9A3' : '#FCA5A5') + ';">' +
              optionsHtml +
            '</select>' +
          '</div>';
      }

      card.innerHTML =
        '<div class="interaction-row-main">' +
          '<label class="interaction-check-label">' +
            '<input type="checkbox" class="interaction-checkbox" data-key="' + item.key + '" ' + (item.enabled ? 'checked' : '') + ' />' +
            '<span>' + item.icon + ' ' + escapeHtml(item.label) + '</span>' +
          '</label>' +
          '<div class="interaction-controls-right">' +
            '<input type="number" class="interaction-val-input" data-key="' + item.key + '" ' +
              (activeRatioMode === 'percent' ? 'min="0.1" max="50" step="0.1"' : 'min="' + (item.service ? item.service.min : 10) + '" step="10"') +
              ' value="' + currentVal + '" ' + (item.enabled ? '' : 'disabled') + ' />' +
            '<span class="interaction-unit-text">' + (activeRatioMode === 'percent' ? '%' : 'qty') + '</span>' +
            '<span class="interaction-count-badge" id="int-count-' + item.key + '">' + countDisplay + '</span>' +
            '<span class="interaction-price-badge" id="int-price-' + item.key + '">' + priceDisplay + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="interaction-benchmark-text">' + escapeHtml(item.benchmark) + '</div>' +
        commentsBoxHtml +
        svcDropdownHtml;

      container.appendChild(card);
    });

    // Attach Listeners
    container.querySelectorAll('.interaction-checkbox').forEach(function(chk) {
      chk.addEventListener('change', function() {
        var key = chk.getAttribute('data-key');
        var conf = interactionConfigs.find(function(c) { return c.key === key; });
        if (conf) {
          conf.enabled = chk.checked;
          var card = document.getElementById('int-card-' + key);
          if (card) card.classList.toggle('enabled', chk.checked);
          var input = card ? card.querySelector('.interaction-val-input') : null;
          if (input) input.disabled = !chk.checked;
          var svcWrap = document.getElementById('int-svc-wrap-' + key);
          if (svcWrap) svcWrap.style.display = chk.checked ? 'block' : 'none';
          
          calculateBreakdown();
        }
      });
    });

    container.querySelectorAll('.interaction-service-select').forEach(function(sel) {
      sel.addEventListener('change', function() {
        var key = sel.getAttribute('data-key');
        var conf = interactionConfigs.find(function(c) { return c.key === key; });
        if (conf && conf.services) {
          var chosenId = parseInt(sel.value, 10);
          var chosenSvc = conf.services.find(function(s) { return s.id === chosenId; });
          if (chosenSvc) {
            conf.service = chosenSvc;
            sel.style.borderColor = '#D8C9A3';
            // Update min/max label
            var metaEl = document.getElementById('int-svc-meta-' + key);
            if (metaEl) {
              var sMinStr = parseInt(chosenSvc.min || 10, 10).toLocaleString('en-IN');
              var sMaxStr = chosenSvc.max ? parseInt(chosenSvc.max, 10).toLocaleString('en-IN') : '10M';
              var notWorkingBadge = isServiceNotWorking(chosenSvc)
                ? ' <span class="badge-not-working" style="display:inline-flex;align-items:center;background:#FEE2E2;color:#DC2626;border:1px solid #FECACA;font-size:0.75rem;padding:2px 8px;border-radius:12px;font-weight:700;margin-left:6px;">⚠️ Not Working Currently</span>'
                : '';
              var slowBadge = isServiceVerySlow(chosenSvc)
                ? ' <span class="badge-very-slow" style="display:inline-flex;align-items:center;background:#FEE2E2;color:#DC2626;border:1px solid #FECACA;font-size:0.75rem;padding:2px 8px;border-radius:12px;font-weight:700;margin-left:6px;">⚠️ Very Slow</span>'
                : '';
              metaEl.innerHTML = 'Min: ' + sMinStr + ' · Max: ' + sMaxStr + notWorkingBadge + slowBadge;
              metaEl.style.color = '#0284C7';
            }
            // Update input min
            var valInput = container.querySelector('.interaction-val-input[data-key="' + key + '"]');
            if (valInput && activeRatioMode !== 'percent') {
              valInput.min = chosenSvc.min || 10;
              if (parseInt(valInput.value, 10) < (chosenSvc.min || 10)) {
                valInput.value = chosenSvc.min || 10;
                conf.currentCount = chosenSvc.min || 10;
              }
            }
            calculateBreakdown();
          }
        }
      });
    });

    container.querySelectorAll('.interaction-val-input').forEach(function(inp) {
      inp.addEventListener('input', function() {
        var key = inp.getAttribute('data-key');
        var conf = interactionConfigs.find(function(c) { return c.key === key; });
        if (conf) {
          var val = parseFloat(inp.value) || 0;
          if (activeRatioMode === 'percent') {
            conf.currentPercent = val;
          } else {
            conf.currentCount = val;
          }
          calculateBreakdown();
        }
      });
    });
  }

  function calculateBreakdown() {
    var views = parseInt(viewsInput ? viewsInput.value : 1000, 10);
    if (isNaN(views) || views <= 0) views = 1000;

    var vMin = viewsService && viewsService.min ? parseInt(viewsService.min, 10) : 10;
    var vMax = viewsService && viewsService.max ? parseInt(viewsService.max, 10) : 10000000;

    var viewsRate = viewsService ? parseFloat(viewsService.rate || 0) : 0;
    var viewsRawCost = (views / 1000) * viewsRate;
    var viewsCost = viewsRawCost * 1.20;

    var costDisplay = document.getElementById('step3-views-cost-display');
    if (costDisplay) costDisplay.textContent = '₹' + viewsCost.toFixed(2);

    var rawCost = viewsRawCost;
    var totalCost = viewsCost;
    var totalInteractions = 0;

    interactionConfigs.forEach(function(item) {
      var countBadge = document.getElementById('int-count-' + item.key);
      var priceBadge = document.getElementById('int-price-' + item.key);

      if (!item.enabled) {
        if (priceBadge) priceBadge.textContent = '₹0.00';
        return;
      }

      if (!item.service) {
        if (countBadge) countBadge.textContent = '= ' + escapeHtml(item.label.toLowerCase());
        if (priceBadge) priceBadge.textContent = 'Select service';
        return;
      }

      var sMin = parseInt(item.service.min || 10, 10);
      var sMax = item.service.max ? parseInt(item.service.max, 10) : 10000000;

      var count = 0;
      if (activeRatioMode === 'percent') {
        var pct = item.currentPercent !== undefined ? item.currentPercent : item.defaultPercent;
        count = Math.max(sMin, Math.min(sMax, Math.round(views * (pct / 100))));
      } else {
        count = item.currentCount !== undefined
          ? Math.max(sMin, Math.min(sMax, item.currentCount))
          : Math.max(sMin, Math.min(sMax, Math.round(views * (item.defaultPercent / 100))));
      }

      var rate = parseFloat(item.service.rate || 0);
      var itemRawCost = (count / 1000) * rate;
      var price = itemRawCost * 1.20;

      rawCost += itemRawCost;
      totalCost += price;
      totalInteractions += count;

      if (countBadge) countBadge.textContent = '= ' + count.toLocaleString('en-IN') + ' ' + item.label.toLowerCase();
      if (priceBadge) priceBadge.textContent = '₹' + price.toFixed(2);
    });

    // Authoritative system-calculated duration (no manual user selection)
    // Minimum estimated duration is 1 day (24 hours)
    function getOptimalDurationHours(vCount) {
      var v = parseInt(vCount, 10) || 1000;
      if (v <= 5000) return 24; // 1 day minimum
      if (v <= 15000) return 48; // 2 days
      if (v <= 50000) return 72; // 3 days
      if (v <= 100000) return 96; // 4 days
      return 120; // 5 days
    }
    selectedDurationHours = getOptimalDurationHours(views);

    return {
      views: views,
      viewsCost: viewsCost,
      totalInteractions: totalInteractions,
      rawCost: rawCost,
      totalCost: parseFloat((rawCost * 1.20).toFixed(4))
    };
  }

  function getEstimatedCompletionText(totalViews) {
    var v = parseInt(totalViews, 10) || 1000;
    if (v <= 5000) {
      return '1 – 2 Days';
    } else if (v <= 15000) {
      return '2 – 3 Days';
    } else if (v <= 50000) {
      return '3 – 4 Days';
    } else if (v <= 100000) {
      return '4 – 5 Days';
    } else {
      var d = Math.min(7, Math.max(5, Math.ceil(v / 25000)));
      return d + ' – ' + (d + 2) + ' Days';
    }
  }

  function initStep3() {
    var btnStep3Back = document.getElementById('btn-step3-back');
    if (btnStep3Back) btnStep3Back.addEventListener('click', function() { goToStep(2); });

    var btnStep3Next = document.getElementById('btn-step3-continue');
    if (btnStep3Next) {
      btnStep3Next.addEventListener('click', function() {
        var views = parseInt(viewsInput ? viewsInput.value : 0, 10);
        if (isNaN(views) || views <= 0) {
          showBanner('Please enter a valid views count.', 'danger');
          if (viewsInput) viewsInput.focus();
          return;
        }
        if (views < 10000) {
          showBanner('AI Drip Feed requires a minimum of 10,000 views per campaign.', 'danger');
          if (viewsInput) viewsInput.focus();
          return;
        }
        var vMin = Math.max(10000, viewsService && viewsService.min ? parseInt(viewsService.min, 10) : 10000);
        var vMax = viewsService && viewsService.max ? parseInt(viewsService.max, 10) : 10000000;

        if (views < vMin) {
          showBanner('Minimum views for this service is ' + vMin.toLocaleString('en-IN') + '.', 'danger');
          if (viewsInput) viewsInput.focus();
          return;
        }
        if (views > vMax) {
          showBanner('Maximum views for this service is ' + vMax.toLocaleString('en-IN') + '.', 'danger');
          if (viewsInput) viewsInput.focus();
          return;
        }

        // Validate enabled interactions
        for (var i = 0; i < interactionConfigs.length; i++) {
          var item = interactionConfigs[i];
          if (item.enabled) {
            if (!item.service) {
              showBanner('Please select a service for ' + item.label + ' (or uncheck ' + item.label + ').', 'danger');
              var sel = document.querySelector('.interaction-service-select[data-key="' + item.key + '"]');
              if (sel) {
                sel.focus();
                sel.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }
              return;
            }
            var sMin = parseInt(item.service.min || 10, 10);
            var sMax = item.service.max ? parseInt(item.service.max, 10) : 10000000;
            var cnt = item.currentCount !== undefined ? item.currentCount : Math.max(sMin, Math.round(views * (item.defaultPercent / 100)));
            if (cnt < sMin) {
              showBanner('Minimum quantity for ' + item.label + ' is ' + sMin.toLocaleString('en-IN') + '.', 'danger');
              return;
            }
            if (cnt > sMax) {
              showBanner('Maximum quantity for ' + item.label + ' is ' + sMax.toLocaleString('en-IN') + '.', 'danger');
              return;
            }
          }
        }

        goToStep(4);
      });
    }

    if (viewsInput) {
      viewsInput.addEventListener('input', function() {
        calculateBreakdown();
      });
    }

    // Quick chips
    document.querySelectorAll('.quick-qty-chip').forEach(function(chip) {
      chip.addEventListener('click', function() {
        var qty = parseInt(chip.getAttribute('data-qty'), 10);
        if (viewsInput && !isNaN(qty)) {
          viewsInput.value = qty;
          calculateBreakdown();
        }
      });
    });

    // % vs Exact number mode switch
    var btnModePct = document.getElementById('btn-mode-percent');
    var btnModeExact = document.getElementById('btn-mode-exact');
    if (btnModePct && btnModeExact) {
      btnModePct.addEventListener('click', function() {
        activeRatioMode = 'percent';
        btnModePct.classList.add('active');
        btnModeExact.classList.remove('active');
        renderInteractionsList();
        calculateBreakdown();
      });
      btnModeExact.addEventListener('click', function() {
        activeRatioMode = 'exact';
        btnModeExact.classList.add('active');
        btnModePct.classList.remove('active');
        renderInteractionsList();
        calculateBreakdown();
      });
    }

    // Presets bar: light, recommended, viral, custom
    document.querySelectorAll('.ratio-preset-pill').forEach(function(pill) {
      pill.addEventListener('click', function() {
        document.querySelectorAll('.ratio-preset-pill').forEach(function(p) { p.classList.remove('active'); });
        pill.classList.add('active');
        activeRatioPreset = pill.getAttribute('data-level') || 'recommended';

        var guidance = document.getElementById('ratio-level-guidance');
        if (guidance) {
          if (activeRatioPreset === 'light') guidance.textContent = 'Light: subtle organic lift, ultra-safe for accounts testing the water.';
          else if (activeRatioPreset === 'recommended') guidance.textContent = 'Recommended: the exact natural mix real viral clips get. Safest and highest content approval.';
          else if (activeRatioPreset === 'viral') guidance.textContent = 'Viral push: heavier ratio for maximum algorithm push on Explore / For You pages.';
          else guidance.textContent = 'Your own amounts: customized exact percentages configured by you.';
        }

        var rTable = PRESET_RATIOS[activeRatioPreset] || PRESET_RATIOS.recommended;
        interactionConfigs.forEach(function(item) {
          if (rTable[item.key] !== undefined) {
            item.currentPercent = rTable[item.key];
            delete item.currentCount;
          }
        });
        renderInteractionsList();
        calculateBreakdown();
      });
    });
  }

  // =========================================================================
  // STEP 4: DELIVERY DURATION & 20 ORGANIC GRAPHS
  // =========================================================================
  function render20OrganicGraphs() {
    var container = document.getElementById('organic-graphs-grid');
    if (!container) return;
    container.innerHTML = '';

    ORGANIC_CURVES.forEach(function(curve) {
      var card = document.createElement('div');
      card.className = 'organic-graph-card' + (currentCurvePreset === curve.id ? ' active' : '');
      card.setAttribute('data-id', curve.id);

      // Generate SVG Sparkline
      var w = 220;
      var h = 42;
      var pts = curve.pts;
      var n = pts.length;
      var svgPath = '';
      for (var i = 0; i < n; i++) {
        var x = (i / (n - 1)) * (w - 20) + 10;
        var y = h - 6 - pts[i] * (h - 14);
        if (i === 0) svgPath += 'M ' + x + ' ' + y;
        else {
          var prevX = ((i - 1) / (n - 1)) * (w - 20) + 10;
          var prevY = h - 6 - pts[i - 1] * (h - 14);
          var mx = (prevX + x) / 2;
          svgPath += ' C ' + mx + ' ' + prevY + ', ' + mx + ' ' + y + ', ' + x + ' ' + y;
        }
      }

      card.innerHTML =
        '<span class="active-check-icon">✓</span>' +
        '<div class="card-sparkline-wrap">' +
          '<svg width="100%" height="34" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">' +
            '<path d="' + svgPath + '" fill="none" stroke="#166534" stroke-width="2" stroke-linecap="round" />' +
          '</svg>' +
        '</div>' +
        '<div class="graph-card-header">' +
          '<div class="graph-card-title">' + escapeHtml(curve.name) + '</div>' +
          '<span class="curve-tag-badge">' + escapeHtml(curve.tag) + '</span>' +
        '</div>' +
        '<div class="graph-card-desc">' + escapeHtml(curve.desc) + '</div>';

      card.addEventListener('click', function() {
        document.querySelectorAll('.organic-graph-card').forEach(function(c) { c.classList.remove('active'); });
        card.classList.add('active');
        currentCurvePreset = curve.id;
        curvePoints = curve.pts.slice();

        var titleEl = document.getElementById('active-curve-title');
        if (titleEl) titleEl.textContent = curve.name;
        var badgeEl = document.getElementById('active-curve-badge');
        if (badgeEl) badgeEl.textContent = curve.tag;

        drawGraph();
      });

      container.appendChild(card);
    });
  }

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    var rect = canvas.getBoundingClientRect();
    var parentW = canvas.parentElement ? canvas.parentElement.clientWidth : 0;
    var rawW = rect.width > 50 ? rect.width : (parentW > 50 ? parentW : 800);
    var isMobile = rawW < 480;
    var rawH = isMobile ? 180 : 220;
    var dpr = window.devicePixelRatio || 1;

    canvas.width = Math.round(rawW * dpr);
    canvas.height = Math.round(rawH * dpr);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);
    drawGraph();
  }

  function drawGraph() {
    if (!canvas || !ctx) return;
    var rect = canvas.getBoundingClientRect();
    var parentW = canvas.parentElement ? canvas.parentElement.clientWidth : 0;
    var w = rect.width > 50 ? rect.width : (parentW > 50 ? parentW : 800);
    var isMobile = w < 480;
    var h = isMobile ? 180 : 220;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    var padLeft = isMobile ? 30 : 45;
    var padRight = isMobile ? 30 : 45;
    var padTop = isMobile ? 20 : 25;
    var padBottom = isMobile ? 26 : 35;
    var graphW = Math.max(10, w - padLeft - padRight);
    var graphH = Math.max(10, h - padTop - padBottom);

    // Draw grid
    ctx.strokeStyle = '#FDEEC9';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    for (var i = 0; i <= 4; i++) {
      var y = padTop + (graphH / 4) * i;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(w - padRight, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // X-Axis time markers
    var duration = selectedDurationHours;
    ctx.fillStyle = '#78716C';
    ctx.font = isMobile ? '600 9px Inter, sans-serif' : '600 10px Inter, sans-serif';
    ctx.textAlign = 'center';

    var pointCoords = [];
    var n = curvePoints.length;
    for (var j = 0; j < n; j++) {
      var x = padLeft + (graphW / (n - 1)) * j;
      var y = padTop + graphH * (1.0 - curvePoints[j]);
      pointCoords.push({ x: x, y: y });

      var timeLabel = (j === 0) ? '0h' : Math.round((duration / (n - 1)) * j) + 'h';
      ctx.fillText(timeLabel, x, h - (isMobile ? 8 : 12));
    }

    // Gradient fill for views wave
    var grad = ctx.createLinearGradient(0, padTop, 0, padTop + graphH);
    grad.addColorStop(0, 'rgba(22, 101, 52, 0.22)');
    grad.addColorStop(1, 'rgba(22, 101, 52, 0.01)');

    ctx.beginPath();
    ctx.moveTo(pointCoords[0].x, padTop + graphH);
    ctx.lineTo(pointCoords[0].x, pointCoords[0].y);

    for (var k = 0; k < pointCoords.length - 1; k++) {
      var p0 = pointCoords[k];
      var p1 = pointCoords[k + 1];
      var mx = (p0.x + p1.x) / 2;
      ctx.bezierCurveTo(mx, p0.y, mx, p1.y, p1.x, p1.y);
    }
    ctx.lineTo(pointCoords[pointCoords.length - 1].x, padTop + graphH);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Views Stroke Line
    ctx.beginPath();
    ctx.moveTo(pointCoords[0].x, pointCoords[0].y);
    for (var m = 0; m < pointCoords.length - 1; m++) {
      var pt0 = pointCoords[m];
      var pt1 = pointCoords[m + 1];
      var midX = (pt0.x + pt1.x) / 2;
      ctx.bezierCurveTo(midX, pt0.y, midX, pt1.y, pt1.x, pt1.y);
    }
    ctx.strokeStyle = '#166534';
    ctx.lineWidth = isMobile ? 2.5 : 3.0;
    ctx.stroke();

    // Interleaved Interaction dashed wave
    ctx.beginPath();
    for (var p = 0; p < pointCoords.length; p++) {
      var intY = pointCoords[p].y + (padTop + graphH - pointCoords[p].y) * 0.40;
      if (p === 0) ctx.moveTo(pointCoords[p].x, intY);
      else {
        var prevX = pointCoords[p - 1].x;
        var prevIntY = pointCoords[p - 1].y + (padTop + graphH - pointCoords[p - 1].y) * 0.40;
        var cx = (prevX + pointCoords[p].x) / 2;
        ctx.bezierCurveTo(cx, prevIntY, cx, intY, pointCoords[p].x, intY);
      }
    }
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = '#9333EA';
    ctx.lineWidth = 2.0;
    ctx.stroke();
    ctx.setLineDash([]);

    // Interactive Drag Handles
    pointCoords.forEach(function(pt) {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#166534';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, isMobile ? 5 : 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }

  function initStep4() {
    var btnStep4Back = document.getElementById('btn-step4-back');
    if (btnStep4Back) {
      btnStep4Back.addEventListener('click', function() { goToStep(3); });
    }

    var btnLaunch = document.getElementById('btn-wizard-launch');
    if (btnLaunch) {
      btnLaunch.addEventListener('click', launchCampaign);
    }
  }

  // =========================================================================
  // STEP 4: REVIEW, SCHEDULE PREVIEW & LAUNCH
  // =========================================================================
  async function generateAndRenderReview() {
    var breakdown = calculateBreakdown();
    var link = (linkInput ? linkInput.value : '').trim();

    // Update Overview Cards
    var rLink = document.getElementById('review-target-link');
    if (rLink) rLink.textContent = link || 'https://...';

    var rViews = document.getElementById('review-total-views');
    if (rViews) rViews.textContent = breakdown.views.toLocaleString('en-IN');

    var rInt = document.getElementById('review-total-interactions');
    if (rInt) rInt.textContent = breakdown.totalInteractions.toLocaleString('en-IN');

    var estTimeStr = getEstimatedCompletionText(breakdown.views);
    var rDur = document.getElementById('review-duration-graph');
    if (rDur) rDur.textContent = estTimeStr;

    var estBadge = document.getElementById('review-estimated-badge');
    if (estBadge) estBadge.textContent = '⏱️ Est. Completion: ' + estTimeStr;

    var rCost = document.getElementById('review-total-cost');
    if (rCost) rCost.textContent = '₹' + breakdown.totalCost.toFixed(2);

    // Render Order Items Breakdown (Views + Interactions)
    var itemsContainer = document.getElementById('review-items-list');
    if (itemsContainer) {
      var itemsHtml = '';
      var vName = viewsService ? viewsService.name : 'Instagram Views';
      itemsHtml +=
        '<div style="display:flex;align-items:center;justify-content:space-between;background:#FFF6E5;border:1px solid #EADFC8;border-radius:10px;padding:12px 14px;flex-wrap:wrap;gap:8px;">' +
          '<div style="display:flex;align-items:center;gap:10px;">' +
            '<span style="font-size:1.2rem;">👁️</span>' +
            '<div>' +
              '<div style="font-weight:700;font-size:0.875rem;color:#1C1917;">' + escapeHtml(vName) + '</div>' +
              '<div style="font-size:0.75rem;color:#78716C;">Automated Multi-Wave Pacing (200–500 views per drop)</div>' +
            '</div>' +
          '</div>' +
          '<div style="font-weight:800;font-size:0.95rem;color:#166534;">' + breakdown.views.toLocaleString('en-IN') + ' Views</div>' +
        '</div>';

      interactionConfigs.forEach(function(item) {
        if (!item.enabled || !item.service) return;
        var sMin = parseInt(item.service.min || 10, 10);
        var sMax = item.service.max ? parseInt(item.service.max, 10) : 10000000;
        var count = 0;
        if (activeRatioMode === 'percent') {
          var pct = item.currentPercent !== undefined ? item.currentPercent : item.defaultPercent;
          count = Math.max(sMin, Math.min(sMax, Math.round(breakdown.views * (pct / 100))));
        } else {
          count = item.currentCount !== undefined
            ? Math.max(sMin, Math.min(sMax, item.currentCount))
            : Math.max(sMin, Math.min(sMax, Math.round(breakdown.views * (item.defaultPercent / 100))));
        }

        var pacingLabel = (item.key === 'likes')
          ? 'Stealth Micro-Drops (1–10 likes per wave)'
          : (escapeHtml(item.label) + ' · Organic Interleaving (1–20 per wave)');

        itemsHtml +=
          '<div style="display:flex;align-items:center;justify-content:space-between;background:#FFF6E5;border:1px solid #EADFC8;border-radius:10px;padding:12px 14px;flex-wrap:wrap;gap:8px;">' +
            '<div style="display:flex;align-items:center;gap:10px;">' +
              '<span style="font-size:1.2rem;">' + item.icon + '</span>' +
              '<div>' +
                '<div style="font-weight:700;font-size:0.875rem;color:#1C1917;">' + escapeHtml(item.service.name) + '</div>' +
                '<div style="font-size:0.75rem;color:#78716C;">' + pacingLabel + '</div>' +
              '</div>' +
            '</div>' +
            '<div style="font-weight:800;font-size:0.95rem;color:#166534;">' + count.toLocaleString('en-IN') + ' ' + escapeHtml(item.label) + '</div>' +
          '</div>';
      });

      itemsContainer.innerHTML = itemsHtml;
    }

    // Prepare interactions array for API preview
    var interactionsPayload = [];
    interactionConfigs.forEach(function(item) {
      if (!item.enabled) return;
      var sMin = item.service ? parseInt(item.service.min || 10, 10) : 10;
      var sMax = item.service && item.service.max ? parseInt(item.service.max, 10) : 10000000;
      var count = 0;
      if (activeRatioMode === 'percent') {
        var pct = item.currentPercent !== undefined ? item.currentPercent : item.defaultPercent;
        count = Math.max(sMin, Math.min(sMax, Math.round(breakdown.views * (pct / 100))));
      } else {
        count = item.currentCount !== undefined
          ? Math.max(sMin, Math.min(sMax, item.currentCount))
          : Math.max(sMin, Math.min(sMax, Math.round(breakdown.views * (item.defaultPercent / 100))));
      }

      var commentsVal = null;

      interactionsPayload.push({
        service_id: item.service ? item.service.id : 0,
        quantity: count,
        comments: commentsVal
      });
    });

    // Check Balance
    await loadUserBalance();
    var currentBal = window._cheapest_smm_user_balance || 0;
    var balEl = document.getElementById('review-wallet-balance');
    if (balEl) balEl.textContent = '₹' + currentBal.toFixed(2);

    var balStatus = document.getElementById('review-balance-status');
    var btnDeposit = document.getElementById('btn-review-deposit');
    var btnLaunch = document.getElementById('btn-wizard-launch');

    function updateBalanceStatusUI(requiredCost) {
      if (currentBal >= requiredCost && requiredCost > 0) {
        if (balStatus) {
          balStatus.innerHTML = '<span style="color:#166534;">✓ Sufficient balance available</span>';
        }
        if (btnDeposit) btnDeposit.style.display = 'none';
        if (btnLaunch) btnLaunch.disabled = false;
      } else {
        if (balStatus) {
          balStatus.innerHTML = '<span style="color:#B91C1C;">⚠️ Insufficient balance (Add ₹' + (requiredCost - currentBal).toFixed(2) + ')</span>';
        }
        if (btnDeposit) btnDeposit.style.display = 'inline-block';
        if (btnLaunch) btnLaunch.disabled = true;
      }
    }

    updateBalanceStatusUI(breakdown.totalCost);

    // Call /api/ai-reach/preview to synchronize exact total charge from backend
    var token = getAuthToken();
    try {
      var res = await fetch(API_BASE + '/api/ai-reach/preview', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({
          views_service_id: viewsService ? viewsService.id : 61,
          total_views: breakdown.views,
          duration_hours: selectedDurationHours,
          curve_type: 'CUSTOM',
          custom_weights: curvePoints,
          interactions: interactionsPayload
        })
      });

      var data = await res.json();

      // Synchronize exact totalCharge from backend
      if (data && data.preview && data.preview.totalCharge !== undefined) {
        var serverTotal = parseFloat(data.preview.totalCharge);
        if (!isNaN(serverTotal) && serverTotal > 0) {
          breakdown.totalCost = serverTotal;
          if (rCost) rCost.textContent = '₹' + serverTotal.toFixed(2);
          updateBalanceStatusUI(serverTotal);
        }
      }

      if (data) {
        latestPreviewResult = data;
      }
    } catch (_) {}
  }

  // =========================================================================
  // LAUNCH CAMPAIGN (SUBMIT TO /api/ai-reach/launch)
  // =========================================================================
  async function launchCampaign() {
    var btnLaunch = document.getElementById('btn-wizard-launch');
    var reviewError = document.getElementById('review-error-alert');
    if (reviewError) reviewError.style.display = 'none';

    var token = getAuthToken();
    if (!token) {
      window.location.replace('login.html?redirect=' + encodeURIComponent(window.location.pathname));
      return;
    }

    var breakdown = calculateBreakdown();
    var link = (linkInput ? linkInput.value : '').trim();

    if (!link) {
      goToStep(2);
      showBanner('Please provide a valid target URL.', 'danger');
      return;
    }

    var interactionsPayload = [];
    interactionConfigs.forEach(function(item) {
      if (!item.enabled || !item.service) return;
      var sMin = parseInt(item.service.min || 10, 10);
      var sMax = item.service.max ? parseInt(item.service.max, 10) : 10000000;

      var count = 0;
      if (activeRatioMode === 'percent') {
        var pct = item.currentPercent !== undefined ? item.currentPercent : item.defaultPercent;
        count = Math.max(sMin, Math.min(sMax, Math.round(breakdown.views * (pct / 100))));
      } else {
        count = item.currentCount !== undefined
          ? Math.max(sMin, Math.min(sMax, item.currentCount))
          : Math.max(sMin, Math.min(sMax, Math.round(breakdown.views * (item.defaultPercent / 100))));
      }

      interactionsPayload.push({
        service_id: item.service.id,
        quantity: count,
        comments: null
      });
    });

    if (btnLaunch) {
      btnLaunch.disabled = true;
      btnLaunch.textContent = '🚀 Dispatching Wave 0...';
    }

    var idempotencyKey = 'QS_ORG_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);

    try {
      var res = await fetch(API_BASE + '/api/ai-reach/launch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({
          views_service_id: viewsService ? viewsService.id : 61,
          total_views: breakdown.views,
          duration_hours: selectedDurationHours,
          curve_type: 'CUSTOM',
          custom_weights: curvePoints,
          interactions: interactionsPayload,
          platform: selectedPlatform || 'Instagram',
          link: link,
          idempotency_key: idempotencyKey
        })
      });

      var data = await res.json();

      if (res.ok && data.success) {
        showBanner('🎉 Campaign #' + (data.campaignId || '') + ' launched successfully! Wave 0 dispatched immediately.', 'success');
        await loadUserBalance();
        loadCampaigns();

        if (btnLaunch) {
          btnLaunch.textContent = '✓ Campaign Live!';
        }

        setTimeout(function() {
          goToStep(1);
          if (btnLaunch) {
            btnLaunch.disabled = false;
            btnLaunch.textContent = '🚀 Confirm & Start Campaign';
          }
        }, 2500);

      } else {
        var err = data.error || 'Failed to create campaign. Please try again.';
        if (reviewError) {
          reviewError.textContent = err;
          reviewError.style.display = 'block';
        }
        showBanner(err, 'danger');
        if (btnLaunch) {
          btnLaunch.disabled = false;
          btnLaunch.textContent = '🚀 Confirm & Start Campaign';
        }
      }
    } catch (e) {
      var netErr = 'Network error during dispatch. Please check your connection.';
      if (reviewError) {
        reviewError.textContent = netErr;
        reviewError.style.display = 'block';
      }
      showBanner(netErr, 'danger');
      if (btnLaunch) {
        btnLaunch.disabled = false;
        btnLaunch.textContent = '🚀 Confirm & Start Campaign';
      }
    }
  }

  // =========================================================================
  // LOAD USER BALANCE & CAMPAIGNS TABLE
  // =========================================================================
  async function loadUserBalance() {
    var token = getAuthToken();
    if (!token) return;
    try {
      var res = await fetch(API_BASE + '/api/auth/me', {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      if (res.ok) {
        var data = await res.json();
        if (data.success && data.user) {
          var bal = parseFloat(data.user.balance || 0);
          window._cheapest_smm_user_balance = bal;
          var formatted = 'Balance: Rs.' + bal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
          if (balanceBadge) balanceBadge.textContent = formatted;
          if (mobileMenuBal) mobileMenuBal.textContent = 'Rs.' + bal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
          var rBal = document.getElementById('review-wallet-balance');
          if (rBal) rBal.textContent = 'Rs.' + bal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        }
      }
    } catch (_) {}
  }

  async function loadCampaigns() {
    var token = getAuthToken();
    if (!campaignsTbody) return;

    if (!token) {
      campaignsTbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:24px;color:#78716C;"><a href="login.html" style="color:#166534;font-weight:700;text-decoration:underline;">Login to Cheapest SMM</a> to view your clipping campaigns history.</td></tr>';
      return;
    }

    try {
      var res = await fetch(API_BASE + '/api/ai-reach/campaigns', {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      if (res.ok) {
        var data = await res.json();
        if (data.success && Array.isArray(data.campaigns)) {
          renderCampaignsTable(data.campaigns);
        } else {
          renderCampaignsTable([]);
        }
      } else {
        renderCampaignsTable([]);
      }
    } catch (_) {
      renderCampaignsTable([]);
    }
  }

  function renderCampaignsTable(campaigns) {
    if (!campaignsTbody) return;
    campaignsTbody.innerHTML = '';
    if (!campaigns || campaigns.length === 0) {
      campaignsTbody.innerHTML = '<tr class="campaign-empty-row"><td colspan="7" style="text-align:center;padding:24px;color:#A8A29E;">No campaigns yet. Launch your first organic campaign above!</td></tr>';
      return;
    }

    campaigns.forEach(function(c) {
      var tr = document.createElement('tr');
      var statusClass = c.status === 'COMPLETED' ? 'badge-comments' : (c.status === 'CANCELLED' ? 'badge-likes' : 'badge-shares');
      var breakdownText = c.interaction_summary || 'Views Only';
      var targetLink = c.target_link || '';

      tr.innerHTML =
        '<td data-label="Campaign ID" style="font-weight:700;color:#1C1917;">#' + c.id + '</td>' +
        '<td data-label="Target Link" class="campaign-target-cell" title="' + escapeHtml(targetLink) + '"><a href="' + escapeHtml(targetLink) + '" target="_blank" rel="noopener" style="color:#166534;">' + escapeHtml(targetLink) + '</a></td>' +
        '<td data-label="Total Units" style="font-weight:800;">' + parseInt(c.total_quantity || 0, 10).toLocaleString('en-IN') + '</td>' +
        '<td data-label="Breakdown" class="campaign-breakdown-cell"><div class="breakdown-content">' + escapeHtml(breakdownText) + '</div></td>' +
        '<td data-label="Progress"><div style="font-size:0.8rem;font-weight:700;">' + parseInt(c.delivered_quantity || 0, 10).toLocaleString('en-IN') + ' / ' + parseInt(c.total_quantity || 0, 10).toLocaleString('en-IN') + '</div></td>' +
        '<td data-label="Total Paid" style="font-weight:800;color:#166534;">₹' + parseFloat(c.total_charge || 0).toFixed(2) + '</td>' +
        '<td data-label="Status"><span class="badge-wave-pill ' + statusClass + '">' + escapeHtml(c.status || 'IN_PROGRESS') + '</span></td>';

      campaignsTbody.appendChild(tr);
    });
  }

  // =========================================================================
  // INITIALIZATION
  // =========================================================================
  async function init() {
    initStep1();
    initStep2();
    initStep3();
    initStep4();

    // Fetch dynamic live services catalog from backend (with cache-buster timestamp)
    try {
      var res = await fetch(API_BASE + '/api/services?_t=' + Date.now());
      if (res.ok) {
        var data = await res.json();
        if (data.success && Array.isArray(data.services) && data.services.length > 0) {
          allServices = data.services.filter(function(s) { return !isServiceDisabled(s); });
          applyPlatform(selectedPlatform);
        }
      }
    } catch (_) {}

    applyPlatform(selectedPlatform);
    loadUserBalance();
    loadCampaigns();

    if (btnRefreshCampaigns) {
      btnRefreshCampaigns.addEventListener('click', loadCampaigns);
    }

    if (btnLogout) {
      btnLogout.addEventListener('click', function(e) {
        if (window.logoutUser) {
          window.logoutUser(e);
        } else {
          localStorage.removeItem('cheapest-smm_auth_token');
          localStorage.removeItem('cheapest-smm_user');
          window.location.replace('login.html?logged_out=1');
        }
      });
    }
  }

  // Start on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
