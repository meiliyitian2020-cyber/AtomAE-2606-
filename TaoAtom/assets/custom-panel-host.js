(function () {
  "use strict";

  function getQueryValue(name) {
    var query = String(window.location.search || "").replace(/^\?/, "").split("&");
    for (var i = 0; i < query.length; i++) {
      var pair = query[i].split("=");
      if (decodeURIComponent(pair[0] || "") === name) {
        return decodeURIComponent(pair.slice(1).join("=") || "");
      }
    }
    return "";
  }

  function getSlot() {
    var slot = parseInt(getQueryValue("slot") || "1", 10);
    if (!isFinite(slot) || slot < 1) return 1;
    return Math.min(10, Math.floor(slot));
  }

  function notifyReady(slot) {
    if (typeof CSInterface === "undefined") return;
    try {
      var cs = new CSInterface();
      var event = new CSEvent("com.taoatom.customPanel.ready", "APPLICATION");
      event.data = JSON.stringify({ slot: slot, source: "custom-panel-host" });
      cs.dispatchEvent(event);
    } catch (_) {}
  }

  function safeText(value) {
    return String(value == null ? "" : value);
  }

  function setMountedContent(payload) {
    var root = document.getElementById("custom-panel-root");
    if (!root || !payload) return false;
    var title = safeText(payload.title || "Custom Panel");
    var body = safeText(payload.body || payload.text || "");
    root.innerHTML = [
      '<section class="custom-panel-mounted">',
      '  <p class="custom-panel-kicker">TaoAtom</p>',
      '  <h1></h1>',
      '  <div class="custom-panel-content"></div>',
      '</section>'
    ].join("");
    var h1 = root.querySelector("h1");
    var content = root.querySelector(".custom-panel-content");
    if (h1) h1.textContent = title;
    if (content) content.textContent = body || "模块已挂载。";
    return true;
  }

  function installApi(slot) {
    window.TaoAtomCustomPanel = {
      slot: slot,
      mount: function (payload) {
        return setMountedContent(payload || {});
      },
      clear: function () {
        var root = document.getElementById("custom-panel-root");
        if (root) {
          root.innerHTML = [
            '<section class="custom-panel-empty">',
            '  <p class="custom-panel-kicker">TaoAtom</p>',
            '  <h1>Custom Panel</h1>',
            '  <p id="custom-panel-slot">Slot ' + String(slot) + '</p>',
            '  <p class="custom-panel-note">等待后续功能模块挂载。</p>',
            '  <button id="custom-panel-self-test" class="custom-panel-action" type="button">挂载自检</button>',
            '</section>'
          ].join("");
        }
        var slotLabel = document.getElementById("custom-panel-slot");
        if (slotLabel) slotLabel.textContent = "Slot " + slot;
        bindSelfTest(slot);
      }
    };
    window.addEventListener("taoatom:custom-panel-mount", function (event) {
      var detail = event && event.detail ? event.detail : {};
      if (detail.slot && Number(detail.slot) !== slot) return;
      setMountedContent(detail);
    });
    window.addEventListener("message", function (event) {
      var data = event && event.data ? event.data : null;
      if (!data || data.type !== "taoatom.customPanel.mount") return;
      if (data.slot && Number(data.slot) !== slot) return;
      setMountedContent(data);
    });
    bindSelfTest(slot);
  }

  function bindSelfTest(slot) {
    var selfTest = document.getElementById("custom-panel-self-test");
    if (!selfTest || selfTest.getAttribute("data-bound") === "1") return;
    selfTest.setAttribute("data-bound", "1");
    selfTest.addEventListener("click", function () {
      setMountedContent({
        title: "Slot " + slot + " 挂载成功",
        body: "TaoAtom custom panel host 已接收本地挂载请求。"
      });
    });
  }

  function boot() {
    var slot = getSlot();
    var slotLabel = document.getElementById("custom-panel-slot");
    if (slotLabel) slotLabel.textContent = "Slot " + slot;
    document.documentElement.dataset.slot = String(slot);
    installApi(slot);
    notifyReady(slot);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
