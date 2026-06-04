(function () {
  var currentScript = document.currentScript;
  var pollTimer = null;
  var activePort = "";

  function resolveUrl(relativePath) {
    var base = currentScript && currentScript.src ? currentScript.src : String(document.baseURI || window.location.href || "");
    return base.replace(/[^\/\\]*$/, "") + relativePath.replace(/^\.\//, "");
  }

  function injectStylesheet(href) {
    if (document.querySelector('link[href="' + href + '"]')) return;
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    document.head.appendChild(link);
  }

  function apiPort() {
    var query = String(window.location.search || "").replace(/^\?/, "").split("&");
    for (var i = 0; i < query.length; i++) {
      var pair = query[i].split("=");
      if (decodeURIComponent(pair[0] || "") === "api") {
        return Number(decodeURIComponent(pair.slice(1).join("=") || "")) || 7826;
      }
    }
    return 7826;
  }

  function $(id) {
    return document.getElementById(id);
  }

  function classifyTargets(targets, envName) {
    return (targets || []).filter(function (target) {
      return String(target && target.env || "") === envName;
    });
  }

  function updateSummary(statusText, devCount, prodCount) {
    var summary = $("dashboardTargetSummary");
    if (!summary) return;
    summary.textContent = [
      statusText || "Standby",
      "Dev " + String(devCount || 0),
      "Prod " + String(prodCount || 0)
    ].join(" / ");
  }

  function renderButtons(containerId, targets) {
    var host = $(containerId);
    if (!host) return;
    host.innerHTML = "";
    for (var i = 0; i < targets.length; i++) {
      var target = targets[i] || {};
      var button = document.createElement("button");
      button.type = "button";
      button.className = "target-btn" + (String(activePort) === String(target.port || "") ? " is-active" : "");
      button.setAttribute("data-port", String(target.port || ""));
      button.innerHTML = [
        '<span class="target-dot', target.online ? ' online' : ' offline', '"></span>',
        '<span class="target-label">', String(target.type || target.port || "Unknown"), '</span>'
      ].join("");
      button.addEventListener("click", function () {
        activePort = String(this.getAttribute("data-port") || "");
        refreshTargets();
      });
      host.appendChild(button);
    }
  }

  function renderDebugUrl(url) {
    var frame = $("debugFrame");
    var badge = $("dashboardStatus");
    var urlBox = $("debugUrl");
    if (urlBox) urlBox.textContent = url || "about:blank";
    if (frame) frame.src = url || "about:blank";
    if (badge) badge.textContent = url && url !== "about:blank" ? "Connected" : "Waiting";
  }

  function fetchJson(pathname) {
    if (typeof fetch !== "function") return Promise.reject(new Error("fetch unavailable"));
    return fetch("http://127.0.0.1:" + String(apiPort()) + pathname).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + String(response.status));
      return response.json();
    });
  }

  function refreshTargets() {
    updateSummary("Refreshing", 0, 0);
    return fetchJson("/api/status").then(function (status) {
      var allTargets = Array.isArray(status && status.status) ? status.status : [];
      var dev = classifyTargets(allTargets, "Dev");
      var prod = classifyTargets(allTargets, "Prod");
      updateSummary("Targets loaded", dev.length, prod.length);
      renderButtons("devTargets", dev);
      renderButtons("prodTargets", prod);
      var chosen = "";
      var merged = dev.concat(prod);
      for (var i = 0; i < merged.length; i++) {
        if (String(merged[i].port || "") === String(activePort || "")) {
          chosen = String(merged[i].port || "");
          break;
        }
      }
      if (!chosen && merged.length) chosen = String(merged[0].port || "");
      activePort = chosen;
      if (!chosen) {
        renderDebugUrl("about:blank");
        return null;
      }
      return fetchJson("/api/targets?port=" + encodeURIComponent(chosen)).then(function (payload) {
        var targets = Array.isArray(payload && payload.targets) ? payload.targets : [];
        if (!(payload && payload.online) || !targets.length) {
          renderDebugUrl("about:blank");
          return null;
        }
        renderButtons("devTargets", dev);
        renderButtons("prodTargets", prod);
        renderDebugUrl(String(targets[0].debugUrl || "about:blank"));
        return null;
      }, function () {
        renderDebugUrl("about:blank");
        return null;
      });
    }, function () {
      renderButtons("devTargets", []);
      renderButtons("prodTargets", []);
      updateSummary("API offline", 0, 0);
      renderDebugUrl("about:blank");
      return null;
    });
  }

  function render() {
    document.body.innerHTML = [
      '<div class="dashboard-shell">',
      '  <header class="dashboard-header">',
      '    <div class="dashboard-title-block">',
      '      <div class="dashboard-title">CEP DevTools</div>',
      '      <div class="dashboard-subtitle">Independent debug target viewer for TaoAtom panels.</div>',
      '    </div>',
      '    <div class="dashboard-actions">',
      '      <button id="dashboardRefreshBtn" class="dashboard-action" type="button">Refresh</button>',
      '      <div id="dashboardStatus" class="dashboard-status">Waiting</div>',
      '    </div>',
      '  </header>',
      '  <div id="dashboardTargetSummary" class="dashboard-summary">Standby / Dev 0 / Prod 0</div>',
      '  <section class="dashboard-targets">',
      '    <div class="target-group">',
      '      <div class="target-group-title">Dev</div>',
      '      <div id="devTargets" class="target-list"></div>',
      '    </div>',
      '    <div class="target-group">',
      '      <div class="target-group-title">Prod</div>',
      '      <div id="prodTargets" class="target-list"></div>',
      '    </div>',
      '  </section>',
      '  <div class="dashboard-url"><span>Debug URL</span><strong id="debugUrl">about:blank</strong></div>',
      '  <main class="dashboard-main">',
      '    <iframe id="debugFrame" title="DevTools" sandbox="allow-scripts allow-same-origin allow-forms"></iframe>',
      '  </main>',
      '</div>'
    ].join("");
  }

  function mount() {
    injectStylesheet(resolveUrl("./dashboard.css"));
    render();
    var refreshButton = $("dashboardRefreshBtn");
    if (refreshButton) refreshButton.addEventListener("click", refreshTargets);
    refreshTargets();
    pollTimer = window.setInterval(refreshTargets, 3000);
    window.addEventListener("beforeunload", function () {
      if (pollTimer) window.clearInterval(pollTimer);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
