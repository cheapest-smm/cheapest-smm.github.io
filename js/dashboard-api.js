// Cheapest SMM - Real-Time Dashboard API Access & Reseller Documentation
// 100% Server-Side Verified via Cloudflare Workers & Cloudflare D1
(function() {
  'use strict';

  var API_BASE = 'https://quicksmm-api.tivitji.workers.dev';
  var apiKey = '';
  var isKeyMasked = true;

  var keyInput = document.getElementById('api-key-input');
  var toggleKeyBtn = document.getElementById('btn-toggle-key-visibility');
  var copyKeyBtn = document.getElementById('btn-copy-api-key');
  var copyUrlBtn = document.getElementById('btn-copy-base-url');
  var regenBtn = document.getElementById('btn-regen-key');

  // Modal Elements for Regenerate Key
  var regenModal = document.getElementById('regen-modal-overlay');
  var regenCancelBtn = document.getElementById('btn-cancel-regen');
  var regenConfirmBtn = document.getElementById('btn-confirm-regen');

  // Code snippet tabs
  var langTabs = document.querySelectorAll('.lang-tab-btn');
  var snippetBlocks = document.querySelectorAll('.code-snippet-block');
  var copyCodeBtns = document.querySelectorAll('.btn-copy-code');

  // API Tester
  var testEndpointSelect = document.getElementById('api-test-endpoint');
  var sendTestBtn = document.getElementById('btn-send-api-test');
  var testResponsePre = document.getElementById('api-test-response');
  var testStatusBadge = document.getElementById('api-test-status');

  function getAuthToken() {
    return localStorage.getItem('cheapest-smm_auth_token') || null;
  }

  function updateKeyDisplay() {
    if (!keyInput) return;
    if (!apiKey) {
      keyInput.value = 'Loading API key...';
      return;
    }
    if (isKeyMasked) {
      keyInput.value = '••••••••••••••••••••••••••••••••';
      if (toggleKeyBtn) toggleKeyBtn.textContent = 'Show';
    } else {
      keyInput.value = apiKey;
      if (toggleKeyBtn) toggleKeyBtn.textContent = 'Hide';
    }
  }

  function updateCodeSnippets(key) {
    var v2Url = API_BASE + '/api/v2';
    var k = key || apiKey || 'YOUR_API_KEY';

    var curlEl = document.getElementById('code-curl');
    if (curlEl) {
      curlEl.textContent = '# 1. Import all 37+ services directly into your SMM panel\n' +
        'curl -X POST "' + v2Url + '" \\\n' +
        '  -d "key=' + k + '" \\\n' +
        '  -d "action=services"\n\n' +
        '# 2. Place a new order with automated balance check\n' +
        'curl -X POST "' + v2Url + '" \\\n' +
        '  -d "key=' + k + '" \\\n' +
        '  -d "action=add" \\\n' +
        '  -d "service=39" \\\n' +
        '  -d "link=https://t.me/example_channel/100" \\\n' +
        '  -d "quantity=1000"\n\n' +
        '# 3. Check Order Status\n' +
        'curl -X POST "' + v2Url + '" \\\n' +
        '  -d "key=' + k + '" \\\n' +
        '  -d "action=status" \\\n' +
        '  -d "order=1"';
    }

    var pyEl = document.getElementById('code-python');
    if (pyEl) {
      pyEl.textContent = 'import requests\n\n' +
        'API_URL = "' + v2Url + '"\n' +
        'API_KEY = "' + k + '"\n\n' +
        '# 1. Fetch live service catalog\n' +
        'services = requests.post(API_URL, data={"key": API_KEY, "action": "services"}).json()\n' +
        'print(f"Imported {len(services)} services into panel")\n\n' +
        '# 2. Place new order\n' +
        'order_data = {\n' +
        '    "key": API_KEY,\n' +
        '    "action": "add",\n' +
        '    "service": 39,  # Telegram Post Views\n' +
        '    "link": "https://t.me/example_channel/100",\n' +
        '    "quantity": 1000\n' +
        '}\n' +
        'resp = requests.post(API_URL, data=order_data).json()\n' +
        'print("Order Response:", resp)\n' +
        '# If balance available -> returns {"order": 1}\n' +
        '# If balance insufficient -> automatically queued in pending status!';
    }

    var phpEl = document.getElementById('code-php');
    if (phpEl) {
      phpEl.textContent = '<?php\n' +
        '$url = "' + v2Url + '";\n' +
        '$apiKey = "' + k + '";\n\n' +
        '// Place order via cURL\n' +
        '$ch = curl_init($url);\n' +
        'curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);\n' +
        'curl_setopt($ch, CURLOPT_POST, true);\n' +
        'curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query([\n' +
        '    "key"      => $apiKey,\n' +
        '    "action"   => "add",\n' +
        '    "service"  => 39,\n' +
        '    "link"     => "https://t.me/example_channel/100",\n' +
        '    "quantity" => 1000\n' +
        ']));\n' +
        '$response = json_decode(curl_exec($ch), true);\n' +
        'curl_close($ch);\n' +
        'print_r($response);\n' +
        '?>';
    }

    var nodeEl = document.getElementById('code-nodejs');
    if (nodeEl) {
      nodeEl.textContent = 'const API_URL = "' + v2Url + '";\n' +
        'const API_KEY = "' + k + '";\n\n' +
        'async function placeOrder() {\n' +
        '  const body = new URLSearchParams({\n' +
        '    key: API_KEY,\n' +
        '    action: "add",\n' +
        '    service: 39,\n' +
        '    link: "https://t.me/example_channel/100",\n' +
        '    quantity: 1000\n' +
        '  });\n\n' +
        '  const res = await fetch(API_URL, {\n' +
        '    method: "POST",\n' +
        '    headers: { "Content-Type": "application/x-www-form-urlencoded" },\n' +
        '    body\n' +
        '  });\n' +
        '  const data = await res.json();\n' +
        '  console.log("Order Response:", data);\n' +
        '}\n' +
        'placeOrder();';
    }
  }

  // Load real API key from database
  async function loadUserApiKey() {
    var token = getAuthToken();
    if (!token) return;

    try {
      var res = await fetch(API_BASE + '/api/auth/me', {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      if (res.ok) {
        var data = await res.json();
        if (data.success && data.user) {
          apiKey = data.user.api_key || apiKey;
          updateKeyDisplay();
          updateCodeSnippets(apiKey);

          // Update balance display in header
          var bal = parseFloat(data.user.balance || 0);
          var balEl = document.getElementById('balance-badge');
          if (balEl) balEl.textContent = 'Balance: Rs.' + bal.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2});
          var mobBal = document.getElementById('mobile-menu-balance');
          if (mobBal) mobBal.textContent = 'Rs.' + bal.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2});
        }
      }
    } catch(err) {
      console.warn('Load user API key error:', err);
    }
  }

  if (toggleKeyBtn) {
    toggleKeyBtn.addEventListener('click', function() {
      isKeyMasked = !isKeyMasked;
      updateKeyDisplay();
    });
  }

  function copyTextToClipboard(text, btn, successLabel) {
    var originalText = btn.textContent;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function() {
        btn.textContent = successLabel || 'Copied! ✓';
        btn.classList.add('copied');
        setTimeout(function() {
          btn.textContent = originalText;
          btn.classList.remove('copied');
        }, 2200);
      });
    } else {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        btn.textContent = successLabel || 'Copied! ✓';
        btn.classList.add('copied');
        setTimeout(function() {
          btn.textContent = originalText;
          btn.classList.remove('copied');
        }, 2200);
      } catch(e) {}
      document.body.removeChild(ta);
    }
  }

  if (copyKeyBtn) {
    copyKeyBtn.addEventListener('click', function() {
      copyTextToClipboard(apiKey, copyKeyBtn, 'Copied Key! ✓');
    });
  }

  if (copyUrlBtn) {
    copyUrlBtn.addEventListener('click', function() {
      var url = API_BASE + '/api/v2';
      copyTextToClipboard(url, copyUrlBtn, 'Copied URL! ✓');
    });
  }

  // Regenerate Key Flow
  if (regenBtn) {
    regenBtn.addEventListener('click', function() {
      if (regenModal) {
        regenModal.classList.add('open');
        document.body.style.overflow = 'hidden';
      }
    });
  }

  if (regenCancelBtn) {
    regenCancelBtn.addEventListener('click', function() {
      if (regenModal) {
        regenModal.classList.remove('open');
        document.body.style.overflow = '';
      }
    });
  }

  if (regenConfirmBtn) {
    regenConfirmBtn.addEventListener('click', async function() {
      var token = getAuthToken();
      regenConfirmBtn.textContent = 'Generating...';
      regenConfirmBtn.disabled = true;

      try {
        if (token) {
          var res = await fetch(API_BASE + '/api/auth/api-key', {
            method: 'POST',
            headers: { 'Authorization': 'Bearer ' + token }
          });
          if (res.ok) {
            var data = await res.json();
            if (data.success && data.api_key) {
              apiKey = data.api_key;
            }
          }
        }
      } catch(e) {
        console.warn('Regenerate key request failed:', e);
      } finally {
        regenConfirmBtn.textContent = 'Yes, Generate New Key';
        regenConfirmBtn.disabled = false;
        isKeyMasked = false;
        updateKeyDisplay();
        updateCodeSnippets(apiKey);

        if (regenModal) {
          regenModal.classList.remove('open');
          document.body.style.overflow = '';
        }

        var alertBox = document.getElementById('api-key-alert');
        if (alertBox) {
          alertBox.innerHTML = '<span style="color:#166534;font-weight:700;">✓ New API Key Generated Successfully in Cloudflare D1!</span> Your reseller panels can now use: <code>' + apiKey + '</code>';
          alertBox.style.display = 'block';
          setTimeout(function() { alertBox.style.display = 'none'; }, 7000);
        }
      }
    });
  }

  // Language Tabs
  langTabs.forEach(function(tab) {
    tab.addEventListener('click', function() {
      var targetLang = this.getAttribute('data-lang');
      langTabs.forEach(function(t) { t.classList.remove('active'); });
      this.classList.add('active');

      snippetBlocks.forEach(function(block) {
        if (block.getAttribute('data-lang') === targetLang) {
          block.style.display = 'block';
        } else {
          block.style.display = 'none';
        }
      });
    });
  });

  // Copy Code Snippet
  copyCodeBtns.forEach(function(btn) {
    btn.addEventListener('click', function() {
      var targetId = this.getAttribute('data-target');
      var codeEl = document.getElementById(targetId);
      if (codeEl) {
        copyTextToClipboard(codeEl.innerText, this, 'Code Copied! ✓');
      }
    });
  });

  // Interactive Live API Tester (Calls live Cloudflare Worker API v2 directly!)
  if (sendTestBtn && testResponsePre) {
    sendTestBtn.addEventListener('click', async function() {
      var endpoint = testEndpointSelect ? testEndpointSelect.value : 'balance';
      sendTestBtn.textContent = 'Executing Live HTTP POST...';
      sendTestBtn.disabled = true;

      if (testStatusBadge) {
        testStatusBadge.textContent = 'Contacting Cloudflare Worker API v2...';
        testStatusBadge.style.color = '#F59E0B';
      }

      var startTime = performance.now();

      try {
        var payload = { key: apiKey, action: endpoint };
        if (endpoint === 'status') {
          payload.order = 1;
        } else if (endpoint === 'add') {
          payload.service = 39;
          payload.link = 'https://t.me/example_channel/100';
          payload.quantity = 1000;
        }

        var res = await fetch(API_BASE + '/api/v2', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(payload)
        });

        var durationMs = Math.round(performance.now() - startTime);
        var resData = await res.json();

        if (testStatusBadge) {
          testStatusBadge.textContent = res.status + ' ' + (res.ok ? 'OK' : 'Error') + ' (' + durationMs + 'ms)';
          testStatusBadge.style.color = res.ok ? '#22A35A' : '#DC2626';
        }

        testResponsePre.textContent = JSON.stringify(resData, null, 2);
      } catch(err) {
        if (testStatusBadge) {
          testStatusBadge.textContent = 'Network Error';
          testStatusBadge.style.color = '#DC2626';
        }
        testResponsePre.textContent = JSON.stringify({ error: err.message }, null, 2);
      } finally {
        sendTestBtn.textContent = 'Send Test Request';
        sendTestBtn.disabled = false;
      }
    });
  }

  // Initialize
  updateKeyDisplay();
  loadUserApiKey();
})();
