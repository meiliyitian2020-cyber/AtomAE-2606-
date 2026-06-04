(function () {
  "use strict";

  var SECTION_KEY = "taoatom.settings.section";
  var FILTER_KEY = "taoatom.log.filters";
  var FILTERS = ["agent", "tool", "info", "error"];

  function $(id) {
    return document.getElementById(id);
  }

  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  }

  function querySection() {
    var query = String(window.location.search || "").replace(/^\?/, "").split("&");
    for (var i = 0; i < query.length; i++) {
      var pair = query[i].split("=");
      if (decodeURIComponent(pair[0] || "") === "section") {
        return decodeURIComponent(pair.slice(1).join("=") || "");
      }
    }
    return "";
  }

  function setSection(section) {
    var name = /^(general|brain|skills|runtime)$/.test(section) ? section : "general";
    document.body.setAttribute("data-active-section", name);
    try { localStorage.setItem(SECTION_KEY, name); } catch (_) {}
    window.dispatchEvent(new CustomEvent("taoatom:settings-section", { detail: { section: name } }));
  }

  function bindTabs() {
    var buttons = document.querySelectorAll("[data-settings-section]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener("click", function () {
        setSection(String(this.getAttribute("data-settings-section") || ""));
      });
    }
  }

  function renderRuntimeReadiness() {
    var host = $("runtimeReadinessBox");
    if (!host) return;
    host.innerHTML = [
      '<div class="readiness-item"><strong>CEP</strong><span>等待 AE evalScript 验证</span></div>',
      '<div class="readiness-item"><strong>Runtime</strong><span>点击健康度检测读取 Codex / Claude / OpenCode</span></div>',
      '<div class="readiness-item"><strong>Project</strong><span>保存项目后可启用项目记忆和检查点</span></div>'
    ].join("");
  }

  function runtimeLabel(item) {
    if (!item) return "未检测";
    var available = !!(item.commandFound || (item.desktopPaths && item.desktopPaths.length));
    var version = item.version ? " / " + item.version : "";
    return (available ? "可用" : "不可用") + version;
  }

  function renderDetection(result) {
    var host = $("runtimeReadinessBox");
    if (!host || !result) return;
    host.innerHTML = [
      '<div class="readiness-item"><strong>Codex</strong><span>' + runtimeLabel(result.codex) + '</span></div>',
      '<div class="readiness-item"><strong>Claude</strong><span>' + runtimeLabel(result.claude) + '</span></div>',
      '<div class="readiness-item"><strong>OpenCode</strong><span>' + runtimeLabel(result.opencode) + '</span></div>',
      '<div class="readiness-item wide"><strong>Reference Atom</strong><span></span></div>'
    ].join("");
    var ref = host.querySelector(".readiness-item.wide span");
    if (ref) ref.textContent = result.referenceAtomRoot || "-";
  }

  function renderFilters() {
    var host = $("logFilterBox");
    if (!host) return;
    var state = readJson(FILTER_KEY, { agent: true, tool: true, info: true, error: true });
    host.innerHTML = FILTERS.map(function (name) {
      return '<label><input type="checkbox" data-log-filter="' + name + '"' + (state[name] ? " checked" : "") + ' /> ' + name + '</label>';
    }).join("");
    host.addEventListener("change", function () {
      var next = {};
      var boxes = host.querySelectorAll("[data-log-filter]");
      for (var i = 0; i < boxes.length; i++) {
        next[boxes[i].getAttribute("data-log-filter")] = !!boxes[i].checked;
      }
      writeJson(FILTER_KEY, next);
      window.dispatchEvent(new CustomEvent("taoatom:log-filters", { detail: next }));
    });
  }

  function mount() {
    bindTabs();
    renderRuntimeReadiness();
    renderFilters();
    window.addEventListener("taoatom:detection", function (event) {
      renderDetection(event.detail || {});
    });
    var initial = querySection();
    if (!initial) {
      try { initial = localStorage.getItem(SECTION_KEY) || ""; } catch (_) {}
    }
    setSection(initial || "general");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
