(function () {
  "use strict";

  var STORAGE_KEY = "taoatom.workflow.view";
  var VIEWS = ["chat", "tools", "prompt", "context", "logs"];

  function $(id) {
    return document.getElementById(id);
  }

  function validView(value) {
    return VIEWS.indexOf(String(value || "")) >= 0 ? String(value) : "chat";
  }

  function savedView() {
    try {
      return validView(localStorage.getItem(STORAGE_KEY));
    } catch (_) {
      return "chat";
    }
  }

  function saveView(view) {
    try {
      localStorage.setItem(STORAGE_KEY, view);
    } catch (_) {}
  }

  function setText(id, text) {
    var el = $(id);
    if (el) el.textContent = text;
  }

  function selectView(view) {
    var next = validView(view);
    document.body.setAttribute("data-workflow-view", next);
    saveView(next);
    var buttons = document.querySelectorAll("[data-workflow-view-target]");
    for (var i = 0; i < buttons.length; i++) {
      var active = buttons[i].getAttribute("data-workflow-view-target") === next;
      buttons[i].className = buttons[i].className.replace(/\s?is-active/g, "") + (active ? " is-active" : "");
      buttons[i].setAttribute("aria-pressed", active ? "true" : "false");
    }
    setText("workflowViewLabel", next === "chat" ? "Chat" : next === "tools" ? "DevTools" : next === "prompt" ? "Prompt" : next === "context" ? "Context" : "Logs");
    try {
      window.dispatchEvent(new CustomEvent("taoatom:workflow-view", { detail: { view: next } }));
    } catch (_) {}
  }

  function pulseActivity(label) {
    var now = new Date();
    setText("workflowActivityText", label || "Ready");
    setText("workflowActivityTime", now.toLocaleTimeString ? now.toLocaleTimeString() : "");
  }

  function bindViewButtons() {
    var buttons = document.querySelectorAll("[data-workflow-view-target]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener("click", function () {
        selectView(this.getAttribute("data-workflow-view-target"));
      });
    }
  }

  function bindComposerHints() {
    var input = $("taskInput");
    if (!input) return;
    function mirrorPromptPackage() {
      var mirror = $("promptPackageMirror");
      if (!mirror) return;
      var value = String(input.value || "").trim();
      mirror.textContent = value ? ("Current request:\n" + value) : "No package yet.";
    }
    input.addEventListener("input", function () {
      var value = String(input.value || "").trim();
      setText("workflowPromptMeter", value ? String(value.length) + " chars" : "Empty prompt");
      mirrorPromptPackage();
    });
    input.addEventListener("keydown", function (event) {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        var send = $("agentRunBtn");
        if (send && !send.disabled) send.click();
      }
    });
    mirrorPromptPackage();
  }

  function bindActionMirrors() {
    var actions = [
      ["agentRunBtn", "Sending task"],
      ["stopAgentBtn", "Stop requested"],
      ["detectBtn", "Health check"],
      ["healthCheckBtn", "Health check"],
      ["buildPromptBtn", "Prompt package"],
      ["copyPromptBtn", "Copy prompt"],
      ["branchSessionBtn", "Branch mode"],
      ["replaceLastUserBtn", "Rewrite mode"],
      ["newSessionBtn", "New session"],
      ["initBtn", "Initialize AE"],
      ["overviewBtn", "Project overview"],
      ["layersBtn", "List layers"],
      ["fontsBtn", "List fonts"],
      ["searchBtn", "Search project"],
      ["expressionsBtn", "List expressions"],
      ["propTreeBtn", "Property tree"],
      ["propsBtn", "Property values"],
      ["capsBtn", "Property capabilities"],
      ["keyframesBtn", "Keyframes"],
      ["checkpointBtn", "Create checkpoint"],
      ["listCheckpointsBtn", "List checkpoints"],
      ["revertCheckpointBtn", "Revert checkpoint"],
      ["pruneCheckpointsBtn", "Prune checkpoints"],
      ["runBtn", "Run ExtendScript"],
      ["previewCurrentBtn", "Preview current"],
      ["previewRangeBtn", "Preview range"],
      ["previewCustomBtn", "Preview times"],
      ["agentQuickRunBtn", "Run agent"],
      ["agentQuickInitBtn", "Initialize AE"],
      ["agentQuickHealthBtn", "Health check"],
      ["agentQuickOverviewBtn", "Project overview"],
      ["agentQuickPreviewBtn", "Preview current"],
      ["agentQuickCheckpointBtn", "Create checkpoint"],
      ["agentQuickListCheckpointsBtn", "List checkpoints"],
      ["agentQuickDiagnosticsBtn", "Run diagnostics"],
      ["agentQuickAcceptanceBtn", "Acceptance final"],
      ["agentQuickExportPackBtn", "Export acceptance pack"]
    ];
    for (var i = 0; i < actions.length; i++) {
      (function (id, label) {
        var el = $(id);
        if (el) el.addEventListener("click", function () { pulseActivity(label); });
      })(actions[i][0], actions[i][1]);
    }
  }

  function observeStatus() {
    var status = $("statusBox");
    var pill = $("shellStatusPill");
    if (!status || !pill || typeof MutationObserver === "undefined") return;
    var observer = new MutationObserver(function () {
      var text = String(status.textContent || "").trim();
      if (text) {
        pill.textContent = text.split(/\r?\n/)[0].slice(0, 28);
        setText("workflowStatusMirror", text);
      }
    });
    observer.observe(status, { childList: true, characterData: true, subtree: true });
  }

  function appendLog(id, line) {
    var el = $(id);
    if (!el) return;
    var text = String(el.textContent || "");
    var next = (text ? text + "\n" : "") + String(line || "");
    var lines = next.split(/\r?\n/);
    if (lines.length > 160) next = lines.slice(lines.length - 160).join("\n");
    el.textContent = next;
    el.scrollTop = el.scrollHeight;
  }

  function bindRuntimeEvents() {
    window.addEventListener("taoatom:status", function (event) {
      var detail = event.detail || {};
      setText("workflowStatusMirror", detail.text || "");
    });
    window.addEventListener("taoatom:runtime-log", function (event) {
      var detail = event.detail || {};
      appendLog("runtimeLogBox", "[" + (detail.level || "info") + "] " + (detail.message || ""));
    });
    window.addEventListener("taoatom:agent-log", function (event) {
      var lines = event.detail && event.detail.lines ? event.detail.lines : [];
      var el = $("agentLogBox");
      if (el) el.textContent = lines.join("\n");
    });
    window.addEventListener("taoatom:output", function (event) {
      var detail = event.detail || {};
      if (detail.summaryText) pulseActivity(detail.summaryText);
      var promptMirror = $("promptPackageMirror");
      if (promptMirror && detail.rawText && /prompt|提示|鎻愮ず/i.test(String(detail.summaryText || "") + " " + String(detail.rawText || ""))) {
        promptMirror.textContent = String(detail.rawText || "").slice(0, 12000);
      }
    });
  }

  function mount() {
    document.body.setAttribute("data-atom-shell", "workflow");
    bindViewButtons();
    bindComposerHints();
    bindActionMirrors();
    bindRuntimeEvents();
    observeStatus();
    selectView(savedView());
    pulseActivity("Ready");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
