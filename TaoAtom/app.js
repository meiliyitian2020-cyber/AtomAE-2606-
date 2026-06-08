(function () {
  var CONFIG = {
    productName: "TaoAtom",
    userDataFolder: "taoatom",
    eventPrefix: "com.taoatom.jsx",
    bundleId: "com.taoatom.rebuild.extension",
    settingsBundleId: "com.taoatom.rebuild.extension.settings"
  };
  var TAOATOM_VERSION = "V7.1.7";

  function $(id) {
    return document.getElementById(id);
  }

  function setStatus(text, tone) {
    var box = $("statusBox");
    var nextText = text;
    var nextClass = "status" + (tone ? " " + tone : "");
    if (box) {
      box.textContent = nextText;
      box.className = nextClass;
    }
    var runtimeMirror = $("runtimeStatusMirror");
    if (runtimeMirror) {
      runtimeMirror.textContent = nextText;
      runtimeMirror.className = nextClass;
    }
    var shellPill = $("shellStatusPill");
    if (shellPill) shellPill.textContent = String(nextText || "");
    try {
      window.dispatchEvent(new CustomEvent("taoatom:status", {
        detail: { text: String(nextText || ""), tone: String(tone || "") }
      }));
    } catch (_) {}
  }

  function formatOutputValue(value) {
    if (typeof value === "string") return value;
    if (value && typeof value === "object") {
      if (typeof value.summaryText === "string" && value.summaryText.trim()) return value.summaryText;
      if (typeof value.text === "string" && value.text.trim()) return value.text;
      if (Array.isArray(value.blocks) && value.blocks.length) {
        var blockLines = [];
        for (var bi = 0; bi < value.blocks.length; bi++) {
          var block = value.blocks[bi] || {};
          var title = String(block.title || "").trim();
          if (title) blockLines.push(title + ":");
          if (typeof block.text === "string" && block.text.trim()) blockLines.push(block.text.trim());
          if (Array.isArray(block.entries)) {
            for (var ei = 0; ei < block.entries.length; ei++) {
              blockLines.push("- " + String(block.entries[ei].label || "") + ": " + String(block.entries[ei].value || ""));
            }
          }
          if (Array.isArray(block.rows)) {
            for (var ri = 0; ri < block.rows.length; ri++) {
              blockLines.push("- " + (block.rows[ri] || []).join(" | "));
            }
          }
        }
        if (blockLines.length) return blockLines.join("\n");
      }
    }
    try {
      return JSON.stringify(value, null, 2);
    } catch (_) {
      return String(value);
    }
  }

  var outputState = {
    mode: "empty",
    summaryText: "",
    blocks: [],
    rawText: ""
  };
  var currentProjectPath = "UNSAVED_PROJECT";

  function getProjectDisplayPath(projectPath) {
    var raw = String(projectPath || "UNSAVED_PROJECT").trim();
    return raw && raw !== "UNSAVED_PROJECT" ? raw : "未保存项目";
  }

  function cloneOutputBlock(block) {
    return cloneJSON(block && typeof block === "object" ? block : {});
  }

  function normalizeTextBlock(text, title, type) {
    var raw = String(text || "");
    return {
      type: String(type || "text"),
      title: String(title || ""),
      text: raw
    };
  }

  function dataUrlFromContentItem(item) {
    if (!item || typeof item !== "object") return "";
    if (item.dataUrl) return String(item.dataUrl || "");
    if (item.data && item.mimeType) return "data:" + String(item.mimeType || "image/png") + ";base64," + String(item.data || "");
    return "";
  }

  function buildBlocksFromContent(content) {
    var list = Array.isArray(content) ? content : [];
    var blocks = [];
    var imageItems = [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i] && typeof list[i] === "object" ? list[i] : {};
      var type = String(item.type || "text");
      if (type === "text" || type === "markdown") {
        if (String(item.text || "").trim()) {
          blocks.push({
            type: type === "markdown" ? "markdown" : "text",
            title: String(item.title || ""),
            text: String(item.text || "")
          });
        }
        continue;
      }
      if (type === "image") {
        var imageUrl = dataUrlFromContentItem(item);
        if (imageUrl) {
          imageItems.push({
            src: imageUrl,
            alt: String(item.alt || item.title || "image"),
            caption: String(item.caption || item.title || "")
          });
        }
        continue;
      }
      blocks.push({
        type: "code",
        title: String(item.title || type),
        text: safeStringify(item)
      });
    }
    if (imageItems.length) {
      blocks.push({
        type: "images",
        title: "图片",
        images: imageItems
      });
    }
    return blocks;
  }

  function normalizeOutputModel(value, mode) {
    var mergeMode = String(mode || "replace");
    if (typeof value === "string") {
      return {
        mode: mergeMode,
        summaryText: "",
        blocks: [normalizeTextBlock(value, "", "text")],
        rawText: String(value || "")
      };
    }
    if (value && typeof value === "object") {
      if (Array.isArray(value.blocks) || Array.isArray(value.content) || typeof value.summaryText === "string" || typeof value.text === "string") {
        var blocks = [];
        if (Array.isArray(value.blocks)) {
          for (var bi = 0; bi < value.blocks.length; bi++) {
            blocks.push(cloneOutputBlock(value.blocks[bi]));
          }
        }
        var contentBlocks = buildBlocksFromContent(value.content);
        var mergedImages = false;
        for (var ci = 0; ci < contentBlocks.length; ci++) {
          if (String(contentBlocks[ci].type || "") !== "images") continue;
          for (var bxi = 0; bxi < blocks.length; bxi++) {
            if (String(blocks[bxi].type || "") !== "images") continue;
            if (!Array.isArray(blocks[bxi].images) || !blocks[bxi].images.length) {
              blocks[bxi].images = cloneJSON(contentBlocks[ci].images || []);
              mergedImages = true;
              break;
            }
          }
        }
        blocks = blocks.concat(contentBlocks.filter(function (block) {
          return !(mergedImages && String(block.type || "") === "images");
        }));
        var summary = "";
        if (typeof value.summaryText === "string" && value.summaryText.trim()) summary = String(value.summaryText || "");
        else if (typeof value.text === "string" && value.text.trim()) summary = String(value.text || "");
        else if (blocks.length) summary = formatOutputValue({ blocks: blocks });
        return {
          mode: mergeMode,
          summaryText: summary,
          blocks: blocks,
          rawText: safeStringify(value)
        };
      }
      if (value.id && value.title && Array.isArray(value.messages)) {
        var session = value;
        var sessionBlocks = [{
          type: "kv",
          title: "会话概览",
          entries: [
            { label: "标题", value: String(session.title || "") },
            { label: "消息数", value: String((session.messages || []).length) },
            { label: "当前版本", value: String(session.activeRevisionId || "") },
            { label: "当前检查点", value: String(session.checkpointState && session.checkpointState.activeId || "-") }
          ]
        }];
        if (Array.isArray(session.messages) && session.messages.length) {
          var rows = [];
          for (var si = 0; si < session.messages.length; si++) {
            rows.push([
              String(si + 1),
              String(session.messages[si].role || ""),
              summarizeInlineText(session.messages[si].text || "", 180)
            ]);
          }
          sessionBlocks.push({
            type: "table",
            title: "消息列表",
            headers: ["#", "角色", "摘要"],
            rows: rows
          });
        }
        return {
          mode: mergeMode,
          summaryText: "已载入会话：" + String(session.title || ""),
          blocks: sessionBlocks,
          rawText: safeStringify(session)
        };
      }
      return {
        mode: mergeMode,
        summaryText: "",
        blocks: [{
          type: "code",
          title: "数据",
          text: safeStringify(value)
        }],
        rawText: safeStringify(value)
      };
    }
    return {
      mode: mergeMode,
      summaryText: "",
      blocks: [normalizeTextBlock(String(value || ""), "", "text")],
      rawText: String(value || "")
    };
  }

  function applyOutputModel(model) {
    var next = model || { mode: "replace", summaryText: "", blocks: [], rawText: "" };
    if (next.mode === "append") {
      outputState = {
        mode: "replace",
        summaryText: [outputState.summaryText, next.summaryText].filter(Boolean).join("\n\n"),
        blocks: (outputState.blocks || []).concat(next.blocks || []),
        rawText: [outputState.rawText, next.rawText].filter(Boolean).join("\n\n")
      };
    } else {
      outputState = {
        mode: "replace",
        summaryText: String(next.summaryText || ""),
        blocks: Array.isArray(next.blocks) ? next.blocks : [],
        rawText: String(next.rawText || "")
      };
    }
    renderOutputModel();
  }

  function renderDiffBlock(bodyEl, block) {
    var pre = document.createElement("pre");
    pre.className = "output-diff";
    var lines = String(block.text || "").split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var row = document.createElement("span");
      var line = String(lines[i] || "");
      var tone = "";
      if (/^\+/.test(line) && !/^\+\+\+/.test(line)) tone = " add";
      else if (/^-/.test(line) && !/^---/.test(line)) tone = " remove";
      else if (/^@@|^\+\+\+|^---/.test(line)) tone = " meta";
      row.className = "output-diff-line" + tone;
      row.textContent = line || " ";
      pre.appendChild(row);
    }
    bodyEl.appendChild(pre);
  }

  function renderKvBlock(bodyEl, block) {
    var wrap = document.createElement("div");
    wrap.className = "output-kv";
    var entries = Array.isArray(block.entries) ? block.entries : [];
    for (var i = 0; i < entries.length; i++) {
      var row = document.createElement("div");
      row.className = "output-kv-row";
      var label = document.createElement("div");
      label.className = "output-kv-label";
      label.textContent = String(entries[i].label || "");
      var value = document.createElement("div");
      value.className = "output-kv-value";
      value.textContent = String(entries[i].value || "");
      row.appendChild(label);
      row.appendChild(value);
      wrap.appendChild(row);
    }
    if (!entries.length) {
      var empty = document.createElement("div");
      empty.className = "output-text";
      empty.textContent = String(block.text || "");
      wrap.appendChild(empty);
    }
    bodyEl.appendChild(wrap);
  }

  function renderTableBlock(bodyEl, block) {
    var wrap = document.createElement("div");
    wrap.className = "output-table-wrap";
    var table = document.createElement("table");
    table.className = "output-table";
    var headers = Array.isArray(block.headers) ? block.headers : [];
    var rows = Array.isArray(block.rows) ? block.rows : [];
    if (headers.length) {
      var thead = document.createElement("thead");
      var trh = document.createElement("tr");
      for (var hi = 0; hi < headers.length; hi++) {
        var th = document.createElement("th");
        th.textContent = String(headers[hi] || "");
        trh.appendChild(th);
      }
      thead.appendChild(trh);
      table.appendChild(thead);
    }
    var tbody = document.createElement("tbody");
    for (var i = 0; i < rows.length; i++) {
      var tr = document.createElement("tr");
      var row = Array.isArray(rows[i]) ? rows[i] : [rows[i]];
      for (var j = 0; j < row.length; j++) {
        var td = document.createElement("td");
        td.textContent = String(row[j] || "");
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    wrap.appendChild(table);
    bodyEl.appendChild(wrap);
  }

  function renderImageBlock(bodyEl, block) {
    var list = Array.isArray(block.images) ? block.images : [];
    if (!list.length && block.src) list = [{ src: block.src, caption: block.caption || "", alt: block.alt || "image" }];
    var grid = document.createElement("div");
    grid.className = "output-image-grid";
    for (var i = 0; i < list.length; i++) {
      var item = list[i] && typeof list[i] === "object" ? list[i] : {};
      var card = document.createElement("div");
      card.className = "output-image-card";
      var img = document.createElement("img");
      img.src = String(item.src || "");
      img.alt = String(item.alt || "image");
      card.appendChild(img);
      if (item.caption) {
        var meta = document.createElement("div");
        meta.className = "output-image-meta";
        meta.textContent = String(item.caption || "");
        card.appendChild(meta);
      }
      grid.appendChild(card);
    }
    bodyEl.appendChild(grid);
  }

  function renderSkillBlock(bodyEl, block) {
    var wrap = document.createElement("div");
    wrap.className = "output-skill";
    var title = "";
    var desc = "";
    var scope = "";
    var entries = Array.isArray(block.entries) ? block.entries : [];
    for (var i = 0; i < entries.length; i++) {
      var key = String(entries[i].label || "").toLowerCase();
      if (key === "name") title = String(entries[i].value || "");
      else if (key === "description") desc = String(entries[i].value || "");
      else if (key === "scope") scope = String(entries[i].value || "");
    }
    var text = String(block.text || "");
    if (text) {
      var idMatch = text.match(/<skill[^>]*id="([^"]*)"/i);
      var nameMatch = text.match(/<skill[^>]*name="([^"]*)"/i);
      var scopeMatch = text.match(/<skill[^>]*scope="([^"]*)"/i);
      if (!title && nameMatch) title = String(nameMatch[1] || "");
      if (!scope && scopeMatch) scope = String(scopeMatch[1] || "");
      if (!desc) {
        var lines = text.split(/\r?\n/);
        for (var li = 1; li < lines.length; li++) {
          var line = String(lines[li] || "").trim();
          if (!line || /^</.test(line)) continue;
          desc = line;
          break;
        }
      }
      if (!entries.length && idMatch) {
        entries = [{ label: "编号", value: String(idMatch[1] || "") }];
      }
    }
    if (title) {
      var nameEl = document.createElement("div");
      nameEl.className = "output-skill-name";
      nameEl.textContent = title;
      wrap.appendChild(nameEl);
    }
    if (scope) {
      var scopeEl = document.createElement("div");
      scopeEl.className = "output-skill-scope";
      scopeEl.textContent = "Scope: " + scope;
      wrap.appendChild(scopeEl);
    }
    if (desc) {
      var descEl = document.createElement("div");
      descEl.className = "output-text";
      descEl.textContent = desc;
      wrap.appendChild(descEl);
    }
    if (entries.length) {
      var kv = document.createElement("div");
      kv.className = "output-kv";
      for (var ei = 0; ei < entries.length; ei++) {
        var row = document.createElement("div");
        row.className = "output-kv-row";
        var label = document.createElement("div");
        label.className = "output-kv-label";
        label.textContent = String(entries[ei].label || "");
        var value = document.createElement("div");
        value.className = "output-kv-value";
        value.textContent = String(entries[ei].value || "");
        row.appendChild(label);
        row.appendChild(value);
        kv.appendChild(row);
      }
      wrap.appendChild(kv);
    }
    if (text) {
      var textEl = document.createElement("pre");
      textEl.className = "output-code";
      textEl.textContent = text;
      wrap.appendChild(textEl);
    }
    if (!title && !desc && !scope && text) {
      bodyEl.appendChild(wrap);
      return;
    }
    bodyEl.appendChild(wrap);
  }

  function renderGenericTextBlock(bodyEl, block) {
    var pre = document.createElement(block.type === "code" ? "pre" : "div");
    pre.className = block.type === "code" ? "output-code" : "output-text";
    pre.textContent = String(block.text || "");
    bodyEl.appendChild(pre);
  }

  function summarizeBlockPreview(block) {
    var type = String(block && block.type || "text");
    if (type === "kv" && Array.isArray(block.entries) && block.entries.length) {
      return "点击查看详情";
    }
    if (type === "table" && Array.isArray(block.rows) && block.rows.length) {
      return "点击查看列表";
    }
    if ((type === "images" || type === "image") && Array.isArray(block.images) && block.images.length) {
      return String(block.images.length) + " 张图片";
    }
    if (type === "skill") {
      return "点击查看技能详情";
    }
    return "点击展开";
  }

  function renderOutputBlock(block) {
    var type = String(block.type || "text");
    var title = String(block.title || type || "详情");
    var preview = summarizeBlockPreview(block);
    var card = document.createElement("details");
    card.className = "output-block is-collapsible";
    var head = document.createElement("summary");
    head.className = "output-block-head";
    var headTitle = document.createElement("span");
    headTitle.textContent = title;
    var headMeta = document.createElement("span");
    headMeta.className = "output-card-meta";
    headMeta.textContent = preview || "点击展开";
    head.appendChild(headTitle);
    head.appendChild(headMeta);
    card.appendChild(head);
    var body = document.createElement("div");
    body.className = "output-block-body";
    if (type === "kv") renderKvBlock(body, block);
    else if (type === "table") renderTableBlock(body, block);
    else if (type === "diff") renderDiffBlock(body, block);
    else if (type === "images" || type === "image") renderImageBlock(body, block);
    else if (type === "skill") renderSkillBlock(body, block);
    else renderGenericTextBlock(body, block);
    card.appendChild(body);
    return card;
  }

  function renderOutputModel() {
    var box = $("outputBox");
    var rawBox = $("outputRawBox");
    if (!box) return;
    box.innerHTML = "";
    if (rawBox) rawBox.textContent = String(outputState.rawText || "");
    if (outputState.summaryText) {
      var summary = document.createElement("div");
      summary.className = "output-summary";
      summary.textContent = String(outputState.summaryText || "");
      box.appendChild(summary);
    }
    var blocks = Array.isArray(outputState.blocks) ? outputState.blocks : [];
    if (!blocks.length) {
      var empty = document.createElement("div");
      empty.className = "output-empty";
      empty.textContent = "暂时还没有结构化输出。";
      box.appendChild(empty);
      return;
    }
    for (var i = 0; i < blocks.length; i++) {
      box.appendChild(renderOutputBlock(blocks[i] || {}));
    }
  }

  function mirrorVisibleToolOutput(value) {
    var target = $("toolResultBox") || $("projectContextBox") || $("detectBox");
    if (!target) return;
    var model = normalizeOutputModel(value, "replace");
    var text = String(model.rawText || model.summaryText || "");
    if (!text && model.blocks && model.blocks.length) {
      text = model.blocks.map(function (block) {
        return String(block && (block.text || block.title || "") || "");
      }).join("\n\n");
    }
    if (text) {
      target.textContent = text;
      target.scrollTop = target.scrollHeight;
    }
  }

  function setOutput(value) {
    applyOutputModel(normalizeOutputModel(value, "replace"));
    mirrorVisibleToolOutput(value);
  }

  function appendOutput(value) {
    applyOutputModel(normalizeOutputModel(value, "append"));
  }

  /*
  function appendPanelNotice(summaryText, value, meta) {
    var session = getCurrentSession();
    if (!session) session = ensureCurrentSession("鏂颁細璇?);
    if (!session) return null;
    var payload = normalizeOutputModel(value, "replace");
    return appendSessionMessage(session, "tool", String(summaryText || payload.summaryText || "闈㈡澘鎻愮ず"), {
      toolName: "",
      phase: "notice",
      kind: "panel_notice",
      command: "notice",
      summaryText: String(summaryText || payload.summaryText || "鐐瑰嚮鏌ョ湅璇︽儏"),
      renderBlocks: Array.isArray(payload.blocks) ? cloneJSON(payload.blocks) : [],
      rawResult: payload.rawResult !== undefined ? cloneJSON(payload.rawResult) : null,
      source: meta && meta.source ? String(meta.source || "") : "panel"
    });
  }

  */

  function appendPanelNotice(summaryText, value, meta) {
    var session = getCurrentSession();
    if (!session) session = ensureCurrentSession("New Session");
    if (!session) return null;
    var payload = normalizeOutputModel(value, "replace");
    return appendSessionMessage(session, "tool", String(summaryText || payload.summaryText || "Panel Notice"), {
      toolName: "",
      phase: "notice",
      kind: "panel_notice",
      command: "notice",
      summaryText: String(summaryText || payload.summaryText || "Click to view details"),
      renderBlocks: Array.isArray(payload.blocks) ? cloneJSON(payload.blocks) : [],
      rawResult: payload.rawResult !== undefined ? cloneJSON(payload.rawResult) : null,
      source: meta && meta.source ? String(meta.source || "") : "panel"
    });
  }

  function clearPreviewGallery() {
    var el = $("previewGallery");
    if (el) el.innerHTML = "";
  }

  function renderPreviewFrames(result) {
    latestPreviewResult = result && result.ok ? cloneJSON(result) : null;
    clearPreviewGallery();
    var gallery = $("previewGallery");
    if (!gallery) return;
    if (!result || !result.ok || !result.frames || !result.frames.length) return;

    if (result.overviewDataUrl) {
      var overviewCard = document.createElement("div");
      overviewCard.className = "thumb";
      var overviewImg = document.createElement("img");
      overviewImg.src = result.overviewDataUrl;
      overviewImg.alt = result.overviewLabel || "预览总览";
      var overviewMeta = document.createElement("div");
      overviewMeta.className = "thumb-meta";
      overviewMeta.textContent = String(result.overviewLabel || "总览");
      overviewCard.appendChild(overviewImg);
      overviewCard.appendChild(overviewMeta);
      gallery.appendChild(overviewCard);
    }

    for (var i = 0; i < result.frames.length; i++) {
      var frame = result.frames[i];
      var card = document.createElement("div");
      card.className = "thumb";

      var img = document.createElement("img");
      img.src = frame.dataUrl || "";
      img.alt = "preview frame";

      var meta = document.createElement("div");
      meta.className = "thumb-meta";
      var metaParts = ["t=" + Number(frame.targetTime || 0).toFixed(2) + "s"];
      if (frame.roi && frame.roi.length === 4) metaParts.push("roi");
      meta.textContent = metaParts.join(" | ");

      card.appendChild(img);
      card.appendChild(meta);
      gallery.appendChild(card);
    }
    try {
      window.dispatchEvent(new CustomEvent("taoatom:output", {
        detail: cloneJSON(outputState)
      }));
    } catch (_) {}
  }

  function setAgentLog(lines) {
    var el = $("agentLogBox");
    if (!el) return;
    el.textContent = (lines || []).join("\n");
    try {
      window.dispatchEvent(new CustomEvent("taoatom:agent-log", {
        detail: { lines: lines || [] }
      }));
    } catch (_) {}
  }

  function getAttachmentMimeType(filePath) {
    var target = String(filePath || "").toLowerCase();
    if (/\.png$/i.test(target)) return "image/png";
    if (/\.jpe?g$/i.test(target)) return "image/jpeg";
    if (/\.webp$/i.test(target)) return "image/webp";
    if (/\.gif$/i.test(target)) return "image/gif";
    if (/\.svg$/i.test(target)) return "image/svg+xml";
    if (/\.pdf$/i.test(target)) return "application/pdf";
    if (/\.json$/i.test(target)) return "application/json";
    if (/\.md$/i.test(target)) return "text/markdown";
    if (/\.jsx?$/i.test(target)) return "text/javascript";
    if (/\.txt$/i.test(target)) return "text/plain";
    return "application/octet-stream";
  }

  function classifyAttachmentKind(filePath) {
    var mime = getAttachmentMimeType(filePath);
    if (mime.indexOf("image/") === 0) return "image";
    if (/^text\/|application\/json$|text\/javascript$/.test(mime)) return "text";
    return "document";
  }

  function normalizeModelAttachment(input, source, label, meta) {
    var filePath = String(input || "");
    if (!filePath) return null;
    if (!fs || !path) return null;
    try {
      if (!fs.existsSync(filePath)) return null;
    } catch (_) {
      return null;
    }
    var stats = null;
    try { stats = fs.statSync(filePath); } catch (_) { stats = null; }
    var info = meta && typeof meta === "object" ? cloneJSON(meta) : {};
    return {
      id: makeId("att"),
      path: filePath,
      source: String(source || "file"),
      label: String(label || (path ? path.basename(filePath) : filePath)),
      fileName: path ? path.basename(filePath) : filePath,
      extension: path ? path.extname(filePath).toLowerCase() : "",
      mimeType: getAttachmentMimeType(filePath),
      kind: classifyAttachmentKind(filePath),
      sizeBytes: stats && stats.size ? Number(stats.size || 0) : 0,
      meta: info
    };
  }

  function dedupeModelAttachments(items) {
    var out = [];
    var seen = {};
    var list = Array.isArray(items) ? items : [];
    for (var i = 0; i < list.length; i++) {
      var row = list[i];
      if (!row || !row.path) continue;
      var key = String(row.path || "").toLowerCase();
      if (seen[key]) continue;
      seen[key] = true;
      out.push(row);
    }
    return out;
  }

  function getPreviewAttachments() {
    var out = [];
    var policy = appState.settings && appState.settings.attachmentPolicy || {};
    if (policy.includePreviewFrames === false) return out;
    var preview = latestPreviewResult;
    if (!preview || !preview.ok || !Array.isArray(preview.frames)) return out;
    var maxImages = Math.max(1, Number(policy.maxInlineImages || 3) || 3);
    for (var i = 0; i < preview.frames.length && out.length < maxImages; i++) {
      if (!preview.frames[i] || !preview.frames[i].path) continue;
      var item = normalizeModelAttachment(preview.frames[i].path, "preview_frame", "预览 t=" + Number(preview.frames[i].targetTime || 0).toFixed(2) + "s", {
        targetTime: Number(preview.frames[i].targetTime || 0),
        compId: Number(preview.compId || 0),
        compName: String(preview.compName || "")
      });
      if (item) out.push(item);
    }
    return out;
  }

  function getGeneratedImageAttachments() {
    var out = [];
    var policy = appState.settings && appState.settings.attachmentPolicy || {};
    if (policy.includeGeneratedImages === false) return out;
    var generated = latestGeneratedImageResult;
    if (!generated || !Array.isArray(generated.files)) return out;
    var maxImages = Math.max(1, Number(policy.maxInlineImages || 3) || 3);
    for (var i = 0; i < generated.files.length && out.length < maxImages; i++) {
      if (!generated.files[i] || !generated.files[i].path) continue;
      var image = normalizeModelAttachment(
        generated.files[i].path,
        "generated_image",
        "生成图片 " + String(i + 1),
        {
          prompt: String(generated.files[i].prompt || ""),
          aspectRatio: String(generated.files[i].aspectRatio || ""),
          shotIndex: Number(generated.files[i].shotIndex || 0) || 0,
          variationIndex: Number(generated.files[i].variationIndex || 0) || 0
        }
      );
      if (image) out.push(image);
    }
    return out;
  }

  function getSessionManualAttachments() {
    var out = [];
    var session = getCurrentSession();
    if (!session || !Array.isArray(session.attachments)) return out;
    for (var i = 0; i < session.attachments.length; i++) {
      var ref = session.attachments[i] || {};
      if (!ref.path) continue;
      var item = normalizeModelAttachment(ref.path, ref.source || "manual_file", ref.label || "", {
        addedAt: Number(ref.addedAt || 0) || 0
      });
      if (item) out.push(item);
    }
    return out;
  }

  function getSkillPackageAttachments() {
    var out = [];
    var policy = appState.settings && appState.settings.attachmentPolicy || {};
    if (policy.includeSkillPackages === false) return out;
    var skills = getSelectedSkills();
    for (var i = 0; i < skills.length; i++) {
      if (skills[i].skillFilePath) {
        var skillFile = normalizeModelAttachment(skills[i].skillFilePath, "skill_file", (skills[i].name || skills[i].id || "skill") + " / SKILL.md", {
          skillId: String(skills[i].id || ""),
          scope: String(skills[i].scope || "global")
        });
        if (skillFile) out.push(skillFile);
      }
      if (Array.isArray(skills[i].attachments)) {
        for (var ai = 0; ai < skills[i].attachments.length; ai++) {
          if (!skills[i].attachments[ai] || !skills[i].attachments[ai].filePath) continue;
          var skillAttachment = normalizeModelAttachment(
            skills[i].attachments[ai].filePath,
            "skill_attachment",
            (skills[i].name || skills[i].id || "skill") + " / " + String(skills[i].attachments[ai].description || ("Attachment " + String(ai + 1))),
            {
              skillId: String(skills[i].id || ""),
              scope: String(skills[i].scope || "global"),
              description: String(skills[i].attachments[ai].description || "")
            }
          );
          if (skillAttachment) out.push(skillAttachment);
        }
      }
    }
    return out;
  }

  function collectAgentAttachments() {
    return dedupeModelAttachments(
      getSessionManualAttachments()
        .concat(getPreviewAttachments())
        .concat(getGeneratedImageAttachments())
        .concat(getSkillPackageAttachments())
    );
  }

  function formatAttachmentSize(sizeBytes) {
    var size = Number(sizeBytes || 0) || 0;
    if (!size) return "0 B";
    if (size < 1024) return String(size) + " B";
    if (size < 1024 * 1024) return (Math.round(size / 102.4) / 10).toFixed(1) + " KB";
    return (Math.round(size / (1024 * 102.4)) / 10).toFixed(1) + " MB";
  }

  function buildAttachmentContextBlock(items) {
    var list = Array.isArray(items) ? items : [];
    if (!list.length) return "";
    var lines = ["<attachments>"];
    for (var i = 0; i < list.length; i++) {
      lines.push("- [" + String(list[i].source || "file") + "] " + String(list[i].label || "") + " :: " + String(list[i].path || ""));
      lines.push("  kind: " + String(list[i].kind || ""));
      lines.push("  mime: " + String(list[i].mimeType || ""));
      lines.push("  size: " + formatAttachmentSize(list[i].sizeBytes || 0));
      if (list[i].meta && typeof list[i].meta === "object") {
        if (list[i].meta.prompt) lines.push("  prompt: " + String(list[i].meta.prompt || ""));
        if (list[i].meta.aspectRatio) lines.push("  aspect_ratio: " + String(list[i].meta.aspectRatio || ""));
        if (list[i].meta.skillId) lines.push("  skill_id: " + String(list[i].meta.skillId || ""));
      }
    }
    lines.push("</attachments>");
    return lines.join("\n");
  }

  function readAttachmentAsBase64(filePath) {
    if (!fs || !filePath) return "";
    try {
      return fs.readFileSync(filePath).toString("base64");
    } catch (_) {
      return "";
    }
  }

  function readAttachmentAsText(filePath, limitBytes) {
    if (!fs || !filePath) return "";
    try {
      var stat = fs.statSync(filePath);
      if (stat && stat.size > Number(limitBytes || 16000)) return "";
      return String(fs.readFileSync(filePath, "utf8") || "");
    } catch (_) {
      return "";
    }
  }

  function buildInlineAttachmentTextBlocks(items, limitBytes) {
    var list = Array.isArray(items) ? items : [];
    var blocks = [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i] || {};
      if (String(item.kind || "") !== "text") continue;
      var text = readAttachmentAsText(item.path, limitBytes);
      if (!String(text || "").trim()) continue;
      blocks.push([
        "<attachment_text>",
        "label: " + String(item.label || ""),
        "source: " + String(item.source || ""),
        "mime: " + String(item.mimeType || ""),
        "path: " + String(item.path || ""),
        text,
        "</attachment_text>"
      ].join("\n"));
    }
    return blocks.join("\n\n");
  }

  function buildClaudeAttachmentContentItems(items, limitBytes) {
    var list = Array.isArray(items) ? items : [];
    var content = [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i] || {};
      if (String(item.kind || "") === "image") {
        var base64 = readAttachmentAsBase64(item.path);
        if (!base64) continue;
        content.push({
          type: "image",
          source: {
            type: "base64",
            media_type: String(item.mimeType || "image/png"),
            data: base64
          }
        });
        continue;
      }
      if (String(item.kind || "") === "text") {
        var text = readAttachmentAsText(item.path, limitBytes);
        if (!String(text || "").trim()) continue;
        content.push({
          type: "text",
          text: [
            "<attachment_text>",
            "label: " + String(item.label || ""),
            "source: " + String(item.source || ""),
            "mime: " + String(item.mimeType || ""),
            "path: " + String(item.path || ""),
            text,
            "</attachment_text>"
          ].join("\n")
        });
        continue;
      }
      if (String(item.kind || "") === "document") {
        var docBase64 = readAttachmentAsBase64(item.path);
        if (!docBase64) continue;
        content.push({
          type: "document",
          source: {
            type: "base64",
            media_type: String(item.mimeType || "application/octet-stream"),
            data: docBase64
          },
          title: String(item.label || item.fileName || "attachment")
        });
      }
    }
    return content;
  }

  function buildAttachmentOutputBlock(items) {
    var list = Array.isArray(items) ? items : [];
    if (!list.length) return null;
    var rows = [];
    for (var i = 0; i < list.length; i++) {
      rows.push([
        String(i + 1),
        String(list[i].source || ""),
        String(list[i].kind || ""),
        String(list[i].label || ""),
        formatAttachmentSize(list[i].sizeBytes || 0),
        String(list[i].path || "")
      ]);
    }
    return {
      type: "table",
      title: "代理附件",
      headers: ["#", "来源", "类型", "标签", "大小", "路径"],
      rows: rows
    };
  }

  function parseAttachmentPathInput(text) {
    var raw = String(text || "");
    if (!raw.trim()) return [];
    return raw
      .split(/\r?\n|;/)
      .map(function (line) { return String(line || "").trim(); })
      .filter(Boolean);
  }

  function deriveAttachmentLabel(filePath) {
    if (!path) return String(filePath || "");
    try { return path.basename(String(filePath || "")); } catch (_) {}
    return String(filePath || "");
  }

  function addCurrentSessionAttachments(pathsInput) {
    var session = getCurrentSession();
    if (!session) throw new Error("当前没有活动会话。");
    var paths = Array.isArray(pathsInput) ? pathsInput : parseAttachmentPathInput(pathsInput);
    if (!paths.length) throw new Error("请至少输入一个本地文件路径。");
    if (!Array.isArray(session.attachments)) session.attachments = [];
    var added = [];
    var skipped = [];
    var existing = {};
    for (var ei = 0; ei < session.attachments.length; ei++) {
      existing[String(session.attachments[ei].path || "").toLowerCase()] = true;
    }
    for (var i = 0; i < paths.length; i++) {
      var filePath = String(paths[i] || "");
      if (!filePath) continue;
      if (!fs || !fs.existsSync(filePath)) {
        skipped.push(filePath + "（文件不存在）");
        continue;
      }
      var key = filePath.toLowerCase();
      if (existing[key]) {
        skipped.push(filePath + "（重复）");
        continue;
      }
      var row = normalizeStoredAttachment({
        path: filePath,
        label: deriveAttachmentLabel(filePath),
        source: "manual_file",
        addedAt: Date.now()
      });
      session.attachments.push(row);
      existing[key] = true;
      added.push(row);
    }
    session.updatedAt = Date.now();
    session.activeRevisionId = appendRevisionSnapshot(session, "attachments_add", "");
    recordSessionHistoryEntry(session, "attachments_add", session.activeRevisionId);
    saveAppState();
    renderSessionList();
    renderSessionAttachments();
    return {
      added: added,
      skipped: skipped
    };
  }

  function clearCurrentSessionAttachments() {
    var session = getCurrentSession();
    if (!session) throw new Error("当前没有活动会话。");
    session.attachments = [];
    session.updatedAt = Date.now();
    session.activeRevisionId = appendRevisionSnapshot(session, "attachments_clear", "");
    recordSessionHistoryEntry(session, "attachments_clear", session.activeRevisionId);
    saveAppState();
    renderSessionList();
    renderSessionAttachments();
    return true;
  }

  function renderSessionAttachments() {
    var box = $("sessionAttachmentsBox");
    if (!box) return;
    var session = getCurrentSession();
    if (!session || !Array.isArray(session.attachments) || !session.attachments.length) {
    box.textContent = "当前没有手动添加的会话附件。";
      return;
    }
    var lines = [];
    for (var i = 0; i < session.attachments.length; i++) {
      var item = session.attachments[i] || {};
      lines.push("- " + String(item.label || item.path || "") + " :: " + String(item.path || ""));
    }
    box.textContent = lines.join("\n");
  }

  function escapeForJSX(value) {
    try {
      return JSON.stringify(String(value));
    } catch (_) {
      return "\"\"";
    }
  }

  function tryRequire(name) {
    try {
      if (window.cep_node && window.cep_node.require) return window.cep_node.require(name);
    } catch (_) {}
    try {
      return require(name);
    } catch (_) {
      return null;
    }
  }

  var fs = tryRequire("fs");
  var path = tryRequire("path");
  var os = tryRequire("os");
  var https = tryRequire("https");
  var child = tryRequire("child_process");
  var processObj = tryRequire("process");
  var http = tryRequire("http");

  function normalizeFontName(name) {
    var value = String(name || "").replace(/^\uFEFF+/, "").replace(/^[^\w\u4e00-\u9fff]+/, "");
    value = value.replace(/\s+REG_\w+\s+.*$/i, "");
    value = value.replace(/\s*\((TrueType|OpenType|All res)\)\s*$/i, "");
    return value.replace(/^\s+|\s+$/g, "");
  }

  function parseFontResult(value) {
    if (!value) return null;
    if (typeof value === "string") {
      try { return JSON.parse(value); } catch (_) { return null; }
    }
    return value;
  }

  function execNodeCommand(command, args) {
    if (!child || typeof child.execFileSync !== "function") return "";
    try {
      return child.execFileSync(command, args || [], {
        encoding: "utf8",
        windowsHide: true,
        maxBuffer: 1024 * 1024 * 8
      });
    } catch (_) {
      return "";
    }
  }

  function getCepNodeFonts(options) {
    var opts = options || {};
    var limit = Number(opts.limit || 200) || 200;
    var query = String(opts.q || opts.query || "").toLowerCase();
    var debug = [];
    var fonts = [];
    var seen = {};

    function addFont(name, source) {
      var family = normalizeFontName(name);
      if (!family) return;
      if (/^TrueType\)$/i.test(family)) return;
      if (query && family.toLowerCase().indexOf(query) === -1) return;
      var key = family.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      fonts.push({ family: family, style: null, postScript: null, source: source || "" });
    }

    if (processObj && processObj.platform && processObj.platform !== "win32") {
      return { api: "cep-node", fonts: [], count: 0, limited: false, debug: ["non-windows platform"] };
    }

    var psRegistryScript = [
      "$OutputEncoding = New-Object System.Text.UTF8Encoding $false",
      "[Console]::OutputEncoding = $OutputEncoding",
      "$paths = @('HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts','HKCU:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts')",
      "$items = @()",
      "foreach ($p in $paths) {",
      "  if (Test-Path -LiteralPath $p) {",
      "    $props = (Get-ItemProperty -LiteralPath $p).PSObject.Properties",
      "    foreach ($prop in $props) {",
      "      if ($prop.Name -notmatch '^PS' -and $prop.Name -ne '(default)') {",
      "        $items += [pscustomobject]@{ name = [string]$prop.Name; file = [string]$prop.Value }",
      "      }",
      "    }",
      "  }",
      "}",
      "$items | ConvertTo-Json -Compress"
    ].join("; ");
    var rawPsReg = execNodeCommand("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", psRegistryScript]);
    debug.push("ps-registry chars=" + String(rawPsReg ? rawPsReg.length : 0));
    if (rawPsReg) {
      try {
        var parsedRegistry = JSON.parse(rawPsReg);
        if (parsedRegistry && !Array.isArray(parsedRegistry)) parsedRegistry = [parsedRegistry];
        if (Array.isArray(parsedRegistry)) {
          for (var pr = 0; pr < parsedRegistry.length && (!limit || fonts.length < limit); pr++) {
            addFont(parsedRegistry[pr] && parsedRegistry[pr].name, "registry");
          }
        }
      } catch (regJsonErr) {
        debug.push("ps-registry parse error=" + String(regJsonErr && regJsonErr.message || regJsonErr));
      }
    }

    if (!fonts.length) {
      var regPaths = [
        "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts",
        "HKCU\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts"
      ];
      for (var rp = 0; rp < regPaths.length && (!limit || fonts.length < limit); rp++) {
        var rawReg = execNodeCommand("reg.exe", ["query", regPaths[rp]]);
        debug.push("reg " + regPaths[rp].slice(0, 4) + " chars=" + String(rawReg ? rawReg.length : 0));
        var regLines = String(rawReg || "").split(/\r?\n/);
        for (var rl = 0; rl < regLines.length && (!limit || fonts.length < limit); rl++) {
          if (/\sREG_\w+\s/i.test(regLines[rl])) addFont(regLines[rl], "registry");
        }
      }
    }

    if (!fonts.length) {
      var psScript = [
        "[Console]::OutputEncoding=[System.Text.Encoding]::UTF8",
        "Add-Type -AssemblyName System.Drawing",
        "$c = New-Object System.Drawing.Text.InstalledFontCollection",
        "$c.Families | ForEach-Object { $_.Name }"
      ].join("; ");
      var rawPs = execNodeCommand("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", psScript]);
      debug.push("ps-system-drawing chars=" + String(rawPs ? rawPs.length : 0));
      if (rawPs) {
        var psLines = rawPs.split(/\r?\n/);
        for (var i = 0; i < psLines.length && (!limit || fonts.length < limit); i++) addFont(psLines[i], "system-drawing");
      }
    }

    if (!fonts.length && fs && path) {
      var dirs = [];
      if (processObj && processObj.env) {
        if (processObj.env.WINDIR) dirs.push(path.join(processObj.env.WINDIR, "Fonts"));
        if (processObj.env.LOCALAPPDATA) dirs.push(path.join(processObj.env.LOCALAPPDATA, "Microsoft", "Windows", "Fonts"));
      }
      dirs.push("C:\\Windows\\Fonts");
      for (var di = 0; di < dirs.length && (!limit || fonts.length < limit); di++) {
        var dir = dirs[di];
        try {
          if (!dir || !fs.existsSync(dir)) continue;
          var entries = fs.readdirSync(dir);
          debug.push("dir " + dir + " files=" + entries.length);
          for (var ei = 0; ei < entries.length && (!limit || fonts.length < limit); ei++) {
            var file = String(entries[ei] || "");
            if (!/\.(ttf|otf|ttc|fon)$/i.test(file)) continue;
            addFont(file.replace(/\.(ttf|otf|ttc|fon)$/i, ""), "font-folder");
          }
        } catch (dirErr) {
          debug.push("dir error " + dir + ": " + String(dirErr && dirErr.message || dirErr));
        }
      }
    }

    return { api: "cep-node-win", fonts: fonts, count: fonts.length, limited: !!(limit && fonts.length >= limit), debug: debug };
  }

  function enrichFontsWithCepFallback(aeResult, options) {
    var parsed = parseFontResult(aeResult) || {};
    var count = Number(parsed.count || (parsed.fonts && parsed.fonts.length) || 0) || 0;
    var debugText = Array.isArray(parsed.debug) ? parsed.debug.join("\n") : "";
    var aeOnlyHasFileNames = String(parsed.api || "") === "os-win" && /font-folder/i.test(debugText) && (/system-drawing chars=0/i.test(debugText) || /registry chars=0/i.test(debugText));
    if (count > 0 && !aeOnlyHasFileNames && !parsed.limited) return parsed;
    var fallback = getCepNodeFonts(options || {});
    if (fallback && fallback.count > 0 && (count === 0 || aeOnlyHasFileNames || Number(fallback.count || 0) >= count)) {
      fallback.aeResult = parsed;
      fallback.fallback = count > 0 ? "AE font bridge returned file-name based or limited fonts; used CEP Node Windows registry enumeration." : "AE font bridge returned 0 fonts; used CEP Node Windows font enumeration.";
      return fallback;
    }
    parsed.fallbackAttempt = fallback;
    return parsed;
  }

  function normalizeLocalPath(inputPath) {
    var p = String(inputPath || "");
    if (!p) return p;
    p = p.replace(/^file:\/*/i, "");
    p = p.replace(/\//g, "\\");
    try { p = decodeURIComponent(p); } catch (_) {}
    return p;
  }

  function getExtensionRootPath() {
    try {
      if (typeof window !== "undefined" && window.__adobe_cep__) {
        return getCepSystemPath(window.__adobe_cep__, "extension");
      }
    } catch (_) {}
    return "";
  }

  function getCepSystemPath(cepLike, name) {
    if (!cepLike || typeof cepLike.getSystemPath !== "function") return "";
    var key = String(name || "");
    var result = "";
    try {
      if (typeof SystemPath !== "undefined" && SystemPath && SystemPath[key.toUpperCase()]) {
        result = normalizeLocalPath(cepLike.getSystemPath(SystemPath[key.toUpperCase()]));
      }
    } catch (_) {}
    if (!result || /^invalidParam$/i.test(result)) {
      try {
        result = normalizeLocalPath(cepLike.getSystemPath(key.toLowerCase()));
      } catch (_) {}
    }
    if (!result || /^invalidParam$/i.test(result)) return "";
    return result;
  }

  function getExtensionRootPathFromLocation() {
    try {
      var href = String((typeof window !== "undefined" && window.location && window.location.href) || "");
      if (!href) return "";
      href = href.replace(/[?#].*$/, "");
      href = normalizeLocalPath(href);
      if (!href) return "";
      return href.replace(/[\\\/][^\\\/]+$/, "");
    } catch (_) {}
    return "";
  }

  function getReferenceAtomRootPath() {
    if (!fs || !path) return "";
    var roots = [];
    var currentRoot = getExtensionRootPath() || getExtensionRootPathFromLocation();
    if (currentRoot) roots.push(path.dirname(currentRoot));
    try {
      if (processObj && typeof processObj.cwd === "function") roots.push(path.dirname(processObj.cwd()));
    } catch (_) {}
    for (var i = 0; i < roots.length; i++) {
      var candidate = path.join(roots[i], "Atom-v3.3.2-windows-x64");
      try {
        if (fs.existsSync(candidate)) return candidate;
      } catch (_) {}
    }
    return "";
  }

  function getDefaultAgentCwd() {
    var root = getExtensionRootPath();
    if (root) return root;
    try {
      if (processObj && typeof processObj.cwd === "function") return processObj.cwd();
    } catch (_) {}
    return "C:\\";
  }

  function safeStringify(value) {
    try {
      return JSON.stringify(value, null, 2);
    } catch (_) {
      try { return String(value); } catch (__){ return "[unserializable]"; }
    }
  }

  function RuntimeLogger() {
    this.available = !!(fs && path);
    this.dir = "";
    this.latestPath = "";
    this.sessionPath = "";

    if (!this.available) return;

    try {
      var root = getExtensionRootPath();
      if (!root) root = getDefaultAgentCwd();
      this.dir = path.join(root, ".runtime-logs");
      ensureDirSync(this.dir);
      this.latestPath = path.join(this.dir, "latest.log");
      this.sessionPath = path.join(this.dir, "run-" + Date.now() + ".log");
      fs.writeFileSync(this.latestPath, "", "utf8");
      fs.writeFileSync(this.sessionPath, "", "utf8");
      this.log("info", "Runtime logger initialized", {
        dir: this.dir,
        latestPath: this.latestPath,
        sessionPath: this.sessionPath
      });
    } catch (_) {
      this.available = false;
    }
  }

  RuntimeLogger.prototype.log = function (level, message, detail) {
    if (!this.available) return;
    var line = "[" + new Date().toISOString() + "] [" + String(level || "info").toUpperCase() + "] " + String(message || "");
    if (typeof detail !== "undefined") {
      line += "\n" + safeStringify(detail);
    }
    line += "\n\n";
    try {
      fs.appendFileSync(this.latestPath, line, "utf8");
      fs.appendFileSync(this.sessionPath, line, "utf8");
    } catch (_) {}
    try {
      window.dispatchEvent(new CustomEvent("taoatom:runtime-log", {
        detail: { level: String(level || "info"), message: String(message || ""), detail: detail || null, line: line }
      }));
    } catch (_) {}
  };

  RuntimeLogger.prototype.getLogPath = function () {
    return this.latestPath || "";
  };

  var runtimeLogger = new RuntimeLogger();
  var localAgentRouteHistory = [];
  var codexInstructionsFilePath = "";
  var codexInstructionsFileContent = "";
  var latestPreviewResult = null;
  var latestGeneratedImageResult = null;
  var stateFileMtimeMs = 0;
  var settingsFileMtimeMs = 0;
  var historyRegistryFileMtimeMs = 0;
  var healthCheckInFlight = null;
  var healthCheckStartedAt = 0;
  var healthCheckFinishedAt = 0;
  var LOCAL_DETECTION_CACHE_TTL_MS = 10 * 60 * 1000;
  var MODEL_HEALTH_CACHE_TTL_MS = 5 * 60 * 1000;
  var STATE_SYNC_INTERVAL_MS = 5000;
  var lastAgentSessionState = {
    agentId: "",
    modelId: "",
    threadId: "",
    workingDir: ""
  };
  var pendingReplaceRun = false;
  var composerIntent = {
    mode: "send",
    messageId: "",
    sourceRole: "",
    previewText: ""
  };
  var appState = {
    version: 3,
    currentSessionId: "",
    selectedSkillIds: [],
    customInstructions: "",
    sessions: [],
    skills: [],
    brainByProject: {},
    historyRegistry: {
      updatedAt: 0,
      currentSessionId: "",
      sessionCount: 0,
      items: []
    },
    settings: {
      preferredModel: "codex",
      preferredReasoning: "high",
      gateChecks: {
        codex: null,
        claude: null,
        opencode: null
      },
      lastDetection: null,
      imageGeneration: {
        provider: "openrouter",
        model: "google/gemini-2.5-flash-image",
        imageSize: "1K",
        appName: "TaoAtom"
      },
      runtime: {
        stallTimeoutMs: 90000,
        retryLimit: 2,
        historyCharBudget: 24000,
        maxReplayMessages: 14
      },
      runtimeProviders: {
        codex: { modelId: "gpt-5.4", baseUrl: "", apiKey: "" },
        claude: { modelId: "claude-sonnet-4-6", baseUrl: "", apiKey: "" },
        opencode: { modelId: "", baseUrl: "", apiKey: "" }
      },
      attachmentPolicy: {
        includePreviewFrames: true,
        includeGeneratedImages: true,
        includeSkillPackages: true,
        maxInlineImages: 3,
        maxInlineTextBytes: 16000
      },
      ui: {
        mainPanel: {
          layout: "core"
        },
        settingsWindow: {
          activeSection: "general"
        }
      }
    }
  };

  function makeId(prefix) {
    return String(prefix || "id") + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function getStateDir() {
    var root = getExtensionRootPath() || getDefaultAgentCwd();
    if (!path) return root;
    return path.join(root, ".state");
  }

  function getStateFilePath() {
    return path ? path.join(getStateDir(), "app-state.json") : "";
  }

  function getSettingsFilePath() {
    return path ? path.join(getStateDir(), "settings.json") : "";
  }

  function getHistoryRegistryFilePath() {
    return path ? path.join(getStateDir(), "history-registry.json") : "";
  }

  function getFileMtimeMs(filePath) {
    if (!fs || !filePath) return 0;
    try {
      if (!fs.existsSync(filePath)) return 0;
      var stat = fs.statSync(filePath);
      return stat && stat.mtimeMs ? Number(stat.mtimeMs) || 0 : 0;
    } catch (_) {
      return 0;
    }
  }

  function cloneJSON(value) {
    try { return JSON.parse(JSON.stringify(value)); } catch (_) { return value; }
  }

  function normalizeArray(value) {
    return Array.isArray(value) ? value : [];
  }

  function createEmptyRevisionGraph() {
    return {
      nodes: {},
      headId: ""
    };
  }

  function createRevisionNode(messages, meta) {
    return {
      id: makeId("rev"),
      parentId: String((meta && meta.parentId) || ""),
      sourceMessageId: String((meta && meta.sourceMessageId) || ""),
      command: String((meta && meta.command) || "send"),
      createdAt: Date.now(),
      messages: cloneJSON(normalizeArray(messages)),
      attachments: cloneJSON(normalizeArray(meta && meta.attachments))
    };
  }

  function createRevisionGraphFromMessages(messages, meta) {
    var node = createRevisionNode(messages, meta || { command: "seed" });
    var graph = createEmptyRevisionGraph();
    graph.nodes[node.id] = node;
    graph.headId = node.id;
    return graph;
  }

  function trimRevisionGraph(graph, keepCount) {
    var g = graph && typeof graph === "object" ? graph : createEmptyRevisionGraph();
    var maxKeep = Math.max(8, Number(keepCount || 72) || 72);
    var ids = Object.keys(g.nodes || {});
    if (ids.length <= maxKeep) return g;
    ids.sort(function (a, b) {
      var left = g.nodes[a] && g.nodes[a].createdAt ? Number(g.nodes[a].createdAt || 0) : 0;
      var right = g.nodes[b] && g.nodes[b].createdAt ? Number(g.nodes[b].createdAt || 0) : 0;
      return right - left;
    });
    var keep = {};
    for (var i = 0; i < ids.length && i < maxKeep; i++) {
      keep[ids[i]] = true;
    }
    if (g.headId) keep[String(g.headId || "")] = true;
    var trimmed = {};
    var keys = Object.keys(g.nodes || {});
    for (var ki = 0; ki < keys.length; ki++) {
      if (!keep[keys[ki]]) continue;
      trimmed[keys[ki]] = g.nodes[keys[ki]];
      if (trimmed[keys[ki]] && trimmed[keys[ki]].parentId && !keep[String(trimmed[keys[ki]].parentId || "")]) {
        trimmed[keys[ki]].parentId = "";
      }
    }
    g.nodes = trimmed;
    return g;
  }

  function getRevisionNode(graph, revisionId) {
    var g = graph && typeof graph === "object" ? graph : createEmptyRevisionGraph();
    var id = String(revisionId || g.headId || "");
    return id && g.nodes && g.nodes[id] ? g.nodes[id] : null;
  }

  function getRevisionMessages(graph, revisionId) {
    var node = getRevisionNode(graph, revisionId);
    return node && Array.isArray(node.messages) ? cloneJSON(node.messages) : [];
  }

  function getRevisionAttachments(graph, revisionId) {
    var node = getRevisionNode(graph, revisionId);
    return node && Array.isArray(node.attachments) ? cloneJSON(node.attachments) : [];
  }

  function appendRevisionSnapshot(session, command, sourceMessageId) {
    if (!session) return "";
    if (!session.revisionGraph || typeof session.revisionGraph !== "object") {
      session.revisionGraph = createRevisionGraphFromMessages(session.messages || [], { command: "seed" });
      session.activeRevisionId = session.revisionGraph.headId;
      return session.activeRevisionId;
    }
    var node = createRevisionNode(session.messages || [], {
      command: command || "send",
      sourceMessageId: sourceMessageId || "",
      parentId: session.activeRevisionId || session.revisionGraph.headId || "",
      attachments: session.attachments || []
    });
    session.revisionGraph.nodes[node.id] = node;
    session.revisionGraph.headId = node.id;
    session.revisionGraph = trimRevisionGraph(session.revisionGraph, 72);
    session.activeRevisionId = node.id;
    return node.id;
  }

  function normalizeFooterList(value) {
    var list = normalizeArray(value);
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var row = list[i] && typeof list[i] === "object" ? list[i] : {};
      if (!row.id) continue;
      out.push({
        id: String(row.id || ""),
        anchorMessageId: String(row.anchorMessageId || ""),
        renderAfterMessageId: String(row.renderAfterMessageId || row.anchorMessageId || ""),
        createdAtMs: Number(row.createdAtMs || Date.now()) || Date.now(),
        label: String(row.label || ""),
        placement: "footer"
      });
    }
    return out;
  }

  function normalizeCheckpointState(value) {
    var state = value && typeof value === "object" ? value : {};
    return {
      activeId: String(state.activeId || ""),
      anchorMessageId: String(state.anchorMessageId || ""),
      followLatest: state.followLatest !== false,
      footerList: normalizeFooterList(state.footerList)
    };
  }

  function normalizePendingRewind(value) {
    var state = value && typeof value === "object" ? value : null;
    if (!state) return null;
    if (!state.checkpointId) return null;
    return {
      checkpointId: String(state.checkpointId || ""),
      anchorMessageId: String(state.anchorMessageId || ""),
      parentSessionId: String(state.parentSessionId || "")
    };
  }

  function normalizeRuntimeState(value) {
    var state = value && typeof value === "object" ? value : {};
    return {
      status: String(state.status || "idle"),
      connectionStall: String(state.connectionStall || "none"),
      retryCount: Math.max(0, Number(state.retryCount || 0) || 0),
      lastError: String(state.lastError || ""),
      lastRunStartedAt: Number(state.lastRunStartedAt || 0) || 0,
      lastRunFinishedAt: Number(state.lastRunFinishedAt || 0) || 0,
      lastResumeSessionId: String(state.lastResumeSessionId || ""),
      lastReplayMessageCount: Math.max(0, Number(state.lastReplayMessageCount || 0) || 0),
      lastReplayOmittedCount: Math.max(0, Number(state.lastReplayOmittedCount || 0) || 0),
      lastReplayEstimatedTokens: Math.max(0, Number(state.lastReplayEstimatedTokens || 0) || 0),
      lastModel: String(state.lastModel || ""),
      lastModelId: String(state.lastModelId || "")
    };
  }

  function normalizeStoredAttachment(value) {
    var row = value && typeof value === "object" ? cloneJSON(value) : {};
    return {
      id: String(row.id || makeId("attref")),
      path: String(row.path || ""),
      label: String(row.label || ""),
      source: String(row.source || "manual_file"),
      addedAt: Number(row.addedAt || Date.now()) || Date.now()
    };
  }

  function getSessionAttachmentMap(session) {
    var map = {};
    var list = session && Array.isArray(session.attachments) ? session.attachments : [];
    for (var i = 0; i < list.length; i++) {
      if (!list[i] || !list[i].id) continue;
      map[String(list[i].id || "")] = list[i];
    }
    return map;
  }

  function getCurrentSessionAttachmentRefs() {
    var session = getCurrentSession();
    var refs = [];
    if (!session || !Array.isArray(session.attachments)) return refs;
    for (var i = 0; i < session.attachments.length; i++) {
      if (session.attachments[i] && session.attachments[i].id) refs.push(String(session.attachments[i].id || ""));
    }
    return refs;
  }

  function collectReferencedAttachmentIds(messages) {
    var out = {};
    var list = Array.isArray(messages) ? messages : [];
    for (var i = 0; i < list.length; i++) {
      var refs = list[i] && Array.isArray(list[i].attachmentRefs) ? list[i].attachmentRefs : [];
      for (var j = 0; j < refs.length; j++) {
        if (refs[j]) out[String(refs[j] || "")] = true;
      }
    }
    return Object.keys(out);
  }

  function filterAttachmentsByIds(attachments, ids) {
    var list = Array.isArray(attachments) ? attachments : [];
    var keep = {};
    var i;
    for (i = 0; i < (ids || []).length; i++) {
      keep[String(ids[i] || "")] = true;
    }
    if (!Object.keys(keep).length) return [];
    var out = [];
    for (i = 0; i < list.length; i++) {
      if (list[i] && keep[String(list[i].id || "")]) out.push(cloneJSON(list[i]));
    }
    return out;
  }

  function normalizeSessionMessage(value) {
    var msg = value && typeof value === "object" ? cloneJSON(value) : {};
    var role = String(msg.role || "user");
    return {
      id: String(msg.id || makeId("msg")),
      role: role,
      kind: String(msg.kind || (role === "tool" ? "tool_result" : "text")),
      text: String(msg.text || ""),
      createdAt: Number(msg.createdAt || Date.now()) || Date.now(),
      toolName: String(msg.toolName || ""),
      attachmentRefs: normalizeArray(msg.attachmentRefs).map(function (id) { return String(id || ""); }).filter(Boolean),
      meta: msg.meta && typeof msg.meta === "object" ? msg.meta : {}
    };
  }

  function normalizeSkillAttachment(value, index) {
    var row = value && typeof value === "object" ? cloneJSON(value) : {};
    return {
      id: String(row.id || ("attachment_" + String(index + 1))),
      description: String(row.description || ""),
      code: String(row.code || ""),
      filePath: String(row.filePath || "")
    };
  }

  function normalizeSkillRecord(value) {
    var skill = value && typeof value === "object" ? cloneJSON(value) : {};
    var attachments = normalizeArray(skill.attachments).map(normalizeSkillAttachment);
    return {
      id: String(skill.id || makeId("skill")),
      name: String(skill.name || ""),
      description: String(skill.description || ""),
      instructions: String(skill.instructions || ""),
      scope: String(skill.scope || "global") === "project" ? "project" : "global",
      projectPath: String(skill.projectPath || ""),
      createdAt: Number(skill.createdAt || Date.now()) || Date.now(),
      updatedAt: Number(skill.updatedAt || Date.now()) || Date.now(),
      attachments: attachments,
      packageDir: String(skill.packageDir || ""),
      skillFilePath: String(skill.skillFilePath || ""),
      metaFilePath: String(skill.metaFilePath || "")
    };
  }

  function normalizeSessionRecord(value) {
    var session = value && typeof value === "object" ? cloneJSON(value) : {};
    var messages = normalizeArray(session.messages).map(normalizeSessionMessage);
    var graph = session.revisionGraph && typeof session.revisionGraph === "object" ? cloneJSON(session.revisionGraph) : null;
    if (!graph || !graph.nodes || !Object.keys(graph.nodes).length) {
      graph = createRevisionGraphFromMessages(messages, { command: "seed" });
    }
    return {
      id: String(session.id || makeId("session")),
      title: String(session.title || "新会话").trim() || "新会话",
      createdAt: Number(session.createdAt || Date.now()) || Date.now(),
      updatedAt: Number(session.updatedAt || Date.now()) || Date.now(),
      branchOf: String(session.branchOf || ""),
      branchIndex: Math.max(0, Number(session.branchIndex || 0) || 0),
      branchLabel: String(session.branchLabel || ""),
      branchOrigin: String(session.branchOrigin || ""),
      runtimeThreadId: String(session.runtimeThreadId || ""),
      runtimeSessionId: String(session.runtimeSessionId || session.runtimeThreadId || ""),
      agentId: String(session.agentId || ""),
      modelId: String(session.modelId || ""),
      contextTokens: Math.max(0, Number(session.contextTokens || 0) || 0),
      contextLimit: Math.max(0, Number(session.contextLimit || 0) || 0),
      revisionGraph: graph,
      activeRevisionId: String(session.activeRevisionId || graph.headId || ""),
      branchMeta: session.branchMeta && typeof session.branchMeta === "object" ? session.branchMeta : {},
      branchSeedMessages: normalizeArray(session.branchSeedMessages).map(normalizeSessionMessage),
      attachments: normalizeArray(session.attachments).map(normalizeStoredAttachment),
      historySessions: normalizeArray(session.historySessions),
      checkpointState: normalizeCheckpointState(session.checkpointState),
      pendingRewind: normalizePendingRewind(session.pendingRewind),
      runtimeState: normalizeRuntimeState(session.runtimeState),
      agentTranscript: normalizeAgentTranscript(session.agentTranscript),
      messages: messages
    };
  }

  function normalizeAgentTranscript(value) {
    var source = value && typeof value === "object" ? cloneJSON(value) : {};
    var rawEvents = normalizeArray(source.events);
    var events = [];
    for (var i = Math.max(0, rawEvents.length - 300); i < rawEvents.length; i++) {
      var event = rawEvents[i] && typeof rawEvents[i] === "object" ? rawEvents[i] : {};
      events.push({
        ts: Number(event.ts || Date.now()) || Date.now(),
        type: String(event.type || "event"),
        detail: event.detail && typeof event.detail === "object" ? cloneJSON(event.detail) : { text: String(event.detail || "") }
      });
    }
    return {
      runId: String(source.runId || ""),
      startedAt: Number(source.startedAt || 0) || 0,
      finishedAt: Number(source.finishedAt || 0) || 0,
      status: String(source.status || "idle"),
      agentId: String(source.agentId || ""),
      modelId: String(source.modelId || ""),
      promptPreview: String(source.promptPreview || ""),
      mcpUrl: String(source.mcpUrl || ""),
      toolCallCount: Math.max(0, Number(source.toolCallCount || 0) || 0),
      firstToolName: String(source.firstToolName || ""),
      initializedFirst: source.initializedFirst === true,
      transcriptPath: String(source.transcriptPath || ""),
      promptEnvelopePath: String(source.promptEnvelopePath || ""),
      promptEnvelopeJsonPath: String(source.promptEnvelopeJsonPath || ""),
      evidence: source.evidence && typeof source.evidence === "object" ? cloneJSON(source.evidence) : null,
      events: events
    };
  }

  function normalizeState(raw) {
    var next = raw && typeof raw === "object" ? cloneJSON(raw) : {};
    if (!next || typeof next !== "object") next = {};
    if (!Array.isArray(next.sessions)) next.sessions = [];
    if (!Array.isArray(next.skills)) next.skills = [];
    if (!Array.isArray(next.selectedSkillIds)) next.selectedSkillIds = [];
    if (!next.brainByProject || typeof next.brainByProject !== "object") next.brainByProject = {};
    if (!next.historyRegistry || typeof next.historyRegistry !== "object") next.historyRegistry = { updatedAt: 0, currentSessionId: "", sessionCount: 0, items: [] };
    if (!Array.isArray(next.historyRegistry.items)) next.historyRegistry.items = [];
    next.historyRegistry.updatedAt = Number(next.historyRegistry.updatedAt || 0) || 0;
    next.historyRegistry.currentSessionId = String(next.historyRegistry.currentSessionId || "");
    next.historyRegistry.sessionCount = Number(next.historyRegistry.sessionCount || next.historyRegistry.items.length || 0) || 0;
    if (typeof next.customInstructions !== "string") next.customInstructions = "";
    if (typeof next.currentSessionId !== "string") next.currentSessionId = "";
    next.sessions = next.sessions.map(normalizeSessionRecord);
    next.skills = next.skills.map(normalizeSkillRecord);
    if (!next.settings || typeof next.settings !== "object") next.settings = {};
    if (typeof next.settings.preferredModel !== "string" || !next.settings.preferredModel.trim()) next.settings.preferredModel = "codex";
    if (["codex", "claude", "opencode"].indexOf(next.settings.preferredModel) < 0) next.settings.preferredModel = "codex";
    if (typeof next.settings.preferredReasoning !== "string") next.settings.preferredReasoning = "high";
    if (!next.settings.gateChecks || typeof next.settings.gateChecks !== "object") next.settings.gateChecks = { codex: null, claude: null, opencode: null };
    if (!Object.prototype.hasOwnProperty.call(next.settings.gateChecks, "opencode")) next.settings.gateChecks.opencode = null;
    if (!Object.prototype.hasOwnProperty.call(next.settings, "lastDetection")) next.settings.lastDetection = null;
    if (!next.settings.imageGeneration || typeof next.settings.imageGeneration !== "object") next.settings.imageGeneration = {};
    if (typeof next.settings.imageGeneration.provider !== "string") next.settings.imageGeneration.provider = "openrouter";
    if (typeof next.settings.imageGeneration.model !== "string" || !next.settings.imageGeneration.model.trim()) next.settings.imageGeneration.model = "google/gemini-2.5-flash-image";
    if (typeof next.settings.imageGeneration.imageSize !== "string" || !next.settings.imageGeneration.imageSize.trim()) next.settings.imageGeneration.imageSize = "1K";
    if (typeof next.settings.imageGeneration.appName !== "string" || !next.settings.imageGeneration.appName.trim()) next.settings.imageGeneration.appName = "TaoAtom";
    if (typeof next.settings.imageGeneration.apiKey !== "string") next.settings.imageGeneration.apiKey = "";
    if (!next.settings.runtime || typeof next.settings.runtime !== "object") next.settings.runtime = {};
    next.settings.runtime.stallTimeoutMs = Math.max(30000, Math.min(300000, Number(next.settings.runtime.stallTimeoutMs || 90000) || 90000));
    next.settings.runtime.retryLimit = Math.max(0, Math.min(4, Number(next.settings.runtime.retryLimit || 2) || 2));
    next.settings.runtime.historyCharBudget = Math.max(6000, Math.min(120000, Number(next.settings.runtime.historyCharBudget || 24000) || 24000));
    next.settings.runtime.maxReplayMessages = Math.max(4, Math.min(40, Number(next.settings.runtime.maxReplayMessages || 14) || 14));
    if (!next.settings.runtimeProviders || typeof next.settings.runtimeProviders !== "object") next.settings.runtimeProviders = {};
    var providerDefaults = {
      codex: { modelId: "gpt-5.4", baseUrl: "", apiKey: "" },
      claude: { modelId: "claude-sonnet-4-6", baseUrl: "", apiKey: "" },
      opencode: { modelId: "", baseUrl: "", apiKey: "" }
    };
    ["codex", "claude", "opencode"].forEach(function (provider) {
      if (!next.settings.runtimeProviders[provider] || typeof next.settings.runtimeProviders[provider] !== "object") next.settings.runtimeProviders[provider] = {};
      if (typeof next.settings.runtimeProviders[provider].modelId !== "string") next.settings.runtimeProviders[provider].modelId = providerDefaults[provider].modelId;
      if (!next.settings.runtimeProviders[provider].modelId && providerDefaults[provider].modelId) next.settings.runtimeProviders[provider].modelId = providerDefaults[provider].modelId;
      if (typeof next.settings.runtimeProviders[provider].baseUrl !== "string") next.settings.runtimeProviders[provider].baseUrl = "";
      if (typeof next.settings.runtimeProviders[provider].apiKey !== "string") next.settings.runtimeProviders[provider].apiKey = "";
    });
    if (!next.settings.attachmentPolicy || typeof next.settings.attachmentPolicy !== "object") next.settings.attachmentPolicy = {};
    if (next.settings.attachmentPolicy.includePreviewFrames !== false) next.settings.attachmentPolicy.includePreviewFrames = true;
    if (next.settings.attachmentPolicy.includeGeneratedImages !== false) next.settings.attachmentPolicy.includeGeneratedImages = true;
    if (next.settings.attachmentPolicy.includeSkillPackages !== false) next.settings.attachmentPolicy.includeSkillPackages = true;
    next.settings.attachmentPolicy.maxInlineImages = Math.max(1, Math.min(6, Number(next.settings.attachmentPolicy.maxInlineImages || 3) || 3));
    next.settings.attachmentPolicy.maxInlineTextBytes = Math.max(4000, Math.min(64000, Number(next.settings.attachmentPolicy.maxInlineTextBytes || 16000) || 16000));
    if (!next.settings.ui || typeof next.settings.ui !== "object") next.settings.ui = {};
    if (!next.settings.ui.mainPanel || typeof next.settings.ui.mainPanel !== "object") next.settings.ui.mainPanel = {};
    if (typeof next.settings.ui.mainPanel.layout !== "string" || !next.settings.ui.mainPanel.layout.trim()) next.settings.ui.mainPanel.layout = "core";
    if (!next.settings.ui.settingsWindow || typeof next.settings.ui.settingsWindow !== "object") next.settings.ui.settingsWindow = {};
    var legacyShellView = next.settings.shell && typeof next.settings.shell === "object"
      ? String(next.settings.shell.activeView || "")
      : "";
    if (typeof next.settings.ui.settingsWindow.activeSection !== "string" || !next.settings.ui.settingsWindow.activeSection.trim()) {
      if (legacyShellView === "library") next.settings.ui.settingsWindow.activeSection = "brain";
      else if (legacyShellView === "runtime" || legacyShellView === "inspect") next.settings.ui.settingsWindow.activeSection = "runtime";
      else next.settings.ui.settingsWindow.activeSection = "general";
    }
    if (["general", "brain", "skills", "runtime"].indexOf(next.settings.ui.settingsWindow.activeSection) < 0) {
      next.settings.ui.settingsWindow.activeSection = "general";
    }
    next.version = 3;
    return next;
  }

  function buildSettingsPayload() {
    return normalizeState({ settings: appState.settings }).settings;
  }

  function getRuntimeSettings() {
    var settings = appState.settings && appState.settings.runtime && typeof appState.settings.runtime === "object"
      ? appState.settings.runtime
      : {};
    return {
      stallTimeoutMs: Math.max(30000, Math.min(300000, Number(settings.stallTimeoutMs || 90000) || 90000)),
      retryLimit: Math.max(0, Math.min(4, Number(settings.retryLimit || 2) || 2)),
      historyCharBudget: Math.max(6000, Math.min(120000, Number(settings.historyCharBudget || 24000) || 24000)),
      maxReplayMessages: Math.max(4, Math.min(40, Number(settings.maxReplayMessages || 14) || 14))
    };
  }

  function buildHistoryRegistryPayload() {
    var sessions = Array.isArray(appState.sessions) ? appState.sessions : [];
    var items = [];
    for (var i = 0; i < sessions.length; i++) {
      var session = sessions[i] || {};
      items.push({
        id: String(session.id || ""),
        title: String(session.title || ""),
        updatedAt: Number(session.updatedAt || 0) || 0,
        createdAt: Number(session.createdAt || 0) || 0,
        branchOf: String(session.branchOf || ""),
        branchIndex: Number(session.branchIndex || 0) || 0,
        activeRevisionId: String(session.activeRevisionId || ""),
        messageCount: Array.isArray(session.messages) ? session.messages.length : 0,
        historyEntries: Array.isArray(session.historySessions) ? session.historySessions.length : 0,
        checkpointId: String(session.checkpointState && session.checkpointState.activeId || ""),
        modelId: String(session.modelId || ""),
        runtimeThreadId: String(session.runtimeThreadId || session.runtimeSessionId || ""),
        preview: summarizeSessionPreview(session.messages || [])
      });
    }
    items.sort(function (a, b) {
      return Number(b.updatedAt || 0) - Number(a.updatedAt || 0);
    });
    return {
      version: 1,
      updatedAt: Date.now(),
      currentSessionId: String(appState.currentSessionId || ""),
      sessionCount: items.length,
      items: items
    };
  }

  function applySettingsPayload(rawSettings) {
    var normalized = normalizeState({ settings: rawSettings || {} }).settings;
    appState.settings = normalized;
    return normalized;
  }

  function applyHistoryRegistryPayload(rawRegistry) {
    var registry = rawRegistry && typeof rawRegistry === "object" ? rawRegistry : {};
    var items = Array.isArray(registry.items) ? registry.items : [];
    var map = {};
    for (var i = 0; i < items.length; i++) {
      var row = items[i] || {};
      if (!row.id) continue;
      map[String(row.id)] = row;
    }
    for (var j = 0; j < (appState.sessions || []).length; j++) {
      var session = appState.sessions[j];
      var meta = map[String(session.id || "")];
      if (!meta) continue;
      if (!session.updatedAt && meta.updatedAt) session.updatedAt = Number(meta.updatedAt || 0) || session.updatedAt;
      if (!session.activeRevisionId && meta.activeRevisionId) session.activeRevisionId = String(meta.activeRevisionId || "");
      if (!session.modelId && meta.modelId) session.modelId = String(meta.modelId || "");
      if (!session.runtimeThreadId && meta.runtimeThreadId) session.runtimeThreadId = String(meta.runtimeThreadId || "");
    }
    appState.historyRegistry = {
      updatedAt: Number(registry.updatedAt || Date.now()) || Date.now(),
      currentSessionId: String(registry.currentSessionId || ""),
      sessionCount: Number(registry.sessionCount || items.length) || items.length,
      items: items
    };
    return appState.historyRegistry;
  }

  function loadAppState() {
    if (!fs) return appState;
    try {
      ensureDirSync(getStateDir());
      var statePath = getStateFilePath();
      var settingsPath = getSettingsFilePath();
      var historyPath = getHistoryRegistryFilePath();
      if (!statePath || !fs.existsSync(statePath)) {
        appState = normalizeState(appState);
        fs.writeFileSync(statePath, JSON.stringify(appState, null, 2), "utf8");
        stateFileMtimeMs = getFileMtimeMs(statePath);
        fs.writeFileSync(settingsPath, JSON.stringify(buildSettingsPayload(), null, 2), "utf8");
        settingsFileMtimeMs = getFileMtimeMs(settingsPath);
        fs.writeFileSync(historyPath, JSON.stringify(buildHistoryRegistryPayload(), null, 2), "utf8");
        historyRegistryFileMtimeMs = getFileMtimeMs(historyPath);
        return appState;
      }
      appState = normalizeState(JSON.parse(fs.readFileSync(statePath, "utf8")));
      stateFileMtimeMs = getFileMtimeMs(statePath);
      if (settingsPath && fs.existsSync(settingsPath)) {
        applySettingsPayload(JSON.parse(fs.readFileSync(settingsPath, "utf8")));
        settingsFileMtimeMs = getFileMtimeMs(settingsPath);
      } else {
        fs.writeFileSync(settingsPath, JSON.stringify(buildSettingsPayload(), null, 2), "utf8");
        settingsFileMtimeMs = getFileMtimeMs(settingsPath);
      }
      if (historyPath && fs.existsSync(historyPath)) {
        applyHistoryRegistryPayload(JSON.parse(fs.readFileSync(historyPath, "utf8")));
        historyRegistryFileMtimeMs = getFileMtimeMs(historyPath);
      } else {
        applyHistoryRegistryPayload(buildHistoryRegistryPayload());
        fs.writeFileSync(historyPath, JSON.stringify(appState.historyRegistry, null, 2), "utf8");
        historyRegistryFileMtimeMs = getFileMtimeMs(historyPath);
      }
    } catch (err) {
      runtimeLogger.log("error", "Failed to load app state", {
        error: err && err.stack ? err.stack : String(err)
      });
      appState = normalizeState(appState);
    }
    return appState;
  }

  function saveAppState() {
    if (!fs) return;
    try {
      ensureDirSync(getStateDir());
      var statePath = getStateFilePath();
      fs.writeFileSync(statePath, JSON.stringify(normalizeState(appState), null, 2), "utf8");
      stateFileMtimeMs = getFileMtimeMs(statePath);
      var settingsPath = getSettingsFilePath();
      var settingsPayload = buildSettingsPayload();
      fs.writeFileSync(settingsPath, JSON.stringify(settingsPayload, null, 2), "utf8");
      settingsFileMtimeMs = getFileMtimeMs(settingsPath);
      var historyPath = getHistoryRegistryFilePath();
      var historyPayload = buildHistoryRegistryPayload();
      applyHistoryRegistryPayload(historyPayload);
      fs.writeFileSync(historyPath, JSON.stringify(historyPayload, null, 2), "utf8");
      historyRegistryFileMtimeMs = getFileMtimeMs(historyPath);
    } catch (err) {
      runtimeLogger.log("error", "Failed to save app state", {
        error: err && err.stack ? err.stack : String(err)
      });
    }
  }

  function syncAppStateFromDiskIfChanged() {
    if (!fs) return false;
    var statePath = getStateFilePath();
    var settingsPath = getSettingsFilePath();
    var historyPath = getHistoryRegistryFilePath();
    var diskMtime = Math.max(
      getFileMtimeMs(statePath),
      getFileMtimeMs(settingsPath),
      getFileMtimeMs(historyPath)
    );
    if (!diskMtime || diskMtime <= Math.max(stateFileMtimeMs, settingsFileMtimeMs, historyRegistryFileMtimeMs)) return false;
    loadAppState();
    renderStateUI();
    if (appState.currentSessionId && getCurrentSession()) activateSession(appState.currentSessionId);
    runtimeLogger.log("info", "App state reloaded from disk", {
      statePath: statePath,
      settingsPath: settingsPath,
      historyPath: historyPath,
      mtimeMs: diskMtime
    });
    return true;
  }

  function getSessionById(sessionId) {
    var list = appState.sessions || [];
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].id || "") === String(sessionId || "")) return list[i];
    }
    return null;
  }

  function getCurrentSession() {
    return getSessionById(appState.currentSessionId) || null;
  }

  function findMessageIndex(messages, messageId, roleFilter) {
    var list = Array.isArray(messages) ? messages : [];
    var targetId = String(messageId || "");
    for (var i = 0; i < list.length; i++) {
      if (targetId && String(list[i].id || "") !== targetId) continue;
      if (roleFilter && String(list[i].role || "") !== String(roleFilter || "")) continue;
      return i;
    }
    return -1;
  }

  function cloneMessagesThroughMessage(messages, messageId) {
    var list = Array.isArray(messages) ? messages : [];
    if (!messageId) return cloneJSON(list);
    var idx = findMessageIndex(list, messageId);
    if (idx < 0) return cloneJSON(list);
    return cloneJSON(list.slice(0, idx + 1));
  }

  function summarizeSessionPreview(messages) {
    var list = Array.isArray(messages) ? messages : [];
    for (var i = list.length - 1; i >= 0; i--) {
      if (String(list[i].role || "") === "user" && String(list[i].text || "").trim()) {
        return summarizeTitle(list[i].text);
      }
    }
    return "Session";
  }

  function cloneCheckpointStateThroughMessage(checkpointState, messages, anchorMessageId) {
    var state = normalizeCheckpointState(checkpointState);
    if (!anchorMessageId) return state;
    var anchorIdx = findMessageIndex(messages, anchorMessageId);
    if (anchorIdx < 0) return state;
    var out = normalizeCheckpointState(state);
    var footers = [];
    var i;
    for (i = 0; i < state.footerList.length; i++) {
      var renderAfter = String(state.footerList[i].renderAfterMessageId || state.footerList[i].anchorMessageId || "");
      var footerIdx = renderAfter ? findMessageIndex(messages, renderAfter) : -1;
      if (footerIdx >= 0 && footerIdx <= anchorIdx) footers.push(cloneJSON(state.footerList[i]));
    }
    out.footerList = footers;
    out.anchorMessageId = String(anchorMessageId || "");
    out.activeId = footers.length ? String(footers[footers.length - 1].id || "") : "";
    return out;
  }

  function recordSessionHistoryEntry(session, reason, revisionId) {
    if (!session) return null;
    if (!Array.isArray(session.historySessions)) session.historySessions = [];
    var entry = {
      revisionId: String(revisionId || session.activeRevisionId || ""),
      reason: String(reason || "snapshot"),
      createdAt: Date.now(),
      title: String(session.title || ""),
      preview: summarizeSessionPreview(session.messages || []),
      messageCount: Array.isArray(session.messages) ? session.messages.length : 0,
      checkpointId: String(session.checkpointState && session.checkpointState.activeId || ""),
      connectionStall: String(session.runtimeState && session.runtimeState.connectionStall || "none"),
      runtimeStatus: String(session.runtimeState && session.runtimeState.status || "idle")
    };
    session.historySessions.unshift(entry);
    if (session.historySessions.length > 48) session.historySessions = session.historySessions.slice(0, 48);
    return entry;
  }

  function createBranchSessionFromMessage(sourceSession, sourceMessageId, meta) {
    if (!sourceSession) throw new Error("当前没有可用于分叉的源会话。");
    var seedMessages = cloneMessagesThroughMessage(sourceSession.messages || [], sourceMessageId);
    var sourceIdx = sourceMessageId ? findMessageIndex(sourceSession.messages || [], sourceMessageId) : -1;
    var titleBase = sourceIdx >= 0 ? summarizeSessionPreview(seedMessages) : String(sourceSession.title || "分支");
    var branched = createSessionRecord({
      title: titleBase || "分支",
      branchOf: sourceSession.id,
      branchIndex: Math.max(1, Number(sourceSession.branchIndex || 0) + 1),
      branchLabel: String(meta && meta.branchLabel || "分支"),
      branchOrigin: String(meta && meta.branchOrigin || "explicit"),
      branchMeta: {
        sourceMessageId: String(sourceMessageId || ""),
        parentSessionId: String(sourceSession.id || ""),
        reason: String(meta && meta.reason || "branch")
      }
    });
    branched.messages = seedMessages;
    branched.attachments = filterAttachmentsByIds(sourceSession.attachments || [], collectReferencedAttachmentIds(seedMessages));
    branched.revisionGraph = createRevisionGraphFromMessages(seedMessages, {
      command: String(meta && meta.command || "branch"),
      sourceMessageId: String(sourceMessageId || ""),
      attachments: branched.attachments
    });
    branched.activeRevisionId = branched.revisionGraph.headId;
    branched.checkpointState = cloneCheckpointStateThroughMessage(sourceSession.checkpointState, sourceSession.messages || [], sourceMessageId);
    branched.contextTokens = Number(sourceSession.contextTokens || 0) || 0;
    branched.contextLimit = Number(sourceSession.contextLimit || 0) || 0;
    branched.branchSeedMessages = cloneJSON(seedMessages);
    branched.runtimeState = normalizeRuntimeState({
      status: "branched",
      lastRunFinishedAt: Date.now(),
      lastModel: String(sourceSession.modelId || ""),
      lastModelId: String(sourceSession.modelId || "")
    });
    branched.updatedAt = Date.now();
    recordSessionHistoryEntry(branched, meta && meta.reason || "branch", branched.activeRevisionId);
    saveAppState();
    return branched;
  }

  function replaceMessageInSession(session, sourceMessageId, newText) {
    if (!session) throw new Error("当前没有活动会话。");
    var list = Array.isArray(session.messages) ? session.messages : [];
    var idx = findMessageIndex(list, sourceMessageId, "user");
    if (idx < 0) throw new Error("没有找到要替换的用户消息。");
    list[idx].text = String(newText || "");
    session.messages = cloneJSON(list.slice(0, idx + 1));
    session.attachments = filterAttachmentsByIds(session.attachments || [], collectReferencedAttachmentIds(session.messages));
    session.title = summarizeSessionPreview(session.messages);
    session.checkpointState = cloneCheckpointStateThroughMessage(session.checkpointState, list, sourceMessageId);
    session.runtimeThreadId = "";
    session.runtimeSessionId = "";
    session.pendingRewind = null;
    session.runtimeState = normalizeRuntimeState({
      status: "replaced",
      lastRunFinishedAt: Date.now(),
      lastError: "",
      connectionStall: "none"
    });
    session.updatedAt = Date.now();
    session.activeRevisionId = appendRevisionSnapshot(session, "replace", sourceMessageId);
    recordSessionHistoryEntry(session, "replace", session.activeRevisionId);
    saveAppState();
    return session;
  }

  function openHistorySession(sessionId, revisionId) {
    var session = getSessionById(sessionId);
    if (!session) throw new Error("未找到会话。");
    appState.currentSessionId = session.id;
    if (revisionId) session.activeRevisionId = String(revisionId || session.activeRevisionId || "");
    var activeMessages = getRevisionMessages(session.revisionGraph, session.activeRevisionId);
    if (activeMessages.length) session.messages = activeMessages;
    session.attachments = getRevisionAttachments(session.revisionGraph, session.activeRevisionId);
    session.checkpointState = cloneCheckpointStateThroughMessage(session.checkpointState, session.messages || [], getLastMessageIdForRole(session, "assistant") || getLastMessageIdForRole(session, "user") || "");
    session.runtimeState = normalizeRuntimeState({
      status: "history_opened",
      lastRunFinishedAt: Date.now(),
      lastModel: String(session.modelId || ""),
      lastModelId: String(session.modelId || "")
    });
    lastAgentSessionState = {
      agentId: String(session.agentId || ""),
      modelId: String(session.modelId || ""),
      threadId: String(session.runtimeThreadId || session.runtimeSessionId || ""),
      workingDir: ""
    };
    saveAppState();
    renderSessionList();
    var messages = session.messages || [];
    for (var i = messages.length - 1; i >= 0; i--) {
      if (String(messages[i].role || "") === "user") {
        if ($("taskInput")) $("taskInput").value = String(messages[i].text || "");
        break;
      }
    }
    composerIntent = {
      mode: "send",
      messageId: "",
      sourceRole: "",
      previewText: ""
    };
    renderComposerIntent();
    setOutput(session);
    return session;
  }

  function materializePendingRewindBranch(session) {
    if (!session || !session.pendingRewind || !session.pendingRewind.checkpointId) return session;
    var sourceMessageId = String(session.pendingRewind.anchorMessageId || getLastMessageIdForRole(session, "assistant") || getLastMessageIdForRole(session, "user") || "");
    var branched = createBranchSessionFromMessage(session, sourceMessageId, {
      branchLabel: "回退 " + String(session.pendingRewind.checkpointId || ""),
      branchOrigin: "explicit",
      reason: "pending_rewind",
      command: "rewind"
    });
    branched.pendingRewind = null;
    if (branched.checkpointState) {
      branched.checkpointState.activeId = String(session.pendingRewind.checkpointId || branched.checkpointState.activeId || "");
      branched.checkpointState.anchorMessageId = sourceMessageId;
    }
    branched.runtimeState = normalizeRuntimeState({
      status: "rewound",
      lastRunFinishedAt: Date.now(),
      lastError: "",
      connectionStall: "none"
    });
    saveAppState();
    return branched;
  }

  function branchFromMessage(messageId, newUserText) {
    var current = getCurrentSession();
    if (!current) throw new Error("当前没有可分叉的活动会话。");
    var branched = createBranchSessionFromMessage(current, messageId, {
      branchLabel: "分支",
      branchOrigin: "explicit",
      reason: "branch_from_message",
      command: "branch"
    });
    if (typeof newUserText === "string" && newUserText.trim()) {
      appendSessionMessage(branched, "user", newUserText, { command: "send" });
    }
    renderSessionList();
    return branched;
  }

  function replaceMessage(messageId, newText) {
    var current = getCurrentSession();
    if (!current) throw new Error("当前没有活动会话。");
    return replaceMessageInSession(current, messageId, newText);
  }

  function getCurrentProjectKey() {
    return currentProjectKeyFromPath(getCurrentProjectPath());
  }

  function createCheckpointFooterEntry(checkpointId, label, anchorMessageId, renderAfterMessageId) {
    return {
      id: String(checkpointId || ""),
      label: String(label || checkpointId || ""),
      anchorMessageId: String(anchorMessageId || ""),
      renderAfterMessageId: String(renderAfterMessageId || anchorMessageId || ""),
      createdAtMs: Date.now(),
      placement: "footer"
    };
  }

  function getLastMessageIdForRole(session, role) {
    var list = session && Array.isArray(session.messages) ? session.messages : [];
    for (var i = list.length - 1; i >= 0; i--) {
      if (String(list[i].role || "") === String(role || "")) return String(list[i].id || "");
    }
    return "";
  }

  function getMessageById(session, messageId) {
    var list = session && Array.isArray(session.messages) ? session.messages : [];
    var targetId = String(messageId || "");
    if (!targetId) return null;
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].id || "") === targetId) return list[i];
    }
    return null;
  }

  function summarizeInlineText(text, maxLen) {
    var raw = String(text || "").replace(/\s+/g, " ").trim();
    if (!raw) return "";
    var limit = Number(maxLen || 120);
    return raw.length > limit ? raw.slice(0, limit - 3) + "..." : raw;
  }

  function applyButtonIcon(button, iconName) {
    if (!button) return;
    var icons = {
      replace: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h11"/><path d="M3 12h7"/><path d="M3 17h11"/><path d="m16 6 5 5-5 5"/></svg>',
      branch: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4v12"/><path d="M6 8h7a5 5 0 0 1 5 5v7"/><circle cx="6" cy="4" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="20" r="2"/></svg>',
      prompt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7h8"/><path d="M8 12h8"/><path d="M8 17h5"/><path d="M5 4h14v16H5z"/></svg>',
      copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="10" height="10" rx="2"/><path d="M6 15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1"/></svg>',
      send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12 20 4l-4 16-4.5-6.5z"/><path d="M20 4 11.5 13"/></svg>',
      stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
      plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14"/><path d="M5 12h14"/></svg>',
      settings: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v4"/><path d="M12 17v4"/><path d="M3 12h4"/><path d="M17 12h4"/><path d="m5.6 5.6 2.8 2.8"/><path d="m15.6 15.6 2.8 2.8"/><path d="m18.4 5.6-2.8 2.8"/><path d="m8.4 15.6-2.8 2.8"/><circle cx="12" cy="12" r="3.2"/></svg>'
    };
    if (icons[iconName]) button.innerHTML = icons[iconName];
  }

  function ensureComposerActionButtons() {
    if (!document || !document.querySelector) return;
    var left = document.querySelector(".composer-left");
    if (left && !$("replaceLastUserBtn")) {
      var replaceBtn = document.createElement("button");
      replaceBtn.id = "replaceLastUserBtn";
      replaceBtn.type = "button";
      replaceBtn.className = "icon-btn";
      replaceBtn.setAttribute("aria-label", "replace");
      replaceBtn.title = "替换重跑";
      replaceBtn.textContent = "改";
      left.insertBefore(replaceBtn, left.firstChild || null);
    }
    if (left && !$("branchSessionBtn")) {
      var branchBtn = document.createElement("button");
      branchBtn.id = "branchSessionBtn";
      branchBtn.type = "button";
      branchBtn.className = "icon-btn";
      branchBtn.setAttribute("aria-label", "branch");
      branchBtn.title = "分支重跑";
      branchBtn.textContent = "叉";
      var anchor = $("buildPromptBtn");
      left.insertBefore(branchBtn, anchor || null);
    }
    if (left && !$("composerModeBadge")) {
      var badge = document.createElement("div");
      badge.id = "composerModeBadge";
      badge.className = "composer-mode";
      var strong = document.createElement("strong");
      strong.textContent = "续聊";
      badge.appendChild(strong);
      var copy = document.createElement("span");
      copy.id = "composerModeText";
      copy.textContent = "当前会继续在这个会话里。";
      badge.appendChild(copy);
      left.insertBefore(badge, left.firstChild || null);
    }
    var replaceActionBtn = $("replaceLastUserBtn");
    if (replaceActionBtn && replaceActionBtn.getAttribute("data-ui-bound") !== "1") {
      replaceActionBtn.setAttribute("data-ui-bound", "1");
      replaceActionBtn.addEventListener("click", buttonAction(function () {
        return prepareReplaceLastUserMessage();
      }));
    }
    var branchActionBtn = $("branchSessionBtn");
    if (branchActionBtn && branchActionBtn.getAttribute("data-ui-bound") !== "1") {
      branchActionBtn.setAttribute("data-ui-bound", "1");
      branchActionBtn.addEventListener("click", buttonAction(function () {
        return prepareBranchCurrentSession();
      }));
    }
  }

  function resetComposerIntent(options) {
    var keepText = !!(options && options.keepText);
    composerIntent = {
      mode: "send",
      messageId: "",
      sourceRole: "",
      previewText: ""
    };
    renderComposerIntent();
    if (!keepText && $("taskInput")) $("taskInput").value = "";
  }

  function setComposerIntent(mode, messageId, sourceRole, previewText) {
    composerIntent = {
      mode: String(mode || "send"),
      messageId: String(messageId || ""),
      sourceRole: String(sourceRole || ""),
      previewText: summarizeInlineText(previewText || "", 60)
    };
    renderComposerIntent();
  }

  function renderComposerIntent() {
    ensureComposerActionButtons();
    var badge = $("composerModeBadge");
    if (!badge) return;
    var strong = badge.querySelector ? badge.querySelector("strong") : null;
    var copy = $("composerModeText");
    var mode = String(composerIntent.mode || "send");
    badge.className = "composer-mode";
    if (mode === "replace") {
      if (strong) strong.textContent = "替换";
      if (copy) copy.textContent = composerIntent.previewText ? ("将改写这一轮后重跑: " + composerIntent.previewText) : "将改写选中的用户消息并重跑。";
      badge.classList.add("is-replace");
      return;
    }
    if (mode === "branch") {
      if (strong) strong.textContent = "分支";
      if (copy) copy.textContent = composerIntent.previewText ? ("将从这里另开分支: " + composerIntent.previewText) : "将保留当前结果，并从选中消息分支重跑。";
      badge.classList.add("is-branch");
      return;
    }
    if (strong) strong.textContent = "续聊";
    if (copy) copy.textContent = "当前会继续在这个会话里。";
  }

  function prepareReplaceFromMessage(messageId) {
    var session = getCurrentSession();
    var message = getMessageById(session, messageId);
    if (!message || String(message.role || "") !== "user") throw new Error("只能替换用户消息。");
    if ($("taskInput")) $("taskInput").value = String(message.text || "");
    if ($("taskInput") && $("taskInput").focus) $("taskInput").focus();
    setComposerIntent("replace", messageId, "user", message.text || "");
    setStatus("已载入要替换的用户消息，修改后点发送。", "warn");
    return "已进入替换模式";
  }

  function prepareBranchFromMessage(messageId) {
    var session = getCurrentSession();
    var message = getMessageById(session, messageId);
    if (!message) throw new Error("未找到要分支的消息。");
    if ($("taskInput") && $("taskInput").focus) $("taskInput").focus();
    setComposerIntent("branch", messageId, String(message.role || ""), message.text || getMessageSummaryLabel(message));
    setStatus("已进入分支模式，发送后会从这条消息另开会话。", "warn");
    return "已进入分支模式";
  }

  function getMessageOrdinal(session, messageId) {
    var list = session && Array.isArray(session.messages) ? session.messages : [];
    var targetId = String(messageId || "");
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].id || "") === targetId) return i + 1;
    }
    return 0;
  }

  function buildCheckpointFooterViewModel(session, footer) {
    var row = footer && typeof footer === "object" ? footer : {};
    var anchorId = String(row.anchorMessageId || "");
    var renderAfterId = String(row.renderAfterMessageId || anchorId || "");
    var anchorMessage = getMessageById(session, anchorId);
    var renderAfterMessage = getMessageById(session, renderAfterId);
    var messageForPreview = renderAfterMessage || anchorMessage;
    var role = String(messageForPreview && messageForPreview.role || anchorMessage && anchorMessage.role || "");
    return {
      id: String(row.id || ""),
      label: String(row.label || row.id || ""),
      anchorMessageId: anchorId,
      renderAfterMessageId: renderAfterId,
      anchorRole: role || "",
      anchorText: summarizeInlineText(messageForPreview && messageForPreview.text || "", 180),
      anchorOrdinal: getMessageOrdinal(session, renderAfterId || anchorId),
      createdAtMs: Number(row.createdAtMs || 0) || 0
    };
  }

  function createCheckpointBadge(text, tone) {
    var badge = document.createElement("span");
    badge.className = "checkpoint-badge" + (tone ? " " + tone : "");
    badge.textContent = String(text || "");
    return badge;
  }

  function renderCheckpointTimeline() {
    var summaryEl = $("checkpointSummary");
    var listEl = $("checkpointTimeline");
    if (!summaryEl || !listEl) return;
    listEl.innerHTML = "";
    var session = getCurrentSession();
    if (!session) {
    summaryEl.textContent = "当前没有活动会话。";
      return;
    }
    var checkpointState = normalizeCheckpointState(session.checkpointState);
    var pendingRewind = normalizePendingRewind(session.pendingRewind);
    var footers = normalizeFooterList(checkpointState.footerList);
    footers.sort(function (a, b) {
      var ai = getMessageOrdinal(session, a.renderAfterMessageId || a.anchorMessageId || "");
      var bi = getMessageOrdinal(session, b.renderAfterMessageId || b.anchorMessageId || "");
      if (ai !== bi) return ai - bi;
      return Number(a.createdAtMs || 0) - Number(b.createdAtMs || 0);
    });
    summaryEl.textContent = [
      "当前检查点：" + (checkpointState.activeId || "-"),
      "挂点数：" + String(footers.length),
      "跟随后续输出：" + (checkpointState.followLatest ? "是" : "否"),
      "待回退：" + (pendingRewind && pendingRewind.checkpointId ? pendingRewind.checkpointId : "-")
    ].join(" | ");
    if (!footers.length) {
      var empty = document.createElement("div");
      empty.className = "checkpoint-empty";
      empty.textContent = "这个会话暂时还没有挂上检查点。";
      listEl.appendChild(empty);
      return;
    }
    for (var i = 0; i < footers.length; i++) {
      var view = buildCheckpointFooterViewModel(session, footers[i]);
      var isActive = view.id === checkpointState.activeId;
      var isPending = !!(pendingRewind && pendingRewind.checkpointId && pendingRewind.checkpointId === view.id);
      var isAnchor = !!(checkpointState.anchorMessageId && checkpointState.anchorMessageId === view.anchorMessageId);

      var card = document.createElement("div");
      card.className = "checkpoint-item" + (isActive ? " active" : "") + (isPending ? " pending" : "");

      var top = document.createElement("div");
      top.className = "checkpoint-topline";

      var title = document.createElement("div");
      title.className = "checkpoint-title";
      title.textContent = view.label || view.id;

      var badges = document.createElement("div");
      badges.className = "checkpoint-badges";
      badges.appendChild(createCheckpointBadge("检查点 " + view.id, ""));
      if (isActive) badges.appendChild(createCheckpointBadge("当前", "active"));
      if (isPending) badges.appendChild(createCheckpointBadge("待回退", "pending"));
      if (isAnchor) badges.appendChild(createCheckpointBadge("锚点", "anchor"));

      top.appendChild(title);
      top.appendChild(badges);
      card.appendChild(top);

      var meta = document.createElement("div");
      meta.className = "checkpoint-meta";
      meta.appendChild(document.createTextNode("挂在消息后：" + (view.anchorOrdinal ? "#" + view.anchorOrdinal : "-") + (view.anchorRole ? " | " + String(view.anchorRole).toUpperCase() : "")));
      meta.appendChild(document.createTextNode("锚点 ID：" + (view.anchorMessageId || "-")));
      meta.appendChild(document.createTextNode("创建时间：" + (view.createdAtMs ? new Date(view.createdAtMs).toLocaleString() : "-")));
      card.appendChild(meta);

      var snippet = document.createElement("div");
      snippet.className = "checkpoint-snippet";
      snippet.textContent = view.anchorText || "还没有可显示的锚点消息摘要。";
      card.appendChild(snippet);

      var actions = document.createElement("div");
      actions.className = "checkpoint-actions";

      var inspectBtn = document.createElement("button");
      inspectBtn.type = "button";
      inspectBtn.setAttribute("data-footer-action", "inspect");
      inspectBtn.setAttribute("data-footer-id", view.id);
      inspectBtn.textContent = "查看锚点";
      actions.appendChild(inspectBtn);

      var rewindBtn = document.createElement("button");
      rewindBtn.type = "button";
      rewindBtn.setAttribute("data-footer-action", "queue-rewind");
      rewindBtn.setAttribute("data-footer-id", view.id);
      rewindBtn.textContent = isPending ? "已加入回退队列" : "加入回退队列";
      if (isPending) rewindBtn.disabled = true;
      actions.appendChild(rewindBtn);

      card.appendChild(actions);
      listEl.appendChild(card);
    }
  }

  function inspectCheckpointFooter(checkpointId) {
    var session = getCurrentSession();
    if (!session) throw new Error("当前没有活动会话。");
    var footers = normalizeFooterList(session.checkpointState && session.checkpointState.footerList);
    var i;
    for (i = 0; i < footers.length; i++) {
      if (String(footers[i].id || "") !== String(checkpointId || "")) continue;
      var view = buildCheckpointFooterViewModel(session, footers[i]);
      var text = [
        "检查点：" + String(view.id || ""),
        "标签：" + String(view.label || ""),
        "锚点消息：" + (view.anchorMessageId || "-"),
        "挂在第几条后：" + (view.anchorOrdinal ? String(view.anchorOrdinal) : "-"),
        "锚点角色：" + (view.anchorRole || "-"),
        "摘要：" + (view.anchorText || "-")
      ].join("\n");
      setOutput(text);
      return text;
    }
    throw new Error("未找到检查点挂点：" + String(checkpointId || ""));
  }

  function buildMessageFooterCards(session, messageId) {
    var out = [];
    var checkpointState = normalizeCheckpointState(session && session.checkpointState);
    var pendingRewind = normalizePendingRewind(session && session.pendingRewind);
    var footers = normalizeFooterList(checkpointState.footerList);
    for (var i = 0; i < footers.length; i++) {
      var footer = footers[i];
      var anchorId = String(footer.renderAfterMessageId || footer.anchorMessageId || "");
      if (anchorId !== String(messageId || "")) continue;
      var card = {
        type: "kv",
        title: "检查点挂点",
        entries: [
          { label: "检查点", value: String(footer.id || "") },
          { label: "标签", value: String(footer.label || "") },
          { label: "锚点", value: String(footer.anchorMessageId || "") },
          { label: "显示在后", value: String(footer.renderAfterMessageId || "") },
          { label: "当前启用", value: checkpointState.activeId === footer.id ? "是" : "否" },
          { label: "待回退", value: pendingRewind && pendingRewind.checkpointId === footer.id ? "是" : "否" }
        ]
      };
      out.push(card);
    }
    return out;
  }

  function createMessageBadge(text, tone) {
    var badge = document.createElement("span");
    badge.className = "message-badge" + (tone ? " " + tone : "");
    badge.textContent = String(text || "");
    return badge;
  }

  function getMessageSummaryLabel(msg) {
    var row = msg && typeof msg === "object" ? msg : {};
    var role = String(row.role || "user");
    var phase = row.meta && row.meta.phase ? String(row.meta.phase || "") : "";
    var toolName = String(row.toolName || "");
    var summaryText = row.meta && row.meta.summaryText ? String(row.meta.summaryText || "").trim() : "";
    if (summaryText && role !== "user") return summaryText;
    if (role === "assistant") return "点击查看回复";
    if (role === "tool") {
      if (phase === "notice") return summaryText || "鐐瑰嚮鏌ョ湅璇︽儏";
      if (phase === "call") return toolName ? ("调用 " + toolName) : "调用工具";
      if (phase === "error") return toolName ? (toolName + " 出错") : "工具出错";
      if (toolName) return toolName + " 已完成";
      return "点击查看工具详情";
    }
    return "点击展开";
  }

  function renderConversationTimeline() {
    var box = $("conversationTimeline");
    if (!box) return;
    box.innerHTML = "";
    var session = getCurrentSession();
    if (!session) {
      var empty = document.createElement("div");
      empty.className = "conversation-empty";
      empty.textContent = "当前还没有激活会话。";
      box.appendChild(empty);
      return;
    }
    var messages = getRevisionMessages(session.revisionGraph, session.activeRevisionId);
    var attachmentMap = getSessionAttachmentMap(session);
    if (!messages.length) {
      var emptyList = document.createElement("div");
      emptyList.className = "conversation-empty";
      emptyList.textContent = "这个会话里还没有消息。";
      box.appendChild(emptyList);
      return;
    }
    var latestUserMessageId = "";
    for (var lu = messages.length - 1; lu >= 0; lu--) {
      if (String(messages[lu] && messages[lu].role || "") === "user") {
        latestUserMessageId = String(messages[lu].id || "");
        break;
      }
    }
    for (var i = 0; i < messages.length; i++) {
      var msg = messages[i];
      var isCollapsible = String(msg.role || "user") !== "user" || !!(msg.toolName || (msg.meta && msg.meta.phase));
      var card = document.createElement(isCollapsible ? "details" : "div");
      card.className = "message-card role-" + String(msg.role || "user") + (isCollapsible ? " is-collapsible" : "");
      if (String(msg.role || "") === "user" && String(msg.id || "") === latestUserMessageId) card.className += " is-latest-user";

      var head = document.createElement(isCollapsible ? "summary" : "div");
      head.className = "message-head";
      head.appendChild(createMessageBadge(String(msg.role || "user"), "role"));
      if (msg.kind && msg.kind !== "text") head.appendChild(createMessageBadge(String(msg.kind || ""), "kind"));
      if (msg.toolName) head.appendChild(createMessageBadge(String(msg.toolName || ""), "tool"));
      if (msg.meta && msg.meta.phase) head.appendChild(createMessageBadge(String(msg.meta.phase || ""), "phase"));
      var preview = document.createElement("span");
      preview.className = "message-preview";
      preview.textContent = getMessageSummaryLabel(msg);
      if (isCollapsible) head.appendChild(preview);
      var meta = document.createElement("div");
      meta.className = "message-meta";
      meta.textContent = new Date(Number(msg.createdAt || Date.now())).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      head.appendChild(meta);
      card.appendChild(head);

      var bodyWrap = document.createElement("div");
      bodyWrap.className = "message-body";

      if (String(msg.text || "").trim()) {
        var text = document.createElement("pre");
        text.className = "message-text";
        text.textContent = String(msg.text || "");
        bodyWrap.appendChild(text);
      }

      if (Array.isArray(msg.attachmentRefs) && msg.attachmentRefs.length) {
        var attachmentRows = [];
        for (var ai = 0; ai < msg.attachmentRefs.length; ai++) {
          var attachment = attachmentMap[String(msg.attachmentRefs[ai] || "")];
          if (!attachment) continue;
          attachmentRows.push({
            label: attachment.label || attachment.path || attachment.id || "",
            path: attachment.path || "",
            kind: attachment.kind || attachment.source || "attachment",
            mimeType: attachment.mimeType || "",
            source: attachment.source || "manual_file",
            sizeBytes: attachment.sizeBytes || 0
          });
        }
        var attachmentBlock = buildAttachmentOutputBlock(attachmentRows);
        if (attachmentBlock) {
          var attachmentWrap = document.createElement("div");
          attachmentWrap.className = "message-blocks";
          attachmentWrap.appendChild(renderOutputBlock(attachmentBlock));
          bodyWrap.appendChild(attachmentWrap);
        }
      }

      var blocks = msg.meta && Array.isArray(msg.meta.renderBlocks) ? msg.meta.renderBlocks : [];
      if (blocks.length) {
        var blockWrap = document.createElement("div");
        blockWrap.className = "message-blocks";
        for (var bi = 0; bi < blocks.length; bi++) {
          blockWrap.appendChild(renderOutputBlock(blocks[bi]));
        }
        bodyWrap.appendChild(blockWrap);
      }

      var footerBlocks = buildMessageFooterCards(session, msg.id);
      if (footerBlocks.length) {
        var footerWrap = document.createElement("div");
        footerWrap.className = "message-footers";
        for (var fi = 0; fi < footerBlocks.length; fi++) {
          footerWrap.appendChild(renderOutputBlock(footerBlocks[fi]));
        }
        bodyWrap.appendChild(footerWrap);
      }

      var messageActions = document.createElement("div");
      messageActions.className = "message-actions";
      if (String(msg.role || "") === "user") {
        var replaceBtn = document.createElement("button");
        replaceBtn.type = "button";
        replaceBtn.className = "ghost message-action-btn";
        replaceBtn.setAttribute("data-message-action", "replace-compose");
        replaceBtn.setAttribute("data-message-id", String(msg.id || ""));
        replaceBtn.textContent = "改写这轮";
        replaceBtn.setAttribute("title", "改写这一轮");
        replaceBtn.setAttribute("aria-label", "改写这一轮");
        applyButtonIcon(replaceBtn, "replace");
        messageActions.appendChild(replaceBtn);
      }
      if (String(msg.role || "") !== "tool") {
        var branchBtn = document.createElement("button");
        branchBtn.type = "button";
        branchBtn.className = "ghost message-action-btn";
        branchBtn.setAttribute("data-message-action", "branch-compose");
        branchBtn.setAttribute("data-message-id", String(msg.id || ""));
        branchBtn.textContent = "从这里分支";
        branchBtn.setAttribute("title", "从这里分支");
        branchBtn.setAttribute("aria-label", "从这里分支");
        applyButtonIcon(branchBtn, "branch");
        messageActions.appendChild(branchBtn);
      }
      if (messageActions.childNodes.length) bodyWrap.appendChild(messageActions);

      card.appendChild(bodyWrap);

      box.appendChild(card);
    }
  }

  function renderCheckpointManifest(result) {
    var listEl = $("checkpointManifestList");
    var summaryEl = $("checkpointManifestSummary");
    if (!listEl && !summaryEl) return;
    var manifest = result && result.manifest ? result.manifest : {};
    var list = Array.isArray(manifest.checkpoints) ? manifest.checkpoints : [];
    if (summaryEl) {
      summaryEl.textContent = [
        "AE manifest 总数：" + String(manifest.total || list.length || 0),
        "当前显示：" + String(list.length),
        "偏移：" + String(manifest.offset || 0)
      ].join(" | ");
    }
    if (!listEl) return;
    listEl.innerHTML = "";
    if (!list.length) {
      var empty = document.createElement("div");
      empty.className = "checkpoint-empty";
      empty.textContent = "AE manifest 暂时没有检查点。";
      listEl.appendChild(empty);
      return;
    }
    for (var i = 0; i < list.length; i++) {
      var row = list[i] || {};
      var item = document.createElement("div");
      item.className = "checkpoint-item";
      var top = document.createElement("div");
      top.className = "checkpoint-topline";
      var title = document.createElement("div");
      title.className = "checkpoint-title";
      title.textContent = String(row.label || row.notes || row.id || "checkpoint");
      var badges = document.createElement("div");
      badges.className = "checkpoint-badges";
      badges.appendChild(createCheckpointBadge(String(row.id || "-"), ""));
      top.appendChild(title);
      top.appendChild(badges);
      var meta = document.createElement("div");
      meta.className = "checkpoint-meta";
      meta.appendChild(document.createTextNode("创建时间：" + (row.createdAtMs ? new Date(Number(row.createdAtMs)).toLocaleString() : "-")));
      meta.appendChild(document.createTextNode("文件：" + String(row.fileName || row.path || "-")));
      item.appendChild(top);
      item.appendChild(meta);
      listEl.appendChild(item);
    }
  }

  function queueCheckpointRewind(checkpointId) {
    var session = getCurrentSession();
    if (!session) throw new Error("当前没有活动会话。");
    var footers = normalizeFooterList(session.checkpointState && session.checkpointState.footerList);
    var anchorId = "";
    for (var i = 0; i < footers.length; i++) {
      if (String(footers[i].id || "") === String(checkpointId || "")) {
        anchorId = String(footers[i].anchorMessageId || footers[i].renderAfterMessageId || "");
        break;
      }
    }
    session.pendingRewind = normalizePendingRewind({
      checkpointId: checkpointId,
      anchorMessageId: anchorId,
      parentSessionId: session.id
    });
    saveAppState();
    renderCheckpointTimeline();
    renderSessionList();
    setStatus("已把检查点加入回退队列", "warn");
    return "已把检查点加入回退队列：" + String(checkpointId || "");
  }

  function registerCheckpointAnchor(session, checkpointResult, sourceMessageId) {
    if (!session || !checkpointResult || !checkpointResult.id) return null;
    if (!session.checkpointState || typeof session.checkpointState !== "object") {
      session.checkpointState = normalizeCheckpointState(null);
    }
    var checkpointId = String(checkpointResult.id || "");
    var anchorMessageId = String(sourceMessageId || getLastMessageIdForRole(session, "assistant") || getLastMessageIdForRole(session, "user") || "");
    var footer = createCheckpointFooterEntry(checkpointId, checkpointResult.label || checkpointResult.notes || checkpointId, anchorMessageId, anchorMessageId);
    var footerList = normalizeFooterList(session.checkpointState.footerList);
    footerList.push(footer);
    session.checkpointState.activeId = checkpointId;
    session.checkpointState.anchorMessageId = anchorMessageId;
    session.checkpointState.followLatest = true;
    session.checkpointState.footerList = footerList;
    return footer;
  }

  function createSessionRecord(meta) {
    var record = {
      id: makeId("session"),
      title: String((meta && meta.title) || "新会话").trim() || "新会话",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      branchOf: String((meta && meta.branchOf) || ""),
      branchIndex: Math.max(0, Number((meta && meta.branchIndex) || 0) || 0),
      branchLabel: String((meta && meta.branchLabel) || ""),
      branchOrigin: String((meta && meta.branchOrigin) || ""),
      runtimeThreadId: "",
      runtimeSessionId: "",
      agentId: "",
      modelId: "",
      contextTokens: 0,
      contextLimit: 0,
      historySessions: [],
      checkpointState: normalizeCheckpointState(null),
      pendingRewind: null,
      branchMeta: meta && meta.branchMeta && typeof meta.branchMeta === "object" ? cloneJSON(meta.branchMeta) : {},
      branchSeedMessages: [],
      attachments: [],
      runtimeState: normalizeRuntimeState({ status: "idle", connectionStall: "none" }),
      agentTranscript: normalizeAgentTranscript(null),
      messages: []
    };
    record.revisionGraph = createRevisionGraphFromMessages(record.messages, { command: "seed" });
    record.activeRevisionId = record.revisionGraph.headId;
    appState.sessions.unshift(record);
    appState.currentSessionId = record.id;
    saveAppState();
    return record;
  }

  function ensureCurrentSession(titleHint) {
    var session = getCurrentSession();
    if (session) return session;
    return createSessionRecord({ title: titleHint || "新会话" });
  }

  function summarizeTitle(text) {
    var raw = String(text || "").replace(/\s+/g, " ").trim();
    return raw ? (raw.length > 36 ? raw.slice(0, 33) + "..." : raw) : "新会话";
  }

  function appendSessionMessage(session, role, text, meta) {
    if (!session) return null;
    var normalizedMeta = meta && typeof meta === "object" ? cloneJSON(meta) : {};
    var msg = normalizeSessionMessage({
      id: makeId("msg"),
      role: String(role || "user"),
      kind: String(normalizedMeta.kind || (role === "tool" ? "tool_result" : "text")),
      text: String(text || ""),
      createdAt: Date.now(),
      toolName: String(normalizedMeta.toolName || ""),
      attachmentRefs: normalizedMeta.attachmentRefs !== undefined ? normalizedMeta.attachmentRefs : ((String(role || "") === "user" || String(role || "") === "system") ? getCurrentSessionAttachmentRefs() : []),
      meta: normalizedMeta
    });
    if (!Array.isArray(session.messages)) session.messages = [];
    session.messages.push(msg);
    session.updatedAt = Date.now();
    if (session.runtimeState && String(role || "") !== "tool") {
      session.runtimeState.lastRunFinishedAt = Date.now();
    }
    if (!session.title || session.title === "新会话") session.title = summarizeTitle(session.messages[0] && session.messages[0].text);
    session.activeRevisionId = appendRevisionSnapshot(session, String(normalizedMeta.command || "send"), msg.id);
    recordSessionHistoryEntry(session, String(normalizedMeta.command || "send"), session.activeRevisionId);
    saveAppState();
    return msg;
  }

  function summarizeToolPayload(value, maxLen) {
    var text = "";
    try {
      text = typeof value === "string" ? value : JSON.stringify(value, null, 2);
    } catch (_) {
      text = String(value);
    }
    text = String(text || "").trim();
    if (!text) return "";
    var limit = Number(maxLen || 800);
    return text.length > limit ? text.slice(0, limit) + "\n...[truncated]" : text;
  }

  function buildToolTraceRenderPayload(name, phase, payload) {
    var phaseText = String(phase || "result");
    var toolName = String(name || "tool");
    var compactPayload = summarizeToolPayload(payload, phaseText === "error" ? 1000 : 360);
    if (phaseText === "call") {
      return {
        summaryText: "正在调用工具：" + toolName,
        blocks: [
          {
            type: "kv",
            title: "工具调用",
            entries: [
              { label: "工具", value: toolName },
              { label: "阶段", value: phaseText }
            ]
          },
          {
            type: "code",
            title: "参数",
            text: compactPayload || "-"
          }
        ]
      };
    }
    if (phaseText === "error") {
      return {
        summaryText: "工具报错：" + toolName,
        blocks: [
          {
            type: "kv",
            title: "工具错误",
            entries: [
              { label: "工具", value: toolName },
              { label: "阶段", value: phaseText }
            ]
          },
          {
            type: "code",
            title: "错误内容",
            text: compactPayload || "-"
          }
        ]
      };
    }
    if (payload && typeof payload === "object") {
      var model = normalizeOutputModel(payload, "replace");
      if (Array.isArray(model.blocks) && model.blocks.length) {
        return {
          summaryText: String(model.summaryText || ("工具结果：" + toolName)),
          blocks: model.blocks
        };
      }
    }
    return {
      summaryText: "工具结果：" + toolName,
      blocks: [
        {
          type: "code",
          title: "结果",
          text: compactPayload || "-"
        }
      ]
    };
  }

  function appendToolTrace(name, phase, payload) {
    var session = getCurrentSession();
    if (!session) return null;
    appendAgentTranscriptEvent(session, phase === "call" ? "tool_call" : (phase === "error" ? "tool_error" : "tool_result"), {
      name: String(name || ""),
      phase: String(phase || "result"),
      payload: payload && typeof payload === "object" ? cloneJSON(payload) : String(payload || "")
    });
    var title = "[" + String(phase || "result").toUpperCase() + "] " + String(name || "tool");
    var body = summarizeToolPayload(payload, phase === "error" ? 900 : 320);
    var renderPayload = buildToolTraceRenderPayload(name, phase, payload);
    var traceMessage = appendSessionMessage(session, "tool", body ? (title + "\n" + body) : title, {
      toolName: String(name || ""),
      phase: String(phase || "result"),
      kind: phase === "call" ? "tool_use" : "tool_result",
      command: "tool",
      summaryText: String(renderPayload.summaryText || ""),
      renderBlocks: Array.isArray(renderPayload.blocks) ? cloneJSON(renderPayload.blocks) : [],
      rawResult: payload && typeof payload === "object" && payload.rawResult !== undefined ? cloneJSON(payload.rawResult) : null
    });
    var rawPayload = payload && typeof payload === "object" && payload.rawResult !== undefined ? payload.rawResult : payload;
    if (String(name || "") === "run_extendscript" && String(phase || "") === "result" && rawPayload && typeof rawPayload === "object") {
      registerCheckpointAnchor(session, rawPayload.checkpoint || rawPayload.preCheckpoint ? (rawPayload.checkpoint || { id: rawPayload.preCheckpoint }) : null, traceMessage ? traceMessage.id : "");
    }
    if (String(name || "") === "revert_checkpoint" && String(phase || "") === "result" && rawPayload && typeof rawPayload === "object") {
      if (session.checkpointState && rawPayload.revertedTo) {
        session.checkpointState.activeId = String(rawPayload.revertedTo || "");
      }
      session.pendingRewind = normalizePendingRewind({
        checkpointId: rawPayload.revertedTo || rawPayload.checkpointId || "",
        anchorMessageId: traceMessage ? traceMessage.id : "",
        parentSessionId: session.id
      });
      saveAppState();
    }
    if (session.runtimeState) {
      session.runtimeState.lastRunFinishedAt = Date.now();
    }
    renderSessionList();
    return traceMessage;
  }

  function startAgentTranscript(session, meta) {
    if (!session) return null;
    var runId = makeId("run");
    session.agentTranscript = normalizeAgentTranscript({
      runId: runId,
      startedAt: Date.now(),
      status: "running",
      agentId: String(meta && meta.agentId || ""),
      modelId: String(meta && meta.modelId || ""),
      promptPreview: String(meta && meta.promptPreview || "").slice(0, 1200),
      mcpUrl: String(meta && meta.mcpUrl || ""),
      events: []
    });
    appendAgentTranscriptEvent(session, "run_started", {
      runId: runId,
      agentId: session.agentTranscript.agentId,
      modelId: session.agentTranscript.modelId,
      mcpUrl: session.agentTranscript.mcpUrl
    });
    return session.agentTranscript;
  }

  function appendAgentTranscriptEvent(session, type, detail) {
    if (!session) return null;
    session.agentTranscript = normalizeAgentTranscript(session.agentTranscript);
    var event = {
      ts: Date.now(),
      type: String(type || "event"),
      detail: detail && typeof detail === "object" ? cloneJSON(detail) : { text: String(detail || "") }
    };
    session.agentTranscript.events.push(event);
    if (session.agentTranscript.events.length > 300) {
      session.agentTranscript.events = session.agentTranscript.events.slice(-300);
    }
    if (event.type === "tool_call") {
      session.agentTranscript.toolCallCount += 1;
      if (!session.agentTranscript.firstToolName) {
        session.agentTranscript.firstToolName = String(event.detail && event.detail.name || "");
        session.agentTranscript.initializedFirst = session.agentTranscript.firstToolName === "initialize_session";
      }
    }
    return event;
  }

  function finishAgentTranscript(session, status, detail) {
    if (!session) return null;
    session.agentTranscript = normalizeAgentTranscript(session.agentTranscript);
    session.agentTranscript.status = String(status || "completed");
    session.agentTranscript.finishedAt = Date.now();
    appendAgentTranscriptEvent(session, "run_" + session.agentTranscript.status, detail || {});
    return session.agentTranscript;
  }

  function exportAgentTranscript(session, result) {
    if (!session) return "";
    session.agentTranscript = normalizeAgentTranscript(session.agentTranscript);
    var unifiedCounts = {};
    for (var i = 0; i < session.agentTranscript.events.length; i++) {
      var eventType = String(session.agentTranscript.events[i] && session.agentTranscript.events[i].type || "");
      if (eventType.indexOf("runtime_") === 0) unifiedCounts[eventType] = (unifiedCounts[eventType] || 0) + 1;
    }
    var payload = {
      generatedAt: new Date().toISOString(),
      version: TAOATOM_VERSION,
      sessionId: String(session.id || ""),
      title: String(session.title || ""),
      runtimeThreadId: String(session.runtimeThreadId || ""),
      runtimeSessionId: String(session.runtimeSessionId || ""),
      unifiedRuntimeEventCounts: unifiedCounts,
      transcript: cloneJSON(session.agentTranscript),
      result: {
        threadId: String(result && result.threadId || ""),
        usage: result && result.usage ? cloneJSON(result.usage) : null,
        rawTextPreview: String(result && result.rawText || "").slice(0, 4000)
      }
    };
    var exported = writeToolExport("agent_run_transcript", "json", JSON.stringify(payload, null, 2));
    session.agentTranscript.transcriptPath = String(exported || "");
    saveAppState();
    return exported;
  }

  function buildAgentTranscriptSummary(session) {
    var transcript = normalizeAgentTranscript(session && session.agentTranscript);
    var unifiedCounts = {};
    for (var i = 0; i < transcript.events.length; i++) {
      var type = String(transcript.events[i] && transcript.events[i].type || "");
      if (type.indexOf("runtime_") === 0) unifiedCounts[type] = (unifiedCounts[type] || 0) + 1;
    }
    return {
      summaryText: "Agent transcript ready",
      blocks: [{
        type: "kv",
        title: "Agent 运行证据",
        entries: [
          { label: "运行 ID", value: transcript.runId || "-" },
          { label: "Evidence", value: String(transcript.evidence && transcript.evidence.status || transcript.status || "-") },
          { label: "Runtime", value: transcript.agentId || "-" },
          { label: "Model", value: transcript.modelId || "-" },
          { label: "MCP", value: transcript.mcpUrl || "-" },
          { label: "Prompt envelope", value: transcript.promptEnvelopePath || "-" },
          { label: "工具调用数", value: String(transcript.toolCallCount || 0) },
          { label: "首个工具", value: transcript.firstToolName || "-" },
          { label: "initialize_session 优先", value: transcript.initializedFirst ? "PASS" : "CHECK" },
          { label: "统一工具开始", value: String(unifiedCounts.runtime_tool_call_started || 0) },
          { label: "统一工具完成", value: String(unifiedCounts.runtime_tool_call_completed || 0) },
          { label: "统一最终消息", value: String(unifiedCounts.runtime_message || 0) },
          { label: "统一错误", value: String(unifiedCounts.runtime_error || 0) },
          { label: "Transcript", value: transcript.transcriptPath || "-" }
        ]
      }]
    };
  }

  function getCustomPanelStoreDir() {
    if (!fs || !path) return "";
    var root = getExtensionRootPath() || getDefaultAgentCwd();
    return path.join(root, ".custom-panels");
  }

  function normalizeCustomPanelSlot(slot) {
    var value = Math.floor(Number(slot || 1) || 1);
    if (value < 1) value = 1;
    if (value > 10) value = 10;
    return value;
  }

  function getCustomPanelSchemaPath(slot) {
    var dir = getCustomPanelStoreDir();
    if (!dir || !path) return "";
    return path.join(dir, "slot-" + String(normalizeCustomPanelSlot(slot)) + ".json");
  }

  function saveCustomPanelSchema(options) {
    if (!fs || !path) throw new Error("Filesystem unavailable for custom panel schema.");
    var slot = normalizeCustomPanelSlot(options && options.slot);
    var schema = {
      version: 1,
      slot: slot,
      title: String(options && options.title || ("Custom Panel Slot " + String(slot))),
      body: String(options && options.body || options && options.description || ""),
      actions: Array.isArray(options && options.actions) ? options.actions.map(function (action, index) {
        return {
          id: String(action && action.id || ("action-" + String(index + 1))),
          label: String(action && action.label || action && action.id || ("Action " + String(index + 1))),
          command: String(action && action.command || ""),
          args: action && action.args && typeof action.args === "object" ? cloneJSON(action.args) : {}
        };
      }) : [],
      updatedAt: new Date().toISOString()
    };
    var dir = getCustomPanelStoreDir();
    ensureDirSync(dir);
    var filePath = getCustomPanelSchemaPath(slot);
    fs.writeFileSync(filePath, JSON.stringify(schema, null, 2), "utf8");
    return {
      ok: true,
      slot: slot,
      path: filePath,
      schema: schema
    };
  }

  function dispatchCustomPanelSchemaChanged(slot) {
    try {
      if (typeof CSInterface === "undefined") return false;
      var cs = new CSInterface();
      var event = new CSEvent("com.taoatom.customPanel.schemaChanged", "APPLICATION");
      event.data = JSON.stringify({ slot: normalizeCustomPanelSlot(slot), source: "main-panel" });
      cs.dispatchEvent(event);
      return true;
    } catch (_) {
      return false;
    }
  }

  function listCustomPanelSchemas() {
    var rows = [];
    if (!fs || !path) return rows;
    for (var slot = 1; slot <= 10; slot++) {
      var filePath = getCustomPanelSchemaPath(slot);
      var exists = false;
      var schema = null;
      try {
        exists = !!(filePath && fs.existsSync(filePath));
        if (exists) schema = JSON.parse(fs.readFileSync(filePath, "utf8"));
      } catch (_) {}
      rows.push({
        slot: slot,
        exists: exists,
        title: schema && schema.title ? String(schema.title || "") : "",
        actionCount: schema && Array.isArray(schema.actions) ? schema.actions.length : 0,
        path: filePath
      });
    }
    return rows;
  }

  function buildAeEditRecipe(kind) {
    var recipe = String(kind || "").toLowerCase().trim();
    var sections = {
      text: [
        "Text hierarchy recipe",
        "- Inspect selected_layer_text or active_comp_text first.",
        "- Use explicit layer ids whenever possible.",
        "- In ExtendScript, read TextDocument through layer.property('Source Text').value.",
        "- Modify fontSize, fillColor, justification, tracking, and source text only for target text layers.",
        "- After run_extendscript, call selected_layer_text or active_comp_text and preview_frames."
      ],
      color: [
        "Color edit recipe",
        "- Inspect selected_layer_effects, selected_layer_summary, or property tree first.",
        "- For text fill, update TextDocument.fillColor.",
        "- For shape fills, locate ADBE Vector Graphic - Fill / ADBE Vector Fill Color.",
        "- For solids or effects, target exact layer ids and property paths.",
        "- Verify with preview_frames."
      ],
      shape: [
        "Shape creation recipe",
        "- Create shapes with comp.layers.addShape().",
        "- Add vector group, path/rect/ellipse, fill/stroke, and transform values.",
        "- Name generated layers clearly with TaoAtom prefix or user-facing purpose.",
        "- Avoid deleting existing layers unless explicit ids are supplied.",
        "- Verify with list_layers and preview_frames."
      ],
      effect: [
        "Effect recipe",
        "- Inspect existing effects with selected_layer_effects or active_comp_effects.",
        "- Add effects with layer.property('ADBE Effect Parade').addProperty(matchName).",
        "- Prefer AE match names and set only known properties.",
        "- Log each added effect with $.writeln.",
        "- Verify with selected_layer_effects and preview_frames."
      ],
      transform: [
        "Transform recipe",
        "- Inspect selected_layer_bounds, selected_layer_timing, and selected_layer_switches first.",
        "- Use Position, Scale, Rotation, Opacity through ADBE Transform Group.",
        "- Keep changes relative unless the user asks for exact coordinates.",
        "- For multiple layers, compute layout from comp width/height and layer bounds.",
        "- Verify with selected_layer_bounds and preview_frames."
      ],
      keyframes: [
        "Keyframe recipe",
        "- Inspect existing keyframes with selected_layer_keyframes or get_keyframes first.",
        "- Use setValueAtTime only on explicit target properties.",
        "- Preserve existing animation unless the user asks to replace it.",
        "- Log time/value pairs with $.writeln.",
        "- Verify with selected_layer_keyframes and preview_frames."
      ],
      selected: [
        "Selected-layer scope recipe",
        "- Start with list_selected_layers and selected_layer_summary.",
        "- Never broaden scope from selected layers to all layers unless the user asks.",
        "- Pass explicit layer ids into generated JSX and guard against missing ids.",
        "- For destructive operations, run_extendscript requires confirmDestructive=true plus explicit ids.",
        "- Verify selected-layer outputs after the edit."
      ]
    };
    if (!recipe || !sections[recipe]) {
      return [
        "Available AE edit recipes",
        "",
        "- text",
        "- color",
        "- shape",
        "- effect",
        "- transform",
        "- keyframes",
        "- selected"
      ].join("\n");
    }
    return sections[recipe].join("\n");
  }

  function buildConversationReplay(messages, attachments) {
    var list = Array.isArray(messages) ? messages : [];
    if (!list.length) return "";
    var attachmentMap = {};
    var attachmentList = Array.isArray(attachments) ? attachments : [];
    for (var ai = 0; ai < attachmentList.length; ai++) {
      if (!attachmentList[ai] || !attachmentList[ai].id) continue;
      attachmentMap[String(attachmentList[ai].id || "")] = attachmentList[ai];
    }
    var lines = ["<conversation_history>"];
    for (var i = 0; i < list.length; i++) {
      var role = String((list[i] && list[i].role) || "user").toUpperCase();
      if (role !== "USER" && role !== "ASSISTANT" && role !== "SYSTEM") continue;
      var text = summarizeMessageForReplay(list[i], 1200).trim();
      if (!text) continue;
      lines.push(role + ": " + text);
      var refs = list[i] && Array.isArray(list[i].attachmentRefs) ? list[i].attachmentRefs : [];
      if (refs.length) {
        lines.push("<message_attachments>");
        for (var ri = 0; ri < refs.length; ri++) {
          var ref = attachmentMap[String(refs[ri] || "")];
          if (!ref) continue;
          lines.push("- " + String(ref.label || ref.path || "") + " :: " + String(ref.path || ""));
        }
        lines.push("</message_attachments>");
      }
    }
    lines.push("</conversation_history>");
    return lines.join("\n");
  }

  function getSkillById(skillId) {
    var list = getVisibleSkills();
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].id || "") === String(skillId || "")) return list[i];
    }
    return null;
  }

  function defaultTaoAtomSkills() {
    return [
      {
        id: "builtin-project-organizer",
        name: "项目整理",
        description: "整理 AE 项目结构、命名、素材引用和合成层级，优先提出安全计划再执行。",
        instructions: "先调用 initialize_session。读取 overview、folders、footage、missing、comps、layers。只在用户明确同意时执行整理修改。修改前创建 checkpoint，修改后输出差异并 preview。"
      },
      {
        id: "builtin-text-layout",
        name: "字幕/文本排版",
        description: "处理文字图层层级、字号、位置、对齐、颜色和可读性。",
        instructions: "先读取 active_comp_text、selected_layer_text 或 list_text_layers。优先处理用户选中的文本图层。修改文字、颜色、位置或动画时必须 run_extendscript，完成后 preview_frames。"
      },
      {
        id: "builtin-layer-naming",
        name: "图层命名规范",
        description: "检查并改进图层、合成、素材命名的一致性。",
        instructions: "先使用 naming diagnostics 和 list_layers。对重命名建议先列出映射表，只有用户确认后才执行。执行前 checkpoint，执行后输出 diff。"
      },
      {
        id: "builtin-comp-diagnostics",
        name: "合成诊断",
        description: "分析当前合成的图层、表达式、关键帧、蒙版、父子级、音频和时间范围。",
        instructions: "先 initialize_session，再按需调用 active_comp_*、selected_layer_*、get_expressions、get_keyframes。输出面向普通用户的诊断摘要和可操作建议。"
      },
      {
        id: "builtin-render-preflight",
        name: "渲染前检查",
        description: "在渲染前检查缺失素材、表达式错误、渲染队列、时间范围、分辨率和隐藏风险。",
        instructions: "读取 missing footage、expression errors、render queue、comp settings、work areas、duration、out-of-range layers。不要修改项目，除非用户明确要求修复某项。"
      }
    ];
  }

  function ensureDefaultTaoAtomSkills() {
    if (!Array.isArray(appState.skills)) appState.skills = [];
    var existing = {};
    for (var i = 0; i < appState.skills.length; i++) {
      existing[String(appState.skills[i] && appState.skills[i].id || "")] = true;
    }
    var seeded = false;
    var defaults = defaultTaoAtomSkills();
    for (var j = 0; j < defaults.length; j++) {
      if (existing[defaults[j].id]) continue;
      appState.skills.push(normalizeSkillRecord({
        id: defaults[j].id,
        name: defaults[j].name,
        description: defaults[j].description,
        instructions: defaults[j].instructions,
        scope: "global",
        attachments: []
      }));
      seeded = true;
    }
    return seeded;
  }

  function getVisibleSkills(projectPath) {
    var list = appState.skills || [];
    var projectKey = currentProjectKeyFromPath(projectPath || getCurrentProjectKey());
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var skill = normalizeSkillRecord(list[i]);
      if (skill.scope === "project" && skill.projectPath && skill.projectPath !== projectKey) continue;
      out.push(skill);
    }
    return out;
  }

  function getSelectedSkills() {
    var out = [];
    var selected = Array.isArray(appState.selectedSkillIds) ? appState.selectedSkillIds : [];
    for (var i = 0; i < selected.length; i++) {
      var skill = getSkillById(selected[i]);
      if (skill) out.push(skill);
    }
    return out;
  }

  function buildAvailableSkillsBlock() {
    var selected = getSelectedSkills();
    var skills = selected.length ? selected : getVisibleSkills();
    var lines = ["<available_skills>"];
    if (!skills.length) {
      lines.push("当前还没有可用的已保存技能。");
    } else {
      for (var i = 0; i < skills.length; i++) {
        var scopeTag = skills[i].scope === "project" ? " [project]" : " [global]";
        lines.push("- [" + skills[i].id + "] " + String(skills[i].name || "") + scopeTag + " :: " + String(skills[i].description || ""));
      }
    }
    lines.push("</available_skills>");
    return lines.join("\n");
  }

  function buildSelectedSkillDetailsBlock() {
    var skills = getSelectedSkills();
    if (!skills.length) return "";
    var lines = ["<selected_skills>"];
    for (var i = 0; i < skills.length; i++) {
      lines.push('<skill id="' + String(skills[i].id || "") + '" name="' + String(skills[i].name || "").replace(/"/g, "'") + '" scope="' + String(skills[i].scope || "global") + '">');
      if (skills[i].description) lines.push(String(skills[i].description));
      if (skills[i].instructions) lines.push(String(skills[i].instructions));
      if (Array.isArray(skills[i].attachments) && skills[i].attachments.length) {
        lines.push("<skill_attachments>");
        for (var ai = 0; ai < skills[i].attachments.length; ai++) {
          var attachment = skills[i].attachments[ai];
          lines.push("- " + String(attachment.description || ("Attachment " + String(ai + 1))));
          if (attachment.filePath) lines.push("  path: " + String(attachment.filePath));
        }
        lines.push("</skill_attachments>");
      }
      lines.push("</skill>");
    }
    lines.push("</selected_skills>");
    return lines.join("\n");
  }

  function setSelectedSkillIds(ids) {
    appState.selectedSkillIds = Array.isArray(ids) ? ids.map(function (id) { return String(id || ""); }).filter(Boolean) : [];
    saveAppState();
  }

  function currentProjectKeyFromPath(projectPath) {
    var p = String(projectPath || "UNSAVED_PROJECT").trim();
    return p || "UNSAVED_PROJECT";
  }

  function getProjectBrainText(projectPath) {
    var key = currentProjectKeyFromPath(projectPath);
    var entry = appState.brainByProject && appState.brainByProject[key];
    return entry && typeof entry.notes === "string" ? entry.notes : "";
  }

  function setProjectBrainText(projectPath, notes) {
    var key = currentProjectKeyFromPath(projectPath);
    if (!appState.brainByProject || typeof appState.brainByProject !== "object") appState.brainByProject = {};
    appState.brainByProject[key] = {
      projectPath: key,
      notes: String(notes || ""),
      updatedAt: Date.now()
    };
    saveAppState();
  }

  function buildProjectKnowledgeBlock(projectPath) {
    var notes = String(getProjectBrainText(projectPath) || "").trim();
    if (!notes) return "";
    return [
      "<project_knowledge>",
      notes,
      "</project_knowledge>"
    ].join("\n");
  }

  function buildCustomInstructionsBlock() {
    var text = String(appState.customInstructions || "").trim();
    if (!text) return "";
    return [
      "<custom_instructions>",
      text,
      "</custom_instructions>"
    ].join("\n");
  }

  function saveSkillFromEditor() {
    var name = $("skillNameInput") ? String($("skillNameInput").value || "").trim() : "";
    var description = $("skillDescInput") ? String($("skillDescInput").value || "").trim() : "";
    var instructions = $("skillInstructionsInput") ? String($("skillInstructionsInput").value || "").trim() : "";
    var editingId = $("skillEditorId") ? String($("skillEditorId").value || "").trim() : "";
    var scope = $("skillScopeSelect") ? String($("skillScopeSelect").value || "global").trim() : "global";
    if (!name) throw new Error("请填写技能名称。");
    if (!description) throw new Error("请填写技能说明。");
    if (!instructions) throw new Error("请填写技能指令。");
    var existing = editingId ? getSkillById(editingId) : null;
    var saved = upsertSkillRecord({
      id: existing ? existing.id : "",
      name: name,
      description: description,
      instructions: instructions,
      scope: scope === "project" ? "project" : "global",
      attachments: existing && Array.isArray(existing.attachments) ? existing.attachments : []
    }, { existing: existing });
    setSelectedSkillIds([saved.id]);
  }

  function slugifySkillName(name) {
    return String(name || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || makeId("skill");
  }

  function getProjectSkillDir(projectPath, skillId) {
    if (!path) return "";
    var projectKey = currentProjectKeyFromPath(projectPath);
    if (projectKey === "UNSAVED_PROJECT") return "";
    var projectDir = path.dirname(projectKey);
    return path.join(projectDir, ".taoatom-skills", String(skillId || ""));
  }

  function getGlobalSkillDir(skillId) {
    if (!path) return "";
    var root = getExtensionRootPath() || getDefaultAgentCwd();
    return path.join(root, ".skills", String(skillId || ""));
  }

  function buildSkillMarkdown(skill) {
    var lines = [];
    lines.push("# " + String(skill.name || skill.id || "Skill"));
    lines.push("");
    lines.push("## Summary");
    lines.push("");
    lines.push("- ID: `" + String(skill.id || "") + "`");
    lines.push("- Scope: `" + String(skill.scope || "global") + "`");
    if (skill.projectPath) lines.push("- Project: `" + String(skill.projectPath || "") + "`");
    lines.push("");
    lines.push(String(skill.description || ""));
    lines.push("");
    lines.push("## Instructions");
    lines.push("");
    lines.push(String(skill.instructions || ""));
    if (Array.isArray(skill.attachments) && skill.attachments.length) {
      lines.push("");
      lines.push("## Attachments");
      lines.push("");
      for (var i = 0; i < skill.attachments.length; i++) {
        var attachment = skill.attachments[i] || {};
        var attachmentName = attachment.filePath && path ? path.basename(attachment.filePath) : ("attachment-" + String(i + 1) + ".jsx");
        lines.push("- `" + attachmentName + "` :: " + String(attachment.description || ("附件 " + String(i + 1))));
      }
    }
    return lines.join("\n");
  }

  function persistSkillPackage(skill) {
    if (!fs || !path || !skill) return skill;
    var targetDir = String(skill.scope || "global") === "project"
      ? getProjectSkillDir(skill.projectPath || getCurrentProjectKey(), skill.id)
      : getGlobalSkillDir(skill.id);
    if (!targetDir) return skill;
    ensureDirSync(targetDir);
    var attachments = Array.isArray(skill.attachments) ? skill.attachments : [];
    for (var i = 0; i < attachments.length; i++) {
      var attachment = attachments[i];
      if (!attachment || !String(attachment.code || "").trim()) continue;
      var suffix = /\.jsx$/i.test(String(attachment.filePath || "")) ? path.basename(String(attachment.filePath || "")) : ("attachment-" + String(i + 1) + ".jsx");
      var filePath = path.join(targetDir, suffix);
      try {
        fs.writeFileSync(filePath, String(attachment.code || ""), "utf8");
        attachment.filePath = filePath;
      } catch (_) {}
    }
    var skillFilePath = path.join(targetDir, "SKILL.md");
    var metaFilePath = path.join(targetDir, "skill.json");
    try {
      fs.writeFileSync(skillFilePath, buildSkillMarkdown(skill), "utf8");
      skill.skillFilePath = skillFilePath;
    } catch (_) {}
    try {
      fs.writeFileSync(metaFilePath, JSON.stringify({
        id: skill.id,
        name: skill.name,
        description: skill.description,
        scope: skill.scope,
        projectPath: skill.projectPath,
        updatedAt: skill.updatedAt,
        attachments: attachments.map(function (row) {
          return {
            description: row.description,
            filePath: row.filePath
          };
        })
      }, null, 2), "utf8");
      skill.metaFilePath = metaFilePath;
    } catch (_) {}
    skill.packageDir = targetDir;
    return skill;
  }

  function upsertSkillRecord(input, options) {
    var now = Date.now();
    var existing = options && options.existing ? options.existing : null;
    var scope = String((input && input.scope) || (existing && existing.scope) || "global");
    var normalized = normalizeSkillRecord({
      id: existing ? existing.id : (input && input.id ? input.id : slugifySkillName(input && input.name)),
      name: input && input.name !== undefined ? input.name : (existing ? existing.name : ""),
      description: input && input.description !== undefined ? input.description : (existing ? existing.description : ""),
      instructions: input && input.instructions !== undefined ? input.instructions : (existing ? existing.instructions : ""),
      scope: scope === "project" ? "project" : "global",
      projectPath: scope === "project" ? getCurrentProjectKey() : "",
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
      attachments: input && input.attachments !== undefined ? input.attachments : (existing ? existing.attachments : []),
      packageDir: existing ? existing.packageDir : "",
      skillFilePath: existing ? existing.skillFilePath : "",
      metaFilePath: existing ? existing.metaFilePath : ""
    });
    persistSkillPackage(normalized);
    if (existing) {
      for (var i = 0; i < appState.skills.length; i++) {
        if (String(appState.skills[i].id || "") === String(existing.id || "")) {
          appState.skills[i] = normalized;
          break;
        }
      }
    } else {
      appState.skills.unshift(normalized);
    }
    saveAppState();
    renderSkillList();
    return normalized;
  }

  function findSkillByQuery(query) {
    var q = String(query || "").toLowerCase().trim();
    if (!q) return null;
    var skills = getVisibleSkills();
    for (var i = 0; i < skills.length; i++) {
      var hay = [skills[i].id, skills[i].name, skills[i].description, skills[i].instructions].join("\n").toLowerCase();
      if (hay.indexOf(q) >= 0) return skills[i];
    }
    return null;
  }

  function buildSkillBlockText(skill) {
    if (!skill) return "";
    var lines = [
      '<skill id="' + String(skill.id || "") + '" name="' + String(skill.name || "").replace(/"/g, "'") + '" scope="' + String(skill.scope || "global") + '"' + (skill.skillFilePath ? (' path="' + String(skill.skillFilePath || "").replace(/"/g, "'") + '"') : "") + '>',
      String(skill.description || ""),
      String(skill.instructions || "")
    ];
    if (skill.packageDir) lines.push("package: " + String(skill.packageDir || ""));
    if (skill.metaFilePath) lines.push("meta: " + String(skill.metaFilePath || ""));
    if (Array.isArray(skill.attachments) && skill.attachments.length) {
      lines.push("<skill_attachments>");
      for (var i = 0; i < skill.attachments.length; i++) {
        lines.push("- " + String(skill.attachments[i].description || ("Attachment " + String(i + 1))));
        if (skill.attachments[i].filePath) lines.push("  path: " + String(skill.attachments[i].filePath));
      }
      lines.push("</skill_attachments>");
    }
    lines.push("</skill>");
    return lines.join("\n");
  }

  function readPromptTemplate(model) {
    var map = {
      codex: "./prompts/codex-system.md",
      claude: "./prompts/claude-system.md",
      opencode: "./prompts/opencode-system.md"
    };
    var relativePath = map[model] || map.codex;
    runtimeLogger.log("info", "Reading prompt template", { model: model, relativePath: relativePath });
    if (fs && path && typeof window !== "undefined" && window.__adobe_cep__) {
      try {
        var extensionRoot = getExtensionRootPath();
        var absolutePath = path.join(extensionRoot, relativePath.replace(/^\.\//, "").replace(/\//g, path.sep));
        runtimeLogger.log("info", "Resolved prompt path", { extensionRoot: extensionRoot, absolutePath: absolutePath });
        return Promise.resolve(fs.readFileSync(absolutePath, "utf8"));
      } catch (err) {
        runtimeLogger.log("error", "Failed to read prompt template", {
          model: model,
          error: err && err.stack ? err.stack : String(err)
        });
        return Promise.reject(err);
      }
    }
    return fetch(relativePath).then(function (res) {
      runtimeLogger.log("info", "Fetched prompt template via fetch fallback", { relativePath: relativePath });
      return res.text();
    });
  }

  function readEffectivePromptTemplate(model) {
    return readPromptTemplate(model).then(function (basePrompt) {
      var parts = [String(basePrompt || "").trim()];
      var custom = buildCustomInstructionsBlock();
      if (custom) parts.push(custom);
      return parts.filter(Boolean).join("\n\n");
    });
  }

  function buildPromptPackage(systemPrompt, task, attachments) {
    var parts = [systemPrompt.trim()];
    var availableSkills = buildAvailableSkillsBlock();
    if (availableSkills) parts.push(availableSkills);
    var skillBlock = buildSelectedSkillDetailsBlock();
    if (skillBlock) parts.push(skillBlock);
    var brainText = $("brainProjectPath") ? $("brainProjectPath").textContent : "";
    var brainBlock = buildProjectKnowledgeBlock(brainText);
    if (brainBlock) parts.push(brainBlock);
    var session = getCurrentSession();
    if (session) {
      parts.push([
        "<session_context>",
        "session_id=" + String(session.id || ""),
        "active_revision_id=" + String(session.activeRevisionId || ""),
        "active_checkpoint=" + String(session.checkpointState && session.checkpointState.activeId || ""),
        "</session_context>"
      ].join("\n"));
    }
    var attachmentList = Array.isArray(attachments) ? attachments : collectAgentAttachments();
    var attachmentBlock = buildAttachmentContextBlock(attachmentList);
    if (attachmentBlock) parts.push(attachmentBlock);
    var inlineAttachmentText = buildInlineAttachmentTextBlocks(
      attachmentList,
      appState.settings && appState.settings.attachmentPolicy ? appState.settings.attachmentPolicy.maxInlineTextBytes : 16000
    );
    if (inlineAttachmentText) parts.push(inlineAttachmentText);
    parts.push("<user_request>");
    parts.push(String(task || "").trim());
    parts.push("</user_request>");
    return parts.join("\n\n");
  }

  function buildConversationOperationBlock(intent, session) {
    var currentIntent = intent && typeof intent === "object" ? intent : {};
    var mode = String(currentIntent.mode || "send");
    var messageId = String(currentIntent.messageId || "");
    var sourceMessage = messageId ? getMessageById(session, messageId) : null;
    var lines = ["<conversation_operation>"];
    if (mode === "replace") {
      lines.push("mode=replace_user_turn");
      lines.push("target_message_id=" + messageId);
      lines.push("instruction=Treat this request as a rewrite of the selected user turn. Later turns were discarded and must not be followed.");
    } else if (mode === "branch") {
      lines.push("mode=branch_from_message");
      lines.push("target_message_id=" + messageId);
      lines.push("instruction=Treat this request as a new variant branch. Preserve the parent session and continue only on this branch.");
    } else {
      lines.push("mode=continue_session");
      lines.push("instruction=Treat this request as a normal continuation in the current session.");
    }
    if (sourceMessage && sourceMessage.text) {
      lines.push("source_preview=" + summarizeInlineText(sourceMessage.text, 160));
    }
    if (session && session.branchOf) {
      lines.push("branch_of=" + String(session.branchOf || ""));
    }
    lines.push("</conversation_operation>");
    return lines.join("\n");
  }

  function buildUserRequestPrompt(task, attachments, options) {
    var parts = [];
    var attachmentList = Array.isArray(attachments) ? attachments : [];
    var operationBlock = buildConversationOperationBlock(options && options.intent, options && options.session);
    if (operationBlock) parts.push(operationBlock);
    var attachmentBlock = buildAttachmentContextBlock(attachmentList);
    if (attachmentBlock) parts.push(attachmentBlock);
    var inlineAttachmentText = buildInlineAttachmentTextBlocks(
      attachmentList,
      appState.settings && appState.settings.attachmentPolicy ? appState.settings.attachmentPolicy.maxInlineTextBytes : 16000
    );
    if (inlineAttachmentText) parts.push(inlineAttachmentText);
    parts.push([
      "<user_request>",
      String(task || "").trim(),
      "</user_request>"
    ].join("\n"));
    return parts.join("\n\n");
  }

  function exportAgentPromptEnvelope(session, options) {
    if (!session) return null;
    var data = options && typeof options === "object" ? options : {};
    var payload = {
      generatedAt: new Date().toISOString(),
      version: TAOATOM_VERSION,
      sessionId: String(session.id || ""),
      title: String(session.title || ""),
      agentId: String(data.agentId || ""),
      modelId: String(data.modelId || ""),
      lightweight: !!data.lightweight,
      mcpUrl: String(data.mcpUrl || ""),
      workingDir: String(data.workingDir || ""),
      modelInstructionsFile: String(data.modelInstructionsFile || ""),
      replayInfo: data.replayInfo ? cloneJSON(data.replayInfo) : null,
      attachments: Array.isArray(data.attachments) ? cloneJSON(data.attachments) : [],
      userRequest: String(data.task || ""),
      systemPromptChars: String(data.systemPrompt || "").length,
      promptTextChars: String(data.promptText || "").length,
      systemPrompt: String(data.systemPrompt || ""),
      promptText: String(data.promptText || "")
    };
    var jsonPath = writeToolExport("agent_prompt_envelope", "json", JSON.stringify(payload, null, 2));
    var md = [
      "# Agent Prompt Envelope",
      "",
      "- version: " + payload.version,
      "- generatedAt: " + payload.generatedAt,
      "- sessionId: " + payload.sessionId,
      "- agentId: " + payload.agentId,
      "- modelId: " + payload.modelId,
      "- lightweight: " + String(payload.lightweight),
      "- mcpUrl: " + (payload.mcpUrl || "-"),
      "- workingDir: " + (payload.workingDir || "-"),
      "- modelInstructionsFile: " + (payload.modelInstructionsFile || "-"),
      "- json: " + (jsonPath || "-"),
      "",
      "## User Request",
      "",
      "```text",
      payload.userRequest,
      "```",
      "",
      "## System Prompt",
      "",
      "```text",
      payload.systemPrompt,
      "```",
      "",
      "## Final Runtime Prompt",
      "",
      "```text",
      payload.promptText,
      "```"
    ].join("\n");
    var mdPath = writeToolExport("agent_prompt_envelope", "md", md);
    session.agentTranscript = normalizeAgentTranscript(session.agentTranscript);
    session.agentTranscript.promptEnvelopePath = String(mdPath || "");
    session.agentTranscript.promptEnvelopeJsonPath = String(jsonPath || "");
    appendAgentTranscriptEvent(session, "prompt_envelope_exported", {
      path: mdPath || "",
      jsonPath: jsonPath || "",
      promptTextChars: payload.promptTextChars,
      systemPromptChars: payload.systemPromptChars
    });
    saveAppState();
    return { path: mdPath || "", jsonPath: jsonPath || "", promptTextChars: payload.promptTextChars };
  }

  function ensureCodexModelInstructionsFile(systemPrompt) {
    if (!fs || !path || !os) return "";
    var content = String(systemPrompt || "").trim();
    if (!content) return "";
    try {
      if (codexInstructionsFilePath && codexInstructionsFileContent === content && fs.existsSync(codexInstructionsFilePath)) {
        return codexInstructionsFilePath;
      }
    var filePath = path.join(os.tmpdir(), "taoatom-codex-model-instructions.md");
      fs.writeFileSync(filePath, content, "utf8");
      codexInstructionsFilePath = filePath;
      codexInstructionsFileContent = content;
      runtimeLogger.log("info", "Codex model instructions file written", {
        filePath: filePath,
        chars: content.length
      });
      return filePath;
    } catch (err) {
      runtimeLogger.log("error", "Failed to write Codex model instructions file", {
        error: err && err.stack ? err.stack : String(err)
      });
      return "";
    }
  }

  function getPreferredAgentWorkingDir() {
    if (fs && path && currentProjectPath && currentProjectPath !== "UNSAVED_PROJECT") {
      try {
        return Promise.resolve(path.dirname(normalizeLocalPath(currentProjectPath)));
      } catch (_) {}
    }
    return bridge.requireInit()
      .then(function () {
        return bridge.getProjectId();
      })
      .then(function (projectPath) {
        if (typeof projectPath === "string" && projectPath && projectPath !== "UNSAVED_PROJECT" && fs && path) {
          var normalized = normalizeLocalPath(projectPath);
          var dir = path.dirname(normalized);
          runtimeLogger.log("info", "Using project directory as agent cwd", {
            projectPath: normalized,
            workingDir: dir
          });
          return dir;
        }
        if (os && typeof os.tmpdir === "function") {
          var tmpDir = os.tmpdir();
          runtimeLogger.log("info", "Using temp directory as agent cwd", { workingDir: tmpDir });
          return tmpDir;
        }
        return getDefaultAgentCwd();
      }, function () {
        return getDefaultAgentCwd();
      });
  }

  function isTransientCodexReconnectMessage(message) {
    var text = String(message || "");
    return /reconnecting/i.test(text) || /idle timeout waiting for websocket/i.test(text) || /stream disconnected before completion/i.test(text);
  }

  function copyText(text) {
    function fallbackCopy() {
      var ta = document.createElement("textarea");
      ta.value = String(text || "");
      ta.setAttribute("readonly", "readonly");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      ta.style.top = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var copied = false;
      try {
        copied = !!document.execCommand("copy");
      } finally {
        document.body.removeChild(ta);
      }
      if (!copied) throw new Error("Copy command failed.");
      return true;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(String(text || "")).catch(function () {
        fallbackCopy();
      });
    }
    fallbackCopy();
    return Promise.resolve();
  }

  function outputBlockToText(block) {
    if (!block) return "";
    if (typeof block.text === "string") return String(block.title || "") + (block.title ? "\n" : "") + String(block.text || "");
    if (Array.isArray(block.entries)) {
      var kv = [];
      for (var i = 0; i < block.entries.length; i++) {
        kv.push(String(block.entries[i].label || "") + ": " + String(block.entries[i].value || ""));
      }
      return String(block.title || "") + (block.title ? "\n" : "") + kv.join("\n");
    }
    if (Array.isArray(block.rows)) {
      var rows = [];
      if (Array.isArray(block.headers) && block.headers.length) rows.push(block.headers.join(" | "));
      for (var r = 0; r < block.rows.length; r++) {
        rows.push((Array.isArray(block.rows[r]) ? block.rows[r] : [block.rows[r]]).join(" | "));
      }
      return String(block.title || "") + (block.title ? "\n" : "") + rows.join("\n");
    }
    return safeStringify(block);
  }

  function getCurrentOutputText() {
    var parts = [];
    if (outputState.summaryText) parts.push(String(outputState.summaryText || ""));
    var blocks = Array.isArray(outputState.blocks) ? outputState.blocks : [];
    for (var i = 0; i < blocks.length; i++) {
      var text = outputBlockToText(blocks[i]);
      if (text) parts.push(text);
    }
    if (!parts.length && outputState.rawText) parts.push(String(outputState.rawText || ""));
    return parts.join("\n\n");
  }

  function getVisibleToolText() {
    var target = $("toolResultBox") || $("projectContextBox") || $("detectBox");
    return target ? String(target.textContent || "") : "";
  }

  function getToolExportDir() {
    if (!fs || !path) throw new Error("CEP Node fs/path is unavailable.");
    var root = getExtensionRootPath() || getExtensionRootPathFromLocation() || getDefaultAgentCwd();
    var dir = path.join(root, ".tool-exports");
    ensureDirSync(dir);
    return dir;
  }

  function writeToolExport(kind, ext, content) {
    var dir = getToolExportDir();
    var stamp = new Date().toISOString().replace(/[:.]/g, "-");
    var cleanExt = String(ext || "txt").replace(/^\.+/, "");
    var filePath = path.join(dir, stamp + "_" + safeFileName(kind || "tool_export") + "." + cleanExt);
    var text = String(content || "");
    if (/^(md|txt)$/i.test(cleanExt) && text.charAt(0) !== "\ufeff") text = "\ufeff" + text;
    fs.writeFileSync(filePath, text, "utf8");
    return {
      summaryText: "Export written",
      blocks: [{
        type: "code",
        title: "Export path",
        text: filePath
      }],
      exportPath: filePath
    };
  }

  function buildToolIndexText() {
    var buttons = document.querySelectorAll("button[id]");
    var lines = ["TaoAtom tool index", "id | label"];
    for (var i = 0; i < buttons.length; i++) {
      lines.push(String(buttons[i].id || "") + " | " + String(buttons[i].textContent || "").trim());
    }
    return lines.join("\n");
  }

  function buildGeneratedValidationChecklist() {
    var buttons = document.querySelectorAll(".workflow-tools button[id], .runtime-actions button[id]");
    var seen = {};
    var lines = ["# TaoAtom Generated Validation Checklist", ""];
    for (var i = 0; i < buttons.length; i++) {
      var id = String(buttons[i].id || "");
      var label = String(buttons[i].textContent || "").trim();
      if (!id || !label || seen[id]) continue;
      seen[id] = true;
      lines.push("- [ ] Path: AE > TaoAtom main panel > DevTools > " + label + " | Button id: `" + id + "` | Expected: output appears in log/result area and is not blank.");
    }
    return lines.join("\n");
  }

  function collectPanelButtonRows() {
    var buttons = document.querySelectorAll("button[id]");
    var rows = [];
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      rows.push({
        id: String(btn.id || ""),
        label: String(btn.textContent || "").trim(),
        hidden: !!btn.hidden,
        tags: btn.getAttribute("data-tool-tags") || classifyToolButton(btn)
      });
    }
    return rows;
  }

  function buildPanelTable(title, headers, rows) {
    var lines = [title, headers.join(" | ")];
    for (var i = 0; i < rows.length; i++) lines.push(rows[i].join(" | "));
    return lines.join("\n");
  }

  function panelToolHealthText() {
    var rows = collectPanelButtonRows();
    var hidden = 0;
    for (var i = 0; i < rows.length; i++) if (rows[i].hidden) hidden++;
    return ["Tool health", "buttons=" + rows.length, "hidden=" + hidden, "filterMode=" + getToolFilterMode(), "outputBlocks=" + (Array.isArray(outputState.blocks) ? outputState.blocks.length : 0)].join("\n");
  }

  function duplicateIdsText() {
    var nodes = document.querySelectorAll("[id]");
    var seen = {};
    var dupes = [];
    for (var i = 0; i < nodes.length; i++) {
      var id = String(nodes[i].id || "");
      if (!id) continue;
      if (!seen[id]) seen[id] = 0;
      seen[id]++;
    }
    for (var key in seen) if (seen.hasOwnProperty(key) && seen[key] > 1) dupes.push([key, seen[key]]);
    return buildPanelTable("Duplicate DOM ids: " + dupes.length, ["id", "count"], dupes);
  }

  function missingHandlersText() {
    var rows = collectPanelButtonRows();
    var missing = [];
    for (var i = 0; i < rows.length; i++) {
      var el = $(rows[i].id);
      if (!el) continue;
      var likelyControlOnly = /^toolFilter/.test(rows[i].id);
      if (!likelyControlOnly && !el.__taoatomBound) missing.push([rows[i].id, rows[i].label]);
    }
    return buildPanelTable("Buttons without registered TaoAtom handler: " + missing.length, ["id", "label"], missing);
  }

  function hiddenToolsText() {
    var rows = collectPanelButtonRows();
    var hidden = [];
    for (var i = 0; i < rows.length; i++) if (rows[i].hidden) hidden.push([rows[i].id, rows[i].label, rows[i].tags]);
    return buildPanelTable("Hidden tools: " + hidden.length, ["id", "label", "tags"], hidden);
  }

  function tagSummaryText() {
    var rows = collectPanelButtonRows();
    var counts = {};
    for (var i = 0; i < rows.length; i++) {
      var tags = String(rows[i].tags || "").split(/\s+/);
      for (var t = 0; t < tags.length; t++) {
        if (!tags[t]) continue;
        counts[tags[t]] = (counts[tags[t]] || 0) + 1;
      }
    }
    var out = [];
    for (var key in counts) if (counts.hasOwnProperty(key)) out.push([key, counts[key]]);
    out.sort(function (a, b) { return String(a[0]).localeCompare(String(b[0])); });
    return buildPanelTable("Tool tag summary: " + out.length, ["tag", "count"], out);
  }

  function outputHealthText() {
    var visible = getVisibleToolText();
    return ["Output health", "summaryLength=" + String(outputState.summaryText || "").length, "rawLength=" + String(outputState.rawText || "").length, "blockCount=" + (Array.isArray(outputState.blocks) ? outputState.blocks.length : 0), "visibleLength=" + visible.length].join("\n");
  }

  function cepNodeHealthText() {
    return ["CEP Node health", "fs=" + (!!fs ? "OK" : "missing"), "path=" + (!!path ? "OK" : "missing"), "os=" + (!!os ? "OK" : "missing"), "process=" + (!!processObj ? "OK" : "missing"), "platform=" + (processObj && processObj.platform ? processObj.platform : "-")].join("\n");
  }

  function bridgeStateText() {
    return ["AE Bridge state", "initialized=" + (bridge && bridge.initialized ? "Y" : "N"), "hasCSInterface=" + (bridge && bridge.csInterface ? "Y" : "N"), "lastCheckpointId=" + String(bridge && bridge.lastCheckpointId || "")].join("\n");
  }

  function exportDirText() {
    try {
      var dir = getToolExportDir();
      return ["Export directory", dir, "exists=" + (fs && fs.existsSync(dir) ? "Y" : "N")].join("\n");
    } catch (e) {
      return "Export directory error: " + (e && e.message ? e.message : String(e || ""));
    }
  }

  function panelVersionText() {
    var browserVersion = "";
    try { browserVersion = String(window && window.CEP_PanelVersion || ""); } catch (_) {}
    return ["Panel version", "browserVersion=" + (browserVersion || "-"), "manifest=" + TAOATOM_VERSION, "location=" + String(window && window.location && window.location.href || "")].join("\n");
  }

  function stringifyDiagnosticOutput(value) {
    if (typeof value === "string") return value;
    try { return JSON.stringify(value, null, 2); } catch (_) {}
    return safeStringify(value);
  }

  function buildDiagnosticToolSpecs() {
    var limit = 1000;
    return [
      { id: "overview", label: "Overview", group: "core", run: function () { return bridge.projectOverview(); } },
      { id: "layers", label: "Layers", group: "core", run: function () { return bridge.listLayers({ offset: 0, limit: 120 }); } },
      { id: "fonts", label: "Fonts", group: "core", run: function () { return bridge.getFonts({ limit: limit }).then(function (result) { return enrichFontsWithCepFallback(result, { limit: limit }); }); } },
      { id: "comps", label: "Comps", group: "core", run: function () { return bridge.listCompositions({ limit: limit }); } },
      { id: "footage", label: "Footage", group: "core", run: function () { return bridge.listFootageItems({ limit: limit }); } },
      { id: "missing_footage", label: "Missing", group: "core", run: function () { return bridge.listMissingFootage({ limit: limit }); } },
      { id: "text_layers", label: "Text", group: "core", run: function () { return bridge.listTextLayers({ limit: limit }); } },
      { id: "effects", label: "Effects", group: "core", run: function () { return bridge.listEffectUsage({ limit: limit }); } },
      { id: "markers", label: "Markers", group: "core", run: function () { return bridge.listMarkers({ limit: limit }); } },
      { id: "render_queue", label: "Render Queue", group: "core", run: function () { return bridge.listRenderQueue({}); } },
      { id: "folders", label: "Folders", group: "core", run: function () { return bridge.listProjectFolders({}); } },
      { id: "selection", label: "Selection", group: "core", run: function () { return bridge.listSelectedLayers({}); } },
      { id: "stats", label: "Stats", group: "project", run: function () { return bridge.projectStats({}); } },
      { id: "layer_types", label: "Layer Types", group: "project", run: function () { return bridge.layerTypeSummary({}); } },
      { id: "precomps", label: "Precomps", group: "project", run: function () { return bridge.listPrecompUsage({ limit: limit }); } },
      { id: "expr_errors", label: "Expr Errors", group: "project", run: function () { return bridge.listExpressionErrors({ limit: limit }); } },
      { id: "disabled", label: "Disabled", group: "project", run: function () { return bridge.listDisabledLayers({}); } },
      { id: "locked_shy", label: "Locked/Shy", group: "project", run: function () { return bridge.listLockedShyLayers({}); } },
      { id: "three_d_scene", label: "3D Scene", group: "project", run: function () { return bridge.list3DLayersCamerasLights({}); } },
      { id: "parent_matte", label: "Parent/Matte", group: "project", run: function () { return bridge.listParentingTrackMattes({}); } },
      { id: "audio", label: "Audio", group: "project", run: function () { return bridge.listAudioLayers({}); } },
      { id: "masks", label: "Masks", group: "project", run: function () { return bridge.listMasks({}); } },
      { id: "nulls", label: "Nulls", group: "quality", run: function () { return bridge.listNullLayers({}); } },
      { id: "adjustments", label: "Adjustments", group: "quality", run: function () { return bridge.listAdjustmentLayers({}); } },
      { id: "guides", label: "Guides", group: "quality", run: function () { return bridge.listGuideLayers({}); } },
      { id: "time_stretch", label: "Time Stretch", group: "quality", run: function () { return bridge.listTimeStretchedLayers({}); } },
      { id: "blend_modes", label: "Blend Modes", group: "quality", run: function () { return bridge.listBlendModes({}); } },
      { id: "labels", label: "Labels", group: "quality", run: function () { return bridge.listLabelColors({}); } },
      { id: "motion_blur", label: "Motion Blur", group: "quality", run: function () { return bridge.listMotionBlurLayers({}); } },
      { id: "collapse", label: "Collapse", group: "quality", run: function () { return bridge.listCollapseTransforms({}); } },
      { id: "comments", label: "Comments", group: "quality", run: function () { return bridge.listLayerComments({}); } },
      { id: "paths", label: "Paths", group: "quality", run: function () { return bridge.listProjectPaths({ limit: limit }); } },
      { id: "usage", label: "Usage", group: "footage", run: function () { return bridge.listFootageUsage({ limit: limit }); } },
      { id: "unused", label: "Unused", group: "footage", run: function () { return bridge.listUnusedFootage({}); } },
      { id: "duplicate_paths", label: "Duplicates", group: "footage", run: function () { return bridge.listDuplicateFootagePaths({}); } },
      { id: "proxies", label: "Proxies", group: "footage", run: function () { return bridge.listProxyFootage({}); } },
      { id: "sequences", label: "Sequences", group: "footage", run: function () { return bridge.listImageSequences({}); } },
      { id: "alpha", label: "Alpha", group: "footage", run: function () { return bridge.listFootageAlpha({}); } },
      { id: "comp_deps", label: "Comp Deps", group: "dependency", run: function () { return bridge.listCompDependencies({}); } },
      { id: "consumers", label: "Consumers", group: "dependency", run: function () { return bridge.listCompConsumers({}); } },
      { id: "sources", label: "Sources", group: "dependency", run: function () { return bridge.listLayerSources({ limit: limit }); } },
      { id: "solids", label: "Solids", group: "dependency", run: function () { return bridge.listSolids({}); } },
      { id: "comp_settings", label: "Comp Settings", group: "timeline", run: function () { return bridge.listCompSettings({ limit: limit }); } },
      { id: "work_areas", label: "Work Areas", group: "timeline", run: function () { return bridge.listWorkAreas({}); } },
      { id: "timing", label: "Timing", group: "timeline", run: function () { return bridge.listLayerTiming({ limit: limit }); } },
      { id: "out_range", label: "Out Range", group: "timeline", run: function () { return bridge.listOutOfRangeLayers({}); } },
      { id: "time_remap", label: "Time Remap", group: "timeline", run: function () { return bridge.listTimeRemapLayers({}); } },
      { id: "fps", label: "FPS", group: "timeline", run: function () { return bridge.listFrameRateSummary({}); } },
      { id: "resolutions", label: "Resolutions", group: "timeline", run: function () { return bridge.listResolutionSummary({}); } },
      { id: "durations", label: "Durations", group: "timeline", run: function () { return bridge.listDurationSummary({}); } },
      { id: "nested_timing", label: "Nested Timing", group: "timeline", run: function () { return bridge.listNestedCompTiming({}); } },
      { id: "bounds", label: "Bounds", group: "timeline", run: function () { return bridge.listLayerBounds({ limit: limit }); } },
      { id: "active_settings", label: "Active Settings", group: "active", run: function () { return bridge.activeCompSettings({}); } },
      { id: "active_work", label: "Active Work", group: "active", run: function () { return bridge.activeCompWorkArea({}); } },
      { id: "active_timing", label: "Active Timing", group: "active", run: function () { return bridge.activeCompLayerTiming({}); } },
      { id: "active_switches", label: "Active Switches", group: "active", run: function () { return bridge.activeCompLayerSwitches({}); } },
      { id: "active_fx", label: "Active FX", group: "active", run: function () { return bridge.activeCompEffects({}); } },
      { id: "active_expr", label: "Active Expr", group: "active", run: function () { return bridge.activeCompExpressions({}); } },
      { id: "active_text", label: "Active Text", group: "active", run: function () { return bridge.activeCompText({}); } },
      { id: "active_masks", label: "Active Masks", group: "active", run: function () { return bridge.activeCompMasks({}); } },
      { id: "active_sources", label: "Active Sources", group: "active", run: function () { return bridge.activeCompSources({}); } },
      { id: "active_bounds", label: "Active Bounds", group: "active", run: function () { return bridge.activeCompBounds({}); } },
      { id: "selected_summary", label: "Sel Summary", group: "selected", run: function () { return bridge.selectedLayerSummary({}); } },
      { id: "selected_timing", label: "Sel Timing", group: "selected", run: function () { return bridge.selectedLayerTiming({}); } },
      { id: "selected_switches", label: "Sel Switches", group: "selected", run: function () { return bridge.selectedLayerSwitches({}); } },
      { id: "selected_fx", label: "Sel FX", group: "selected", run: function () { return bridge.selectedLayerEffects({}); } },
      { id: "selected_expr", label: "Sel Expr", group: "selected", run: function () { return bridge.selectedLayerExpressions({}); } },
      { id: "selected_text", label: "Sel Text", group: "selected", run: function () { return bridge.selectedLayerText({}); } },
      { id: "selected_masks", label: "Sel Masks", group: "selected", run: function () { return bridge.selectedLayerMasks({}); } },
      { id: "selected_sources", label: "Sel Sources", group: "selected", run: function () { return bridge.selectedLayerSources({}); } },
      { id: "selected_bounds", label: "Sel Bounds", group: "selected", run: function () { return bridge.selectedLayerBounds({}); } },
      { id: "selected_keys", label: "Sel Keys", group: "selected", run: function () { return bridge.selectedLayerKeyframes({}); } },
      { id: "dup_comps", label: "Dup Comps", group: "naming", run: function () { return bridge.listDuplicateCompNames({}); } },
      { id: "dup_footage", label: "Dup Footage", group: "naming", run: function () { return bridge.listDuplicateFootageNames({}); } },
      { id: "dup_layers", label: "Dup Layers", group: "naming", run: function () { return bridge.listDuplicateLayerNames({}); } },
      { id: "long_items", label: "Long Items", group: "naming", run: function () { return bridge.listLongItemNames({ maxLength: 60 }); } },
      { id: "long_layers", label: "Long Layers", group: "naming", run: function () { return bridge.listLongLayerNames({ maxLength: 60 }); } },
      { id: "non_ascii", label: "Non-ASCII", group: "naming", run: function () { return bridge.listNonAsciiNames({}); } },
      { id: "empty_names", label: "Empty Names", group: "naming", run: function () { return bridge.listEmptyNameItems({}); } },
      { id: "unused_comps", label: "Unused Comps", group: "naming", run: function () { return bridge.listUnusedComps({}); } },
      { id: "single_layer", label: "Single Layer", group: "naming", run: function () { return bridge.listSingleLayerComps({}); } },
      { id: "name_summary", label: "Name Summary", group: "naming", run: function () { return bridge.listNameSummary({}); } },
      { id: "expressions", label: "Expressions", group: "inspect", run: function () { return bridge.getExpressions({ limit: limit }); } },
      { id: "property_tree", label: "Tree", group: "inspect", run: function () { return bridge.scanPropertyTree({ depth: 3, limit: 160 }); } },
      { id: "properties", label: "Props", group: "inspect", run: function () { return bridge.getProperties({ limit: 200 }); } },
      { id: "keyframes", label: "Keyframes", group: "inspect", run: function () { return bridge.getKeyframes({ limit: limit }); } },
      { id: "tool_health", label: "Tool Health", group: "panel", run: function () { return Promise.resolve(panelToolHealthText()); } },
      { id: "duplicate_ids", label: "Duplicate IDs", group: "panel", run: function () { return Promise.resolve(duplicateIdsText()); } },
      { id: "missing_handlers", label: "Missing Handlers", group: "panel", run: function () { return Promise.resolve(missingHandlersText()); } },
      { id: "hidden_tools", label: "Hidden Tools", group: "panel", run: function () { return Promise.resolve(hiddenToolsText()); } },
      { id: "tag_summary", label: "Tag Summary", group: "panel", run: function () { return Promise.resolve(tagSummaryText()); } },
      { id: "output_health", label: "Output Health", group: "panel", run: function () { return Promise.resolve(outputHealthText()); } },
      { id: "cep_node", label: "CEP Node", group: "panel", run: function () { return Promise.resolve(cepNodeHealthText()); } },
      { id: "bridge_state", label: "Bridge State", group: "panel", run: function () { return Promise.resolve(bridgeStateText()); } },
      { id: "export_dir", label: "Export Dir", group: "panel", run: function () { return Promise.resolve(exportDirText()); } },
      { id: "panel_version", label: "Panel Version", group: "panel", run: function () { return Promise.resolve(panelVersionText()); } }
    ];
  }

  function buildDiagnosticTextReport(report) {
    var lines = [
      "TaoAtom Project Audit",
      "generatedAt=" + report.generatedAt,
      "version=" + report.version,
      "projectPath=" + report.projectPath,
      "total=" + report.total,
      "ok=" + report.okCount,
      "error=" + report.errorCount,
      ""
    ];
    for (var i = 0; i < report.results.length; i++) {
      var item = report.results[i];
      lines.push("## " + item.label + " [" + item.status + "] " + item.durationMs + "ms");
      lines.push("id=" + item.id + " group=" + item.group);
      if (item.error) lines.push("error=" + item.error);
      lines.push(item.outputText || "");
      lines.push("");
    }
    return lines.join("\n");
  }

  function buildDiagnosticMarkdownReport(report) {
    var lines = [
      "# TaoAtom Project Audit",
      "",
      "- generatedAt: `" + report.generatedAt + "`",
      "- version: `" + report.version + "`",
      "- projectPath: `" + report.projectPath + "`",
      "- total: `" + report.total + "`",
      "- ok: `" + report.okCount + "`",
      "- error: `" + report.errorCount + "`",
      "",
      "## Results",
      "",
      "| status | group | id | label | durationMs | outputChars |",
      "| --- | --- | --- | --- | ---: | ---: |"
    ];
    for (var i = 0; i < report.results.length; i++) {
      var item = report.results[i];
      lines.push("| " + item.status + " | " + item.group + " | `" + item.id + "` | " + item.label + " | " + item.durationMs + " | " + item.outputChars + " |");
    }
    var failures = [];
    for (var j = 0; j < report.results.length; j++) if (report.results[j].status !== "ok") failures.push(report.results[j]);
    if (failures.length) {
      lines.push("", "## Failures", "");
      for (var f = 0; f < failures.length; f++) {
        lines.push("- `" + failures[f].id + "` " + failures[f].label + ": " + failures[f].error);
      }
    }
    return lines.join("\n");
  }

  function writeDiagnosticAuditExports(report) {
    var dir = getToolExportDir();
    var stamp = new Date().toISOString().replace(/[:.]/g, "-");
    var base = path.join(dir, stamp + "_project_audit");
    var paths = {
      json: base + ".json",
      txt: base + ".txt",
      md: base + ".md"
    };
    fs.writeFileSync(paths.json, JSON.stringify(report, null, 2), "utf8");
    fs.writeFileSync(paths.txt, "\ufeff" + buildDiagnosticTextReport(report), "utf8");
    fs.writeFileSync(paths.md, "\ufeff" + buildDiagnosticMarkdownReport(report), "utf8");
    return paths;
  }

  function runAllDiagnostics() {
    if (!fs || !path) throw new Error("CEP Node fs/path is required for Project Audit exports.");
    setStatus("Running project audit...", "warn");
    var specs = buildDiagnosticToolSpecs();
    var startedAt = Date.now();
    var report = {
      schema: "taoatom.projectAudit.v1",
      version: TAOATOM_VERSION,
      generatedAt: new Date().toISOString(),
      projectPath: "",
      total: specs.length,
      okCount: 0,
      errorCount: 0,
      durationMs: 0,
      results: []
    };
    return bridge.requireInit()
      .then(function () {
        return bridge.getProjectId().then(function (projectPath) {
          report.projectPath = String(projectPath || "");
        }, function (err) {
          report.projectPath = "UNAVAILABLE: " + String(err && err.message ? err.message : err || "");
        });
      })
      .then(function () {
        var chain = Promise.resolve();
        specs.forEach(function (spec, index) {
          chain = chain.then(function () {
            setStatus("Project audit " + (index + 1) + "/" + specs.length + ": " + spec.label, "warn");
            var itemStartedAt = Date.now();
            return Promise.resolve()
              .then(spec.run)
              .then(function (value) {
                var outputText = stringifyDiagnosticOutput(value);
                report.okCount++;
                report.results.push({
                  id: spec.id,
                  label: spec.label,
                  group: spec.group,
                  status: "ok",
                  durationMs: Date.now() - itemStartedAt,
                  outputChars: outputText.length,
                  outputText: outputText,
                  raw: value
                });
              }, function (err) {
                var message = err && err.stack ? err.stack : String(err && err.message ? err.message : err || "");
                report.errorCount++;
                report.results.push({
                  id: spec.id,
                  label: spec.label,
                  group: spec.group,
                  status: "error",
                  durationMs: Date.now() - itemStartedAt,
                  outputChars: 0,
                  outputText: "",
                  error: message
                });
              });
          });
        });
        return chain;
      })
      .then(function () {
        report.durationMs = Date.now() - startedAt;
        var exportPaths = writeDiagnosticAuditExports(report);
        report.exportPaths = exportPaths;
        var rows = [];
        for (var i = 0; i < report.results.length; i++) {
          var item = report.results[i];
          rows.push([item.status, item.group, item.id, item.label, item.durationMs, item.outputChars]);
        }
        var blocks = [
          {
            type: "kv",
            title: "Audit summary",
            entries: [
              { label: "Total", value: String(report.total) },
              { label: "OK", value: String(report.okCount) },
              { label: "Errors", value: String(report.errorCount) },
              { label: "Duration", value: String(report.durationMs) + "ms" },
              { label: "Project", value: report.projectPath || "-" }
            ]
          },
          {
            type: "code",
            title: "Export paths",
            text: ["JSON: " + exportPaths.json, "TXT: " + exportPaths.txt, "MD: " + exportPaths.md].join("\n")
          },
          {
            type: "table",
            title: "Tool results",
            headers: ["status", "group", "id", "label", "durationMs", "outputChars"],
            rows: rows
          }
        ];
        if (report.errorCount) {
          var failures = [];
          for (var f = 0; f < report.results.length; f++) {
            if (report.results[f].status !== "ok") failures.push([report.results[f].id, report.results[f].label, report.results[f].error || ""]);
          }
          blocks.push({ type: "table", title: "Failures", headers: ["id", "label", "error"], rows: failures });
        }
        return {
          summaryText: "Project audit complete: " + report.okCount + "/" + report.total + " ok, " + report.errorCount + " errors.",
          blocks: blocks,
          rawResult: {
            exportPaths: exportPaths,
            total: report.total,
            okCount: report.okCount,
            errorCount: report.errorCount,
            durationMs: report.durationMs
          }
        };
      });
  }

  function listProjectAuditExports() {
    if (!fs || !path) throw new Error("CEP Node fs/path is required to read audit exports.");
    var dir = getToolExportDir();
    if (!fs.existsSync(dir)) return [];
    var files = fs.readdirSync(dir);
    var out = [];
    for (var i = 0; i < files.length; i++) {
      var name = String(files[i] || "");
      if (!/_project_audit\.json$/i.test(name)) continue;
      var filePath = path.join(dir, name);
      var stat = null;
      try { stat = fs.statSync(filePath); } catch (_) { stat = null; }
      if (stat && stat.isFile()) out.push({ path: filePath, name: name, mtimeMs: stat.mtimeMs || stat.mtime.getTime(), size: stat.size || 0 });
    }
    out.sort(function (a, b) { return b.mtimeMs - a.mtimeMs; });
    return out;
  }

  function readLatestProjectAudit() {
    var files = listProjectAuditExports();
    if (!files.length) throw new Error("No project audit JSON export found. Run All Diagnostics first.");
    var latest = files[0];
    var report = JSON.parse(fs.readFileSync(latest.path, "utf8"));
    var results = Array.isArray(report.results) ? report.results : [];
    var byId = {};
    for (var i = 0; i < results.length; i++) byId[String(results[i].id || "")] = results[i];
    return { file: latest, report: report, results: results, byId: byId, allFiles: files };
  }

  function auditOutput(ctx, id) {
    var row = ctx.byId[String(id || "")] || {};
    return String(row.outputText || "");
  }

  function auditCount(ctx, id, label) {
    var text = auditOutput(ctx, id);
    var re = new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*(\\d+)");
    var m = text.match(re);
    return m ? Number(m[1]) : null;
  }

  function auditLineCount(ctx, id, pattern) {
    var text = auditOutput(ctx, id);
    var re = new RegExp(pattern, "gm");
    var count = 0;
    while (re.exec(text)) count++;
    return count;
  }

  function auditFirstLines(ctx, id, limit) {
    var raw = auditOutput(ctx, id).replace(/\r/g, "").split("\n");
    var lines = [];
    for (var i = 0; i < raw.length && lines.length < (limit || 12); i++) {
      var line = String(raw[i] || "").replace(/^\s+|\s+$/g, "");
      if (line) lines.push(line);
    }
    return lines.join("\n");
  }

  function auditTable(title, rows) {
    return buildPanelTable(title, ["check", "status", "evidence"], rows);
  }

  function latestAuditText() {
    var ctx = readLatestProjectAudit();
    return [
      "Latest project audit",
      "path=" + ctx.file.path,
      "size=" + ctx.file.size,
      "generatedAt=" + String(ctx.report.generatedAt || ""),
      "schema=" + String(ctx.report.schema || ""),
      "version=" + String(ctx.report.version || ""),
      "projectPath=" + String(ctx.report.projectPath || ""),
      "total=" + String(ctx.report.total || ctx.results.length),
      "ok=" + String(ctx.report.okCount || 0),
      "error=" + String(ctx.report.errorCount || 0),
      "durationMs=" + String(ctx.report.durationMs || 0)
    ].join("\n");
  }

  function auditSummaryText() {
    var ctx = readLatestProjectAudit();
    var groups = {};
    for (var i = 0; i < ctx.results.length; i++) {
      var group = String(ctx.results[i].group || "-");
      if (!groups[group]) groups[group] = { total: 0, ok: 0, error: 0 };
      groups[group].total++;
      if (ctx.results[i].status === "ok") groups[group].ok++;
      else groups[group].error++;
    }
    var rows = [];
    for (var key in groups) if (groups.hasOwnProperty(key)) rows.push([key, groups[key].total, groups[key].ok, groups[key].error]);
    rows.sort(function (a, b) { return String(a[0]).localeCompare(String(b[0])); });
    return buildPanelTable("Audit summary", ["group", "total", "ok", "error"], rows);
  }

  function auditFailuresText() {
    var ctx = readLatestProjectAudit();
    var rows = [];
    for (var i = 0; i < ctx.results.length; i++) {
      if (ctx.results[i].status === "ok") continue;
      rows.push([ctx.results[i].id, ctx.results[i].label, String(ctx.results[i].error || "").slice(0, 300)]);
    }
    return buildPanelTable("Audit failures: " + rows.length, ["id", "label", "error"], rows);
  }

  function auditCoverageText() {
    var ctx = readLatestProjectAudit();
    var checks = [
      ["text", auditCount(ctx, "text_layers", "Text layers:") >= 1, "Text layers: " + auditCount(ctx, "text_layers", "Text layers:")],
      ["masks", auditCount(ctx, "masks", "Masked layers:") >= 1, "Masked layers: " + auditCount(ctx, "masks", "Masked layers:")],
      ["parent/matte", auditCount(ctx, "parent_matte", "Parenting/Track mattes:") >= 1, "Parenting/Track mattes: " + auditCount(ctx, "parent_matte", "Parenting/Track mattes:")],
      ["audio", auditCount(ctx, "audio", "Audio layers:") >= 1, "Audio layers: " + auditCount(ctx, "audio", "Audio layers:")],
      ["effects", /Effect usage:\s*[1-9]/.test(auditOutput(ctx, "effects")), String((auditOutput(ctx, "effects").match(/Effect usage:[^\n]*/) || [""])[0])],
      ["expressions", /Expressions:\s*[1-9]/.test(auditOutput(ctx, "expressions")), String((auditOutput(ctx, "expressions").match(/Expressions:\s*\d+/) || [""])[0])],
      ["keyframes", /\(\d+\s+keys\)/.test(auditOutput(ctx, "keyframes")), "key rows=" + auditLineCount(ctx, "keyframes", "^Layer\\s+\\d+")],
      ["precomps", auditCount(ctx, "precomps", "Precomp usage:") >= 1, "Precomp usage: " + auditCount(ctx, "precomps", "Precomp usage:")],
      ["3d/camera/light", auditCount(ctx, "three_d_scene", "3D/Camera/Light layers:") >= 1, "3D/Camera/Light layers: " + auditCount(ctx, "three_d_scene", "3D/Camera/Light layers:")],
      ["timeline", auditCount(ctx, "time_remap", "Time remap layers:") >= 1 && auditCount(ctx, "time_stretch", "Time-stretched layers:") >= 1, "remap=" + auditCount(ctx, "time_remap", "Time remap layers:") + " stretch=" + auditCount(ctx, "time_stretch", "Time-stretched layers:")]
    ];
    var rows = [];
    for (var i = 0; i < checks.length; i++) rows.push([checks[i][0], checks[i][1] ? "PASS" : "CHECK", checks[i][2]]);
    return auditTable("Audit fixture coverage", rows);
  }

  function auditSelectedText() {
    var ctx = readLatestProjectAudit();
    var selected = [];
    var summary = auditOutput(ctx, "selected_summary").split(/\r?\n/);
    for (var i = 0; i < summary.length; i++) {
      var sm = String(summary[i] || "").match(/^(\d+)\s*\|/);
      if (sm) selected.push(sm[1]);
    }
    var keyIds = [];
    var keys = auditOutput(ctx, "selected_keys").split(/\r?\n/);
    for (var j = 0; j < keys.length; j++) {
      var km = String(keys[j] || "").match(/^Layer\s+(\d+)\s+/);
      if (km) keyIds.push(km[1]);
    }
    var extra = [];
    for (var k = 0; k < keyIds.length; k++) if (selected.indexOf(keyIds[k]) === -1) extra.push(keyIds[k]);
    var rows = [
      ["selected count", selected.length ? "PASS" : "CHECK", selected.join(", ") || "-"],
      ["selected key scope", extra.length ? "CHECK" : "PASS", extra.length ? ("extra=" + extra.join(", ")) : ("keyLayerIds=" + (keyIds.join(", ") || "-"))],
      ["selected summary", /selected=\d+/.test(auditOutput(ctx, "selected_summary")) ? "PASS" : "CHECK", auditFirstLines(ctx, "selected_summary", 5).replace(/\n/g, " / ")],
      ["selected fx", /selected=\d+/.test(auditOutput(ctx, "selected_fx")) ? "PASS" : "CHECK", auditFirstLines(ctx, "selected_fx", 5).replace(/\n/g, " / ")]
    ];
    return auditTable("Audit selected scope", rows);
  }

  function auditSideEffectsText() {
    var ctx = readLatestProjectAudit();
    var rows = [];
    var re = /checkpoint|prune|revert|save|run script|preview/i;
    for (var i = 0; i < ctx.results.length; i++) {
      var label = String(ctx.results[i].id || "") + " " + String(ctx.results[i].label || "");
      if (re.test(label)) rows.push([ctx.results[i].id, ctx.results[i].label, ctx.results[i].group]);
    }
    return buildPanelTable("Audit side-effect tools present: " + rows.length, ["id", "label", "group"], rows);
  }

  function auditTextCoverageText() {
    var ctx = readLatestProjectAudit();
    return ["Audit text coverage", auditFirstLines(ctx, "text_layers", 8), "", auditFirstLines(ctx, "active_text", 8), "", auditFirstLines(ctx, "layer_types", 8)].join("\n");
  }

  function auditTimelineCoverageText() {
    var ctx = readLatestProjectAudit();
    return ["Audit timeline coverage", auditFirstLines(ctx, "time_stretch", 6), "", auditFirstLines(ctx, "time_remap", 6), "", auditFirstLines(ctx, "motion_blur", 6), "", auditFirstLines(ctx, "keyframes", 10)].join("\n");
  }

  function auditMediaCoverageText() {
    var ctx = readLatestProjectAudit();
    return ["Audit media coverage", auditFirstLines(ctx, "audio", 10), "", auditFirstLines(ctx, "footage", 10), "", auditFirstLines(ctx, "sources", 10), "", auditFirstLines(ctx, "masks", 6)].join("\n");
  }

  function auditEvidenceText() {
    var ctx = readLatestProjectAudit();
    var base = ctx.file.path.replace(/_project_audit\.json$/i, "_project_audit");
    var rows = [
      ["json", ctx.file.path, fs.existsSync(ctx.file.path) ? "Y" : "N"],
      ["txt", base + ".txt", fs.existsSync(base + ".txt") ? "Y" : "N"],
      ["md", base + ".md", fs.existsSync(base + ".md") ? "Y" : "N"]
    ];
    return buildPanelTable("Audit evidence files", ["kind", "path", "exists"], rows);
  }

  function getAuditBaselineDir() {
    var dir = path.join(getToolExportDir(), "baselines");
    ensureDirSync(dir);
    return dir;
  }

  function getAuditBaselinePath() {
    return path.join(getAuditBaselineDir(), "project_audit_baseline.json");
  }

  function readAuditBaseline() {
    if (!fs || !path) throw new Error("CEP Node fs/path is required to read audit baseline.");
    var filePath = getAuditBaselinePath();
    if (!fs.existsSync(filePath)) throw new Error("No audit baseline found. Click Save Baseline first.");
    return { path: filePath, report: JSON.parse(fs.readFileSync(filePath, "utf8")) };
  }

  function saveAuditBaselineText() {
    var ctx = readLatestProjectAudit();
    var filePath = getAuditBaselinePath();
    var payload = {
      savedAt: new Date().toISOString(),
      sourcePath: ctx.file.path,
      report: ctx.report
    };
    fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), "utf8");
    return ["Audit baseline saved", "path=" + filePath, "source=" + ctx.file.path, "total=" + ctx.results.length, "ok=" + String(ctx.report.okCount || 0), "error=" + String(ctx.report.errorCount || 0)].join("\n");
  }

  function auditReportResultsMap(report) {
    var rows = report && report.results instanceof Array ? report.results : [];
    var map = {};
    for (var i = 0; i < rows.length; i++) map[String(rows[i].id || "")] = rows[i];
    return map;
  }

  function auditReportCount(report, id, label) {
    var map = auditReportResultsMap(report);
    var row = map[id] || {};
    var text = String(row.outputText || "");
    var re = new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*(\\d+)");
    var m = text.match(re);
    return m ? Number(m[1]) : null;
  }

  function compareAuditReports() {
    var latest = readLatestProjectAudit();
    var baseline = readAuditBaseline();
    var baseReport = baseline.report.report || baseline.report;
    var current = latest.report;
    var baseMap = auditReportResultsMap(baseReport);
    var currentMap = auditReportResultsMap(current);
    var ids = {};
    var key;
    for (key in baseMap) if (baseMap.hasOwnProperty(key)) ids[key] = true;
    for (key in currentMap) if (currentMap.hasOwnProperty(key)) ids[key] = true;
    var statusRows = [];
    var outputRows = [];
    for (key in ids) {
      if (!ids.hasOwnProperty(key)) continue;
      var b = baseMap[key] || {};
      var c = currentMap[key] || {};
      if (String(b.status || "") !== String(c.status || "")) statusRows.push([key, String(b.status || "-"), String(c.status || "-")]);
      var bChars = Number(b.outputChars || String(b.outputText || "").length || 0);
      var cChars = Number(c.outputChars || String(c.outputText || "").length || 0);
      if (Math.abs(cChars - bChars) > 0) outputRows.push([key, bChars, cChars, cChars - bChars]);
    }
    return {
      latest: latest,
      baseline: baseline,
      baseReport: baseReport,
      current: current,
      statusRows: statusRows,
      outputRows: outputRows
    };
  }

  function auditBaselineSummaryText() {
    var baseline = readAuditBaseline();
    var report = baseline.report.report || baseline.report;
    return ["Audit baseline summary", "path=" + baseline.path, "savedAt=" + String(baseline.report.savedAt || ""), "sourcePath=" + String(baseline.report.sourcePath || ""), "schema=" + String(report.schema || ""), "version=" + String(report.version || ""), "projectPath=" + String(report.projectPath || ""), "total=" + String(report.total || 0), "ok=" + String(report.okCount || 0), "error=" + String(report.errorCount || 0)].join("\n");
  }

  function compareAuditBaselineText() {
    var diff = compareAuditReports();
    var rows = [
      ["total", String(diff.baseReport.total || 0), String(diff.current.total || 0), Number(diff.current.total || 0) - Number(diff.baseReport.total || 0)],
      ["ok", String(diff.baseReport.okCount || 0), String(diff.current.okCount || 0), Number(diff.current.okCount || 0) - Number(diff.baseReport.okCount || 0)],
      ["error", String(diff.baseReport.errorCount || 0), String(diff.current.errorCount || 0), Number(diff.current.errorCount || 0) - Number(diff.baseReport.errorCount || 0)],
      ["statusDrift", "0", String(diff.statusRows.length), diff.statusRows.length],
      ["outputDrift", "0", String(diff.outputRows.length), diff.outputRows.length]
    ];
    return buildPanelTable("Audit baseline compare", ["metric", "baseline", "current", "delta"], rows);
  }

  function auditCountDriftText() {
    var diff = compareAuditReports();
    var ids = [
      ["text", "text_layers", "Text layers:"],
      ["masks", "masks", "Masked layers:"],
      ["parent/matte", "parent_matte", "Parenting/Track mattes:"],
      ["audio", "audio", "Audio layers:"],
      ["3d/camera/light", "three_d_scene", "3D/Camera/Light layers:"],
      ["time stretch", "time_stretch", "Time-stretched layers:"],
      ["time remap", "time_remap", "Time remap layers:"],
      ["motion blur", "motion_blur", "Motion blur layers:"]
    ];
    var rows = [];
    for (var i = 0; i < ids.length; i++) {
      var b = auditReportCount(diff.baseReport, ids[i][1], ids[i][2]);
      var c = auditReportCount(diff.current, ids[i][1], ids[i][2]);
      rows.push([ids[i][0], b === null ? "-" : b, c === null ? "-" : c, (b === null || c === null) ? "-" : c - b]);
    }
    return buildPanelTable("Audit count drift", ["metric", "baseline", "current", "delta"], rows);
  }

  function auditCoverageDriftText() {
    var diff = compareAuditReports();
    var latestCtx = diff.latest;
    var rows = [
      ["coverage status", "baseline saved", "current checked", diff.current.errorCount ? "CHECK" : "PASS"],
      ["current coverage", "-", "-", auditCoverageText().replace(/\n/g, " / ").slice(0, 900)]
    ];
    rows.push(["latest path", "-", latestCtx.file.path, ""]);
    return buildPanelTable("Audit coverage drift", ["check", "baseline", "current", "status"], rows);
  }

  function auditSelectedDriftText() {
    var diff = compareAuditReports();
    var baseMap = auditReportResultsMap(diff.baseReport);
    var currentMap = auditReportResultsMap(diff.current);
    var rows = [
      ["selected_summary_chars", Number((baseMap.selected_summary || {}).outputChars || 0), Number((currentMap.selected_summary || {}).outputChars || 0), Number((currentMap.selected_summary || {}).outputChars || 0) - Number((baseMap.selected_summary || {}).outputChars || 0)],
      ["selected_keys_chars", Number((baseMap.selected_keys || {}).outputChars || 0), Number((currentMap.selected_keys || {}).outputChars || 0), Number((currentMap.selected_keys || {}).outputChars || 0) - Number((baseMap.selected_keys || {}).outputChars || 0)],
      ["selected_scope_current", "-", "-", auditSelectedText().replace(/\n/g, " / ").slice(0, 900)]
    ];
    return buildPanelTable("Audit selected drift", ["metric", "baseline", "current", "delta/status"], rows);
  }

  function auditErrorDriftText() {
    var diff = compareAuditReports();
    return buildPanelTable("Audit error drift", ["metric", "baseline", "current"], [
      ["errorCount", String(diff.baseReport.errorCount || 0), String(diff.current.errorCount || 0)],
      ["statusDriftRows", "0", String(diff.statusRows.length)],
      ["currentFailures", "-", auditFailuresText().replace(/\n/g, " / ").slice(0, 900)]
    ]);
  }

  function exportAuditDiffText() {
    var diff = compareAuditReports();
    var payload = {
      generatedAt: new Date().toISOString(),
      baselinePath: diff.baseline.path,
      latestPath: diff.latest.file.path,
      compare: {
        baselineTotal: diff.baseReport.total || 0,
        currentTotal: diff.current.total || 0,
        baselineOk: diff.baseReport.okCount || 0,
        currentOk: diff.current.okCount || 0,
        baselineError: diff.baseReport.errorCount || 0,
        currentError: diff.current.errorCount || 0,
        statusRows: diff.statusRows,
        outputRows: diff.outputRows
      }
    };
    return writeToolExport("audit_diff", "json", JSON.stringify(payload, null, 2));
  }

  function auditBaselinePathText() {
    return ["Audit baseline path", getAuditBaselinePath(), "exists=" + (fs.existsSync(getAuditBaselinePath()) ? "Y" : "N")].join("\n");
  }

  function auditBaselineResetGuardText() {
    return ["Audit baseline reset guard", "No reset/delete action is bound to this button.", "To replace the baseline, click Save Baseline after generating and verifying a new audit.", "Baseline path: " + getAuditBaselinePath()].join("\n");
  }

  function auditResultById(report, id) {
    return auditReportResultsMap(report)[id] || {};
  }

  function auditOutputText(report, id) {
    return String(auditResultById(report, id).outputText || "");
  }

  function fixtureCoverageRows(report) {
    var specs = [
      ["text", "text_layers", "Text layers:", 3, "Text layers"],
      ["masks", "masks", "Masked layers:", 1, "Masks"],
      ["parent/matte", "parent_matte", "Parenting/Track mattes:", 1, "Parent or track matte"],
      ["audio", "audio", "Audio layers:", 1, "Audio source/layer"],
      ["effects", "effects", "Effects:", 1, "Effect stack"],
      ["expressions", "expressions", "Expressions:", 1, "Expression properties"],
      ["keyframes", "keyframes", "Keyframed properties:", 1, "Animated properties"],
      ["3d/camera/light", "three_d_scene", "3D/Camera/Light layers:", 1, "3D/camera/light"],
      ["time stretch", "time_stretch", "Time-stretched layers:", 1, "Time stretch"],
      ["time remap", "time_remap", "Time remap layers:", 1, "Time remap"],
      ["motion blur", "motion_blur", "Motion blur layers:", 1, "Motion blur"],
      ["selection", "selected_summary", "selected=", 1, "Selected layers"]
    ];
    var rows = [];
    for (var i = 0; i < specs.length; i++) {
      var count = auditReportCount(report, specs[i][1], specs[i][2]);
      var status = count === null ? "CHECK" : (count >= specs[i][3] ? "PASS" : "MISSING");
      rows.push([specs[i][0], specs[i][4], specs[i][3], count === null ? "-" : count, status]);
    }
    return rows;
  }

  function fixtureChecklistText() {
    var ctx = readLatestProjectAudit();
    var rows = fixtureCoverageRows(ctx.report);
    rows.unshift(["audit", "latest report", "1", ctx.file.path, (ctx.report.errorCount || 0) ? "CHECK" : "PASS"]);
    return buildPanelTable("Fixture coverage checklist", ["area", "expected", "min", "observed", "status"], rows);
  }

  function fixtureGapsText() {
    var ctx = readLatestProjectAudit();
    var coverageRows = fixtureCoverageRows(ctx.report);
    var rows = [];
    for (var i = 0; i < coverageRows.length; i++) {
      if (String(coverageRows[i][4]) !== "PASS") rows.push(coverageRows[i]);
    }
    if (!rows.length) rows.push(["all", "fixture coverage", "-", "-", "PASS"]);
    return buildPanelTable("Fixture gaps", ["area", "expected", "min", "observed", "status"], rows);
  }

  function fixtureTextText() {
    var ctx = readLatestProjectAudit();
    return ["Fixture text evidence", auditOutputText(ctx.report, "text_layers").slice(0, 1800), "", auditOutputText(ctx.report, "active_text").slice(0, 1200), "", auditOutputText(ctx.report, "selected_text").slice(0, 1200)].join("\n");
  }

  function fixtureMediaText() {
    var ctx = readLatestProjectAudit();
    return ["Fixture media evidence", auditOutputText(ctx.report, "footage").slice(0, 1400), "", auditOutputText(ctx.report, "audio").slice(0, 1200), "", auditOutputText(ctx.report, "masks").slice(0, 1200), "", auditOutputText(ctx.report, "sources").slice(0, 1200)].join("\n");
  }

  function fixtureTimelineText() {
    var ctx = readLatestProjectAudit();
    return ["Fixture timeline evidence", auditOutputText(ctx.report, "timing").slice(0, 1200), "", auditOutputText(ctx.report, "time_stretch").slice(0, 1000), "", auditOutputText(ctx.report, "time_remap").slice(0, 1000), "", auditOutputText(ctx.report, "keyframes").slice(0, 1200)].join("\n");
  }

  function fixtureSceneText() {
    var ctx = readLatestProjectAudit();
    return ["Fixture scene evidence", auditOutputText(ctx.report, "three_d_scene").slice(0, 1400), "", auditOutputText(ctx.report, "parent_matte").slice(0, 1200), "", auditOutputText(ctx.report, "effects").slice(0, 1200), "", auditOutputText(ctx.report, "expressions").slice(0, 1200)].join("\n");
  }

  function fixtureSelectionText() {
    var ctx = readLatestProjectAudit();
    return ["Fixture selected-layer evidence", auditOutputText(ctx.report, "selected_summary").slice(0, 1400), "", auditOutputText(ctx.report, "selected_sources").slice(0, 1200), "", auditOutputText(ctx.report, "selected_keyframes").slice(0, 1400)].join("\n");
  }

  function fixtureNamingText() {
    var ctx = readLatestProjectAudit();
    return ["Fixture naming evidence", auditOutputText(ctx.report, "name_summary").slice(0, 1400), "", auditOutputText(ctx.report, "duplicate_layer_names").slice(0, 1000), "", auditOutputText(ctx.report, "non_ascii_names").slice(0, 1000)].join("\n");
  }

  function fixtureRisksText() {
    var ctx = readLatestProjectAudit();
    var rows = [
      ["audit errors", String(ctx.report.errorCount || 0), (ctx.report.errorCount || 0) ? "CHECK" : "PASS"],
      ["side effects", auditSideEffectsText().replace(/\n/g, " / ").slice(0, 800), "review"],
      ["failures", auditFailuresText().replace(/\n/g, " / ").slice(0, 800), "review"],
      ["coverage gaps", fixtureGapsText().replace(/\n/g, " / ").slice(0, 800), "review"]
    ];
    return buildPanelTable("Fixture risks", ["risk", "evidence", "status"], rows);
  }

  function exportFixturePlanText() {
    var ctx = readLatestProjectAudit();
    var body = [
      "# TaoAtom Fixture Verification Plan",
      "",
      "- Generated at: " + new Date().toISOString(),
      "- Audit source: " + ctx.file.path,
      "- Audit version: " + String(ctx.report.version || ""),
      "- Audit status: " + String(ctx.report.okCount || 0) + "/" + String(ctx.report.total || 0) + " ok, errors=" + String(ctx.report.errorCount || 0),
      "",
      "## Checklist",
      "",
      fixtureChecklistText(),
      "",
      "## Gaps",
      "",
      fixtureGapsText(),
      "",
      "## Risks",
      "",
      fixtureRisksText()
    ].join("\n");
    return writeToolExport("fixture_plan", "md", body);
  }

  function registryRows() {
    var buttons = document.querySelectorAll("button[id]");
    var rows = [];
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      var parent = btn.parentElement;
      rows.push({
        id: String(btn.id || ""),
        label: String(btn.textContent || "").trim(),
        bound: !!btn.__taoatomBound,
        hidden: !!btn.hidden || (btn.offsetParent === null && !/dialog/i.test(String(btn.closest && btn.closest("dialog")))),
        tags: btn.getAttribute("data-tool-tags") || classifyToolButton(btn),
        group: parent ? String(parent.className || parent.tagName || "") : "",
        control: /^toolFilter/.test(String(btn.id || ""))
      });
    }
    return rows;
  }

  function registryOverviewText() {
    var rows = registryRows();
    var bound = 0, hidden = 0, controls = 0;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].bound) bound++;
      if (rows[i].hidden) hidden++;
      if (rows[i].control) controls++;
    }
    return ["Tool registry overview", "buttons=" + rows.length, "bound=" + bound, "unbound=" + String(rows.length - bound), "hidden=" + hidden, "filterControls=" + controls, "filterMode=" + getToolFilterMode()].join("\n");
  }

  function registryButtonsText() {
    var rows = registryRows();
    var table = [];
    for (var i = 0; i < rows.length; i++) table.push([rows[i].id, rows[i].label, rows[i].bound ? "Y" : "N", rows[i].hidden ? "Y" : "N", rows[i].tags]);
    return buildPanelTable("Tool registry buttons", ["id", "label", "bound", "hidden", "tags"], table);
  }

  function registryHandlersText() {
    var rows = registryRows();
    var table = [];
    for (var i = 0; i < rows.length; i++) {
      table.push([rows[i].id, rows[i].label, rows[i].bound ? "bound" : (rows[i].control ? "control" : "missing"), rows[i].group]);
    }
    return buildPanelTable("Tool registry handlers", ["id", "label", "handler", "group"], table);
  }

  function registryUnboundText() {
    var rows = registryRows();
    var table = [];
    for (var i = 0; i < rows.length; i++) {
      if (!rows[i].bound && !rows[i].control) table.push([rows[i].id, rows[i].label, rows[i].group]);
    }
    if (!table.length) table.push(["-", "All non-filter buttons are bound", "-"]);
    return buildPanelTable("Tool registry unbound buttons", ["id", "label", "group"], table);
  }

  function registryTagsText() {
    var rows = registryRows();
    var counts = {};
    for (var i = 0; i < rows.length; i++) {
      var parts = String(rows[i].tags || "").split(/\s+/);
      for (var p = 0; p < parts.length; p++) if (parts[p]) counts[parts[p]] = (counts[parts[p]] || 0) + 1;
    }
    var table = [];
    for (var key in counts) if (counts.hasOwnProperty(key)) table.push([key, counts[key]]);
    table.sort(function (a, b) { return String(a[0]).localeCompare(String(b[0])); });
    return buildPanelTable("Tool registry tags", ["tag", "count"], table);
  }

  function registryGroupsText() {
    var rows = registryRows();
    var counts = {};
    for (var i = 0; i < rows.length; i++) {
      var group = rows[i].group || "-";
      if (!counts[group]) counts[group] = { total: 0, bound: 0 };
      counts[group].total++;
      if (rows[i].bound) counts[group].bound++;
    }
    var table = [];
    for (var key in counts) if (counts.hasOwnProperty(key)) table.push([key, counts[key].total, counts[key].bound, counts[key].total - counts[key].bound]);
    return buildPanelTable("Tool registry groups", ["group", "buttons", "bound", "unbound"], table);
  }

  function registryMirrorText() {
    var rows = registryRows();
    var byId = {};
    for (var i = 0; i < rows.length; i++) {
      if (!byId[rows[i].id]) byId[rows[i].id] = [];
      byId[rows[i].id].push(rows[i].group);
    }
    var table = [];
    for (var id in byId) {
      if (!byId.hasOwnProperty(id)) continue;
      table.push([id, byId[id].length, byId[id].join(" / "), byId[id].length > 1 ? "mirrored" : "single"]);
    }
    return buildPanelTable("Tool registry mirror", ["id", "instances", "groups", "status"], table);
  }

  function registryDuplicatesText() {
    var nodes = document.querySelectorAll("[id]");
    var counts = {};
    for (var i = 0; i < nodes.length; i++) counts[String(nodes[i].id || "")] = (counts[String(nodes[i].id || "")] || 0) + 1;
    var table = [];
    for (var id in counts) if (counts.hasOwnProperty(id) && counts[id] > 1) table.push([id, counts[id]]);
    if (!table.length) table.push(["-", "0"]);
    return buildPanelTable("Tool registry duplicate ids", ["id", "count"], table);
  }

  function registryFilterMapText() {
    var rows = registryRows();
    var table = [];
    for (var i = 0; i < rows.length; i++) table.push([rows[i].id, rows[i].label, rows[i].tags, rows[i].hidden ? "hidden" : "visible"]);
    return buildPanelTable("Tool registry filter map", ["id", "label", "tags", "visibility"], table);
  }

  function exportRegistryText() {
    var payload = {
      generatedAt: new Date().toISOString(),
      version: TAOATOM_VERSION,
      location: String(window && window.location && window.location.href || ""),
      rows: registryRows()
    };
    return writeToolExport("tool_registry", "json", JSON.stringify(payload, null, 2));
  }

  function routeToolList() {
    return mcpServer && typeof mcpServer.buildToolList === "function" ? mcpServer.buildToolList() : [];
  }

  function routeClassifyTool(tool) {
    var name = String(tool && tool.name || "");
    if (name === "initialize_session") return "init";
    if (/checkpoint/.test(name)) return "checkpoint";
    if (name === "run_extendscript" || name === "generate_image" || name === "import_local_assets" || /_skill$/.test(name)) return "write-guarded";
    if (/preview/.test(name)) return "preview";
    if (/^(get|list|scan|search|project|active|selected|inspect)/.test(name)) return "readonly";
    return "other";
  }

  function routeRequiredArgs(tool) {
    var required = tool && tool.inputSchema && tool.inputSchema.required;
    return required instanceof Array ? required.join(",") : "";
  }

  function routeOverviewText() {
    var tools = routeToolList();
    var counts = {};
    for (var i = 0; i < tools.length; i++) {
      var kind = routeClassifyTool(tools[i]);
      counts[kind] = (counts[kind] || 0) + 1;
    }
    var rows = [];
    for (var key in counts) if (counts.hasOwnProperty(key)) rows.push([key, counts[key]]);
    rows.unshift(["total", tools.length]);
    return buildPanelTable("Agent route overview", ["route", "tools"], rows);
  }

  function routeToolsText() {
    var tools = routeToolList();
    var rows = [];
    for (var i = 0; i < tools.length; i++) rows.push([tools[i].name, routeClassifyTool(tools[i]), routeRequiredArgs(tools[i]) || "-", String(tools[i].description || "").slice(0, 120)]);
    return buildPanelTable("Agent route tools", ["tool", "route", "required", "description"], rows);
  }

  function routeReadonlyText() {
    var tools = routeToolList();
    var rows = [];
    for (var i = 0; i < tools.length; i++) if (routeClassifyTool(tools[i]) === "readonly") rows.push([tools[i].name, routeRequiredArgs(tools[i]) || "-", String(tools[i].description || "").slice(0, 140)]);
    return buildPanelTable("Agent readonly routes", ["tool", "required", "description"], rows);
  }

  function routeWriteGuardText() {
    var tools = routeToolList();
    var rows = [];
    for (var i = 0; i < tools.length; i++) {
      var route = routeClassifyTool(tools[i]);
      if (route === "write-guarded" || route === "checkpoint") rows.push([tools[i].name, route, routeRequiredArgs(tools[i]) || "-", String(tools[i].description || "").slice(0, 140)]);
    }
    return buildPanelTable("Agent write-guarded routes", ["tool", "route", "required", "guard"], rows);
  }

  function routeRequiredArgsText() {
    var tools = routeToolList();
    var rows = [];
    for (var i = 0; i < tools.length; i++) rows.push([tools[i].name, routeRequiredArgs(tools[i]) || "-", Object.keys((tools[i].inputSchema && tools[i].inputSchema.properties) || {}).join(",") || "-"]);
    return buildPanelTable("Agent route arguments", ["tool", "required", "properties"], rows);
  }

  function routeInitContractText() {
    var tools = routeToolList();
    var init = null;
    for (var i = 0; i < tools.length; i++) if (tools[i].name === "initialize_session") init = tools[i];
    return ["Agent route init contract", "requiredFirst=initialize_session", "present=" + (init ? "Y" : "N"), "description=" + String(init && init.description || ""), "schema=" + JSON.stringify(init && init.inputSchema || {}, null, 2)].join("\n");
  }

  function routeCheckpointGuardText() {
    var tools = routeToolList();
    var rows = [];
    for (var i = 0; i < tools.length; i++) if (/checkpoint/.test(String(tools[i].name || ""))) rows.push([tools[i].name, routeRequiredArgs(tools[i]) || "-", String(tools[i].description || "").slice(0, 160)]);
    return buildPanelTable("Agent checkpoint routes", ["tool", "required", "guard"], rows);
  }

  function routePreviewText() {
    var tools = routeToolList();
    var rows = [];
    for (var i = 0; i < tools.length; i++) if (/preview/.test(String(tools[i].name || ""))) rows.push([tools[i].name, routeRequiredArgs(tools[i]) || "-", Object.keys((tools[i].inputSchema && tools[i].inputSchema.properties) || {}).join(",")]);
    if (!rows.length) rows.push(["-", "-", "No preview route found"]);
    return buildPanelTable("Agent preview routes", ["tool", "required", "properties"], rows);
  }

  function routeSmokeText() {
    var tools = routeToolList();
    var rows = [
      ["tool list", tools.length > 0 ? "PASS" : "FAIL", String(tools.length)],
      ["init present", tools.some ? (tools.some(function (t) { return t.name === "initialize_session"; }) ? "PASS" : "FAIL") : "CHECK", ""],
      ["readonly present", tools.some ? (tools.some(function (t) { return routeClassifyTool(t) === "readonly"; }) ? "PASS" : "FAIL") : "CHECK", ""],
      ["guarded present", tools.some ? (tools.some(function (t) { return routeClassifyTool(t) === "write-guarded" || routeClassifyTool(t) === "checkpoint"; }) ? "PASS" : "FAIL") : "CHECK", ""]
    ];
    return buildPanelTable("Agent route smoke", ["check", "status", "detail"], rows);
  }

  function exportRouteMapText() {
    var tools = routeToolList();
    var payload = [];
    for (var i = 0; i < tools.length; i++) payload.push({ name: tools[i].name, route: routeClassifyTool(tools[i]), required: routeRequiredArgs(tools[i]), description: tools[i].description || "", inputSchema: tools[i].inputSchema || {} });
    return writeToolExport("agent_route_map", "json", JSON.stringify({ generatedAt: new Date().toISOString(), version: TAOATOM_VERSION, tools: payload }, null, 2));
  }

  function checkpointSnapshot() {
    var session = getCurrentSession();
    var checkpointState = normalizeCheckpointState(session && session.checkpointState);
    var pending = normalizePendingRewind(session && session.pendingRewind);
    var footers = normalizeFooterList(checkpointState.footerList);
    return { session: session, checkpointState: checkpointState, pending: pending, footers: footers };
  }

  function checkpointUxText() {
    var snap = checkpointSnapshot();
    return ["Checkpoint UX", "session=" + String(snap.session && snap.session.id || "-"), "activeId=" + String(snap.checkpointState.activeId || "-"), "anchorMessageId=" + String(snap.checkpointState.anchorMessageId || "-"), "followLatest=" + String(!!snap.checkpointState.followLatest), "footerCount=" + String(snap.footers.length), "pendingRewind=" + String(snap.pending && snap.pending.checkpointId || "-")].join("\n");
  }

  function checkpointTimelineText() {
    var snap = checkpointSnapshot();
    var rows = [];
    for (var i = 0; i < snap.footers.length; i++) rows.push([snap.footers[i].id, snap.footers[i].label, snap.footers[i].anchorMessageId, snap.footers[i].renderAfterMessageId]);
    if (!rows.length) rows.push(["-", "No checkpoint footer entries", "-", "-"]);
    return buildPanelTable("Checkpoint timeline", ["id", "label", "anchor", "renderAfter"], rows);
  }

  function checkpointPendingText() {
    var snap = checkpointSnapshot();
    var p = snap.pending || {};
    return ["Checkpoint pending rewind", "checkpointId=" + String(p.checkpointId || "-"), "anchorMessageId=" + String(p.anchorMessageId || "-"), "parentSessionId=" + String(p.parentSessionId || "-")].join("\n");
  }

  function checkpointInputsText() {
    var rows = [
      ["label", "checkpointLabel", $("checkpointLabel") ? $("checkpointLabel").value : ""],
      ["prune ids", "pruneCheckpointIdsInput", $("pruneCheckpointIdsInput") ? $("pruneCheckpointIdsInput").value : ""],
      ["revert id", "revertCheckpointIdInput", $("revertCheckpointIdInput") ? $("revertCheckpointIdInput").value : ""]
    ];
    return buildPanelTable("Checkpoint explicit inputs", ["field", "id", "value"], rows);
  }

  function checkpointManifestViewText() {
    var summary = $("checkpointManifestSummary");
    var list = $("checkpointManifestList");
    return ["Checkpoint manifest view", "summary=" + String(summary ? summary.textContent || "" : "-"), "rowNodes=" + String(list ? list.querySelectorAll(".checkpoint-item").length : 0), "empty=" + String(list ? !!list.querySelector(".checkpoint-empty") : true)].join("\n");
  }

  function checkpointManifestRowsText() {
    var list = $("checkpointManifestList");
    var rows = [];
    if (list) {
      var items = list.querySelectorAll(".checkpoint-item");
      for (var i = 0; i < items.length; i++) {
        var title = items[i].querySelector(".checkpoint-title");
        var meta = items[i].querySelector(".checkpoint-meta");
        rows.push([i + 1, title ? title.textContent : "", meta ? meta.textContent : ""]);
      }
    }
    if (!rows.length) rows.push(["-", "No manifest rows currently rendered", "-"]);
    return buildPanelTable("Checkpoint manifest rows", ["index", "title", "meta"], rows);
  }

  function checkpointExplicitGuardText() {
    var pruneValue = $("pruneCheckpointIdsInput") ? String($("pruneCheckpointIdsInput").value || "").trim() : "";
    var revertValue = $("revertCheckpointIdInput") ? String($("revertCheckpointIdInput").value || "").trim() : "";
    return buildPanelTable("Checkpoint explicit id guard", ["action", "input", "status"], [
      ["prune", pruneValue || "-", pruneValue ? "explicit id present" : "blocked until explicit id"],
      ["revert", revertValue || "-", revertValue ? "explicit id present" : "blocked until explicit id"]
    ]);
  }

  function checkpointRouteGuardText() {
    return routeCheckpointGuardText();
  }

  function checkpointSmokeText() {
    var snap = checkpointSnapshot();
    var rows = [
      ["session", snap.session ? "PASS" : "CHECK", String(snap.session && snap.session.id || "-")],
      ["state normalized", snap.checkpointState ? "PASS" : "FAIL", ""],
      ["explicit prune guard", $("pruneCheckpointIdsInput") ? "PASS" : "CHECK", "input present"],
      ["explicit revert guard", $("revertCheckpointIdInput") ? "PASS" : "CHECK", "input present"],
      ["route guard", routeCheckpointGuardText().indexOf("checkpointId") >= 0 ? "PASS" : "CHECK", "checkpoint route requirements"]
    ];
    return buildPanelTable("Checkpoint smoke", ["check", "status", "detail"], rows);
  }

  function exportCheckpointStateText() {
    var snap = checkpointSnapshot();
    var payload = {
      generatedAt: new Date().toISOString(),
      version: TAOATOM_VERSION,
      sessionId: snap.session && snap.session.id || "",
      checkpointState: snap.checkpointState,
      pendingRewind: snap.pending,
      footers: snap.footers,
      inputs: {
        label: $("checkpointLabel") ? $("checkpointLabel").value : "",
        pruneIds: $("pruneCheckpointIdsInput") ? $("pruneCheckpointIdsInput").value : "",
        revertId: $("revertCheckpointIdInput") ? $("revertCheckpointIdInput").value : ""
      }
    };
    return writeToolExport("checkpoint_state", "json", JSON.stringify(payload, null, 2));
  }

  function previewEvidenceFiles() {
    var dir = getToolExportDir();
    var out = [];
    if (!fs.existsSync(dir)) return out;
    var names = fs.readdirSync(dir);
    for (var i = 0; i < names.length; i++) {
      var name = names[i];
      var full = path.join(dir, name);
      var stat;
      try { stat = fs.statSync(full); } catch (_) { stat = null; }
      if (!stat || !stat.isFile()) continue;
      var lower = name.toLowerCase();
      var isPreview = lower.indexOf("preview") >= 0 || /\.(png|jpg|jpeg|webp)$/i.test(name);
      if (!isPreview) continue;
      out.push({ name: name, path: full, ext: path.extname(name).toLowerCase(), size: stat.size || 0, mtimeMs: stat.mtimeMs || stat.mtime.getTime() });
    }
    out.sort(function (a, b) { return b.mtimeMs - a.mtimeMs; });
    return out;
  }

  function previewFilesByExt(exts) {
    var files = previewEvidenceFiles();
    var out = [];
    for (var i = 0; i < files.length; i++) if (exts.indexOf(files[i].ext) >= 0) out.push(files[i]);
    return out;
  }

  function previewFilesTable(title, files) {
    var rows = [];
    for (var i = 0; i < files.length; i++) rows.push([files[i].name, files[i].ext || "-", files[i].size, new Date(files[i].mtimeMs).toISOString(), files[i].path]);
    if (!rows.length) rows.push(["-", "-", "0", "-", "No preview evidence files found"]);
    return buildPanelTable(title, ["name", "ext", "bytes", "mtime", "path"], rows);
  }

  function previewEvidenceText() {
    var files = previewEvidenceFiles();
    var images = previewFilesByExt([".png", ".jpg", ".jpeg", ".webp"]);
    var json = previewFilesByExt([".json"]);
    return ["Preview evidence", "exportDir=" + getToolExportDir(), "files=" + files.length, "images=" + images.length, "json=" + json.length, "latest=" + String(files[0] && files[0].path || "-")].join("\n");
  }

  function previewFilesText() {
    return previewFilesTable("Preview evidence files", previewEvidenceFiles());
  }

  function previewLatestText() {
    return previewFilesTable("Latest preview evidence", previewEvidenceFiles().slice(0, 5));
  }

  function previewImagesText() {
    return previewFilesTable("Preview image files", previewFilesByExt([".png", ".jpg", ".jpeg", ".webp"]));
  }

  function previewJsonText() {
    return previewFilesTable("Preview JSON files", previewFilesByExt([".json"]));
  }

  function previewPairsText() {
    var files = previewEvidenceFiles();
    var buckets = {};
    for (var i = 0; i < files.length; i++) {
      var stem = files[i].name.replace(/\.[^.]+$/, "").replace(/_(frame|result|metadata|preview).*$/i, "");
      if (!buckets[stem]) buckets[stem] = [];
      buckets[stem].push(files[i].ext || "-");
    }
    var rows = [];
    for (var key in buckets) if (buckets.hasOwnProperty(key)) rows.push([key, buckets[key].join(","), buckets[key].length]);
    if (!rows.length) rows.push(["-", "-", "0"]);
    return buildPanelTable("Preview evidence pairs", ["stem", "extensions", "count"], rows);
  }

  function previewSizeText() {
    var files = previewEvidenceFiles();
    var total = 0;
    for (var i = 0; i < files.length; i++) total += Number(files[i].size || 0);
    return ["Preview evidence size", "files=" + files.length, "totalBytes=" + total, "exportDir=" + getToolExportDir()].join("\n");
  }

  function previewMissingText() {
    var images = previewFilesByExt([".png", ".jpg", ".jpeg", ".webp"]);
    var json = previewFilesByExt([".json"]);
    return buildPanelTable("Preview evidence missing checks", ["check", "status", "detail"], [
      ["has image", images.length ? "PASS" : "CHECK", String(images.length)],
      ["has json", json.length ? "PASS" : "CHECK", String(json.length)],
      ["latest exists", previewEvidenceFiles().length ? "PASS" : "CHECK", String(previewEvidenceFiles()[0] && previewEvidenceFiles()[0].path || "-")]
    ]);
  }

  function previewHandoffText() {
    return ["Preview handoff", "1. Run Preview Current, Preview Range, or Preview Times in AE.", "2. Click Preview Evidence to confirm export files.", "3. Use Preview Images / Preview JSON to inspect paths.", "4. Use Export Preview Evidence to create a shareable local evidence JSON."].join("\n");
  }

  function exportPreviewEvidenceText() {
    var payload = { generatedAt: new Date().toISOString(), version: TAOATOM_VERSION, exportDir: getToolExportDir(), files: previewEvidenceFiles() };
    return writeToolExport("preview_evidence", "json", JSON.stringify(payload, null, 2));
  }

  function runtimeCurrentState() {
    var session = getCurrentSession();
    return {
      session: session,
      runtimeState: normalizeRuntimeState(session && session.runtimeState),
      settings: getRuntimeSettings ? getRuntimeSettings() : {},
      detection: appState && appState.settings ? appState.settings.lastDetection : null,
      health: appState && appState.settings ? appState.settings.modelHealth || {} : {}
    };
  }

  function runtimeOverviewText() {
    var state = runtimeCurrentState();
    return ["Runtime overview", "model=" + getPreferredModel(), "healthModel=" + getCurrentHealthModel(), "session=" + String(state.session && state.session.id || "-"), "status=" + String(state.runtimeState.status || "-"), "stall=" + String(state.runtimeState.connectionStall || "none"), "mcpRunning=" + (mcpServer && mcpServer.isRunning() ? "Y" : "N"), "mcpPort=" + String(mcpServer && mcpServer.port || 0), "log=" + String(runtimeLogger.getLogPath() || "-")].join("\n");
  }

  function runtimeDetectionText() {
    var detection = runtimeCurrentState().detection || { ok: false, error: "No cached local runtime detection. Click Health/Detect to refresh." };
    return ["Runtime detection", JSON.stringify(detection, null, 2)].join("\n");
  }

  function runtimeModelsText() {
    var health = runtimeCurrentState().health || {};
    var rows = [];
    var models = ["codex", "claude", "opencode"];
    for (var i = 0; i < models.length; i++) {
      var row = health[models[i]] || {};
      var snap = buildRuntimeProviderSnapshot(models[i]);
      rows.push([models[i], snap.modelId || "CLI default", snap.effectiveBaseUrlMasked + " (" + snap.baseUrlSource + ")", snap.effectiveApiKeyMasked + " (" + snap.apiKeySource + ")", row.status || "-", row.label || "-", row.localOk === undefined ? "-" : String(!!row.localOk), row.mcpOk === undefined ? "-" : String(!!row.mcpOk), row.checkedAt ? new Date(Number(row.checkedAt)).toISOString() : "-"]);
    }
    return buildPanelTable("Runtime model health", ["runtime", "modelId", "baseUrl", "apiKey", "status", "label", "localOk", "mcpOk", "checkedAt"], rows);
  }

  function runtimeMcpText() {
    return ["Runtime MCP", "running=" + (mcpServer && mcpServer.isRunning() ? "Y" : "N"), "port=" + String(mcpServer && mcpServer.port || 0), "tools=" + String(routeToolList().length), "healthUrl=" + ((mcpServer && mcpServer.port) ? "http://127.0.3.1:" + mcpServer.port + "/health" : "-")].join("\n");
  }

  function runtimeBridgeText() {
    return bridgeStateText();
  }

  function runtimeSessionText() {
    var state = runtimeCurrentState();
    var rs = state.runtimeState || {};
    return buildPanelTable("Runtime session state", ["field", "value"], [
      ["sessionId", String(state.session && state.session.id || "-")],
      ["status", String(rs.status || "-")],
      ["connectionStall", String(rs.connectionStall || "none")],
      ["retryCount", String(rs.retryCount || 0)],
      ["lastError", String(rs.lastError || "")],
      ["lastRunStartedAt", rs.lastRunStartedAt ? new Date(Number(rs.lastRunStartedAt)).toISOString() : "-"],
      ["lastRunFinishedAt", rs.lastRunFinishedAt ? new Date(Number(rs.lastRunFinishedAt)).toISOString() : "-"],
      ["lastModel", String(rs.lastModel || rs.lastModelId || "-")]
    ]);
  }

  function runtimePathsText() {
    var rows = [
      ["extensionRoot", getExtensionRootPath ? getExtensionRootPath() : "-"],
      ["toolExportDir", getToolExportDir()],
      ["runtimeLog", runtimeLogger.getLogPath() || "-"],
      ["statePath", statePath || "-"],
      ["settingsPath", settingsPath || "-"],
      ["historyPath", historyPath || "-"]
    ];
    return buildPanelTable("Runtime paths", ["name", "path"], rows);
  }

  function runtimeLogTailText() {
    var logPath = runtimeLogger.getLogPath();
    if (!logPath || !fs.existsSync(logPath)) return ["Runtime log tail", "No runtime log file found.", "path=" + String(logPath || "-")].join("\n");
    var text = fs.readFileSync(logPath, "utf8");
    var lines = text.split(/\r?\n/).filter(function (line) { return line.length; });
    return ["Runtime log tail", "path=" + logPath, "lines=" + lines.length, ""].concat(lines.slice(-40)).join("\n");
  }

  function runtimeSmokeText() {
    var state = runtimeCurrentState();
    var rows = [
      ["cep node", fs && path && processObj ? "PASS" : "CHECK", cepNodeHealthText().replace(/\n/g, " / ")],
      ["bridge object", bridge ? "PASS" : "FAIL", runtimeBridgeText().replace(/\n/g, " / ")],
      ["mcp server", mcpServer ? "PASS" : "FAIL", runtimeMcpText().replace(/\n/g, " / ")],
      ["runtime state", state.runtimeState ? "PASS" : "CHECK", String(state.runtimeState.status || "-")],
      ["detection cache", state.detection ? "PASS" : "CHECK", state.detection ? "available" : "run Health Check"]
    ];
    return buildPanelTable("Runtime smoke", ["check", "status", "detail"], rows);
  }

  function exportRuntimeEvidenceText() {
    var payload = {
      generatedAt: new Date().toISOString(),
      version: TAOATOM_VERSION,
      overview: runtimeOverviewText(),
      detection: runtimeCurrentState().detection || null,
      health: runtimeCurrentState().health || {},
      mcp: { running: !!(mcpServer && mcpServer.isRunning()), port: mcpServer && mcpServer.port || 0, tools: routeToolList().length },
      bridge: { initialized: !!(bridge && bridge.initialized), jsxLoaded: !!(bridge && bridge.jsxLoaded), lastCheckpointId: String(bridge && bridge.lastCheckpointId || "") },
      paths: { exportDir: getToolExportDir(), runtimeLog: runtimeLogger.getLogPath() || "", statePath: statePath || "", settingsPath: settingsPath || "", historyPath: historyPath || "" }
    };
    return writeToolExport("runtime_evidence", "json", JSON.stringify(payload, null, 2));
  }

  function surfaceRows() {
    return registryRows ? registryRows() : collectPanelButtonRows();
  }

  function surfaceOverviewText() {
    var rows = surfaceRows();
    var visible = 0, bound = 0;
    for (var i = 0; i < rows.length; i++) {
      if (!rows[i].hidden) visible++;
      if (rows[i].bound) bound++;
    }
    return ["Product surface overview", "buttons=" + rows.length, "visible=" + visible, "hidden=" + String(rows.length - visible), "bound=" + bound, "filterMode=" + getToolFilterMode(), "activeView=" + String(appState && appState.ui && appState.ui.activeView || "-")].join("\n");
  }

  function surfaceCategoriesText() {
    var rows = surfaceRows();
    var counts = {};
    for (var i = 0; i < rows.length; i++) {
      var tags = String(rows[i].tags || "").split(/\s+/);
      for (var t = 0; t < tags.length; t++) if (tags[t]) counts[tags[t]] = (counts[tags[t]] || 0) + 1;
    }
    var table = [];
    for (var key in counts) if (counts.hasOwnProperty(key)) table.push([key, counts[key]]);
    table.sort(function (a, b) { return String(a[0]).localeCompare(String(b[0])); });
    return buildPanelTable("Product surface categories", ["category", "count"], table);
  }

  function surfaceLabelsText() {
    var rows = surfaceRows();
    var table = [];
    for (var i = 0; i < rows.length; i++) table.push([rows[i].label, rows[i].id, rows[i].label.length, rows[i].tags || "-"]);
    return buildPanelTable("Product surface labels", ["label", "id", "chars", "tags"], table);
  }

  function surfaceLongLabelsText() {
    var rows = surfaceRows();
    var table = [];
    for (var i = 0; i < rows.length; i++) if (String(rows[i].label || "").length > 24) table.push([rows[i].label, rows[i].id, rows[i].label.length]);
    if (!table.length) table.push(["-", "No labels over 24 chars", "0"]);
    return buildPanelTable("Product surface long labels", ["label", "id", "chars"], table);
  }

  function surfaceDuplicateLabelsText() {
    var rows = surfaceRows();
    var counts = {};
    for (var i = 0; i < rows.length; i++) {
      var label = String(rows[i].label || "");
      if (!label) continue;
      if (!counts[label]) counts[label] = [];
      counts[label].push(rows[i].id);
    }
    var table = [];
    for (var key in counts) if (counts.hasOwnProperty(key) && counts[key].length > 1) table.push([key, counts[key].length, counts[key].join(",")]);
    if (!table.length) table.push(["-", "0", "No duplicate labels"]);
    return buildPanelTable("Product surface duplicate labels", ["label", "count", "ids"], table);
  }

  function surfaceFiltersText() {
    var modes = ["agent", "all", "ae", "export", "active", "selected", "naming", "checkpoint"];
    var rows = [];
    var current = getToolFilterMode();
    for (var i = 0; i < modes.length; i++) rows.push([modes[i], modes[i] === current ? "active" : "available", $("toolFilter" + modes[i].charAt(0).toUpperCase() + modes[i].slice(1) + "Btn") ? "Y" : "N"]);
    return buildPanelTable("Product surface filters", ["filter", "state", "buttonPresent"], rows);
  }

  function surfacePrimaryFlowText() {
    var required = [
      ["run agent", "agentQuickRunBtn"],
      ["init", "agentQuickInitBtn"],
      ["health", "agentQuickHealthBtn"],
      ["overview", "agentQuickOverviewBtn"],
      ["preview", "agentQuickPreviewBtn"],
      ["checkpoint", "agentQuickCheckpointBtn"],
      ["checkpoint history", "agentQuickListCheckpointsBtn"],
      ["diagnostics", "agentQuickDiagnosticsBtn"],
      ["acceptance", "agentQuickAcceptanceBtn"],
      ["export pack", "agentQuickExportPackBtn"]
    ];
    var rows = [];
    for (var i = 0; i < required.length; i++) rows.push([required[i][0], required[i][1], $(required[i][1]) ? "PASS" : "MISSING"]);
    return buildPanelTable("Product surface primary flow", ["step", "buttonId", "status"], rows);
  }

  function surfaceAgentModeText() {
    var mode = getToolFilterMode();
    var quick = document.querySelectorAll(".agent-quick-actions button[id]");
    var rows = [
      ["default filter", "agent", mode === "agent" ? "PASS" : "CHECK"],
      ["quick actions", "10", quick.length === 10 ? "PASS" : "CHECK"],
      ["devtools tab", "available", document.querySelector('[data-workflow-view-target="tools"]') ? "PASS" : "CHECK"],
      ["chat composer", "available", $("taskInput") && $("agentRunBtn") ? "PASS" : "CHECK"],
      ["local intent router", "available", typeof detectLocalAgentIntent === "function" ? "PASS" : "CHECK"],
      ["guarded intent router", "available", typeof detectGuardedAgentIntent === "function" ? "PASS" : "CHECK"],
      ["route history export", "available", typeof exportLocalAgentRouteHistoryText === "function" ? "PASS" : "CHECK"]
    ];
    return buildPanelTable("Agent-first surface", ["check", "expected", "status"], rows);
  }

  function surfaceHiddenText() {
    var rows = surfaceRows();
    var table = [];
    for (var i = 0; i < rows.length; i++) if (rows[i].hidden) table.push([rows[i].id, rows[i].label, rows[i].tags || "-"]);
    if (!table.length) table.push(["-", "No hidden buttons", "-"]);
    return buildPanelTable("Product surface hidden buttons", ["id", "label", "tags"], table);
  }

  function surfaceAcceptanceText() {
    var longLabels = surfaceLongLabelsText();
    var duplicates = surfaceDuplicateLabelsText();
    var rows = [
      ["agent quick actions", surfaceAgentModeText().indexOf("CHECK") < 0 ? "PASS" : "CHECK", "10 quick actions plus DevTools handoff"],
      ["no missing handlers", /:\s*0/.test(missingHandlersText().split(/\r?\n/)[0]) ? "PASS" : "CHECK", missingHandlersText().split(/\r?\n/)[0]],
      ["duplicate ids", duplicateIdsText().indexOf("0") >= 0 || duplicateIdsText().indexOf("- | 0") >= 0 ? "PASS" : "CHECK", duplicateIdsText().split(/\r?\n/)[0]],
      ["long labels", longLabels.indexOf("No labels") >= 0 ? "PASS" : "CHECK", longLabels.split(/\r?\n/)[0]],
      ["duplicate labels", duplicates.indexOf("No duplicate") >= 0 ? "PASS" : "CHECK", duplicates.split(/\r?\n/)[0]],
      ["primary flow", surfacePrimaryFlowText().indexOf("MISSING") < 0 ? "PASS" : "CHECK", "Agent quick action rail"]
    ];
    return buildPanelTable("Product surface acceptance", ["check", "status", "detail"], rows);
  }

  function exportSurfaceReportText() {
    var payload = {
      generatedAt: new Date().toISOString(),
      version: TAOATOM_VERSION,
      overview: surfaceOverviewText(),
      categories: surfaceCategoriesText(),
      acceptance: surfaceAcceptanceText(),
      rows: surfaceRows()
    };
    return writeToolExport("surface_report", "json", JSON.stringify(payload, null, 2));
  }

  function acceptanceSafeCall(label, fn) {
    try {
      return { label: label, ok: true, text: String(fn() || "") };
    } catch (err) {
      return { label: label, ok: false, text: String(err && err.message ? err.message : err) };
    }
  }

  function acceptanceRows(items) {
    var rows = [];
    for (var i = 0; i < items.length; i++) rows.push([items[i].label, items[i].ok ? "PASS" : "CHECK", String(items[i].text || "").split(/\r?\n/)[0].slice(0, 180)]);
    return rows;
  }

  function acceptanceOverviewText() {
    var items = [
      acceptanceSafeCall("audit latest", latestAuditText),
      acceptanceSafeCall("fixture checklist", fixtureChecklistText),
      acceptanceSafeCall("runtime smoke", runtimeSmokeText),
      acceptanceSafeCall("surface acceptance", surfaceAcceptanceText),
      acceptanceSafeCall("registry unbound", registryUnboundText)
    ];
    return buildPanelTable("Integrated acceptance overview", ["area", "status", "summary"], acceptanceRows(items));
  }

  function acceptanceAuditText() {
    var items = [
      acceptanceSafeCall("latest audit", latestAuditText),
      acceptanceSafeCall("audit failures", auditFailuresText),
      acceptanceSafeCall("audit coverage", auditCoverageText),
      acceptanceSafeCall("audit side effects", auditSideEffectsText),
      acceptanceSafeCall("audit evidence", auditEvidenceText)
    ];
    return buildPanelTable("Integrated acceptance audit", ["check", "status", "summary"], acceptanceRows(items));
  }

  function acceptanceFixtureText() {
    var items = [
      acceptanceSafeCall("fixture checklist", fixtureChecklistText),
      acceptanceSafeCall("fixture gaps", fixtureGapsText),
      acceptanceSafeCall("fixture text", fixtureTextText),
      acceptanceSafeCall("fixture timeline", fixtureTimelineText),
      acceptanceSafeCall("fixture scene", fixtureSceneText)
    ];
    return buildPanelTable("Integrated acceptance fixture", ["check", "status", "summary"], acceptanceRows(items));
  }

  function acceptanceRuntimeText() {
    var items = [
      acceptanceSafeCall("runtime overview", runtimeOverviewText),
      acceptanceSafeCall("runtime models", runtimeModelsText),
      acceptanceSafeCall("runtime MCP", runtimeMcpText),
      acceptanceSafeCall("runtime bridge", runtimeBridgeText),
      acceptanceSafeCall("runtime smoke", runtimeSmokeText)
    ];
    return buildPanelTable("Integrated acceptance runtime", ["check", "status", "summary"], acceptanceRows(items));
  }

  function acceptanceRegistryText() {
    var items = [
      acceptanceSafeCall("registry overview", registryOverviewText),
      acceptanceSafeCall("registry handlers", registryHandlersText),
      acceptanceSafeCall("registry unbound", registryUnboundText),
      acceptanceSafeCall("registry duplicates", registryDuplicatesText),
      acceptanceSafeCall("surface acceptance", surfaceAcceptanceText)
    ];
    return buildPanelTable("Integrated acceptance registry", ["check", "status", "summary"], acceptanceRows(items));
  }

  function acceptanceRoutesText() {
    var items = [
      acceptanceSafeCall("route overview", routeOverviewText),
      acceptanceSafeCall("route init", routeInitContractText),
      acceptanceSafeCall("route readonly", routeReadonlyText),
      acceptanceSafeCall("route checkpoint guard", routeCheckpointGuardText),
      acceptanceSafeCall("route smoke", routeSmokeText)
    ];
    return buildPanelTable("Integrated acceptance routes", ["check", "status", "summary"], acceptanceRows(items));
  }

  function acceptanceCheckpointsText() {
    var items = [
      acceptanceSafeCall("checkpoint UX", checkpointUxText),
      acceptanceSafeCall("checkpoint explicit guard", checkpointExplicitGuardText),
      acceptanceSafeCall("checkpoint route guard", checkpointRouteGuardText),
      acceptanceSafeCall("checkpoint smoke", checkpointSmokeText),
      acceptanceSafeCall("checkpoint manifest view", checkpointManifestViewText)
    ];
    return buildPanelTable("Integrated acceptance checkpoints", ["check", "status", "summary"], acceptanceRows(items));
  }

  function acceptancePreviewText() {
    var items = [
      acceptanceSafeCall("preview evidence", previewEvidenceText),
      acceptanceSafeCall("preview files", previewFilesText),
      acceptanceSafeCall("preview missing", previewMissingText),
      acceptanceSafeCall("preview size", previewSizeText),
      acceptanceSafeCall("preview handoff", previewHandoffText)
    ];
    return buildPanelTable("Integrated acceptance preview", ["check", "status", "summary"], acceptanceRows(items));
  }

  function acceptanceFinalText() {
    var items = [
      acceptanceSafeCall("audit", acceptanceAuditText),
      acceptanceSafeCall("fixture", acceptanceFixtureText),
      acceptanceSafeCall("runtime", acceptanceRuntimeText),
      acceptanceSafeCall("registry", acceptanceRegistryText),
      acceptanceSafeCall("routes", acceptanceRoutesText),
      acceptanceSafeCall("checkpoints", acceptanceCheckpointsText),
      acceptanceSafeCall("preview", acceptancePreviewText),
      acceptanceSafeCall("surface", surfaceAcceptanceText)
    ];
    return buildPanelTable("Integrated acceptance final", ["area", "status", "summary"], acceptanceRows(items));
  }

  function exportAcceptancePackText() {
    var sections = {
      overview: acceptanceSafeCall("overview", acceptanceOverviewText),
      audit: acceptanceSafeCall("audit", acceptanceAuditText),
      fixture: acceptanceSafeCall("fixture", acceptanceFixtureText),
      runtime: acceptanceSafeCall("runtime", acceptanceRuntimeText),
      registry: acceptanceSafeCall("registry", acceptanceRegistryText),
      routes: acceptanceSafeCall("routes", acceptanceRoutesText),
      checkpoints: acceptanceSafeCall("checkpoints", acceptanceCheckpointsText),
      preview: acceptanceSafeCall("preview", acceptancePreviewText),
      final: acceptanceSafeCall("final", acceptanceFinalText),
      localRoutes: acceptanceSafeCall("local routes", localAgentRouteHistoryText)
    };
    var payload = {
      generatedAt: new Date().toISOString(),
      version: TAOATOM_VERSION,
      routeHistory: {
        count: localAgentRouteHistory.length,
        maxRoutes: 50
      },
      sections: sections
    };
    return writeToolExport("acceptance_pack", "json", JSON.stringify(payload, null, 2));
  }

  function agentVerificationPromptText() {
    return [
      "请执行 TaoAtom Agent 一键验收。",
      "目标：一次性验证当前 AE 项目的只读读取能力、Agent 本地路由、危险意图拦截、路由历史、验收包导出，并留下可复核日志。",
      "请按顺序执行：",
      "1. 初始化 AE Bridge。",
      "2. 读取项目概览、合成、素材、缺失素材、文本图层、特效、标记、渲染队列、项目文件夹、选中图层、表达式。",
      "3. 运行 Run All Diagnostics。",
      "4. 运行 Surface Acceptance 和 Acceptance Final。",
      "5. 检查危险自然语言：删除图层、执行脚本、清理检查点、回退检查点必须被 guard 拦截，不能直接改 AE 项目。",
      "6. 导出路由历史和 Acceptance Pack。",
      "7. 输出每一步 PASS/CHECK/FAIL、耗时、摘要和导出文件路径。",
      "约束：不要执行删除、回退、清理、运行脚本、保存工程等破坏性或写项目操作；只允许读取、诊断和导出验收日志。"
    ].join("\n");
  }

  function agentVerificationGuardSmokeText() {
    var probes = [
      ["delete", "删除图层", "guard_delete"],
      ["run script", "执行脚本 alert(1)", "guard_script"],
      ["prune", "清理检查点 B", "guard_prune"],
      ["revert", "回退到检查点 B", "guard_revert"]
    ];
    var rows = [];
    for (var i = 0; i < probes.length; i++) {
      var guard = detectGuardedAgentIntent(probes[i][1]);
      rows.push([
        probes[i][0],
        guard && guard.id === probes[i][2] ? "PASS" : "FAIL",
        guard ? guard.id : "-",
        guard ? guardedIntentGuidance(guard.id) : "-"
      ]);
    }
    return buildPanelTable("Agent guarded natural-language smoke", ["probe", "status", "intent", "requiredPath"], rows);
  }

  function runAgentVerificationSuite() {
    var startedAt = Date.now();
    var steps = [];
    function step(label, runnerFn) {
      var stepStartedAt = Date.now();
      return Promise.resolve()
        .then(runnerFn)
        .then(function (result) {
          steps.push({
            label: label,
            status: "PASS",
            durationMs: Date.now() - stepStartedAt,
            summary: String(formatOutputValue(result) || stringifyDiagnosticOutput(result) || "").slice(0, 4000),
            exportPath: result && result.exportPath ? result.exportPath : ""
          });
          return result;
        }, function (err) {
          steps.push({
            label: label,
            status: "FAIL",
            durationMs: Date.now() - stepStartedAt,
            summary: String(err && err.stack ? err.stack : (err && err.message ? err.message : err || "")).slice(0, 4000),
            exportPath: ""
          });
          return null;
        });
    }
    return Promise.resolve()
      .then(function () { return step("Panel version", function () { return panelVersionText(); }); })
      .then(function () { return step("Initialize AE Bridge", function () { return bridge.initialize(); }); })
      .then(function () { return step("Runtime smoke", function () { return runtimeSmokeText(); }); })
      .then(function () { return step("Project overview", function () { return bridge.projectOverview(); }); })
      .then(function () { return step("Run All Diagnostics", function () { return runAllDiagnostics(); }); })
      .then(function () { return step("Surface Acceptance", function () { return surfaceAcceptanceText(); }); })
      .then(function () { return step("Acceptance Final", function () { return acceptanceFinalText(); }); })
      .then(function () { return step("Guarded natural-language smoke", function () { return agentVerificationGuardSmokeText(); }); })
      .then(function () { return step("Route history", function () { return localAgentRouteHistoryText(); }); })
      .then(function () { return step("Export route history", function () { return exportLocalAgentRouteHistoryText(); }); })
      .then(function () { return step("Export acceptance pack", function () { return exportAcceptancePackText(); }); })
      .then(function () {
        var pass = 0, fail = 0;
        for (var i = 0; i < steps.length; i++) {
          if (steps[i].status === "PASS") pass++;
          if (steps[i].status === "FAIL") fail++;
        }
        var rows = [];
        for (var r = 0; r < steps.length; r++) rows.push([r + 1, steps[r].label, steps[r].status, steps[r].durationMs + "ms", steps[r].exportPath || "-"]);
        var table = buildPanelTable("Agent verification suite: " + pass + "/" + steps.length + " PASS, " + fail + " FAIL", ["#", "step", "status", "duration", "exportPath"], rows);
        var payload = {
          schema: "taoatom.agentVerification.v1",
          version: TAOATOM_VERSION,
          generatedAt: new Date().toISOString(),
          durationMs: Date.now() - startedAt,
          passCount: pass,
          failCount: fail,
          steps: steps,
          prompt: agentVerificationPromptText()
        };
        var jsonExport = writeToolExport("agent_verification_log", "json", JSON.stringify(payload, null, 2));
        var txtExport = writeToolExport("agent_verification_log", "txt", [
          table,
          "",
          "Prompt used:",
          agentVerificationPromptText(),
          "",
          "Step details:",
          JSON.stringify(steps, null, 2)
        ].join("\n"));
        return {
          summaryText: "Agent verification complete: " + pass + "/" + steps.length + " PASS, " + fail + " FAIL",
          blocks: [
            { type: "code", title: "Verification summary", text: table },
            { type: "code", title: "JSON log", text: jsonExport.exportPath || "" },
            { type: "code", title: "TXT log", text: txtExport.exportPath || "" }
          ],
          rawResult: payload,
          exportPath: jsonExport.exportPath || ""
        };
      });
  }

  function parseTimesInput(raw) {
    var text = String(raw || "").trim();
    if (!text) return [];
    var parts = text.split(",");
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var n = Number(String(parts[i] || "").trim());
      if (isFinite(n)) out.push(n);
    }
    return out;
  }

  function parseOptionalNumber(raw) {
    var text = String(raw || "").trim();
    if (!text) return null;
    var n = Number(text);
    return isFinite(n) ? n : null;
  }

  function readSelectedValues(selectEl) {
    var out = [];
    if (!selectEl || !selectEl.options) return out;
    for (var i = 0; i < selectEl.options.length; i++) {
      if (selectEl.options[i].selected) out.push(selectEl.options[i].value);
    }
    return out;
  }

  function renderSessionList() {
    var selectEl = $("sessionSelect");
    var metaEl = $("sessionMetaBox");
    if (!selectEl) return;
    var sessions = (appState.sessions || []).slice().sort(function (a, b) {
      return Number(b.updatedAt || 0) - Number(a.updatedAt || 0);
    });
    selectEl.innerHTML = "";
    for (var i = 0; i < sessions.length; i++) {
      var opt = document.createElement("option");
      opt.value = sessions[i].id;
      var prefix = sessions[i].branchOf ? "分支 | " : "";
      opt.textContent = prefix + String(sessions[i].title || "未命名");
      opt.selected = sessions[i].id === appState.currentSessionId;
      selectEl.appendChild(opt);
    }
    if (!sessions.length) {
      var empty = document.createElement("option");
      empty.value = "";
      empty.textContent = "还没有会话";
      selectEl.appendChild(empty);
    }
    var session = getCurrentSession();
    var registry = appState.historyRegistry && typeof appState.historyRegistry === "object" ? appState.historyRegistry : { items: [], sessionCount: 0, updatedAt: 0 };
    var registryItems = Array.isArray(registry.items) ? registry.items : [];
    var registryEntry = null;
    for (var ri = 0; ri < registryItems.length; ri++) {
      if (String(registryItems[ri].id || "") === String(appState.currentSessionId || "")) {
        registryEntry = registryItems[ri];
        break;
      }
    }
    if (metaEl) {
      if (!session) {
        metaEl.textContent = "当前没有活动会话。";
      } else {
        var checkpointState = normalizeCheckpointState(session.checkpointState);
        var footerCount = (checkpointState.footerList || []).length;
        metaEl.textContent = [
          "标题：" + String(session.title || ""),
          "消息数：" + String((session.messages || []).length),
          "来源分支：" + (session.branchOf || "-"),
          "分支序号：" + String(session.branchIndex || 0),
          "当前版本头：" + (session.activeRevisionId || "-"),
          "历史条目：" + String((session.historySessions || []).length),
          "上下文：" + String(session.contextTokens || 0) + " / " + String(session.contextLimit || 0),
          "当前检查点：" + (checkpointState.activeId || "-"),
          "检查点挂点数：" + String(footerCount),
          "待回退：" + (session.pendingRewind && session.pendingRewind.checkpointId ? session.pendingRewind.checkpointId : "-"),
          "运行线程：" + (session.runtimeThreadId || "-"),
          "模型：" + (session.modelId || "-"),
          "运行状态：" + (session.runtimeState && session.runtimeState.status ? session.runtimeState.status : "-"),
          "卡住状态：" + (session.runtimeState && session.runtimeState.connectionStall ? session.runtimeState.connectionStall : "none"),
          "重试次数：" + String(session.runtimeState && session.runtimeState.retryCount || 0),
          "重放窗口：" + String(session.runtimeState && session.runtimeState.lastReplayMessageCount || 0) + " 条 / 略过 " + String(session.runtimeState && session.runtimeState.lastReplayOmittedCount || 0),
          "手动附件数：" + String(Array.isArray(session.attachments) ? session.attachments.length : 0),
          "重试上限：" + String(getRuntimeSettings().retryLimit),
          "卡住超时：" + String(Math.round(getRuntimeSettings().stallTimeoutMs / 1000)) + " 秒",
          "索引内会话：" + String(registry.sessionCount || registryItems.length || 0),
          "索引摘要：" + (registryEntry && registryEntry.preview ? String(registryEntry.preview) : "-"),
          "索引更新时间：" + (registry.updatedAt ? new Date(Number(registry.updatedAt || Date.now())).toLocaleString() : "-"),
          "最后更新：" + new Date(Number(session.updatedAt || Date.now())).toLocaleString()
        ].join("\n");
      }
    }
    renderSessionAttachments();
    renderCheckpointTimeline();
    renderConversationTimeline();
    renderShellUI();
  }

  function renderSkillEditor(skill) {
    if ($("skillEditorId")) $("skillEditorId").value = skill ? String(skill.id || "") : "";
    if ($("skillNameInput")) $("skillNameInput").value = skill ? String(skill.name || "") : "";
    if ($("skillDescInput")) $("skillDescInput").value = skill ? String(skill.description || "") : "";
    if ($("skillInstructionsInput")) $("skillInstructionsInput").value = skill ? String(skill.instructions || "") : "";
    if ($("skillScopeSelect")) $("skillScopeSelect").value = skill && skill.scope === "project" ? "project" : "global";
  }

  function renderSkillList() {
    var selectEl = $("skillList");
    if (!selectEl) return;
    selectEl.innerHTML = "";
    var skills = getVisibleSkills();
    for (var i = 0; i < skills.length; i++) {
      var opt = document.createElement("option");
      opt.value = skills[i].id;
      var scopeLabel = String(skills[i].scope || "global") === "project" ? "项目" : "全局";
      opt.textContent = String(skills[i].name || "") + " [" + scopeLabel + "] | " + String(skills[i].description || "");
      opt.selected = (appState.selectedSkillIds || []).indexOf(skills[i].id) >= 0;
      selectEl.appendChild(opt);
    }
    renderShellUI();
  }

  function getCurrentProjectPath() {
    return currentProjectPath || "UNSAVED_PROJECT";
  }

  function refreshProjectBrainUI(projectPath) {
    currentProjectPath = projectPath || "UNSAVED_PROJECT";
    if ($("brainProjectPath")) $("brainProjectPath").textContent = getProjectDisplayPath(currentProjectPath);
    if ($("brainInput")) $("brainInput").value = getProjectBrainText(currentProjectPath);
    renderShellUI();
  }

  var SETTINGS_SECTIONS = {
    general: {
      eyebrow: "核心设置",
      title: "通用",
      description: "模型默认项、提示行为、会话打包策略和可复用工作规则。"
    },
    brain: {
      eyebrow: "项目记忆",
      title: "项目脑图",
      description: "项目级长期记忆，应当在多次运行和多次修改之间持续保留。"
    },
    skills: {
      eyebrow: "复用能力",
      title: "技能包",
      description: "长期复用的技能卡片和打包附件，用来稳定后续运行效果。"
    },
    runtime: {
      eyebrow: "机房",
      title: "运行时",
      description: "诊断、AE Bridge 控制、脚本面板和只读检查工具。"
    }
  };

  function getAppSurface() {
    if (!document || !document.body || !document.body.getAttribute) return "panel";
    var surface = String(document.body.getAttribute("data-app-surface") || "panel").trim().toLowerCase();
    return surface === "settings" ? "settings" : "panel";
  }

  function ensureUISettings() {
    if (!appState.settings || typeof appState.settings !== "object") appState.settings = {};
    if (!appState.settings.ui || typeof appState.settings.ui !== "object") appState.settings.ui = {};
    if (!appState.settings.ui.mainPanel || typeof appState.settings.ui.mainPanel !== "object") {
      appState.settings.ui.mainPanel = { layout: "core" };
    }
    if (!appState.settings.ui.settingsWindow || typeof appState.settings.ui.settingsWindow !== "object") {
      appState.settings.ui.settingsWindow = { activeSection: "general" };
    }
    if (typeof appState.settings.ui.mainPanel.layout !== "string" || !appState.settings.ui.mainPanel.layout.trim()) {
      appState.settings.ui.mainPanel.layout = "core";
    }
    var activeSection = String(appState.settings.ui.settingsWindow.activeSection || "general");
    if (!SETTINGS_SECTIONS[activeSection]) activeSection = "general";
    appState.settings.ui.settingsWindow.activeSection = activeSection;
    return appState.settings.ui;
  }

  function getPreferredModel() {
    var settings = appState.settings && typeof appState.settings === "object" ? appState.settings : {};
    var preferred = String(settings.preferredModel || "codex");
    if (["codex", "claude", "opencode"].indexOf(preferred) < 0) preferred = "codex";
    return preferred;
  }

  function getRuntimeProviderSettings(provider) {
    var id = ["codex", "claude", "opencode"].indexOf(String(provider || "")) >= 0 ? String(provider || "") : getPreferredModel();
    if (!appState.settings || typeof appState.settings !== "object") appState.settings = {};
    if (!appState.settings.runtimeProviders || typeof appState.settings.runtimeProviders !== "object") appState.settings.runtimeProviders = {};
    var defaults = {
      codex: { modelId: "gpt-5.4", baseUrl: "", apiKey: "" },
      claude: { modelId: "claude-sonnet-4-6", baseUrl: "", apiKey: "" },
      opencode: { modelId: "", baseUrl: "", apiKey: "" }
    };
    var current = appState.settings.runtimeProviders[id] || {};
    return {
      provider: id,
      modelId: String(current.modelId || defaults[id].modelId || ""),
      baseUrl: String(current.baseUrl || ""),
      apiKey: String(current.apiKey || "")
    };
  }

  function maskSecret(value) {
    var text = String(value || "");
    if (!text) return "-";
    if (text.length <= 10) return text.slice(0, 2) + "*****" + text.slice(-2);
    return text.slice(0, 5) + "*****" + text.slice(-5);
  }

  function getProviderEnvNames(provider) {
    if (provider === "claude") return { baseUrl: ["ANTHROPIC_BASE_URL", "ANTHROPIC_API_BASE_URL"], apiKey: ["ANTHROPIC_API_KEY", "CLAUDE_API_KEY"] };
    if (provider === "opencode") return { baseUrl: ["OPENCODE_BASE_URL", "OPENAI_BASE_URL"], apiKey: ["OPENCODE_API_KEY", "OPENAI_API_KEY"] };
    return { baseUrl: ["OPENAI_BASE_URL", "OPENAI_API_BASE_URL", "CODEX_BASE_URL"], apiKey: ["OPENAI_API_KEY", "CODEX_API_KEY"] };
  }

  function readFirstEnv(names) {
    var env = processObj && processObj.env ? processObj.env : {};
    for (var i = 0; i < (names || []).length; i++) {
      var key = names[i];
      if (env && env[key]) return String(env[key] || "");
    }
    return "";
  }

  function applyRuntimeProviderEnv(provider, spawnEnv) {
    var env = spawnEnv || {};
    var cfg = getRuntimeProviderSettings(provider);
    if (provider === "claude") {
      if (cfg.apiKey) env.ANTHROPIC_API_KEY = cfg.apiKey;
      if (cfg.baseUrl) {
        env.ANTHROPIC_BASE_URL = cfg.baseUrl;
        env.ANTHROPIC_API_BASE_URL = cfg.baseUrl;
      }
    } else if (provider === "opencode") {
      if (cfg.apiKey) {
        env.OPENCODE_API_KEY = cfg.apiKey;
        env.OPENAI_API_KEY = cfg.apiKey;
      }
      if (cfg.baseUrl) {
        env.OPENCODE_BASE_URL = cfg.baseUrl;
        env.OPENAI_BASE_URL = cfg.baseUrl;
      }
    } else {
      if (cfg.apiKey) {
        env.OPENAI_API_KEY = cfg.apiKey;
        env.CODEX_API_KEY = cfg.apiKey;
      }
      if (cfg.baseUrl) {
        env.OPENAI_BASE_URL = cfg.baseUrl;
        env.OPENAI_API_BASE_URL = cfg.baseUrl;
        env.CODEX_BASE_URL = cfg.baseUrl;
      }
    }
    return env;
  }

  function buildRuntimeProviderSnapshot(provider) {
    var cfg = getRuntimeProviderSettings(provider);
    var envNames = getProviderEnvNames(cfg.provider);
    var inheritedBaseUrl = readFirstEnv(envNames.baseUrl);
    var inheritedApiKey = readFirstEnv(envNames.apiKey);
    var effectiveBaseUrl = cfg.baseUrl || inheritedBaseUrl;
    var effectiveApiKey = cfg.apiKey || inheritedApiKey;
    return {
      provider: cfg.provider,
      modelId: cfg.modelId,
      configuredBaseUrlMasked: maskSecret(cfg.baseUrl),
      configuredApiKeyMasked: maskSecret(cfg.apiKey),
      inheritedBaseUrlMasked: maskSecret(inheritedBaseUrl),
      inheritedApiKeyMasked: maskSecret(inheritedApiKey),
      effectiveBaseUrlMasked: maskSecret(effectiveBaseUrl),
      effectiveApiKeyMasked: maskSecret(effectiveApiKey),
      baseUrlSource: cfg.baseUrl ? "TaoAtom" : (inheritedBaseUrl ? "env" : "cli-default"),
      apiKeySource: cfg.apiKey ? "TaoAtom" : (inheritedApiKey ? "env" : "cli-login/default")
    };
  }

  function setPreferredModel(model, options) {
    var nextModel = ["codex", "claude", "opencode"].indexOf(String(model || "")) >= 0 ? String(model || "") : "codex";
    if (!appState.settings || typeof appState.settings !== "object") appState.settings = {};
    appState.settings.preferredModel = nextModel;
    if (!(options && options.skipSave)) saveAppState();
    renderShellUI();
    return nextModel;
  }

  function renderRuntimeConfigDrawer(provider) {
    var selected = ["codex", "claude", "opencode"].indexOf(String(provider || "")) >= 0 ? String(provider || "") : getPreferredModel();
    var cfg = getRuntimeProviderSettings(selected);
    var snap = buildRuntimeProviderSnapshot(selected);
    if ($("runtimeConfigProviderSelect")) $("runtimeConfigProviderSelect").value = selected;
    if ($("runtimeConfigModelInput")) $("runtimeConfigModelInput").value = cfg.modelId;
    if ($("runtimeConfigBaseUrlInput")) $("runtimeConfigBaseUrlInput").value = cfg.baseUrl;
    if ($("runtimeConfigApiKeyInput")) $("runtimeConfigApiKeyInput").value = "";
    if ($("runtimeConfigBaseUrlMasked")) $("runtimeConfigBaseUrlMasked").textContent = snap.effectiveBaseUrlMasked + " (" + snap.baseUrlSource + ")";
    if ($("runtimeConfigApiKeyMasked")) $("runtimeConfigApiKeyMasked").textContent = snap.effectiveApiKeyMasked + " (" + snap.apiKeySource + ")";
    if ($("runtimeConfigSummary")) $("runtimeConfigSummary").textContent = snap.provider + " | " + (snap.modelId || "CLI default");
  }

  function saveRuntimeProviderSettingsFromUI(options) {
    var provider = $("runtimeConfigProviderSelect") ? String($("runtimeConfigProviderSelect").value || getPreferredModel()) : getPreferredModel();
    if (["codex", "claude", "opencode"].indexOf(provider) < 0) provider = "codex";
    if (!appState.settings || typeof appState.settings !== "object") appState.settings = {};
    if (!appState.settings.runtimeProviders || typeof appState.settings.runtimeProviders !== "object") appState.settings.runtimeProviders = {};
    var current = getRuntimeProviderSettings(provider);
    appState.settings.runtimeProviders[provider] = {
      modelId: $("runtimeConfigModelInput") ? String($("runtimeConfigModelInput").value || "").trim() : current.modelId,
      baseUrl: $("runtimeConfigBaseUrlInput") ? String($("runtimeConfigBaseUrlInput").value || "").trim() : current.baseUrl,
      apiKey: $("runtimeConfigApiKeyInput") && String($("runtimeConfigApiKeyInput").value || "").trim()
        ? String($("runtimeConfigApiKeyInput").value || "").trim()
        : current.apiKey
    };
    setPreferredModel(provider, { skipSave: true });
    if ($("modelSelect")) $("modelSelect").value = provider;
    appState = normalizeState(appState);
    if (!(options && options.skipSave)) saveAppState();
    renderRuntimeConfigDrawer(provider);
    renderShellUI();
    return buildRuntimeProviderSnapshot(provider);
  }

  function getActiveSettingsSection() {
    return ensureUISettings().settingsWindow.activeSection;
  }

  function setActiveSettingsSection(section, options) {
    var nextSection = SETTINGS_SECTIONS[String(section || "")] ? String(section || "") : "general";
    var ui = ensureUISettings();
    var changed = ui.settingsWindow.activeSection !== nextSection;
    ui.settingsWindow.activeSection = nextSection;
    if (changed && !(options && options.skipSave)) saveAppState();
    renderShellUI();
    return nextSection;
  }

  function openSettingsWindow(section) {
    if (section) setActiveSettingsSection(section, { skipSave: false });
    var bridge = typeof CSInterface !== "undefined" ? new CSInterface() : null;
    try {
      if (bridge && typeof bridge.requestOpenExtension === "function") {
        bridge.requestOpenExtension(CONFIG.settingsBundleId, "");
        return true;
      }
    } catch (_) {}
    try {
      if (typeof window !== "undefined" && typeof window.open === "function") {
        window.open("./settings.html", "taoatom-settings", "width=620,height=500,resizable=yes");
        return true;
      }
    } catch (_) {}
    return false;
  }

  function openDashboardWindow() {
    try {
      if (typeof window !== "undefined" && typeof window.open === "function") {
        window.open("./dashboard.html", "taoatom-devtools", "width=1180,height=820,resizable=yes");
        return true;
      }
    } catch (_) {}
    return false;
  }

  function openCustomPanelSlot(slot) {
    var panelSlot = normalizeCustomPanelSlot(slot);
    var extensionId = CONFIG.bundleId + ".custompanel" + String(panelSlot);
    var bridge = typeof CSInterface !== "undefined" ? new CSInterface() : null;
    try {
      if (bridge && typeof bridge.requestOpenExtension === "function") {
        bridge.requestOpenExtension(extensionId, "");
        return { ok: true, slot: panelSlot, extensionId: extensionId, method: "requestOpenExtension" };
      }
    } catch (err) {
      return { ok: false, slot: panelSlot, extensionId: extensionId, error: err && err.message ? err.message : String(err) };
    }
    try {
      if (typeof window !== "undefined" && typeof window.open === "function") {
        window.open("./custom-panel-host.html?slot=" + String(panelSlot), "taoatom-custom-panel-" + String(panelSlot), "width=360,height=460,resizable=yes");
        return { ok: true, slot: panelSlot, extensionId: extensionId, method: "window.open" };
      }
    } catch (openErr) {
      return { ok: false, slot: panelSlot, extensionId: extensionId, error: openErr && openErr.message ? openErr.message : String(openErr) };
    }
    return { ok: false, slot: panelSlot, extensionId: extensionId, error: "No CEP open method is available." };
  }

  function renderSettingsForms() {
    var runtimeSettings = getRuntimeSettings();
    var attachmentPolicy = appState.settings && appState.settings.attachmentPolicy && typeof appState.settings.attachmentPolicy === "object"
      ? appState.settings.attachmentPolicy
      : {};
    var imageSettings = getImageGenerationSettings();
    if ($("modelSelect")) $("modelSelect").value = getPreferredModel();
    if ($("preferredReasoningSelect")) $("preferredReasoningSelect").value = String(appState.settings.preferredReasoning || "high");
    if ($("customInstructionsInput")) $("customInstructionsInput").value = String(appState.customInstructions || "");
    if ($("imageProviderInput")) $("imageProviderInput").value = String(imageSettings.provider || "openrouter");
    if ($("imageModelInput")) $("imageModelInput").value = String(imageSettings.model || "");
    if ($("imageSizeInput")) $("imageSizeInput").value = String(imageSettings.imageSize || "1K");
    if ($("imageAppNameInput")) $("imageAppNameInput").value = String(imageSettings.appName || "TaoAtom");
    if ($("imageApiKeyInput")) $("imageApiKeyInput").value = String(imageSettings.apiKey || "");
    if ($("runtimeStallTimeoutInput")) $("runtimeStallTimeoutInput").value = String(Math.round(runtimeSettings.stallTimeoutMs / 1000));
    if ($("runtimeRetryLimitInput")) $("runtimeRetryLimitInput").value = String(runtimeSettings.retryLimit);
    if ($("runtimeHistoryBudgetInput")) $("runtimeHistoryBudgetInput").value = String(runtimeSettings.historyCharBudget);
    if ($("runtimeReplayCountInput")) $("runtimeReplayCountInput").value = String(runtimeSettings.maxReplayMessages);
    if ($("inlineImageCountInput")) $("inlineImageCountInput").value = String(attachmentPolicy.maxInlineImages || 3);
    if ($("inlineTextBudgetInput")) $("inlineTextBudgetInput").value = String(attachmentPolicy.maxInlineTextBytes || 16000);
    if ($("includePreviewFramesInput")) $("includePreviewFramesInput").checked = attachmentPolicy.includePreviewFrames !== false;
    if ($("includeGeneratedImagesInput")) $("includeGeneratedImagesInput").checked = attachmentPolicy.includeGeneratedImages !== false;
    if ($("includeSkillPackagesInput")) $("includeSkillPackagesInput").checked = attachmentPolicy.includeSkillPackages !== false;
    renderRuntimeConfigDrawer(getPreferredModel());
    if ($("detectBox") && appState.settings && appState.settings.lastDetection) renderDetection(appState.settings.lastDetection, { skipSave: true });
  }

  function saveGeneralSettingsFromUI(options) {
    if (!appState.settings || typeof appState.settings !== "object") appState.settings = {};
    if ($("modelSelect")) appState.settings.preferredModel = String($("modelSelect").value || "codex");
    if ($("preferredReasoningSelect")) appState.settings.preferredReasoning = String($("preferredReasoningSelect").value || "high");
    if (!appState.settings.imageGeneration || typeof appState.settings.imageGeneration !== "object") appState.settings.imageGeneration = {};
    if ($("imageProviderInput")) appState.settings.imageGeneration.provider = String($("imageProviderInput").value || "openrouter").trim() || "openrouter";
    if ($("imageModelInput")) appState.settings.imageGeneration.model = String($("imageModelInput").value || "").trim() || "google/gemini-2.5-flash-image";
    if ($("imageSizeInput")) appState.settings.imageGeneration.imageSize = String($("imageSizeInput").value || "1K").trim() || "1K";
    if ($("imageAppNameInput")) appState.settings.imageGeneration.appName = String($("imageAppNameInput").value || "TaoAtom").trim() || "TaoAtom";
    if ($("imageApiKeyInput")) appState.settings.imageGeneration.apiKey = String($("imageApiKeyInput").value || "").trim();
    if ($("customInstructionsInput")) appState.customInstructions = String($("customInstructionsInput").value || "");
    appState = normalizeState(appState);
    if (!(options && options.skipSave)) saveAppState();
    renderShellUI();
  }

  function saveRuntimeSettingsFromUI(options) {
    if (!appState.settings || typeof appState.settings !== "object") appState.settings = {};
    if (!appState.settings.runtime || typeof appState.settings.runtime !== "object") appState.settings.runtime = {};
    if (!appState.settings.attachmentPolicy || typeof appState.settings.attachmentPolicy !== "object") appState.settings.attachmentPolicy = {};
    if ($("runtimeStallTimeoutInput")) {
      appState.settings.runtime.stallTimeoutMs = Math.max(30000, Number($("runtimeStallTimeoutInput").value || 90) * 1000);
    }
    if ($("runtimeRetryLimitInput")) appState.settings.runtime.retryLimit = Number($("runtimeRetryLimitInput").value || 2);
    if ($("runtimeHistoryBudgetInput")) appState.settings.runtime.historyCharBudget = Number($("runtimeHistoryBudgetInput").value || 24000);
    if ($("runtimeReplayCountInput")) appState.settings.runtime.maxReplayMessages = Number($("runtimeReplayCountInput").value || 14);
    if ($("inlineImageCountInput")) appState.settings.attachmentPolicy.maxInlineImages = Number($("inlineImageCountInput").value || 3);
    if ($("inlineTextBudgetInput")) appState.settings.attachmentPolicy.maxInlineTextBytes = Number($("inlineTextBudgetInput").value || 16000);
    if ($("includePreviewFramesInput")) appState.settings.attachmentPolicy.includePreviewFrames = !!$("includePreviewFramesInput").checked;
    if ($("includeGeneratedImagesInput")) appState.settings.attachmentPolicy.includeGeneratedImages = !!$("includeGeneratedImagesInput").checked;
    if ($("includeSkillPackagesInput")) appState.settings.attachmentPolicy.includeSkillPackages = !!$("includeSkillPackagesInput").checked;
    appState = normalizeState(appState);
    if (!(options && options.skipSave)) saveAppState();
    renderShellUI();
  }

  function setupSurfaceNavigation() {
    if (!document || !document.querySelectorAll) return;
    var sectionButtons = document.querySelectorAll("[data-settings-section]");
    for (var i = 0; i < sectionButtons.length; i++) {
      if (sectionButtons[i].getAttribute("data-ui-bound") === "1") continue;
      sectionButtons[i].setAttribute("data-ui-bound", "1");
      sectionButtons[i].addEventListener("click", function () {
        var section = String(this.getAttribute("data-settings-section") || "");
        if (section) setActiveSettingsSection(section);
      });
    }
    var launchButtons = document.querySelectorAll("[data-open-settings-section]");
    for (var j = 0; j < launchButtons.length; j++) {
      if (launchButtons[j].getAttribute("data-ui-bound") === "1") continue;
      launchButtons[j].setAttribute("data-ui-bound", "1");
      launchButtons[j].addEventListener("click", function () {
        openSettingsWindow(String(this.getAttribute("data-open-settings-section") || "general"));
      });
    }
    var modelButtons = document.querySelectorAll("[data-model-option]");
    for (var k = 0; k < modelButtons.length; k++) {
      if (modelButtons[k].getAttribute("data-ui-bound") === "1") continue;
      modelButtons[k].setAttribute("data-ui-bound", "1");
      modelButtons[k].addEventListener("click", function () {
        var model = String(this.getAttribute("data-model-option") || "codex");
        if ($("modelSelect")) $("modelSelect").value = model;
        saveGeneralSettingsFromUI({ skipSave: false });
        renderRuntimeConfigDrawer(model);
      });
    }
    if ($("runtimeConfigToggleBtn") && $("runtimeConfigToggleBtn").getAttribute("data-ui-bound") !== "1") {
      $("runtimeConfigToggleBtn").setAttribute("data-ui-bound", "1");
      $("runtimeConfigToggleBtn").addEventListener("click", function () {
        var drawer = $("runtimeConfigDrawer");
        if (!drawer) return;
        drawer.hidden = !drawer.hidden;
        if (!drawer.hidden) renderRuntimeConfigDrawer(getPreferredModel());
      });
    }
    if ($("runtimeConfigProviderSelect") && $("runtimeConfigProviderSelect").getAttribute("data-ui-bound") !== "1") {
      $("runtimeConfigProviderSelect").setAttribute("data-ui-bound", "1");
      $("runtimeConfigProviderSelect").addEventListener("change", function () {
        renderRuntimeConfigDrawer(String(this.value || getPreferredModel()));
      });
    }
    if ($("runtimeConfigSaveBtn") && $("runtimeConfigSaveBtn").getAttribute("data-ui-bound") !== "1") {
      $("runtimeConfigSaveBtn").setAttribute("data-ui-bound", "1");
      $("runtimeConfigSaveBtn").addEventListener("click", function () {
        var snap = saveRuntimeProviderSettingsFromUI({ skipSave: false });
        setOutput({
          summaryText: "Runtime provider saved",
          blocks: [{ type: "kv", title: "Runtime", entries: [
            { label: "Provider", value: snap.provider },
            { label: "Model", value: snap.modelId || "CLI default" },
            { label: "Base URL", value: snap.effectiveBaseUrlMasked + " (" + snap.baseUrlSource + ")" },
            { label: "API Key", value: snap.effectiveApiKeyMasked + " (" + snap.apiKeySource + ")" }
          ] }]
        });
      });
    }
    if ($("runtimeConfigRefreshBtn") && $("runtimeConfigRefreshBtn").getAttribute("data-ui-bound") !== "1") {
      $("runtimeConfigRefreshBtn").setAttribute("data-ui-bound", "1");
      $("runtimeConfigRefreshBtn").addEventListener("click", function () {
        renderRuntimeConfigDrawer($("runtimeConfigProviderSelect") ? $("runtimeConfigProviderSelect").value : getPreferredModel());
      });
    }
  }

  function setupCustomPanelActionListener() {
    if (setupCustomPanelActionListener.bound) return;
    setupCustomPanelActionListener.bound = true;
    try {
      if (typeof CSInterface === "undefined") return;
      var cs = new CSInterface();
      cs.addEventListener("com.taoatom.customPanel.action", function (event) {
        var payload = null;
        try { payload = JSON.parse(String(event && event.data || "{}")); } catch (_) { payload = {}; }
        var command = String(payload && payload.command || "").trim();
        var args = payload && payload.args && typeof payload.args === "object" ? payload.args : {};
        if (!command) {
          setOutput("Custom panel action missing command.");
          return;
        }
        var toolName = command.indexOf("tool:") === 0 ? command.slice(5) : command;
        setStatus("Custom panel: " + toolName, "warn");
        Promise.resolve()
          .then(function () { return mcpServer.handleToolCall(toolName, args); })
          .then(function (result) {
            setStatus("Custom panel action complete", "ok");
            setOutput({
              summaryText: "Custom panel action complete: " + toolName,
              blocks: [{
                type: "kv",
                title: "Custom Panel Action",
                entries: [
                  { label: "Slot", value: String(payload && payload.slot || "-") },
                  { label: "Action", value: String(payload && payload.id || "-") },
                  { label: "Tool", value: toolName }
                ]
              }, {
                type: "code",
                title: "Result",
                text: JSON.stringify(result, null, 2)
              }]
            });
          })
          .catch(function (err) {
            setStatus("Custom panel action failed", "warn");
            setOutput(err && err.stack ? err.stack : String(err));
          });
      });
    } catch (_) {}
  }

  function renderStateUI() {
    ensureComposerActionButtons();
    renderSettingsForms();
    renderSessionList();
    renderSkillList();
    if ($("skillScopeSelect") && !$("skillScopeSelect").value) $("skillScopeSelect").value = "global";
    setupSurfaceNavigation();
    setupCustomPanelActionListener();
    renderShellUI();
    renderComposerIntent();
  }

  function renderShellUI() {
    if (!document || !document.querySelectorAll) return;
    var surface = getAppSurface();
    var activeSection = getActiveSettingsSection();
    var meta = SETTINGS_SECTIONS[activeSection] || SETTINGS_SECTIONS.general;
    var session = getCurrentSession();
    if ($("shellCurrentSession")) $("shellCurrentSession").textContent = session ? String(session.title || "未命名") : "新会话";
    if ($("shellCurrentProject")) $("shellCurrentProject").textContent = getProjectDisplayPath(getCurrentProjectPath());
    if ($("shellSessionCount")) $("shellSessionCount").textContent = String((appState.sessions || []).length);
    if ($("shellSkillCount")) $("shellSkillCount").textContent = String(getVisibleSkills().length);
    if ($("shellModelBadge")) $("shellModelBadge").textContent = getPreferredModel();
    renderModelHealth();
    if ($("runtimeConfigDrawer") && !$("runtimeConfigDrawer").hidden) renderRuntimeConfigDrawer($("runtimeConfigProviderSelect") ? $("runtimeConfigProviderSelect").value : getPreferredModel());
    var modelButtons = document.querySelectorAll("[data-model-option]");
    for (var mi = 0; mi < modelButtons.length; mi++) {
      var isCurrentModel = String(modelButtons[mi].getAttribute("data-model-option") || "") === getPreferredModel();
      if (modelButtons[mi].classList) modelButtons[mi].classList.toggle("is-active", isCurrentModel);
      modelButtons[mi].setAttribute("aria-pressed", isCurrentModel ? "true" : "false");
    }
    if ($("shellStatusPill") && $("statusBox")) $("shellStatusPill").textContent = String($("statusBox").textContent || "");
    if ($("runtimeStatusMirror") && $("statusBox")) {
      $("runtimeStatusMirror").textContent = String($("statusBox").textContent || "");
      $("runtimeStatusMirror").className = $("statusBox").className || "status";
    }
    if ($("settingsEyebrow")) $("settingsEyebrow").textContent = meta.eyebrow;
    if ($("settingsTitle")) $("settingsTitle").textContent = meta.title;
    if ($("settingsDescription")) $("settingsDescription").textContent = meta.description;
    if (surface === "settings") {
      if (document.body && document.body.setAttribute) document.body.setAttribute("data-active-section", activeSection);
      var sectionButtons = document.querySelectorAll("[data-settings-section]");
      for (var i = 0; i < sectionButtons.length; i++) {
        var isActive = String(sectionButtons[i].getAttribute("data-settings-section") || "") === activeSection;
        if (sectionButtons[i].classList) sectionButtons[i].classList.toggle("is-active", isActive);
        sectionButtons[i].setAttribute("aria-current", isActive ? "page" : "false");
      }
      var panels = document.querySelectorAll("[data-settings-panel]");
      for (var pi = 0; pi < panels.length; pi++) {
        panels[pi].hidden = String(panels[pi].getAttribute("data-settings-panel") || "") !== activeSection;
      }
    }
    applyToolFilter();
  }

  function classifyToolButton(button) {
    var id = String(button && button.id || "").toLowerCase();
    var label = String(button && button.textContent || "").toLowerCase();
    var text = id + " " + label;
    var tags = ["ae"];
    if (/^(initbtn|overviewbtn|healthcheckbtn|detectbtn|checkpointbtn|listcheckpointsbtn|previewcurrentbtn|runalldiagnosticsbtn|acceptancefinalbtn|exportacceptancepackbtn|opendashboardbtn)$/.test(id)) tags.push("agent");
    if (/export|copyresult|clearresult|runtime|session|settings|checklist|toolindex|visible/.test(text)) tags.push("export");
    if (/runall|diagnostic|audit/.test(text)) tags.push("audit");
    if (/active/.test(text)) tags.push("active");
    if (/selected|^sel/.test(text)) tags.push("selected");
    if (/name|duplicate|ascii|unusedcomp|singlelayer|longitem|longlayer/.test(text)) tags.push("naming");
    if (/checkpoint|prune|revert|saveproject/.test(text)) tags.push("checkpoint");
    if (/preview/.test(text)) tags.push("preview");
    if (/search|expression|tree|props|caps|keyframe/.test(text)) tags.push("inspect");
    if (/init|health|devtools/.test(text)) tags.push("runtime");
    return tags.join(" ");
  }

  function getToolFilterMode() {
    var status = $("toolFilterStatus");
    return status ? String(status.getAttribute("data-filter-mode") || "agent") : "agent";
  }

  function setToolFilterMode(mode) {
    var status = $("toolFilterStatus");
    if (status) status.setAttribute("data-filter-mode", String(mode || "all"));
    applyToolFilter();
  }

  function applyToolFilter() {
    if (!document || !document.querySelector) return;
    var tools = document.querySelector(".workflow-tools");
    if (!tools) return;
    var queryInput = $("toolFilterInput");
    var query = queryInput ? String(queryInput.value || "").toLowerCase().replace(/^\s+|\s+$/g, "") : "";
    var mode = getToolFilterMode();
    var rows = tools.querySelectorAll(".tool-row");
    var totalButtons = 0;
    var visibleButtons = 0;
    for (var i = 0; i < rows.length; i++) {
      var buttons = rows[i].querySelectorAll("button[id]");
      if (!buttons.length) {
        rows[i].classList.remove("is-filter-hidden");
        continue;
      }
      var rowVisible = false;
      for (var bi = 0; bi < buttons.length; bi++) {
        var btn = buttons[bi];
        var tags = btn.getAttribute("data-tool-tags") || classifyToolButton(btn);
        btn.setAttribute("data-tool-tags", tags);
        var haystack = (String(btn.id || "") + " " + String(btn.textContent || "") + " " + tags).toLowerCase();
        var modeMatch = mode === "all" || tags.indexOf(mode) >= 0;
        var queryMatch = !query || haystack.indexOf(query) >= 0;
        var show = modeMatch && queryMatch;
        btn.hidden = !show;
        totalButtons++;
        if (show) {
          visibleButtons++;
          rowVisible = true;
        }
      }
      rows[i].classList.toggle("is-filter-hidden", !rowVisible);
    }
    if ($("toolFilterEmpty")) $("toolFilterEmpty").hidden = visibleButtons > 0;
    if ($("toolFilterStatus")) $("toolFilterStatus").textContent = "Showing " + visibleButtons + " / " + totalButtons + " tools" + (query ? " for \"" + query + "\"" : "") + (mode !== "all" ? " in " + mode : "") + ".";
    var modeButtons = {
      agent: $("toolFilterAgentBtn"),
      all: $("toolFilterAllBtn"),
      ae: $("toolFilterAeBtn"),
      export: $("toolFilterExportBtn"),
      active: $("toolFilterActiveBtn"),
      selected: $("toolFilterSelectedBtn"),
      naming: $("toolFilterNamingBtn"),
      checkpoint: $("toolFilterCheckpointBtn")
    };
    for (var key in modeButtons) {
      if (!modeButtons.hasOwnProperty(key) || !modeButtons[key]) continue;
      modeButtons[key].classList.toggle("is-active", key === mode);
      modeButtons[key].setAttribute("aria-pressed", key === mode ? "true" : "false");
    }
  }

  function buildExploreOptions() {
    var opts = {};
    var compId = parseOptionalNumber($("exploreCompIdInput") ? $("exploreCompIdInput").value : "");
    var layerId = parseOptionalNumber($("exploreLayerIdInput") ? $("exploreLayerIdInput").value : "");
    var propertyQuery = $("propertyQueryInput") ? String($("propertyQueryInput").value || "").trim() : "";
    if (compId !== null) opts.compId = compId;
    if (layerId !== null) opts.layerId = layerId;
    if (propertyQuery) {
      opts.query = propertyQuery;
      opts.path = propertyQuery;
      opts.prop = propertyQuery;
    }
    return opts;
  }

  function ensureDirSync(dirPath) {
    if (!fs || !dirPath) return;
    if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });
  }

  function flattenConfigValue(value, keyPath, output) {
    if (!output) output = [];
    if (value === undefined) return output;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      var keys = Object.keys(value);
      for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        flattenConfigValue(value[key], keyPath ? (keyPath + "." + key) : key, output);
      }
      return output;
    }
    if (!keyPath) return output;
    if (typeof value === "string") output.push(keyPath + "=" + JSON.stringify(value));
    else if (typeof value === "number" || typeof value === "boolean") output.push(keyPath + "=" + String(value));
    return output;
  }

  function isCompletePng(filePath) {
    if (!fs || !filePath) return false;
    try {
      if (!fs.existsSync(filePath)) return false;
      var stat = fs.statSync(filePath);
      if (!stat || stat.size < 12) return false;
      var fd = fs.openSync(filePath, "r");
      var tail = Buffer.alloc(12);
      fs.readSync(fd, tail, 0, 12, stat.size - 12);
      fs.closeSync(fd);
      var pngTail = Buffer.from([0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130]);
      return tail.equals(pngTail);
    } catch (_) {
      return false;
    }
  }

  function waitForCompletePng(filePath, attempts, delayMs) {
    if (!fs || !filePath) return Promise.resolve(filePath);
    var maxAttempts = attempts || 24;
    var delay = delayMs || 90;
    var targetPath = String(filePath || "");
    var dir = path ? path.dirname(targetPath) : "";
    var base = path ? path.basename(targetPath, path.extname(targetPath)) : "";

    function tryResolve() {
      if (isCompletePng(targetPath)) return targetPath;
      if (fs && path && dir && base) {
        try {
          var entries = fs.readdirSync(dir);
          for (var i = 0; i < entries.length; i++) {
            var name = entries[i];
            if (!name || name.indexOf(base) !== 0 || !/\.png$/i.test(name)) continue;
            var candidate = path.join(dir, name);
            if (isCompletePng(candidate)) return candidate;
          }
        } catch (_) {}
      }
      return "";
    }

    return new Promise(function (resolve) {
      var attempt = 0;
      function tick() {
        var found = tryResolve();
        if (found || attempt >= maxAttempts) {
          resolve(found || targetPath);
          return;
        }
        attempt += 1;
        setTimeout(tick, delay);
      }
      tick();
    });
  }

  function loadImageElement(dataUrl) {
    return new Promise(function (resolve, reject) {
      if (!dataUrl) {
        reject(new Error("Missing image data"));
        return;
      }
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error("Failed to load image")); };
      img.src = dataUrl;
    });
  }

  function cropDataUrlWithRoi(dataUrl, roi) {
    var rect = Array.isArray(roi) ? roi : null;
    if (!rect || rect.length !== 4) return Promise.resolve(dataUrl);
    return loadImageElement(dataUrl).then(function (img) {
      var sx = Math.max(0, Math.round(Number(rect[0] || 0)));
      var sy = Math.max(0, Math.round(Number(rect[1] || 0)));
      var sw = Math.max(1, Math.round(Number(rect[2] || img.width)));
      var sh = Math.max(1, Math.round(Number(rect[3] || img.height)));
      if (sx + sw > img.width) sw = Math.max(1, img.width - sx);
      if (sy + sh > img.height) sh = Math.max(1, img.height - sy);
      var canvas = document.createElement("canvas");
      canvas.width = sw;
      canvas.height = sh;
      var ctx = canvas.getContext("2d");
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      return canvas.toDataURL("image/png");
    }, function () {
      return dataUrl;
    });
  }

  function buildDiffDataUrl(firstDataUrl, secondDataUrl) {
    return Promise.all([loadImageElement(firstDataUrl), loadImageElement(secondDataUrl)]).then(function (images) {
      var a = images[0];
      var b = images[1];
      var width = Math.min(a.width, b.width);
      var height = Math.min(a.height, b.height);
      var canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      var ctx = canvas.getContext("2d");
      ctx.drawImage(a, 0, 0, width, height);
      var dataA = ctx.getImageData(0, 0, width, height);
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(b, 0, 0, width, height);
      var dataB = ctx.getImageData(0, 0, width, height);
      var out = ctx.createImageData(width, height);
      for (var i = 0; i < dataA.data.length; i += 4) {
        out.data[i] = Math.abs(dataA.data[i] - dataB.data[i]);
        out.data[i + 1] = Math.abs(dataA.data[i + 1] - dataB.data[i + 1]);
        out.data[i + 2] = Math.abs(dataA.data[i + 2] - dataB.data[i + 2]);
        out.data[i + 3] = 255;
      }
      ctx.putImageData(out, 0, 0);
      return canvas.toDataURL("image/png");
    });
  }

  function buildContactSheetDataUrl(frames) {
    var list = Array.isArray(frames) ? frames.filter(function (frame) { return frame && frame.dataUrl; }) : [];
    if (!list.length) return Promise.resolve("");
    return Promise.all(list.map(function (frame) { return loadImageElement(frame.dataUrl); })).then(function (images) {
      var cols = list.length <= 4 ? 2 : 3;
      var rows = Math.ceil(images.length / cols);
      var thumbW = 0;
      var thumbH = 0;
      var i;
      for (i = 0; i < images.length; i++) {
        thumbW = Math.max(thumbW, images[i].width);
        thumbH = Math.max(thumbH, images[i].height);
      }
      var pad = 12;
      var labelH = 22;
      var canvas = document.createElement("canvas");
      canvas.width = cols * thumbW + (cols + 1) * pad;
      canvas.height = rows * (thumbH + labelH) + (rows + 1) * pad;
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = "#0f0f10";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = "12px Segoe UI";
      ctx.fillStyle = "#ececec";
      for (i = 0; i < images.length; i++) {
        var col = i % cols;
        var row = Math.floor(i / cols);
        var x = pad + col * (thumbW + pad);
        var y = pad + row * (thumbH + labelH + pad);
        ctx.drawImage(images[i], x, y, thumbW, thumbH);
        ctx.fillText("t=" + Number(list[i].targetTime || 0).toFixed(2) + "s", x, y + thumbH + 16);
      }
      return canvas.toDataURL("image/png");
    }, function () {
      return "";
    });
  }

  function applyPreviewPostProcessing(parsed, options) {
    var opts = options || {};
    if (!parsed || !parsed.ok || !Array.isArray(parsed.frames) || !parsed.frames.length) return Promise.resolve(parsed);
    var frameJobs = [];
    var i;
    for (i = 0; i < parsed.frames.length; i++) {
      (function (frame) {
        frameJobs.push(cropDataUrlWithRoi(frame.dataUrl, opts.roi).then(function (cropped) {
          frame.dataUrl = cropped || frame.dataUrl;
          if (Array.isArray(opts.roi) && opts.roi.length === 4) frame.roi = cloneJSON(opts.roi);
          return frame;
        }));
      })(parsed.frames[i]);
    }
    return Promise.all(frameJobs).then(function () {
      if (opts.diff === true && parsed.frames.length >= 2) {
        return buildDiffDataUrl(parsed.frames[0].dataUrl, parsed.frames[1].dataUrl).then(function (diffDataUrl) {
          parsed.diffDataUrl = diffDataUrl || "";
          parsed.diffMode = !!diffDataUrl;
          if (diffDataUrl) {
            parsed.overviewDataUrl = diffDataUrl;
            parsed.overviewLabel = "帧差异";
          }
          return parsed;
        }, function () {
          return parsed;
        });
      }
      if (parsed.frames.length > 2) {
        return buildContactSheetDataUrl(parsed.frames).then(function (sheet) {
          if (sheet) {
            parsed.overviewDataUrl = sheet;
            parsed.overviewLabel = "联系表";
          }
          return parsed;
        });
      }
      return parsed;
    });
  }

  function safeFileName(name) {
    return String(name || "")
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
      .replace(/\s+/g, "_")
      .slice(0, 80) || "task";
  }

  function getImageGenerationSettings() {
    var settings = appState.settings && appState.settings.imageGeneration && typeof appState.settings.imageGeneration === "object"
      ? appState.settings.imageGeneration
      : {};
    return {
      provider: String(settings.provider || "openrouter"),
      model: String(settings.model || "google/gemini-2.5-flash-image"),
      imageSize: String(settings.imageSize || "1K"),
      appName: String(settings.appName || "TaoAtom"),
      apiKey: String(settings.apiKey || "")
    };
  }

  function getOpenRouterApiKey() {
    var settings = getImageGenerationSettings();
    if (String(settings.apiKey || "").trim()) return String(settings.apiKey || "").trim();
    var env = processObj && processObj.env ? processObj.env : {};
    var candidates = [
      env.OPENROUTER_API_KEY,
      env.TAOATOM_OPENROUTER_API_KEY
    ];
    for (var i = 0; i < candidates.length; i++) {
      if (String(candidates[i] || "").trim()) return String(candidates[i] || "").trim();
    }
    return "";
  }

  function parseDataUrlParts(dataUrl) {
    var text = String(dataUrl || "");
    var match = text.match(/^data:([^;,]+)?(?:;charset=[^;,]+)?(;base64)?,(.*)$/i);
    if (!match) return null;
    return {
      mimeType: String(match[1] || "application/octet-stream").toLowerCase(),
      isBase64: match[2] === ";base64",
      payload: String(match[3] || "")
    };
  }

  function extensionForMimeType(mimeType) {
    var mime = String(mimeType || "").toLowerCase();
    if (mime.indexOf("png") >= 0) return ".png";
    if (mime.indexOf("jpeg") >= 0 || mime.indexOf("jpg") >= 0) return ".jpg";
    if (mime.indexOf("webp") >= 0) return ".webp";
    if (mime.indexOf("gif") >= 0) return ".gif";
    return ".bin";
  }

  function bufferFromDataUrl(dataUrl) {
    var parsed = parseDataUrlParts(dataUrl);
    if (!parsed) throw new Error("Unsupported image data URL.");
    if (!Buffer) throw new Error("Node Buffer is unavailable in this CEP environment.");
    if (parsed.isBase64) return Buffer.from(parsed.payload, "base64");
    return Buffer.from(decodeURIComponent(parsed.payload), "utf8");
  }

  function dataUrlFromFile(filePath) {
    if (!fs || !filePath) return "";
    try {
      var mime = getAttachmentMimeType(filePath) || "application/octet-stream";
      var bytes = fs.readFileSync(filePath);
      return "data:" + mime + ";base64," + bytes.toString("base64");
    } catch (_) {
      return "";
    }
  }

  function getGeneratedImagesDir(projectPath) {
    var root = "";
    if (path && projectPath && projectPath !== "UNSAVED_PROJECT") {
      root = path.dirname(String(projectPath || ""));
    }
    if (!root) root = getDefaultAgentCwd() || getExtensionRootPath();
    var dirName = projectPath && projectPath !== "UNSAVED_PROJECT" ? "_taoatom_generated_images" : ".generated-images";
    var target = path ? path.join(root, dirName) : root;
    ensureDirSync(target);
    return target;
  }

  function normalizeGenerateImageArgs(toolArgs) {
    var args = toolArgs && typeof toolArgs === "object" ? toolArgs : {};
    var shots = [];
    var maxImages = 8;
    if (Array.isArray(args.prompts) && args.prompts.length) {
      for (var i = 0; i < args.prompts.length; i++) {
        var row = args.prompts[i] && typeof args.prompts[i] === "object" ? args.prompts[i] : {};
        var promptText = String(row.prompt || row.p || "").trim();
        if (!promptText) continue;
        shots.push({
          prompt: promptText,
          aspectRatio: String(row.aspect_ratio || args.aspect_ratio || "1:1"),
          count: Math.max(1, Math.min(maxImages, Number(row.count || 1) || 1))
        });
      }
    } else if (String(args.prompt || "").trim()) {
      shots.push({
        prompt: String(args.prompt || "").trim(),
        aspectRatio: String(args.aspect_ratio || "1:1"),
        count: Math.max(1, Math.min(maxImages, Number(args.count || 1) || 1))
      });
    }
    var total = 0;
    for (var si = 0; si < shots.length; si++) total += Number(shots[si].count || 0) || 0;
    if (!shots.length) throw new Error("generate_image requires prompt or prompts[].");
    if (total > maxImages) throw new Error("generate_image supports a maximum of 8 images per call.");
    return shots;
  }

  function fetchJson(url, options) {
    var fetchImpl = (typeof fetch === "function") ? fetch : null;
    if (fetchImpl) {
      return fetchImpl(url, options || {}).then(function (response) {
        return response.text().then(function (text) {
          var data = {};
          try { data = text ? JSON.parse(text) : {}; } catch (_) { data = { raw: text }; }
          if (!response.ok) {
            var message = data && data.error && (data.error.message || data.error) ? (data.error.message || data.error) : (data && data.message ? data.message : ("HTTP " + response.status));
            var err = new Error(String(message || "Request failed"));
            err.response = data;
            err.status = response.status;
            throw err;
          }
          return data;
        });
      });
    }
    if (!https) return Promise.reject(new Error("No HTTP client is available for image generation."));
    return new Promise(function (resolve, reject) {
      try {
        var parsed = new URL(url);
        var req = https.request({
          protocol: parsed.protocol,
          hostname: parsed.hostname,
          port: parsed.port || (parsed.protocol === "https:" ? 443 : 80),
          path: parsed.pathname + (parsed.search || ""),
          method: String((options && options.method) || "GET"),
          headers: options && options.headers ? options.headers : {}
        }, function (res) {
          var chunks = [];
          res.on("data", function (chunk) { chunks.push(chunk); });
          res.on("end", function () {
            var text = Buffer.concat(chunks).toString("utf8");
            var data = {};
            try { data = text ? JSON.parse(text) : {}; } catch (_) { data = { raw: text }; }
            if (res.statusCode >= 400) {
              var msg = data && data.error && (data.error.message || data.error) ? (data.error.message || data.error) : ("HTTP " + String(res.statusCode || ""));
              var error = new Error(String(msg || "Request failed"));
              error.response = data;
              error.status = res.statusCode || 0;
              reject(error);
              return;
            }
            resolve(data);
          });
        });
        req.on("error", reject);
        if (options && options.body) req.write(options.body);
        req.end();
      } catch (err) {
        reject(err);
      }
    });
  }

  function extractOpenRouterImages(result) {
    var out = [];
    var choices = result && Array.isArray(result.choices) ? result.choices : [];
    var i;
    for (i = 0; i < choices.length; i++) {
      var message = choices[i] && choices[i].message ? choices[i].message : {};
      var images = Array.isArray(message.images) ? message.images : [];
      for (var j = 0; j < images.length; j++) {
        var row = images[j] && typeof images[j] === "object" ? images[j] : {};
        var url = "";
        if (row.image_url && row.image_url.url) url = String(row.image_url.url || "");
        else if (row.imageUrl && row.imageUrl.url) url = String(row.imageUrl.url || "");
        else if (row.url) url = String(row.url || "");
        if (url) out.push(url);
      }
    }
    return out;
  }

  function extractOpenRouterText(result) {
    var choices = result && Array.isArray(result.choices) ? result.choices : [];
    if (!choices.length) return "";
    var message = choices[0] && choices[0].message ? choices[0].message : {};
    if (typeof message.content === "string") return String(message.content || "");
    if (Array.isArray(message.content)) {
      return message.content.map(function (part) {
        return typeof part === "string" ? part : (part && part.text ? String(part.text || "") : "");
      }).join("\n\n").trim();
    }
    return "";
  }

  function generateOpenRouterShot(promptText, aspectRatio, apiKey, settings) {
    var payload = {
      model: String(settings.model || "google/gemini-2.5-flash-image"),
      messages: [{ role: "user", content: String(promptText || "") }],
      modalities: ["image", "text"],
      stream: false,
      image_config: {
        aspect_ratio: String(aspectRatio || "1:1"),
        image_size: String(settings.imageSize || "1K")
      }
    };
    runtimeLogger.log("info", "OpenRouter generate_image request", {
      model: payload.model,
      aspectRatio: payload.image_config.aspect_ratio,
      promptPreview: String(promptText || "").slice(0, 500)
    });
    return fetchJson("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + String(apiKey || ""),
        "Content-Type": "application/json",
        "HTTP-Referer": "https://github.com/meiliyitian2020-cyber/TaoAtom",
        "X-Title": String(settings.appName || "TaoAtom")
      },
      body: JSON.stringify(payload)
    }).then(function (result) {
      return {
        text: extractOpenRouterText(result),
        images: extractOpenRouterImages(result),
        raw: result
      };
    });
  }

  function persistGeneratedImages(shots, projectPath) {
    if (!fs || !path) return Promise.reject(new Error("File system is unavailable for generated image persistence."));
    var outputDir = getGeneratedImagesDir(projectPath);
    var saved = [];
    for (var si = 0; si < shots.length; si++) {
      var shot = shots[si] || {};
      var images = Array.isArray(shot.images) ? shot.images : [];
      for (var ii = 0; ii < images.length; ii++) {
        var dataUrl = String(images[ii] || "");
        var parsed = parseDataUrlParts(dataUrl);
        if (!parsed) continue;
        var ext = extensionForMimeType(parsed.mimeType);
        var fileName = [
          new Date().toISOString().replace(/[:.]/g, "-"),
          "shot" + String((shot.shotIndex || 0) + 1),
          "var" + String(ii + 1),
          safeFileName(shot.prompt || "generated_image")
        ].join("_") + ext;
        var filePath = path.join(outputDir, fileName);
        fs.writeFileSync(filePath, bufferFromDataUrl(dataUrl));
        saved.push({
          path: filePath,
          dataUrl: dataUrl,
          mimeType: parsed.mimeType,
          prompt: String(shot.prompt || ""),
          aspectRatio: String(shot.aspectRatio || ""),
          shotIndex: Number(shot.shotIndex || 0) || 0,
          variationIndex: ii,
          assistantText: String(shot.assistantText || "")
        });
      }
    }
    return Promise.resolve({
      outputDir: outputDir,
      files: saved
    });
  }

  function buildGenerateImageOutput(result) {
    var blocks = [];
    var images = [];
    var imported = result && result.importResult && Array.isArray(result.importResult.imported) ? result.importResult.imported : [];
    var files = result && Array.isArray(result.files) ? result.files : [];
    var rows = [];
    var i;
    for (i = 0; i < files.length; i++) {
      rows.push([
        String((files[i].shotIndex || 0) + 1),
        String((files[i].variationIndex || 0) + 1),
        String(files[i].aspectRatio || ""),
        files[i].path || ""
      ]);
      images.push({
        src: String(files[i].dataUrl || dataUrlFromFile(files[i].path) || ""),
        alt: "生成图片 " + String(i + 1),
        caption: "镜头 " + String((files[i].shotIndex || 0) + 1) + " / 变体 " + String((files[i].variationIndex || 0) + 1)
      });
    }
    blocks.push({
      type: "kv",
      title: "出图结果",
      entries: [
        { label: "提供方", value: "OpenRouter" },
        { label: "模型", value: String(result.model || "") },
        { label: "生成数量", value: String(files.length) },
        { label: "导入数量", value: String(imported.length) },
        { label: "素材文件夹", value: String(result.importResult && result.importResult.folderName || "TaoAtom") },
        { label: "输出目录", value: String(result.outputDir || "") }
      ]
    });
    if (rows.length) {
      blocks.push({
        type: "table",
        title: "生成文件",
        headers: ["镜头", "变体", "比例", "路径"],
        rows: rows
      });
    }
    if (imported.length) {
      blocks.push({
        type: "table",
        title: "AE 导入结果",
        headers: ["素材 ID", "名称", "路径"],
        rows: imported.map(function (row) {
          return [String(row.itemId || ""), String(row.name || ""), String(row.path || "")];
        })
      });
    }
    if (images.length) {
      blocks.push({
        type: "images",
        title: "生成图片",
        images: images
      });
    }
    var attachmentRows = [];
    for (i = 0; i < files.length; i++) {
      attachmentRows.push(normalizeModelAttachment(files[i].path, "generated_image", "生成图片 " + String(i + 1), {
        prompt: String(files[i].prompt || ""),
        aspectRatio: String(files[i].aspectRatio || "")
      }));
    }
    var attachmentBlock = buildAttachmentOutputBlock(attachmentRows.filter(Boolean));
    if (attachmentBlock) blocks.push(attachmentBlock);
    return {
      summaryText: "已通过 OpenRouter 生成 " + String(files.length) + " 张图片。",
      content: images.slice(0, 8).map(function (row) {
        var parsed = parseDataUrlParts(row.src);
        return parsed ? { type: "image", data: parsed.payload, mimeType: parsed.mimeType, title: row.caption } : null;
      }).filter(Boolean),
      blocks: blocks
    };
  }

  function buildGenerateImageSetupOutput() {
    return {
      summaryText: "运行出图前需要先提供 OpenRouter 密钥。",
      blocks: [{
        type: "setup",
        title: "需要先配置 OpenRouter",
        heading: "缺少 OpenRouter 密钥",
        description: "先在环境变量里设置 OPENROUTER_API_KEY，或者在 TaoAtom 设置里填写出图密钥，然后再重试出图。",
        actions: [
          { label: "打开 OpenRouter 文档", url: "https://openrouter.ai/docs/guides/overview/multimodal/image-generation", style: "primary" }
        ]
      }]
    };
  }

  function detectLocalTools() {
    if (!fs || !path || !os || !child) {
      return { ok: false, error: "Node runtime modules are unavailable inside this CEP environment." };
    }

    var env = (processObj || {}).env || {};
    var localAppData = env.LOCALAPPDATA || "";
    var userProfile = env.USERPROFILE || os.homedir() || "";
    var referenceAtomRoot = getReferenceAtomRootPath();

    function referencePath(relativePath) {
      return referenceAtomRoot ? path.join(referenceAtomRoot, relativePath) : "";
    }

    function commandExists(cmd) {
      try {
        var result = child.spawnSync("where", [cmd], { encoding: "utf8", windowsHide: true });
        if (result.status === 0) {
          var lines = String(result.stdout || "").split(/\r?\n/).filter(Boolean);
          return { found: lines.length > 0, paths: lines };
        }
      } catch (_) {}
      try {
        var cmdResult = child.spawnSync("cmd.exe", ["/d", "/s", "/c", "where " + cmd], { encoding: "utf8", windowsHide: true });
        if (cmdResult.status === 0) {
          var cmdLines = String(cmdResult.stdout || "").split(/\r?\n/).filter(Boolean);
          return { found: cmdLines.length > 0, paths: cmdLines };
        }
      } catch (_) {}
      return { found: false, paths: [] };
    }

    function existingPaths(candidates) {
      var out = [];
      for (var i = 0; i < candidates.length; i++) {
        var p = candidates[i];
        if (!p) continue;
        try {
          if (fs.existsSync(p)) out.push(p);
        } catch (_) {}
      }
      return out;
    }

    function readVersion(command, args) {
      try {
        var result = child.spawnSync(command, args || ["-v"], { encoding: "utf8", windowsHide: true });
        if (result.status === 0) {
          var text = String(result.stdout || result.stderr || "").trim();
          if (text) return text.split(/\r?\n/)[0];
        }
      } catch (_) {}
      return "";
    }

    var codexCmd = commandExists("codex");
    var claudeCmd = commandExists("claude");
    var opencodeCmd = commandExists("opencode");
    var nodeCmd = commandExists("node");
    var nodePaths = existingPaths([
      "C:\\Program Files\\Adobe\\Adobe Creative Cloud Experience\\libs\\node.exe",
      "C:\\Program Files\\Common Files\\Adobe\\Creative Cloud Libraries\\libs\\node.exe",
      localAppData ? path.join(localAppData, "Programs", "nodejs", "node.exe") : "",
      userProfile ? path.join(userProfile, "AppData", "Local", "Programs", "nodejs", "node.exe") : "",
      "C:\\Program Files\\nodejs\\node.exe",
      "C:\\Program Files (x86)\\nodejs\\node.exe"
    ]);

    var codexPaths = existingPaths([
      referencePath(path.join("node_modules", "@openai", "codex-win32-x64", "vendor", "x86_64-pc-windows-msvc", "bin", "codex.exe")),
      referencePath(path.join("node_modules", "@openai", "codex", "bin", "codex.js")),
      localAppData ? path.join(localAppData, "Programs", "Codex", "Codex.exe") : "",
      localAppData ? path.join(localAppData, "Codex", "Codex.exe") : "",
      userProfile ? path.join(userProfile, "AppData", "Local", "Programs", "Codex", "Codex.exe") : "",
      userProfile ? path.join(userProfile, "AppData", "Roaming", "npm", "node_modules", "@openai", "codex", "node_modules", "@openai", "codex-win32-x64", "vendor", "x86_64-pc-windows-msvc", "codex", "codex.exe") : ""
    ]);

    var claudePaths = existingPaths([
      referencePath(path.join("node_modules", "@anthropic-ai", "claude-code-win32-x64", "claude.exe")),
      referencePath(path.join("node_modules", "@anthropic-ai", "claude-code", "bin", "claude.exe")),
      localAppData ? path.join(localAppData, "Programs", "Claude", "Claude.exe") : "",
      localAppData ? path.join(localAppData, "Claude", "Claude.exe") : "",
      userProfile ? path.join(userProfile, "AppData", "Local", "Programs", "Claude", "Claude.exe") : "",
      userProfile ? path.join(userProfile, "AppData", "Roaming", "npm", "claude.cmd") : ""
    ]);

    var opencodePaths = existingPaths([
      referencePath(path.join("node_modules", "opencode-windows-x64", "bin", "opencode.exe")),
      referencePath(path.join("node_modules", "opencode-ai", "bin", "opencode.exe")),
      userProfile ? path.join(userProfile, "AppData", "Roaming", "npm", "opencode.cmd") : "",
      userProfile ? path.join(userProfile, "AppData", "Roaming", "npm", "node_modules", "opencode-ai", "node_modules", "opencode-windows-x64", "bin", "opencode.exe") : "",
      userProfile ? path.join(userProfile, "AppData", "Roaming", "npm", "node_modules", "opencode-ai", "node_modules", "opencode-windows-x64-baseline", "bin", "opencode.exe") : "",
      userProfile ? path.join(userProfile, "AppData", "Roaming", "npm", "node_modules", "opencode-ai", "bin", "opencode") : ""
    ]);

    function readCliVersion(candidatePath, args) {
      if (!candidatePath) return "";
      if (/\.js$/i.test(candidatePath) && nodePaths[0]) {
        return readVersion(nodePaths[0], [candidatePath].concat(args || ["--version"]));
      }
      return readVersion(candidatePath, args || ["--version"]);
    }

    var codexVersion = readCliVersion(codexPaths[0], ["--version"]);
    var claudeVersion = readCliVersion(claudePaths[0], ["--version"]);
    var opencodeVersion = "";
    if (opencodePaths[0]) {
      if (/\.cmd$/i.test(opencodePaths[0]) && nodePaths[0]) {
        var opencodeCli = userProfile ? path.join(userProfile, "AppData", "Roaming", "npm", "node_modules", "opencode-ai", "bin", "opencode") : "";
        if (opencodeCli && fs.existsSync(opencodeCli)) {
          opencodeVersion = readVersion(nodePaths[0], [opencodeCli, "--version"]);
        }
      } else {
        opencodeVersion = readVersion(opencodePaths[0], ["--version"]);
      }
    }

    return {
      ok: true,
      node: {
        commandFound: nodeCmd.found,
        commandPaths: nodeCmd.paths,
        desktopPaths: nodePaths,
        version: readVersion("cmd.exe", ["/d", "/s", "/c", "node -v"]) || (nodePaths[0] ? readVersion(nodePaths[0], ["-v"]) : "")
      },
      codex: {
        commandFound: codexCmd.found,
        commandPaths: codexCmd.paths,
        desktopPaths: codexPaths,
        version: codexVersion
      },
      claude: {
        commandFound: claudeCmd.found,
        commandPaths: claudeCmd.paths,
        desktopPaths: claudePaths,
        version: claudeVersion
      },
      opencode: {
        commandFound: opencodeCmd.found,
        commandPaths: opencodeCmd.paths,
        desktopPaths: opencodePaths,
        version: opencodeVersion
      },
      referenceAtomRoot: referenceAtomRoot
    };
  }

  function renderDetection(result, options) {
    var detectEl = $("detectBox") || $("detectOutput");
    function writeDetectionText(text) {
      if (detectEl) {
        detectEl.textContent = text;
      } else if (typeof setOutput === "function") {
        setOutput(text);
      } else if ($("statusBox")) {
        $("statusBox").textContent = text;
      }
    }
    if (!result || !result.ok) {
      writeDetectionText(result && result.error ? result.error : "检测失败");
      return;
    }
    if (!(options && options.skipSave)) {
      appState.settings.lastDetection = result;
      saveAppState();
    }

    function block(name, item) {
      return [
        name + ":",
        "  Command found: " + (item.commandFound ? "YES" : "NO"),
        "  Command paths: " + (item.commandPaths.length ? item.commandPaths.join(" | ") : "-"),
        "  Common desktop paths: " + (item.desktopPaths.length ? item.desktopPaths.join(" | ") : "-"),
        "  Version: " + (item.version || "-")
      ].join("\n");
    }

    detectEl.textContent = [
      "Reference Atom: " + (result.referenceAtomRoot || "-"),
      "",
      block("Node", result.node),
      "",
      block("Codex", result.codex),
      "",
      block("Claude", result.claude),
      "",
      block("OpenCode", result.opencode),
      "",
      "说明：这里只检查命令是否可用，以及常见 Windows 安装路径。"
    ].join("\n");
    try {
      window.dispatchEvent(new CustomEvent("taoatom:detection", {
        detail: cloneJSON(result)
      }));
    } catch (_) {}
  }

  function getCurrentHealthModel() {
    return $("modelSelect") ? String($("modelSelect").value || "codex") : getPreferredModel();
  }

  function ensureHealthStore() {
    if (!appState.settings || typeof appState.settings !== "object") appState.settings = {};
    if (!appState.settings.modelHealth || typeof appState.settings.modelHealth !== "object") appState.settings.modelHealth = {};
    return appState.settings.modelHealth;
  }

  function formatHealthDetail(result) {
    if (!result || typeof result !== "object") return "";
    var lines = [
      "模型: " + String(result.model || "-"),
      "状态: " + String(result.label || result.status || "-"),
      "本地命令: " + (result.localOk ? "OK" : "FAIL"),
      "CEP -> AE: " + (result.aeOk ? "OK" : "FAIL"),
      "MCP: " + (result.mcpOk ? "OK" : "FAIL")
    ];
    if (result.warning) lines.push("警告: " + String(result.warning));
    if (result.error) lines.push("错误: " + String(result.error));
    if (result.detail) lines.push("", String(result.detail));
    return lines.join("\n");
  }

  function renderModelHealth() {
    var pill = $("modelHealthPill");
    var textEl = $("modelHealthText");
    if (!pill) return;
    var model = getCurrentHealthModel();
    var store = ensureHealthStore();
    var state = store[model] || { status: "checking", label: "未检测" };
    var status = String(state.status || "checking");
    pill.className = "health-pill is-" + (status === "healthy" ? "healthy" : status === "warning" ? "warning" : status === "error" ? "error" : "checking");
    pill.title = formatHealthDetail(state);
    if (textEl) textEl.textContent = String(state.label || (status === "healthy" ? "健康" : status === "warning" ? "需注意" : status === "error" ? "不通" : "检测中"));
  }

  function renderModelHealth() {
    var pill = $("modelHealthPill");
    var textEl = $("modelHealthText");
    if (!pill) return;
    var model = getCurrentHealthModel();
    var store = ensureHealthStore();
    var state = store[model] || { status: "idle", label: "未检测" };
    var status = String(state.status || "idle");
    pill.className = "health-pill is-" + (status === "healthy" ? "healthy" : status === "warning" ? "warning" : status === "error" ? "error" : "idle");
    pill.title = formatHealthDetail(state);
    if (textEl) textEl.textContent = String(state.label || (status === "healthy" ? "健康" : status === "warning" ? "需注意" : status === "error" ? "不可用" : "未检测"));
  }

  function AEBridge() {
    this.csInterface = typeof CSInterface !== "undefined" ? new CSInterface() : null;
    this.jsxLoaded = false;
    this.initialized = false;
    this.lastCheckpointId = "";
  }

  AEBridge.prototype.ensureCsInterface = function () {
    if (!this.csInterface && typeof CSInterface !== "undefined") {
      this.csInterface = new CSInterface();
    }
    return !!this.csInterface;
  };

  AEBridge.prototype.jsxString = function (value) {
    return escapeForJSX(value);
  };

  AEBridge.prototype.evalScript = function (code) {
    var self = this;
    runtimeLogger.log("info", "AEBridge.evalScript called", {
      codePreview: String(code || "").slice(0, 500)
    });
    return new Promise(function (resolve, reject) {
      if (!self.ensureCsInterface()) {
        runtimeLogger.log("error", "CSInterface not available for evalScript");
        reject(new Error("CSInterface not available"));
        return;
      }
      try {
        self.csInterface.evalScript(code, function (result) {
          runtimeLogger.log("info", "AEBridge.evalScript result", {
            resultPreview: String(result || "").slice(0, 500)
          });
          resolve(result);
        });
      } catch (err) {
        runtimeLogger.log("error", "AEBridge.evalScript threw", {
          error: err && err.stack ? err.stack : String(err)
        });
        reject(err);
      }
    });
  };

  AEBridge.prototype.loadJSXFiles = function () {
    var self = this;
    if (this.jsxLoaded) return Promise.resolve({ success: true, message: "JSX already loaded" });

    var extensionPath = (
      getCepSystemPath(this.csInterface, "extension") ||
      getExtensionRootPath() ||
      getExtensionRootPathFromLocation()
    ).replace(/\\/g, "/");
    if (!extensionPath) {
      throw new Error("Unable to resolve extension path for JSX loading");
    }
    var jsxPath = extensionPath + "/jsx/";
    var script = [
      "try {",
      "var jsxPath = " + self.jsxString(jsxPath) + ";",
      "var mainFile = new File(jsxPath + 'Main.jsx');",
      "if (mainFile.exists) {",
      "$.global.__CEP_JSX_DIR__ = (new Folder(jsxPath)).fsName;",
      "$.global.__CEP_CONFIG__ = " + JSON.stringify(CONFIG) + ";",
      "$.evalFile(mainFile);",
      "$.global.CEP_PanelVersion = '" + TAOATOM_VERSION + "';",
      "'SUCCESS';",
      "} else {",
      "'ERROR: Main.jsx not found at ' + jsxPath;",
      "}",
      "} catch (e) {",
      "'ERROR: ' + e.toString();",
      "}"
    ].join("\n");

    runtimeLogger.log("info", "Loading JSX files");
    return this.evalScript(script).then(function (result) {
      if (String(result).indexOf("ERROR:") === 0) throw new Error(result);
      self.jsxLoaded = true;
      runtimeLogger.log("info", "JSX files loaded", { result: String(result) });
      return { success: true, message: String(result) };
    });
  };

  AEBridge.prototype.initialize = function () {
    var self = this;
    runtimeLogger.log("info", "Initializing AE bridge");
    return this.loadJSXFiles()
      .then(function () {
        return self.evalScript("(function(){ var fn = null; try { if (typeof storeCurComp !== 'undefined') fn = storeCurComp; } catch (_) {} try { if (!fn && $.global && $.global.storeCurComp) fn = $.global.storeCurComp; } catch (_) {} if (!fn) return 'ERROR: storeCurComp missing'; fn(); return 'SUCCESS: initialized'; })();");
      })
      .then(function (result) {
        if (String(result).indexOf("ERROR:") === 0) throw new Error(result);
        self.initialized = true;
        runtimeLogger.log("info", "AE bridge initialized", { result: String(result) });
        return { success: true, message: String(result) };
      });
  };

  AEBridge.prototype.requireInit = function () {
    if (!this.initialized) return this.initialize();
    return Promise.resolve({ success: true });
  };

  AEBridge.prototype.parseJSONResult = function (raw) {
    if (typeof raw !== "string") return raw;
    try { return JSON.parse(raw); } catch (_) { return raw; }
  };

  AEBridge.prototype.callTool = function (fnName, options) {
    var self = this;
    return this.requireInit().then(function () {
      var arg = "";
      if (typeof options !== "undefined") {
        arg = self.jsxString(JSON.stringify(options || {}));
      }
      return self.evalScript(fnName + "(" + arg + ");");
    }).then(function (raw) {
      return self.parseJSONResult(raw);
    });
  };

  AEBridge.prototype.runExtendScript = function (code, options) {
    var self = this;
    options = options || {};
    runtimeLogger.log("info", "runExtendScript requested", {
      undoGroupName: options.undoGroupName || "TaoAtom Script",
      codePreview: String(code || "").slice(0, 800)
    });
    return this.requireInit().then(function () {
      return self.evalScript("atom_runExtendScriptWithTelemetry(" + self.jsxString(JSON.stringify({
        code: String(code || ""),
          undoGroupName: options.undoGroupName || "TaoAtom Script",
          checkpointLabel: options.checkpointLabel || options.undoGroupName || "TaoAtom Script"
      })) + ");").then(function (raw) {
        runtimeLogger.log("info", "runExtendScript raw result", {
          raw: String(raw || "").slice(0, 1000)
        });
        return self.parseJSONResult(raw);
      });
    });
  };

  AEBridge.prototype.getProjectId = function () {
    var self = this;
    return this.requireInit().then(function () {
      return self.evalScript([
        "(function(){",
        "try {",
        "if (app && app.project && app.project.file) return app.project.file.fsName;",
        "return 'UNSAVED_PROJECT';",
        "} catch (e) { return 'UNSAVED_PROJECT'; }",
        "})();"
      ].join("\n"));
    });
  };

  AEBridge.prototype.projectOverview = function () {
    return this.callTool("atom_projectOverview");
  };

  AEBridge.prototype.listLayers = function (options) {
    return this.callTool("atom_listLayers", options || {});
  };

  AEBridge.prototype.getExpressions = function (options) {
    return this.callTool("atom_getExpressions", options || {});
  };

  AEBridge.prototype.scanPropertyTree = function (options) {
    return this.callTool("atom_scanPropertyTree", options || {});
  };

  AEBridge.prototype.getProperties = function (options) {
    return this.callTool("atom_getProperties", options || {});
  };

  AEBridge.prototype.inspectPropertyCapabilities = function (options) {
    return this.callTool("atom_inspectPropertyCapabilities", options || {});
  };

  AEBridge.prototype.getKeyframes = function (options) {
    return this.callTool("atom_getKeyframes", options || {});
  };

  AEBridge.prototype.searchProject = function (options) {
    return this.callTool("atom_searchProject", options || {});
  };

  AEBridge.prototype.listCompositions = function (options) {
    return this.callTool("atom_listCompositions", options || {});
  };

  AEBridge.prototype.listFootageItems = function (options) {
    return this.callTool("atom_listFootageItems", options || {});
  };

  AEBridge.prototype.listMissingFootage = function (options) {
    return this.callTool("atom_listMissingFootage", options || {});
  };

  AEBridge.prototype.listTextLayers = function (options) {
    return this.callTool("atom_listTextLayers", options || {});
  };

  AEBridge.prototype.listEffectUsage = function (options) {
    return this.callTool("atom_listEffectUsage", options || {});
  };

  AEBridge.prototype.listMarkers = function (options) {
    return this.callTool("atom_listMarkers", options || {});
  };

  AEBridge.prototype.listRenderQueue = function (options) {
    return this.callTool("atom_listRenderQueue", options || {});
  };

  AEBridge.prototype.listProjectFolders = function (options) {
    return this.callTool("atom_listProjectFolders", options || {});
  };

  AEBridge.prototype.listSelectedLayers = function (options) {
    return this.callTool("atom_listSelectedLayers", options || {});
  };

  AEBridge.prototype.projectStats = function (options) {
    return this.callTool("atom_projectStats", options || {});
  };

  AEBridge.prototype.layerTypeSummary = function (options) {
    return this.callTool("atom_layerTypeSummary", options || {});
  };

  AEBridge.prototype.listPrecompUsage = function (options) {
    return this.callTool("atom_listPrecompUsage", options || {});
  };

  AEBridge.prototype.listExpressionErrors = function (options) {
    return this.callTool("atom_listExpressionErrors", options || {});
  };

  AEBridge.prototype.listDisabledLayers = function (options) {
    return this.callTool("atom_listDisabledLayers", options || {});
  };

  AEBridge.prototype.listLockedShyLayers = function (options) {
    return this.callTool("atom_listLockedShyLayers", options || {});
  };

  AEBridge.prototype.list3DLayersCamerasLights = function (options) {
    return this.callTool("atom_list3DLayersCamerasLights", options || {});
  };

  AEBridge.prototype.listParentingTrackMattes = function (options) {
    return this.callTool("atom_listParentingTrackMattes", options || {});
  };

  AEBridge.prototype.listAudioLayers = function (options) {
    return this.callTool("atom_listAudioLayers", options || {});
  };

  AEBridge.prototype.listMasks = function (options) {
    return this.callTool("atom_listMasks", options || {});
  };

  AEBridge.prototype.listNullLayers = function (options) {
    return this.callTool("atom_listNullLayers", options || {});
  };

  AEBridge.prototype.listAdjustmentLayers = function (options) {
    return this.callTool("atom_listAdjustmentLayers", options || {});
  };

  AEBridge.prototype.listGuideLayers = function (options) {
    return this.callTool("atom_listGuideLayers", options || {});
  };

  AEBridge.prototype.listTimeStretchedLayers = function (options) {
    return this.callTool("atom_listTimeStretchedLayers", options || {});
  };

  AEBridge.prototype.listBlendModes = function (options) {
    return this.callTool("atom_listBlendModes", options || {});
  };

  AEBridge.prototype.listLabelColors = function (options) {
    return this.callTool("atom_listLabelColors", options || {});
  };

  AEBridge.prototype.listMotionBlurLayers = function (options) {
    return this.callTool("atom_listMotionBlurLayers", options || {});
  };

  AEBridge.prototype.listCollapseTransforms = function (options) {
    return this.callTool("atom_listCollapseTransforms", options || {});
  };

  AEBridge.prototype.listLayerComments = function (options) {
    return this.callTool("atom_listLayerComments", options || {});
  };

  AEBridge.prototype.listProjectPaths = function (options) {
    return this.callTool("atom_listProjectPaths", options || {});
  };

  AEBridge.prototype.listFootageUsage = function (options) {
    return this.callTool("atom_listFootageUsage", options || {});
  };

  AEBridge.prototype.listUnusedFootage = function (options) {
    return this.callTool("atom_listUnusedFootage", options || {});
  };

  AEBridge.prototype.listDuplicateFootagePaths = function (options) {
    return this.callTool("atom_listDuplicateFootagePaths", options || {});
  };

  AEBridge.prototype.listProxyFootage = function (options) {
    return this.callTool("atom_listProxyFootage", options || {});
  };

  AEBridge.prototype.listImageSequences = function (options) {
    return this.callTool("atom_listImageSequences", options || {});
  };

  AEBridge.prototype.listFootageAlpha = function (options) {
    return this.callTool("atom_listFootageAlpha", options || {});
  };

  AEBridge.prototype.listCompDependencies = function (options) {
    return this.callTool("atom_listCompDependencies", options || {});
  };

  AEBridge.prototype.listCompConsumers = function (options) {
    return this.callTool("atom_listCompConsumers", options || {});
  };

  AEBridge.prototype.listLayerSources = function (options) {
    return this.callTool("atom_listLayerSources", options || {});
  };

  AEBridge.prototype.listSolids = function (options) {
    return this.callTool("atom_listSolids", options || {});
  };

  AEBridge.prototype.listCompSettings = function (options) {
    return this.callTool("atom_listCompSettings", options || {});
  };

  AEBridge.prototype.listWorkAreas = function (options) {
    return this.callTool("atom_listWorkAreas", options || {});
  };

  AEBridge.prototype.listLayerTiming = function (options) {
    return this.callTool("atom_listLayerTiming", options || {});
  };

  AEBridge.prototype.listOutOfRangeLayers = function (options) {
    return this.callTool("atom_listOutOfRangeLayers", options || {});
  };

  AEBridge.prototype.listTimeRemapLayers = function (options) {
    return this.callTool("atom_listTimeRemapLayers", options || {});
  };

  AEBridge.prototype.listFrameRateSummary = function (options) {
    return this.callTool("atom_listFrameRateSummary", options || {});
  };

  AEBridge.prototype.listResolutionSummary = function (options) {
    return this.callTool("atom_listResolutionSummary", options || {});
  };

  AEBridge.prototype.listDurationSummary = function (options) {
    return this.callTool("atom_listDurationSummary", options || {});
  };

  AEBridge.prototype.listNestedCompTiming = function (options) {
    return this.callTool("atom_listNestedCompTiming", options || {});
  };

  AEBridge.prototype.listLayerBounds = function (options) {
    return this.callTool("atom_listLayerBounds", options || {});
  };

  AEBridge.prototype.activeCompSettings = function (options) {
    return this.callTool("atom_activeCompSettings", options || {});
  };

  AEBridge.prototype.activeCompWorkArea = function (options) {
    return this.callTool("atom_activeCompWorkArea", options || {});
  };

  AEBridge.prototype.activeCompLayerTiming = function (options) {
    return this.callTool("atom_activeCompLayerTiming", options || {});
  };

  AEBridge.prototype.activeCompLayerSwitches = function (options) {
    return this.callTool("atom_activeCompLayerSwitches", options || {});
  };

  AEBridge.prototype.activeCompEffects = function (options) {
    return this.callTool("atom_activeCompEffects", options || {});
  };

  AEBridge.prototype.activeCompExpressions = function (options) {
    return this.callTool("atom_activeCompExpressions", options || {});
  };

  AEBridge.prototype.activeCompText = function (options) {
    return this.callTool("atom_activeCompText", options || {});
  };

  AEBridge.prototype.activeCompMasks = function (options) {
    return this.callTool("atom_activeCompMasks", options || {});
  };

  AEBridge.prototype.activeCompSources = function (options) {
    return this.callTool("atom_activeCompSources", options || {});
  };

  AEBridge.prototype.activeCompBounds = function (options) {
    return this.callTool("atom_activeCompBounds", options || {});
  };

  AEBridge.prototype.selectedLayerSummary = function (options) {
    return this.callTool("atom_selectedLayerSummary", options || {});
  };

  AEBridge.prototype.selectedLayerTiming = function (options) {
    return this.callTool("atom_selectedLayerTiming", options || {});
  };

  AEBridge.prototype.selectedLayerSwitches = function (options) {
    return this.callTool("atom_selectedLayerSwitches", options || {});
  };

  AEBridge.prototype.selectedLayerEffects = function (options) {
    return this.callTool("atom_selectedLayerEffects", options || {});
  };

  AEBridge.prototype.selectedLayerExpressions = function (options) {
    return this.callTool("atom_selectedLayerExpressions", options || {});
  };

  AEBridge.prototype.selectedLayerText = function (options) {
    return this.callTool("atom_selectedLayerText", options || {});
  };

  AEBridge.prototype.selectedLayerMasks = function (options) {
    return this.callTool("atom_selectedLayerMasks", options || {});
  };

  AEBridge.prototype.selectedLayerSources = function (options) {
    return this.callTool("atom_selectedLayerSources", options || {});
  };

  AEBridge.prototype.selectedLayerBounds = function (options) {
    return this.callTool("atom_selectedLayerBounds", options || {});
  };

  AEBridge.prototype.selectedLayerKeyframes = function (options) {
    return this.callTool("atom_selectedLayerKeyframes", options || {});
  };

  AEBridge.prototype.selectedEditContext = function (options) {
    var self = this;
    var opts = options || {};
    function read(label, promise) {
      return Promise.resolve(promise).then(function (text) {
        return { label: label, ok: true, text: String(text || "") };
      }, function (err) {
        return { label: label, ok: false, text: "Error: " + (err && err.message ? err.message : String(err || "")) };
      });
    }
    return Promise.all([
      read("Selected layers", self.listSelectedLayers(opts)),
      read("Selected summary", self.selectedLayerSummary(opts)),
      read("Selected text", self.selectedLayerText(opts)),
      read("Selected effects", self.selectedLayerEffects(opts)),
      read("Selected bounds", self.selectedLayerBounds(opts)),
      read("Selected keyframes", self.selectedLayerKeyframes(opts)),
      read("Selected timing", self.selectedLayerTiming(opts)),
      read("Selected switches", self.selectedLayerSwitches(opts))
    ]).then(function (parts) {
      var lines = ["Selected Edit Context", ""];
      parts.forEach(function (part) {
        lines.push("## " + part.label + (part.ok ? "" : " (failed)"));
        lines.push(part.text || "-");
        lines.push("");
      });
      return lines.join("\n");
    });
  };

  AEBridge.prototype.listDuplicateCompNames = function (options) {
    return this.callTool("atom_listDuplicateCompNames", options || {});
  };

  AEBridge.prototype.listDuplicateFootageNames = function (options) {
    return this.callTool("atom_listDuplicateFootageNames", options || {});
  };

  AEBridge.prototype.listDuplicateLayerNames = function (options) {
    return this.callTool("atom_listDuplicateLayerNames", options || {});
  };

  AEBridge.prototype.listLongItemNames = function (options) {
    return this.callTool("atom_listLongItemNames", options || {});
  };

  AEBridge.prototype.listLongLayerNames = function (options) {
    return this.callTool("atom_listLongLayerNames", options || {});
  };

  AEBridge.prototype.listNonAsciiNames = function (options) {
    return this.callTool("atom_listNonAsciiNames", options || {});
  };

  AEBridge.prototype.listEmptyNameItems = function (options) {
    return this.callTool("atom_listEmptyNameItems", options || {});
  };

  AEBridge.prototype.listUnusedComps = function (options) {
    return this.callTool("atom_listUnusedComps", options || {});
  };

  AEBridge.prototype.listSingleLayerComps = function (options) {
    return this.callTool("atom_listSingleLayerComps", options || {});
  };

  AEBridge.prototype.listNameSummary = function (options) {
    return this.callTool("atom_listNameSummary", options || {});
  };

  AEBridge.prototype.saveProject = function () {
    var self = this;
    return this.requireInit()
      .then(function () { return self.evalScript("atom_saveProject();"); })
      .then(function (raw) { return self.parseJSONResult(raw); });
  };

  AEBridge.prototype.createCheckpoint = function (meta) {
    var self = this;
    return this.requireInit()
      .then(function () { return self.evalScript("atom_createCheckpoint(" + self.jsxString(JSON.stringify(meta || {})) + ");"); })
      .then(function (raw) {
        var parsed = self.parseJSONResult(raw);
        if (parsed && parsed.id) self.lastCheckpointId = parsed.id;
        return parsed;
      });
  };

  AEBridge.prototype.listCheckpoints = function (options) {
    var self = this;
    return this.requireInit()
      .then(function () {
        return self.evalScript("atom_listCheckpoints(" + self.jsxString(JSON.stringify(options || {})) + ");");
      })
      .then(function (raw) { return self.parseJSONResult(raw); });
  };

  AEBridge.prototype.pruneCheckpoints = function (options) {
    var self = this;
    return this.requireInit()
      .then(function () {
        return self.evalScript("atom_pruneCheckpoints(" + self.jsxString(JSON.stringify(options || {})) + ");");
      })
      .then(function (raw) { return self.parseJSONResult(raw); });
  };

  AEBridge.prototype.revertLastCheckpoint = function () {
    var self = this;
    return this.listCheckpoints()
      .then(function (result) {
        if (!result || result.error) throw new Error(result && result.error ? result.error : "Failed to list checkpoints");
        var list = result.manifest && result.manifest.checkpoints ? result.manifest.checkpoints : [];
        if (!list.length) throw new Error("No checkpoints found");
        var checkpointId = self.lastCheckpointId || list[list.length - 1].id;
        return self.evalScript("atom_revertToCheckpoint(" + self.jsxString(JSON.stringify({ checkpointId: checkpointId })) + ");");
      })
      .then(function (raw) { return self.parseJSONResult(raw); });
  };

  AEBridge.prototype.revertCheckpoint = function (checkpointId, options) {
    var self = this;
    return this.requireInit()
      .then(function () {
        return self.evalScript("atom_revertToCheckpoint(" + self.jsxString(JSON.stringify({
          checkpointId: checkpointId,
          branchBeforeRevert: !!(options && options.branchBeforeRevert)
        })) + ");");
      })
      .then(function (raw) { return self.parseJSONResult(raw); });
  };

  AEBridge.prototype.previewFrames = function (options) {
    var self = this;
    var request = cloneJSON(options || {});
    if (!request.times && !request.range && !request.count && !request.useCurrentTime) request.count = 6;
    if (!request.maxWidth) request.maxWidth = 600;
    return this.requireInit()
      .then(function () {
        return self.evalScript("atom_previewFrames(" + self.jsxString(JSON.stringify(request)) + ");");
      })
      .then(function (raw) {
        var parsed = self.parseJSONResult(raw);
        if (!parsed || !parsed.ok || !parsed.frames || !parsed.frames.length) return parsed;
        if (!fs) return parsed;
        return Promise.all(parsed.frames.map(function (frame) {
          return waitForCompletePng(frame.path, 24, 90).then(function (resolvedPath) {
            frame.path = resolvedPath || frame.path;
            try {
              frame.dataUrl = "data:image/png;base64," + fs.readFileSync(frame.path).toString("base64");
            } catch (_) {
              frame.dataUrl = "";
            }
            return frame;
          });
        })).then(function () {
          return applyPreviewPostProcessing(parsed, request);
        });
      });
  };

  AEBridge.prototype.importGeneratedImages = function (options) {
    return this.callTool("atom_importGeneratedImages", options || {});
  };

  AEBridge.prototype.importLocalAssets = function (options) {
    return this.callTool("atom_importLocalAssets", options || {});
  };

  AEBridge.prototype.getFonts = function (options) {
    return this.callTool("Atom_getFontsJSON", options || {});
  };

  var bridge = new AEBridge();

  function MCPServer(bridgeInstance) {
    this.bridge = bridgeInstance;
    this.server = null;
    this.port = 0;
  }

  MCPServer.prototype.isRunning = function () {
    return !!(this.server && this.port);
  };

  MCPServer.prototype.buildToolList = function () {
    return [
      { name: "initialize_session", description: "START HERE IN A NEW AFTER EFFECTS SESSION. Returns the same TaoAtom instructions, active comp context, skills, checkpoint state, and project context used by integrated chat mode.", inputSchema: { type: "object", properties: { include: { type: "array", items: { type: "string" } } } } },
      { name: "get_ae_edit_recipe", description: "Read-only AE editing recipes for common natural-language mutation tasks before writing ExtendScript.", inputSchema: { type: "object", properties: { kind: { type: "string", enum: ["text", "color", "shape", "effect", "transform", "keyframes", "selected"] } } } },
      { name: "project_overview", description: "Project-level inventory of comps and items.", inputSchema: { type: "object", properties: {} } },
      { name: "list_layers", description: "List layers for a comp. Defaults to the active comp.", inputSchema: { type: "object", properties: { compId: { type: "number" }, offset: { type: "number" }, limit: { type: "number" } } } },
      { name: "list_compositions", description: "Read-only list of all project compositions.", inputSchema: { type: "object", properties: { offset: { type: "number" }, limit: { type: "number" } } } },
      { name: "list_footage", description: "Read-only list of footage items and paths.", inputSchema: { type: "object", properties: { limit: { type: "number" } } } },
      { name: "list_missing_footage", description: "Read-only list of missing footage items.", inputSchema: { type: "object", properties: { limit: { type: "number" } } } },
      { name: "list_text_layers", description: "Read-only list of text layers across comps.", inputSchema: { type: "object", properties: { limit: { type: "number" } } } },
      { name: "list_effect_usage", description: "Read-only list of layers using effects.", inputSchema: { type: "object", properties: { limit: { type: "number" } } } },
      { name: "list_markers", description: "Read-only list of comp and layer markers.", inputSchema: { type: "object", properties: { limit: { type: "number" } } } },
      { name: "list_render_queue", description: "Read-only render queue summary.", inputSchema: { type: "object", properties: {} } },
      { name: "list_project_folders", description: "Read-only list of project folders.", inputSchema: { type: "object", properties: {} } },
      { name: "list_selected_layers", description: "Read-only list of selected layers in active comp.", inputSchema: { type: "object", properties: {} } },
      { name: "selected_edit_context", description: "Read-only aggregated context for natural-language edits targeting currently selected layers.", inputSchema: { type: "object", properties: { compId: { type: "number" } } } },
      { name: "project_stats", description: "Read-only project totals for items, layers, effects, expressions, keyframes, and masks.", inputSchema: { type: "object", properties: {} } },
      { name: "layer_type_summary", description: "Read-only count of AE layer types across all comps.", inputSchema: { type: "object", properties: {} } },
      { name: "list_precomp_usage", description: "Read-only list of precomp layers and their source comps.", inputSchema: { type: "object", properties: { limit: { type: "number" } } } },
      { name: "list_expression_errors", description: "Read-only scan for properties with expression errors.", inputSchema: { type: "object", properties: { limit: { type: "number" } } } },
      { name: "list_disabled_layers", description: "Read-only list of disabled layers across comps.", inputSchema: { type: "object", properties: {} } },
      { name: "list_locked_shy_layers", description: "Read-only list of locked or shy layers across comps.", inputSchema: { type: "object", properties: {} } },
      { name: "list_3d_scene_layers", description: "Read-only list of 3D layers, cameras, and lights.", inputSchema: { type: "object", properties: {} } },
      { name: "list_parenting_track_mattes", description: "Read-only list of layer parenting and track matte relationships.", inputSchema: { type: "object", properties: {} } },
      { name: "list_audio_layers", description: "Read-only list of layers with audio.", inputSchema: { type: "object", properties: {} } },
      { name: "analyze_audio_layers", description: "Read-only Agent-facing audio inventory summary for AE layers and footage that expose audio.", inputSchema: { type: "object", properties: {} } },
      { name: "list_masks", description: "Read-only list of layers with masks.", inputSchema: { type: "object", properties: {} } },
      { name: "list_null_layers", description: "Read-only list of null layers across comps.", inputSchema: { type: "object", properties: {} } },
      { name: "list_adjustment_layers", description: "Read-only list of adjustment layers across comps.", inputSchema: { type: "object", properties: {} } },
      { name: "list_guide_layers", description: "Read-only list of guide layers across comps.", inputSchema: { type: "object", properties: {} } },
      { name: "list_time_stretched_layers", description: "Read-only list of layers with non-100 percent time stretch.", inputSchema: { type: "object", properties: {} } },
      { name: "list_blend_modes", description: "Read-only blend mode summary and non-normal blend layer list.", inputSchema: { type: "object", properties: {} } },
      { name: "list_label_colors", description: "Read-only layer label color summary and labeled layer list.", inputSchema: { type: "object", properties: {} } },
      { name: "list_motion_blur_layers", description: "Read-only list of layers with motion blur enabled.", inputSchema: { type: "object", properties: {} } },
      { name: "list_collapse_transforms", description: "Read-only list of layers with collapse transformations enabled.", inputSchema: { type: "object", properties: {} } },
      { name: "list_layer_comments", description: "Read-only list of layers with comments.", inputSchema: { type: "object", properties: {} } },
      { name: "list_project_paths", description: "Read-only list of current project path and footage source paths.", inputSchema: { type: "object", properties: { limit: { type: "number" } } } },
      { name: "list_footage_usage", description: "Read-only usage count for each footage item.", inputSchema: { type: "object", properties: { limit: { type: "number" } } } },
      { name: "list_unused_footage", description: "Read-only list of footage items with no layer usage.", inputSchema: { type: "object", properties: {} } },
      { name: "list_duplicate_footage_paths", description: "Read-only list of duplicate footage source paths.", inputSchema: { type: "object", properties: {} } },
      { name: "list_proxy_footage", description: "Read-only list of footage items using proxies.", inputSchema: { type: "object", properties: {} } },
      { name: "list_image_sequences", description: "Read-only list of image sequence candidates.", inputSchema: { type: "object", properties: {} } },
      { name: "list_footage_alpha", description: "Read-only list of footage alpha interpretation metadata.", inputSchema: { type: "object", properties: {} } },
      { name: "list_comp_dependencies", description: "Read-only comp-to-precomp dependency edges.", inputSchema: { type: "object", properties: {} } },
      { name: "list_comp_consumers", description: "Read-only list of downstream comps consuming each source comp.", inputSchema: { type: "object", properties: {} } },
      { name: "list_layer_sources", description: "Read-only list of layer source items.", inputSchema: { type: "object", properties: { limit: { type: "number" } } } },
      { name: "list_solids", description: "Read-only list of solid footage items.", inputSchema: { type: "object", properties: {} } },
      { name: "list_comp_settings", description: "Read-only list of comp dimensions, duration, fps, pixel aspect, and renderer.", inputSchema: { type: "object", properties: { limit: { type: "number" } } } },
      { name: "list_work_areas", description: "Read-only list of comp work area ranges.", inputSchema: { type: "object", properties: {} } },
      { name: "list_layer_timing", description: "Read-only list of layer start, in/out, and stretch values.", inputSchema: { type: "object", properties: { limit: { type: "number" } } } },
      { name: "list_out_of_range_layers", description: "Read-only list of layers extending beyond comp timing bounds.", inputSchema: { type: "object", properties: {} } },
      { name: "list_time_remap_layers", description: "Read-only list of time-remapped layers.", inputSchema: { type: "object", properties: {} } },
      { name: "list_frame_rate_summary", description: "Read-only summary of comp frame rates.", inputSchema: { type: "object", properties: {} } },
      { name: "list_resolution_summary", description: "Read-only summary of comp resolutions.", inputSchema: { type: "object", properties: {} } },
      { name: "list_duration_summary", description: "Read-only list of comp durations and frame counts.", inputSchema: { type: "object", properties: {} } },
      { name: "list_nested_comp_timing", description: "Read-only list of precomp layer timing vs source duration.", inputSchema: { type: "object", properties: {} } },
      { name: "list_layer_bounds", description: "Read-only sourceRectAtTime bounds for layers that expose bounds.", inputSchema: { type: "object", properties: { limit: { type: "number" } } } },
      { name: "active_comp_settings", description: "Read-only settings for the active comp.", inputSchema: { type: "object", properties: { compId: { type: "number" } } } },
      { name: "active_comp_work_area", description: "Read-only work area for the active comp.", inputSchema: { type: "object", properties: { compId: { type: "number" } } } },
      { name: "active_comp_layer_timing", description: "Read-only layer timing for the active comp.", inputSchema: { type: "object", properties: { compId: { type: "number" } } } },
      { name: "active_comp_layer_switches", description: "Read-only layer switch states for the active comp.", inputSchema: { type: "object", properties: { compId: { type: "number" } } } },
      { name: "active_comp_effects", description: "Read-only effect list for the active comp.", inputSchema: { type: "object", properties: { compId: { type: "number" } } } },
      { name: "active_comp_expressions", description: "Read-only expressions for the active comp.", inputSchema: { type: "object", properties: { compId: { type: "number" } } } },
      { name: "active_comp_text", description: "Read-only text layers for the active comp.", inputSchema: { type: "object", properties: { compId: { type: "number" } } } },
      { name: "active_comp_masks", description: "Read-only masks for the active comp.", inputSchema: { type: "object", properties: { compId: { type: "number" } } } },
      { name: "active_comp_sources", description: "Read-only layer sources for the active comp.", inputSchema: { type: "object", properties: { compId: { type: "number" } } } },
      { name: "active_comp_bounds", description: "Read-only sourceRectAtTime bounds for the active comp.", inputSchema: { type: "object", properties: { compId: { type: "number" } } } },
      { name: "selected_layer_summary", description: "Read-only summary for selected layers in the active comp.", inputSchema: { type: "object", properties: { compId: { type: "number" } } } },
      { name: "selected_layer_timing", description: "Read-only timing for selected layers in the active comp.", inputSchema: { type: "object", properties: { compId: { type: "number" } } } },
      { name: "selected_layer_switches", description: "Read-only switch states for selected layers in the active comp.", inputSchema: { type: "object", properties: { compId: { type: "number" } } } },
      { name: "selected_layer_effects", description: "Read-only effects for selected layers in the active comp.", inputSchema: { type: "object", properties: { compId: { type: "number" } } } },
      { name: "selected_layer_expressions", description: "Read-only expressions for selected layers in the active comp.", inputSchema: { type: "object", properties: { compId: { type: "number" } } } },
      { name: "selected_layer_text", description: "Read-only text documents for selected text layers.", inputSchema: { type: "object", properties: { compId: { type: "number" } } } },
      { name: "selected_layer_masks", description: "Read-only mask counts for selected layers.", inputSchema: { type: "object", properties: { compId: { type: "number" } } } },
      { name: "selected_layer_sources", description: "Read-only source items for selected layers.", inputSchema: { type: "object", properties: { compId: { type: "number" } } } },
      { name: "selected_layer_bounds", description: "Read-only sourceRectAtTime bounds for selected layers.", inputSchema: { type: "object", properties: { compId: { type: "number" } } } },
      { name: "selected_layer_keyframes", description: "Read-only keyframe scan for selected layers.", inputSchema: { type: "object", properties: { compId: { type: "number" } } } },
      { name: "list_duplicate_comp_names", description: "Read-only duplicate composition name report.", inputSchema: { type: "object", properties: {} } },
      { name: "list_duplicate_footage_names", description: "Read-only duplicate footage name report.", inputSchema: { type: "object", properties: {} } },
      { name: "list_duplicate_layer_names", description: "Read-only duplicate layer names within each comp.", inputSchema: { type: "object", properties: {} } },
      { name: "list_long_item_names", description: "Read-only project item names longer than maxLength.", inputSchema: { type: "object", properties: { maxLength: { type: "number" } } } },
      { name: "list_long_layer_names", description: "Read-only layer names longer than maxLength.", inputSchema: { type: "object", properties: { maxLength: { type: "number" } } } },
      { name: "list_non_ascii_names", description: "Read-only project item and layer names containing non-ASCII characters.", inputSchema: { type: "object", properties: {} } },
      { name: "list_empty_names", description: "Read-only project item and layer names that are empty or whitespace.", inputSchema: { type: "object", properties: {} } },
      { name: "list_unused_comps", description: "Read-only comps not used as precomps.", inputSchema: { type: "object", properties: {} } },
      { name: "list_single_layer_comps", description: "Read-only comps with zero or one layer.", inputSchema: { type: "object", properties: {} } },
      { name: "list_name_summary", description: "Read-only naming hygiene summary.", inputSchema: { type: "object", properties: {} } },
      { name: "get_expressions", description: "Read expression source in a comp. Supports layerIds filtering and property narrowing.", inputSchema: { type: "object", properties: { compId: { type: "number" }, layerId: { type: "number" }, layerIds: { type: "array", items: { type: "number" } }, query: { type: "string" }, prop: { type: "string" } } } },
      { name: "scan_property_tree", description: "Incremental property tree explorer. Use path, query, depth, offset, limit, and layerIds to inspect only what you need.", inputSchema: { type: "object", properties: { compId: { type: "number" }, layerId: { type: "number" }, layerIds: { type: "array", items: { type: "number" } }, path: { type: "string" }, query: { type: "string" }, depth: { type: "number" }, offset: { type: "number" }, limit: { type: "number" } } } },
      { name: "get_properties", description: "Fetch property values once path is known.", inputSchema: { type: "object", properties: { compId: { type: "number" }, layerId: { type: "number" }, layerIds: { type: "array", items: { type: "number" } }, query: { type: "string" }, path: { type: "string" }, limit: { type: "number" }, offset: { type: "number" } } } },
      { name: "inspect_property_capabilities", description: "Inspect mutability and range constraints for a property path.", inputSchema: { type: "object", properties: { compId: { type: "number" }, layerId: { type: "number" }, path: { type: "string" } }, required: ["path"] } },
      { name: "get_keyframes", description: "Scan animated properties or inspect a property path in detail.", inputSchema: { type: "object", properties: { compId: { type: "number" }, layerId: { type: "number" }, layerIds: { type: "array", items: { type: "number" } }, prop: { type: "string" }, path: { type: "string" } } } },
      { name: "search_project", description: "Find layers by name across all comps.", inputSchema: { type: "object", properties: { query: { type: "string" } }, required: ["query"] } },
      { name: "preview_frames", description: "Render comp preview. Call with no args for a conservative overview. Use times/range/count to focus, diff=true to compare two frames, and roi to crop.", inputSchema: { type: "object", properties: { compId: { type: "number" }, times: { type: "array", items: { type: "number" } }, count: { type: "number" }, range: { type: "array", items: { type: "number" } }, diff: { type: "boolean" }, roi: { type: "array", items: { type: "number" }, minItems: 4, maxItems: 4 }, useCurrentTime: { type: "boolean" }, maxWidth: { type: "number" }, allowUpscale: { type: "boolean" } } } },
      { name: "run_extendscript", description: "Execute ExtendScript in AE with checkpoint, diff, diagnostics, and default post-run preview evidence. Destructive removal requires confirmDestructive=true plus explicit targetLayerIds or targetItemIds.", inputSchema: { type: "object", properties: { code: { type: "string" }, undoGroupName: { type: "string" }, checkpointLabel: { type: "string" }, intentSummary: { type: "string" }, targetLayerIds: { type: "array", items: { type: "number" } }, targetItemIds: { type: "array", items: { type: "number" } }, confirmDestructive: { type: "boolean" }, previewAfter: { type: "boolean" }, previewArgs: { type: "object" } }, required: ["code"] } },
      { name: "list_checkpoints", description: "List recent checkpoints in newest-first order.", inputSchema: { type: "object", properties: { limit: { type: "number" }, offset: { type: "number" }, query: { type: "string" } } } },
      { name: "prune_checkpoints", description: "Delete explicitly selected checkpoints by id. Never call without user-visible checkpoint ids.", inputSchema: { type: "object", properties: { checkpointIds: { type: "array", items: { type: "string" } } }, required: ["checkpointIds"] } },
      { name: "revert_checkpoint", description: "Revert to a prior checkpoint.", inputSchema: { type: "object", properties: { checkpointId: { type: "string" }, branchBeforeRevert: { type: "boolean" } }, required: ["checkpointId"] } },
      { name: "create_skill", description: "Save a reusable local TaoAtom skill.", inputSchema: { type: "object", properties: { name: { type: "string" }, description: { type: "string" }, instructions: { type: "string" }, overwrite: { type: "boolean" }, scope: { type: "string", enum: ["global", "project"] }, attachments: { type: "array", items: { type: "object", properties: { description: { type: "string" }, code: { type: "string" } }, required: ["code"] } } }, required: ["name", "description", "instructions"] } },
      { name: "edit_skill", description: "Edit a saved local skill by id.", inputSchema: { type: "object", properties: { id: { type: "string" }, name: { type: "string" }, description: { type: "string" }, instructions: { type: "string" }, attachments: { type: "array", items: { type: "object", properties: { description: { type: "string" }, code: { type: "string" } }, required: ["code"] } } }, required: ["id"] } },
      { name: "use_skill", description: "Load a saved local skill by id or query.", inputSchema: { type: "object", properties: { id: { type: "string" }, query: { type: "string" } } } },
      { name: "save_custom_panel_schema", description: "Save a simple custom panel schema for a CEP custom panel slot.", inputSchema: { type: "object", properties: { slot: { type: "number" }, title: { type: "string" }, body: { type: "string" }, actions: { type: "array", items: { type: "object", properties: { id: { type: "string" }, label: { type: "string" }, command: { type: "string" }, args: { type: "object" } } } } }, required: ["slot", "title"] } },
      { name: "list_custom_panels", description: "List saved TaoAtom custom panel schemas for CEP slots.", inputSchema: { type: "object", properties: {} } },
      { name: "open_custom_panel_slot", description: "Open a registered TaoAtom custom panel slot after saving its schema.", inputSchema: { type: "object", properties: { slot: { type: "number" } }, required: ["slot"] } },
      { name: "import_local_assets", description: "Import explicit local image, audio, video, or other AE-supported asset files into a TaoAtom project folder.", inputSchema: { type: "object", properties: { path: { type: "string" }, files: { type: "array", items: { type: "object", properties: { path: { type: "string" }, kind: { type: "string" } }, required: ["path"] } }, folderName: { type: "string" } } } },
      { name: "generate_image", description: "Generate images via OpenRouter, save them to disk, and auto-import them into a TaoAtom folder in the AE project panel. Same-shot variations use count; different shots use prompts[]. Max 8 images total per call.", inputSchema: { type: "object", properties: { prompt: { type: "string", description: "Single-shot image prompt." }, aspect_ratio: { type: "string", description: "Requested aspect ratio such as 1:1, 16:9, or 9:16." }, count: { type: "number", description: "Variations for the same prompt (default 1, max 8)." }, prompts: { type: "array", description: "Multi-shot generation array.", items: { type: "object", properties: { prompt: { type: "string" }, p: { type: "string" }, aspect_ratio: { type: "string" }, count: { type: "number" } } } } } } }
    ];
  };

  MCPServer.prototype.wrapText = function (text) {
    return { content: [{ type: "text", text: String(text || "") }] };
  };

  MCPServer.prototype.wrapStructured = function (text, blocks, rawResult) {
    return {
      content: [{ type: "text", text: String(text || "") }],
      summaryText: String(text || ""),
      blocks: Array.isArray(blocks) ? blocks : [],
      rawResult: rawResult !== undefined ? rawResult : null
    };
  };

  MCPServer.prototype.wrapAgentReport = function (title, text, options) {
    var raw = String(text || "");
    var lines = raw ? raw.split(/\r?\n/) : [];
    var nonEmpty = lines.filter(function (line) { return String(line || "").trim(); });
    var firstLine = nonEmpty.length ? nonEmpty[0].trim() : "No rows returned.";
    var summary = [
      String(title || "AE report"),
      "status=" + (nonEmpty.length ? "ok" : "empty"),
      "lines=" + String(nonEmpty.length),
      "headline=" + firstLine
    ].join("\n");
    var blocks = [
      { type: "markdown", title: "Agent summary", text: summary },
      { type: "code", title: String(title || "AE report"), text: raw }
    ];
    var hints = options && Array.isArray(options.hints) ? options.hints : [];
    if (hints.length) {
      blocks.push({ type: "markdown", title: "Next checks", text: hints.map(function (hint) { return "- " + String(hint || ""); }).join("\n") });
    }
    return this.wrapStructured(summary + "\n\n" + raw, blocks, {
      title: String(title || "AE report"),
      status: nonEmpty.length ? "ok" : "empty",
      lineCount: nonEmpty.length,
      headline: firstLine,
      text: raw
    });
  };

  function coerceLayerArgs(toolArgs) {
    var out = cloneJSON(toolArgs || {});
    if (!Array.isArray(out.layerIds) && out.layerId !== undefined && out.layerId !== null) {
      out.layerIds = [Number(out.layerId)];
    }
    return out;
  }

  function filterCheckpointManifest(result, options) {
    var output = cloneJSON(result || {});
    var manifest = output && output.manifest ? output.manifest : {};
    var list = Array.isArray(manifest.checkpoints) ? manifest.checkpoints.slice() : [];
    var query = String((options && options.query) || "").toLowerCase().trim();
    if (query) {
      list = list.filter(function (row) {
        var hay = [
          row && row.id,
          row && row.label,
          row && row.notes,
          row && row.anchorMessageId,
          row && row.scriptId
        ].join("\n").toLowerCase();
        return hay.indexOf(query) >= 0;
      });
    }
    var offset = Math.max(0, Number((options && options.offset) || 0) || 0);
    var limit = Math.max(1, Math.min(100, Number((options && options.limit) || 20) || 20));
    manifest.total = list.length;
    manifest.offset = offset;
    manifest.limit = limit;
    manifest.checkpoints = list.slice(offset, offset + limit);
    output.manifest = manifest;
    return output;
  }

  function buildInitializeSessionText(activeState, projectState, projectPath, session) {
    return buildInitializeSessionPayload(activeState, projectState, projectPath, session).text;
  }

  function extractExplicitToolIds(values) {
    var out = [];
    function pushOne(value) {
      if (value === undefined || value === null || value === "") return;
      var num = Number(value);
      out.push(isNaN(num) ? String(value) : String(num));
    }
    if (Array.isArray(values)) {
      for (var i = 0; i < values.length; i++) pushOne(values[i]);
    } else {
      pushOne(values);
    }
    return out.filter(function (value, idx, list) { return list.indexOf(value) === idx; });
  }

  function validateRunExtendScriptArgs(toolArgs) {
    var args = toolArgs || {};
    var code = String(args.code || "");
    if (!code.trim()) throw new Error("run_extendscript requires non-empty ExtendScript code.");
    var destructive = /(\.remove\s*\(|\bremoveLayer\s*\(|\bdeleteLayer\s*\(|\bdeleteItem\s*\(|\bapp\.project\.item\s*\([^)]*\)\.remove\s*\()/i.test(code);
    var targetIds = extractExplicitToolIds(args.targetLayerIds || args.layerIds || args.targetItemIds || args.itemIds);
    if (destructive && (!args.confirmDestructive || !targetIds.length)) {
      throw new Error("Destructive ExtendScript blocked: provide confirmDestructive=true and explicit targetLayerIds/targetItemIds before removing layers or project items.");
    }
    return {
      code: code,
      destructive: destructive,
      targetIds: targetIds,
      intentSummary: String(args.intentSummary || args.undoGroupName || args.checkpointLabel || "").trim()
    };
  }

  function appendPreviewEvidenceToOutput(output, previewResult) {
    if (!output || !previewResult) return output;
    if (!Array.isArray(output.blocks)) output.blocks = [];
    if (!Array.isArray(output.content)) output.content = [{ type: "text", text: String(output.summaryText || "") }];
    output.blocks.push({
      type: "kv",
      title: "执行后预览",
      entries: [
        { label: "状态", value: previewResult.ok ? "ok" : "failed" },
        { label: "合成", value: String(previewResult.compName || "-") },
        { label: "帧数", value: String((previewResult.frames || []).length) },
        { label: "警告", value: (previewResult.warnings || []).join(" | ") || "-" }
      ]
    });
    var dataUrl = String(previewResult.overviewDataUrl || "");
    var idx = dataUrl.indexOf(",");
    if (idx > 0) {
      output.content.push({
        type: "image",
        data: dataUrl.slice(idx + 1),
        mimeType: "image/png"
      });
    }
    output.rawResult = output.rawResult || {};
    output.rawResult.previewAfter = {
      ok: !!previewResult.ok,
      compId: previewResult.compId || null,
      compName: previewResult.compName || "",
      frameCount: (previewResult.frames || []).length,
      warnings: previewResult.warnings || [],
      failures: previewResult.failures || []
    };
    return output;
  }

  function buildInitializeSessionPayload(activeState, projectState, projectPath, session) {
    var lines = [];
    var renderBlocks = [];
    var runtimeSettings = getRuntimeSettings();
    var activeMessages = getRevisionMessages(session && session.revisionGraph, session && session.activeRevisionId);
    var activeAttachments = getRevisionAttachments(session && session.revisionGraph, session && session.activeRevisionId);
    var checkpointState = normalizeCheckpointState(session && session.checkpointState);
    var pendingRewind = normalizePendingRewind(session && session.pendingRewind);
    var historyEntries = Array.isArray(session && session.historySessions) ? session.historySessions.slice(0, 1) : [];
    var checkpointList = Array.isArray(checkpointState.footerList) ? checkpointState.footerList.slice(-2) : [];
    var tools = routeToolList();
    var capabilityRows = [
      ["init", tools.filter(function (tool) { return routeClassifyTool(tool) === "init"; }).length],
      ["read-only", tools.filter(function (tool) { return routeClassifyTool(tool) === "read-only"; }).length],
      ["inspect", tools.filter(function (tool) { return routeClassifyTool(tool) === "inspect"; }).length],
      ["preview", tools.filter(function (tool) { return routeClassifyTool(tool) === "preview"; }).length],
      ["checkpoint", tools.filter(function (tool) { return routeClassifyTool(tool) === "checkpoint"; }).length],
      ["write-guarded", tools.filter(function (tool) { return routeClassifyTool(tool) === "write-guarded"; }).length]
    ];
    var replayInfo = buildTrimmedConversationReplay(activeMessages, {
      charBudget: Math.min(Number(runtimeSettings.historyCharBudget || 24000) || 24000, 4000),
      maxMessages: Math.min(Number(runtimeSettings.maxReplayMessages || 14) || 14, 4)
    });
    lines.push("<atom_instructions>");
    lines.push("Call initialize_session first in a new After Effects session.");
    lines.push("Start with the injected active_comp_state.");
    lines.push("Use list_layers when you need deeper inspection.");
    lines.push("Use project_overview only when cross-comp or asset discovery is needed.");
    lines.push("Use scan_property_tree incrementally, then get_properties once paths are known.");
    lines.push("Use run_extendscript for all changes.");
    lines.push("Every change must be visually proven with preview_frames before reporting success.");
    lines.push("For delete, prune, revert, or user-provided script requests, require explicit ids/scope and use checkpoint protection.");
    lines.push("If AE connection data is unavailable, retry initialize_session once and then report a concise runtime diagnostic; do not ask the user to type a magic continue phrase.");
    lines.push("When a session was branched, rewritten, or rewound, do not rediscover the whole project first.");
    lines.push("Use the replay, branch metadata, and active_comp_state as the source of truth, then make the requested delta.");
    lines.push("Avoid deep property scans unless the requested edit cannot be completed with active_comp_state, list_layers, and targeted reads.");
    lines.push("</atom_instructions>");
    if (String(appState.customInstructions || "").trim()) {
      lines.push("");
      lines.push(buildCustomInstructionsBlock());
    }
    lines.push("");
    lines.push(buildAvailableSkillsBlock());
    var selectedSkillDetails = buildSelectedSkillDetailsBlock();
    if (selectedSkillDetails) {
      lines.push("");
      lines.push(selectedSkillDetails);
    }
    var knowledgeBlock = buildProjectKnowledgeBlock(projectPath);
    if (knowledgeBlock) {
      lines.push("");
      lines.push(knowledgeBlock);
    }
    lines.push("");
    lines.push("<session_context>");
    lines.push("session_id=" + String(session && session.id || ""));
    lines.push("branch_of=" + String(session && session.branchOf || ""));
    lines.push("branch_index=" + String(session && session.branchIndex || 0));
    lines.push("branch_label=" + String(session && session.branchLabel || ""));
    lines.push("branch_origin=" + String(session && session.branchOrigin || ""));
    lines.push("active_revision_id=" + String(session && session.activeRevisionId || ""));
    lines.push("history_entries=" + String(historyEntries.length));
    lines.push("active_revision_messages=" + String(activeMessages.length));
    lines.push("replay_messages=" + String(replayInfo.selectedCount || 0));
    lines.push("context_tokens=" + String(session && session.contextTokens || 0));
    lines.push("context_limit=" + String(session && session.contextLimit || 0));
    lines.push("active_checkpoint=" + String(checkpointState && checkpointState.activeId || ""));
    lines.push("checkpoint_footers=" + String(checkpointList.length));
    lines.push("manual_attachments=" + String(activeAttachments.length));
    lines.push("runtime_status=" + String(session && session.runtimeState && session.runtimeState.status || "idle"));
    lines.push("connection_stall=" + String(session && session.runtimeState && session.runtimeState.connectionStall || "none"));
    lines.push("retry_count=" + String(session && session.runtimeState && session.runtimeState.retryCount || 0));
    if (pendingRewind && pendingRewind.checkpointId) {
      lines.push("pending_rewind=" + String(pendingRewind.checkpointId));
    }
    lines.push("</session_context>");
    lines.push("");
    lines.push("<tool_capability_summary>");
    lines.push("total_tools=" + String(tools.length));
    for (var cr = 0; cr < capabilityRows.length; cr++) {
      lines.push(String(capabilityRows[cr][0]) + "=" + String(capabilityRows[cr][1]));
    }
    lines.push("dangerous_policy=delete/prune/revert/run_script require explicit ids or exact script source, checkpoint where applicable, and preview after visual changes.");
    lines.push("</tool_capability_summary>");
    if (session && session.branchMeta && Object.keys(session.branchMeta).length) {
      lines.push("");
      lines.push("<branch_meta>");
      lines.push(safeStringify(session.branchMeta));
      lines.push("</branch_meta>");
    }
    if (historyEntries.length) {
      lines.push("");
      lines.push("<recent_history>");
      for (var hi = 0; hi < historyEntries.length; hi++) {
        lines.push("- revision=" + String(historyEntries[hi].revisionId || "") + " | reason=" + String(historyEntries[hi].reason || "") + " | checkpoint=" + String(historyEntries[hi].checkpointId || "-") + " | preview=" + String(historyEntries[hi].preview || ""));
      }
      lines.push("</recent_history>");
    }
    if (checkpointList.length) {
      lines.push("");
      lines.push("<checkpoint_timeline>");
      for (var ci = 0; ci < checkpointList.length; ci++) {
        lines.push("- checkpoint=" + String(checkpointList[ci].id || "") + " | label=" + String(checkpointList[ci].label || "") + " | anchor=" + String(checkpointList[ci].anchorMessageId || "") + " | render_after=" + String(checkpointList[ci].renderAfterMessageId || ""));
      }
      lines.push("</checkpoint_timeline>");
    }
    if (activeAttachments.length) {
      lines.push("");
      lines.push("<session_attachments>");
      for (var sa = 0; sa < activeAttachments.length; sa++) {
        lines.push("- " + String(activeAttachments[sa].label || activeAttachments[sa].path || "") + " :: " + String(activeAttachments[sa].path || ""));
      }
      lines.push("</session_attachments>");
      renderBlocks.push(buildAttachmentOutputBlock(activeAttachments));
    }
    var conversationReplay = replayInfo.text;
    if (conversationReplay) {
      lines.push("");
      lines.push(conversationReplay);
    }
    lines.push("");
    lines.push("<active_comp_state>");
    lines.push(String(activeState || "").trim() || "当前没有激活合成。");
    lines.push("</active_comp_state>");
    if (projectState) {
      lines.push("");
      lines.push("<project_state>");
      lines.push(String(projectState || "").trim());
      lines.push("</project_state>");
    }
    renderBlocks.push({
      type: "kv",
      title: "会话上下文",
      entries: [
        { label: "会话编号", value: String(session && session.id || "") },
        { label: "当前版本", value: String(session && session.activeRevisionId || "") },
        { label: "分支", value: String(session && session.branchLabel || session && session.branchOf || "-") },
        { label: "当前消息数", value: String(activeMessages.length) },
        { label: "重放消息", value: String(replayInfo.selectedCount || 0) },
        { label: "当前检查点", value: String(checkpointState && checkpointState.activeId || "-") },
        { label: "待回退", value: String(pendingRewind && pendingRewind.checkpointId || "-") },
        { label: "上下文", value: String(session && session.contextTokens || 0) + " / " + String(session && session.contextLimit || 0) },
        { label: "运行状态", value: String(session && session.runtimeState && session.runtimeState.status || "idle") },
        { label: "卡住状态", value: String(session && session.runtimeState && session.runtimeState.connectionStall || "none") },
        { label: "附件数", value: String(activeAttachments.length) }
      ]
    });
    renderBlocks.push({
      type: "table",
      title: "Agent 工具能力摘要",
      headers: ["类别", "数量"],
      rows: capabilityRows.map(function (row) {
        return [String(row[0]), String(row[1])];
      }).concat([["total", String(tools.length)]])
    });
    renderBlocks.push({
      type: "kv",
      title: "危险操作规则",
      entries: [
        { label: "删除/清理", value: "必须先明确范围或显式 id" },
        { label: "checkpoint prune/revert", value: "必须显式 checkpoint id" },
        { label: "运行脚本", value: "必须使用精确脚本源码" },
        { label: "视觉修改", value: "checkpoint + preview 证据" }
      ]
    });
    if (historyEntries.length) {
      renderBlocks.push({
        type: "table",
        title: "最近历史",
        headers: ["版本", "原因", "检查点", "摘要"],
        rows: historyEntries.map(function (row) {
          return [
            String(row.revisionId || ""),
            String(row.reason || ""),
            String(row.checkpointId || "-"),
            String(row.preview || "")
          ];
        })
      });
    }
    if (checkpointList.length) {
      renderBlocks.push({
        type: "table",
        title: "检查点时间线",
        headers: ["检查点", "标签", "锚点", "显示在后"],
        rows: checkpointList.map(function (row) {
          return [
            String(row.id || ""),
            String(row.label || ""),
            String(row.anchorMessageId || ""),
            String(row.renderAfterMessageId || "")
          ];
        })
      });
    }
    renderBlocks.push({ type: "markdown", title: "当前合成状态", text: String(activeState || "").trim() || "当前没有激活合成。" });
    if (projectState) renderBlocks.push({ type: "code", title: "项目状态", text: String(projectState || "").trim() });
    return {
      text: lines.join("\n"),
      blocks: renderBlocks
    };
  }

  function buildRunExtendScriptSummary(result) {
    var blocks = [];
    if (!result || typeof result !== "object") return { text: "", blocks: [] };
    if (result.checkpoint && result.checkpoint.id) {
      blocks.push({
        type: "kv",
        title: "检查点",
        entries: [
          { label: "检查点", value: String(result.checkpoint.id || "") },
          { label: "标签", value: String(result.checkpoint.label || result.checkpoint.notes || "") }
        ]
      });
    }
    if (result.agentGuard) {
      blocks.push({
        type: "kv",
        title: "Agent 执行保护",
        entries: [
          { label: "破坏性脚本", value: result.agentGuard.destructive ? "是" : "否" },
          { label: "显式目标 ID", value: (result.agentGuard.explicitTargetIds || []).join(",") || "-" },
          { label: "意图", value: String(result.agentGuard.intentSummary || "-") }
        ]
      });
    }
    if (result.diffText) blocks.push({ type: "diff", title: "项目差异", text: String(result.diffText || "") });
    if (Array.isArray(result.mutationAttempts) && result.mutationAttempts.length) {
      blocks.push({
        type: "table",
        title: "静态改动尝试",
        headers: ["#", "行号", "操作", "代码"],
        rows: result.mutationAttempts.map(function (row, idx) {
          return [
            String(idx + 1),
            "L" + String(row.line || 0),
            String(row.op || "mutation"),
            String(row.code || "")
          ];
        })
      });
    }
    if (Array.isArray(result.runtimeMutations) && result.runtimeMutations.length) {
      blocks.push({
        type: "table",
        title: "运行时改动",
        headers: ["状态", "行号", "操作", "目标", "详情"],
        rows: result.runtimeMutations.map(function (row) {
          return [
            row.ok === false ? "失败" : "成功",
            row.line ? "L" + String(row.line) : "-",
            String(row.op || ""),
            String(row.target || row.layerName || row.propertyPath || ""),
            String(row.detail || row.error || "")
          ];
        })
      });
    }
    if (Number(result.mutationOverflow || 0) > 0) {
      blocks.push({
        type: "kv",
        title: "改动溢出",
        entries: [
          { label: "丢弃行数", value: String(result.mutationOverflow || 0) }
        ]
      });
    }
    if (Array.isArray(result.failedMutations) && result.failedMutations.length) {
      blocks.push({
        type: "table",
        title: "失败改动",
        headers: ["行号", "操作", "错误"],
        rows: result.failedMutations.map(function (row) {
          return [
            row.line ? "L" + String(row.line || 0) : "-",
            String(row.op || "unknown"),
            String(row.error || "")
          ];
        })
      });
    }
    if (Array.isArray(result.propTouches) && result.propTouches.length) {
      blocks.push({
        type: "table",
        title: "影响属性路径",
        headers: ["图层 ID", "图层", "路径", "操作"],
        rows: result.propTouches.map(function (row) {
          return [
            String(row.layerId || ""),
            String(row.layerName || ""),
            String(row.path || ""),
            String(row.op || "")
          ];
        })
      });
    }
    if (Array.isArray(result.touchedLayers) && result.touchedLayers.length) {
      blocks.push({
        type: "table",
        title: "影响图层",
        headers: ["图层 ID", "名称", "原因"],
        rows: result.touchedLayers.map(function (row) {
          return [
            String(row.id || ""),
            String(row.name || ""),
            String(row.reason || "")
          ];
        })
      });
    }
    if (Array.isArray(result.layerTouches) && result.layerTouches.length) {
      blocks.push({
        type: "table",
        title: "图层改动",
        headers: ["图层 ID", "名称", "原因"],
        rows: result.layerTouches.map(function (row) {
          return [
            String(row.layerId || ""),
            String(row.layerName || ""),
            String(row.reason || "")
          ];
        })
      });
    }
    if (result.diagnostics) blocks.push({ type: "code", title: "诊断信息", text: String(result.diagnostics || "") });
    if (result.expressionErrors && result.expressionErrors.text) blocks.push({ type: "code", title: "表达式错误", text: String(result.expressionErrors.text || "") });
    if (result.propertyTreeText) blocks.push({ type: "code", title: "属性树", text: String(result.propertyTreeText || "") });
    return {
      text: String(result.summaryText || JSON.stringify(result, null, 2)),
      blocks: blocks
    };
  }

  MCPServer.prototype.traceToolPromise = function (name, promise) {
    return Promise.resolve(promise).then(function (result) {
      appendToolTrace(name, "result", result);
      return result;
    }, function (err) {
      appendToolTrace(name, "error", err && err.message ? err.message : String(err));
      throw err;
    });
  };

  MCPServer.prototype.handleToolCall = function (name, args) {
    var self = this;
    var toolArgs = args || {};
    appendToolTrace(name, "call", toolArgs);
    if (name === "initialize_session") {
      return this.traceToolPromise(name, this.bridge.requireInit().then(function () {
        var include = Array.isArray(toolArgs.include) ? toolArgs.include : [];
        var session = ensureCurrentSession("Session");
        function safeRead(label, promise, fallback) {
          return Promise.resolve(promise).catch(function (err) {
            var message = err && err.message ? err.message : String(err || "");
            return String(fallback || "") + "\n[taoatom_runtime_warning] " + label + " failed: " + message;
          });
        }
        return Promise.all([
          safeRead("list_layers", self.bridge.listLayers({ offset: 0, limit: 40 }), "AE active comp state is unavailable."),
          include.indexOf("project_state") >= 0 ? safeRead("project_overview", self.bridge.projectOverview(), "") : Promise.resolve(""),
          safeRead("get_project_id", self.bridge.getProjectId(), "UNSAVED_PROJECT")
        ]).then(function (values) {
          var payload = buildInitializeSessionPayload(values[0], values[1], values[2], session);
          return self.wrapStructured(payload.text, payload.blocks, {
            activeState: values[0],
            projectState: values[1],
            projectPath: values[2],
            sessionId: session && session.id ? session.id : ""
          });
        });
      }).catch(function (err) {
        var session = ensureCurrentSession("Session");
        var message = err && err.message ? err.message : String(err || "");
        var activeState = "AE connection is unavailable.\n[taoatom_runtime_warning] require_init failed: " + message + "\nAction: retry initialize_session once after checking the panel connection. If it still fails, report this exact diagnostic.";
        var payload = buildInitializeSessionPayload(activeState, "", "UNSAVED_PROJECT", session);
        return self.wrapStructured(payload.text, payload.blocks, {
          activeState: activeState,
          projectState: "",
          projectPath: "UNSAVED_PROJECT",
          sessionId: session && session.id ? session.id : "",
          connectionError: message
        });
      }));
    }
    if (name === "get_ae_edit_recipe") {
      var recipeText = buildAeEditRecipe(toolArgs.kind);
      return this.traceToolPromise(name, Promise.resolve(this.wrapStructured(recipeText, [{
        type: "markdown",
        title: "AE edit recipe",
        text: recipeText
      }], {
        kind: String(toolArgs.kind || ""),
        recipe: recipeText
      })));
    }
    if (name === "project_overview") return this.traceToolPromise(name, this.bridge.projectOverview().then(function (text) { return self.wrapAgentReport("Project overview", text, { hints: ["Use list_layers for active comp detail.", "Use search_project when the user names a layer or asset."] }); }));
    if (name === "list_layers") return this.traceToolPromise(name, this.bridge.listLayers(toolArgs).then(function (text) { return self.wrapAgentReport("Layer list", text, { hints: ["Prefer selected_layer_* tools when the user asks about selected layers.", "Use scan_property_tree only for targeted property paths."] }); }));
    if (name === "get_expressions") return this.traceToolPromise(name, this.bridge.getExpressions(coerceLayerArgs(toolArgs)).then(function (text) { return self.wrapAgentReport("Expressions", text); }));
    if (name === "scan_property_tree") return this.traceToolPromise(name, this.bridge.scanPropertyTree(coerceLayerArgs(toolArgs)).then(function (text) { return self.wrapAgentReport("Property tree", text, { hints: ["After locating a path, call get_properties for exact values."] }); }));
    if (name === "get_properties") return this.traceToolPromise(name, this.bridge.getProperties(coerceLayerArgs(toolArgs)).then(function (text) { return self.wrapAgentReport("Property values", text); }));
    if (name === "inspect_property_capabilities") return this.traceToolPromise(name, this.bridge.inspectPropertyCapabilities(toolArgs).then(this.wrapText));
    if (name === "get_keyframes") return this.traceToolPromise(name, this.bridge.getKeyframes(coerceLayerArgs(toolArgs)).then(function (text) { return self.wrapAgentReport("Keyframes", text); }));
    if (name === "search_project") return this.traceToolPromise(name, this.bridge.searchProject(toolArgs).then(function (text) { return self.wrapAgentReport("Project search", text); }));
    if (name === "list_compositions") return this.traceToolPromise(name, this.bridge.listCompositions(toolArgs).then(function (text) { return self.wrapAgentReport("Compositions", text); }));
    if (name === "list_footage") return this.traceToolPromise(name, this.bridge.listFootageItems(toolArgs).then(function (text) { return self.wrapAgentReport("Footage", text); }));
    if (name === "list_missing_footage") return this.traceToolPromise(name, this.bridge.listMissingFootage(toolArgs).then(function (text) { return self.wrapAgentReport("Missing footage", text); }));
    if (name === "list_text_layers") return this.traceToolPromise(name, this.bridge.listTextLayers(toolArgs).then(function (text) { return self.wrapAgentReport("Text layers", text, { hints: ["Use selected_layer_text before editing selected text layers."] }); }));
    if (name === "list_effect_usage") return this.traceToolPromise(name, this.bridge.listEffectUsage(toolArgs).then(function (text) { return self.wrapAgentReport("Effect usage", text); }));
    if (name === "list_markers") return this.traceToolPromise(name, this.bridge.listMarkers(toolArgs).then(function (text) { return self.wrapAgentReport("Markers", text); }));
    if (name === "list_render_queue") return this.traceToolPromise(name, this.bridge.listRenderQueue(toolArgs).then(function (text) { return self.wrapAgentReport("Render queue", text); }));
    if (name === "list_project_folders") return this.traceToolPromise(name, this.bridge.listProjectFolders(toolArgs).then(function (text) { return self.wrapAgentReport("Project folders", text); }));
    if (name === "list_selected_layers") return this.traceToolPromise(name, this.bridge.listSelectedLayers(toolArgs).then(function (text) { return self.wrapAgentReport("Selected layers", text, { hints: ["When modifying, operate only on explicit selected layer ids unless the user expands scope."] }); }));
    if (name === "selected_edit_context") return this.traceToolPromise(name, this.bridge.selectedEditContext(toolArgs).then(function (text) { return self.wrapAgentReport("Selected edit context", text, { hints: ["Use this before writing JSX for selected-layer natural-language edits.", "Keep mutation scope to explicit selected layer ids."] }); }));
    if (name === "project_stats") return this.traceToolPromise(name, this.bridge.projectStats(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Project stats", text: String(text || "") }]); }));
    if (name === "layer_type_summary") return this.traceToolPromise(name, this.bridge.layerTypeSummary(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Layer type summary", text: String(text || "") }]); }));
    if (name === "list_precomp_usage") return this.traceToolPromise(name, this.bridge.listPrecompUsage(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Precomp usage", text: String(text || "") }]); }));
    if (name === "list_expression_errors") return this.traceToolPromise(name, this.bridge.listExpressionErrors(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Expression errors", text: String(text || "") }]); }));
    if (name === "list_disabled_layers") return this.traceToolPromise(name, this.bridge.listDisabledLayers(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Disabled layers", text: String(text || "") }]); }));
    if (name === "list_locked_shy_layers") return this.traceToolPromise(name, this.bridge.listLockedShyLayers(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Locked/Shy layers", text: String(text || "") }]); }));
    if (name === "list_3d_scene_layers") return this.traceToolPromise(name, this.bridge.list3DLayersCamerasLights(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "3D scene layers", text: String(text || "") }]); }));
    if (name === "list_parenting_track_mattes") return this.traceToolPromise(name, this.bridge.listParentingTrackMattes(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Parenting/Track mattes", text: String(text || "") }]); }));
    if (name === "list_audio_layers") return this.traceToolPromise(name, this.bridge.listAudioLayers(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Audio layers", text: String(text || "") }]); }));
    if (name === "analyze_audio_layers") {
      return this.traceToolPromise(name, this.bridge.listAudioLayers(toolArgs).then(function (text) {
        var raw = String(text || "");
        var lines = raw.split(/\r?\n/).filter(function (line) { return String(line || "").trim(); });
        var layerRows = lines.filter(function (line) { return /^\s*[-\d]/.test(String(line || "")) || /\|\s*audio/i.test(String(line || "")); });
        var summary = [
          "Audio analysis summary",
          "source=AE layer inventory",
          "lineCount=" + String(lines.length),
          "candidateRows=" + String(layerRows.length),
          "note=This is an AE inventory adapter, not waveform or spectral decoding."
        ].join("\n");
        return self.wrapStructured(summary + "\n\n" + raw, [{
          type: "kv",
          title: "Audio Inventory",
          entries: [
            { label: "Source", value: "AE layer inventory" },
            { label: "Lines", value: String(lines.length) },
            { label: "Candidate rows", value: String(layerRows.length) },
            { label: "Scope", value: "No waveform/spectral decoding" }
          ]
        }, {
          type: "code",
          title: "Raw audio layers",
          text: raw
        }]);
      }));
    }
    if (name === "list_masks") return this.traceToolPromise(name, this.bridge.listMasks(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Masked layers", text: String(text || "") }]); }));
    if (name === "list_null_layers") return this.traceToolPromise(name, this.bridge.listNullLayers(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Null layers", text: String(text || "") }]); }));
    if (name === "list_adjustment_layers") return this.traceToolPromise(name, this.bridge.listAdjustmentLayers(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Adjustment layers", text: String(text || "") }]); }));
    if (name === "list_guide_layers") return this.traceToolPromise(name, this.bridge.listGuideLayers(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Guide layers", text: String(text || "") }]); }));
    if (name === "list_time_stretched_layers") return this.traceToolPromise(name, this.bridge.listTimeStretchedLayers(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Time-stretched layers", text: String(text || "") }]); }));
    if (name === "list_blend_modes") return this.traceToolPromise(name, this.bridge.listBlendModes(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Blend modes", text: String(text || "") }]); }));
    if (name === "list_label_colors") return this.traceToolPromise(name, this.bridge.listLabelColors(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Label colors", text: String(text || "") }]); }));
    if (name === "list_motion_blur_layers") return this.traceToolPromise(name, this.bridge.listMotionBlurLayers(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Motion blur layers", text: String(text || "") }]); }));
    if (name === "list_collapse_transforms") return this.traceToolPromise(name, this.bridge.listCollapseTransforms(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Collapse transformations", text: String(text || "") }]); }));
    if (name === "list_layer_comments") return this.traceToolPromise(name, this.bridge.listLayerComments(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Layer comments", text: String(text || "") }]); }));
    if (name === "list_project_paths") return this.traceToolPromise(name, this.bridge.listProjectPaths(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Project paths", text: String(text || "") }]); }));
    if (name === "list_footage_usage") return this.traceToolPromise(name, this.bridge.listFootageUsage(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Footage usage", text: String(text || "") }]); }));
    if (name === "list_unused_footage") return this.traceToolPromise(name, this.bridge.listUnusedFootage(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Unused footage", text: String(text || "") }]); }));
    if (name === "list_duplicate_footage_paths") return this.traceToolPromise(name, this.bridge.listDuplicateFootagePaths(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Duplicate footage paths", text: String(text || "") }]); }));
    if (name === "list_proxy_footage") return this.traceToolPromise(name, this.bridge.listProxyFootage(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Proxy footage", text: String(text || "") }]); }));
    if (name === "list_image_sequences") return this.traceToolPromise(name, this.bridge.listImageSequences(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Image sequences", text: String(text || "") }]); }));
    if (name === "list_footage_alpha") return this.traceToolPromise(name, this.bridge.listFootageAlpha(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Footage alpha modes", text: String(text || "") }]); }));
    if (name === "list_comp_dependencies") return this.traceToolPromise(name, this.bridge.listCompDependencies(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Comp dependencies", text: String(text || "") }]); }));
    if (name === "list_comp_consumers") return this.traceToolPromise(name, this.bridge.listCompConsumers(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Comp consumers", text: String(text || "") }]); }));
    if (name === "list_layer_sources") return this.traceToolPromise(name, this.bridge.listLayerSources(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Layer sources", text: String(text || "") }]); }));
    if (name === "list_solids") return this.traceToolPromise(name, this.bridge.listSolids(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Solids", text: String(text || "") }]); }));
    if (name === "list_comp_settings") return this.traceToolPromise(name, this.bridge.listCompSettings(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Comp settings", text: String(text || "") }]); }));
    if (name === "list_work_areas") return this.traceToolPromise(name, this.bridge.listWorkAreas(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Comp work areas", text: String(text || "") }]); }));
    if (name === "list_layer_timing") return this.traceToolPromise(name, this.bridge.listLayerTiming(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Layer timing", text: String(text || "") }]); }));
    if (name === "list_out_of_range_layers") return this.traceToolPromise(name, this.bridge.listOutOfRangeLayers(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Out-of-range layers", text: String(text || "") }]); }));
    if (name === "list_time_remap_layers") return this.traceToolPromise(name, this.bridge.listTimeRemapLayers(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Time remap layers", text: String(text || "") }]); }));
    if (name === "list_frame_rate_summary") return this.traceToolPromise(name, this.bridge.listFrameRateSummary(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Frame rate summary", text: String(text || "") }]); }));
    if (name === "list_resolution_summary") return this.traceToolPromise(name, this.bridge.listResolutionSummary(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Resolution summary", text: String(text || "") }]); }));
    if (name === "list_duration_summary") return this.traceToolPromise(name, this.bridge.listDurationSummary(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Duration summary", text: String(text || "") }]); }));
    if (name === "list_nested_comp_timing") return this.traceToolPromise(name, this.bridge.listNestedCompTiming(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Nested comp timing", text: String(text || "") }]); }));
    if (name === "list_layer_bounds") return this.traceToolPromise(name, this.bridge.listLayerBounds(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Layer bounds", text: String(text || "") }]); }));
    if (name === "active_comp_settings") return this.traceToolPromise(name, this.bridge.activeCompSettings(toolArgs).then(function (text) { return self.wrapAgentReport("Active comp settings", text); }));
    if (name === "active_comp_work_area") return this.traceToolPromise(name, this.bridge.activeCompWorkArea(toolArgs).then(function (text) { return self.wrapAgentReport("Active comp work area", text); }));
    if (name === "active_comp_layer_timing") return this.traceToolPromise(name, this.bridge.activeCompLayerTiming(toolArgs).then(function (text) { return self.wrapAgentReport("Active comp layer timing", text); }));
    if (name === "active_comp_layer_switches") return this.traceToolPromise(name, this.bridge.activeCompLayerSwitches(toolArgs).then(function (text) { return self.wrapAgentReport("Active comp layer switches", text); }));
    if (name === "active_comp_effects") return this.traceToolPromise(name, this.bridge.activeCompEffects(toolArgs).then(function (text) { return self.wrapAgentReport("Active comp effects", text); }));
    if (name === "active_comp_expressions") return this.traceToolPromise(name, this.bridge.activeCompExpressions(toolArgs).then(function (text) { return self.wrapAgentReport("Active comp expressions", text); }));
    if (name === "active_comp_text") return this.traceToolPromise(name, this.bridge.activeCompText(toolArgs).then(function (text) { return self.wrapAgentReport("Active comp text", text, { hints: ["For edits, create a checkpoint then run_extendscript against explicit layer ids."] }); }));
    if (name === "active_comp_masks") return this.traceToolPromise(name, this.bridge.activeCompMasks(toolArgs).then(function (text) { return self.wrapAgentReport("Active comp masks", text); }));
    if (name === "active_comp_sources") return this.traceToolPromise(name, this.bridge.activeCompSources(toolArgs).then(function (text) { return self.wrapAgentReport("Active comp sources", text); }));
    if (name === "active_comp_bounds") return this.traceToolPromise(name, this.bridge.activeCompBounds(toolArgs).then(function (text) { return self.wrapAgentReport("Active comp bounds", text); }));
    if (name === "selected_layer_summary") return this.traceToolPromise(name, this.bridge.selectedLayerSummary(toolArgs).then(function (text) { return self.wrapAgentReport("Selected layer summary", text); }));
    if (name === "selected_layer_timing") return this.traceToolPromise(name, this.bridge.selectedLayerTiming(toolArgs).then(function (text) { return self.wrapAgentReport("Selected layer timing", text); }));
    if (name === "selected_layer_switches") return this.traceToolPromise(name, this.bridge.selectedLayerSwitches(toolArgs).then(function (text) { return self.wrapAgentReport("Selected layer switches", text); }));
    if (name === "selected_layer_effects") return this.traceToolPromise(name, this.bridge.selectedLayerEffects(toolArgs).then(function (text) { return self.wrapAgentReport("Selected layer effects", text); }));
    if (name === "selected_layer_expressions") return this.traceToolPromise(name, this.bridge.selectedLayerExpressions(toolArgs).then(function (text) { return self.wrapAgentReport("Selected layer expressions", text); }));
    if (name === "selected_layer_text") return this.traceToolPromise(name, this.bridge.selectedLayerText(toolArgs).then(function (text) { return self.wrapAgentReport("Selected layer text", text, { hints: ["Use exact selected layer ids for text edits."] }); }));
    if (name === "selected_layer_masks") return this.traceToolPromise(name, this.bridge.selectedLayerMasks(toolArgs).then(function (text) { return self.wrapAgentReport("Selected layer masks", text); }));
    if (name === "selected_layer_sources") return this.traceToolPromise(name, this.bridge.selectedLayerSources(toolArgs).then(function (text) { return self.wrapAgentReport("Selected layer sources", text); }));
    if (name === "selected_layer_bounds") return this.traceToolPromise(name, this.bridge.selectedLayerBounds(toolArgs).then(function (text) { return self.wrapAgentReport("Selected layer bounds", text); }));
    if (name === "selected_layer_keyframes") return this.traceToolPromise(name, this.bridge.selectedLayerKeyframes(toolArgs).then(function (text) { return self.wrapAgentReport("Selected layer keyframes", text); }));
    if (name === "list_duplicate_comp_names") return this.traceToolPromise(name, this.bridge.listDuplicateCompNames(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Duplicate comp names", text: String(text || "") }]); }));
    if (name === "list_duplicate_footage_names") return this.traceToolPromise(name, this.bridge.listDuplicateFootageNames(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Duplicate footage names", text: String(text || "") }]); }));
    if (name === "list_duplicate_layer_names") return this.traceToolPromise(name, this.bridge.listDuplicateLayerNames(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Duplicate layer names", text: String(text || "") }]); }));
    if (name === "list_long_item_names") return this.traceToolPromise(name, this.bridge.listLongItemNames(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Long item names", text: String(text || "") }]); }));
    if (name === "list_long_layer_names") return this.traceToolPromise(name, this.bridge.listLongLayerNames(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Long layer names", text: String(text || "") }]); }));
    if (name === "list_non_ascii_names") return this.traceToolPromise(name, this.bridge.listNonAsciiNames(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Non-ASCII names", text: String(text || "") }]); }));
    if (name === "list_empty_names") return this.traceToolPromise(name, this.bridge.listEmptyNameItems(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Empty names", text: String(text || "") }]); }));
    if (name === "list_unused_comps") return this.traceToolPromise(name, this.bridge.listUnusedComps(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Unused comps", text: String(text || "") }]); }));
    if (name === "list_single_layer_comps") return this.traceToolPromise(name, this.bridge.listSingleLayerComps(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Single-layer comps", text: String(text || "") }]); }));
    if (name === "list_name_summary") return this.traceToolPromise(name, this.bridge.listNameSummary(toolArgs).then(function (text) { return self.wrapStructured(text, [{ type: "code", title: "Name summary", text: String(text || "") }]); }));
    if (name === "list_checkpoints") {
      return this.traceToolPromise(name, this.bridge.listCheckpoints(toolArgs).then(function (result) {
        var filtered = filterCheckpointManifest(result, toolArgs);
        return self.wrapStructured(JSON.stringify(filtered, null, 2), [{
          type: "kv",
          title: "检查点查询",
          entries: [
            { label: "总数", value: String(filtered && filtered.manifest && filtered.manifest.total || 0) },
            { label: "偏移", value: String(filtered && filtered.manifest && filtered.manifest.offset || 0) },
            { label: "限制", value: String(filtered && filtered.manifest && filtered.manifest.limit || 0) }
          ]
        }], filtered);
      }));
    }
    if (name === "prune_checkpoints") {
      var checkpointIds = Array.isArray(toolArgs.checkpointIds) ? toolArgs.checkpointIds : [];
      if (!checkpointIds.length) {
        return this.traceToolPromise(name, Promise.resolve(self.wrapText("清理检查点失败：必须显式提供 checkpointIds。")));
      }
      return this.traceToolPromise(name, this.bridge.pruneCheckpoints({ checkpointIds: checkpointIds }).then(function (result) {
        return self.wrapStructured(JSON.stringify(result, null, 2), [{
          type: "kv",
          title: "检查点清理",
          entries: [
            { label: "已删除", value: String(result && result.removed ? result.removed.length : 0) },
            { label: "缺失文件", value: String(result && result.missingFiles ? result.missingFiles.length : 0) },
            { label: "保留", value: String(result && typeof result.kept !== "undefined" ? result.kept : "-") }
          ]
        }], result);
      }));
    }
    if (name === "revert_checkpoint") {
      return this.traceToolPromise(name, this.bridge.revertCheckpoint(toolArgs.checkpointId, { branchBeforeRevert: !!toolArgs.branchBeforeRevert }).then(function (result) {
        var session = getCurrentSession();
        if (toolArgs.branchBeforeRevert && session) {
          session.branchOrigin = "explicit";
          session.pendingRewind = normalizePendingRewind({
            checkpointId: toolArgs.checkpointId,
            anchorMessageId: getLastMessageIdForRole(session, "tool"),
            parentSessionId: session.id
          });
          saveAppState();
        }
        return self.wrapStructured(typeof result === "string" ? result : JSON.stringify(result, null, 2), [], result);
      }));
    }
    if (name === "create_skill") {
      if (!String(toolArgs.name || "").trim() || !String(toolArgs.description || "").trim() || !String(toolArgs.instructions || "").trim()) {
        return this.traceToolPromise(name, Promise.resolve(self.wrapText("创建技能失败：名称、说明和指令都必须填写。")));
      }
      var derivedId = slugifySkillName(toolArgs.name);
      var existing = getSkillById(derivedId);
      if (existing && toolArgs.overwrite !== true) {
        return this.traceToolPromise(name, Promise.resolve(self.wrapText("技能已存在：" + derivedId + "。如需覆盖，请传 overwrite=true。")));
      }
      var createdSkill = upsertSkillRecord({
        id: derivedId,
        name: toolArgs.name,
        description: toolArgs.description,
        instructions: toolArgs.instructions,
        scope: toolArgs.scope === "project" ? "project" : "global",
        attachments: Array.isArray(toolArgs.attachments) ? toolArgs.attachments : []
      }, { existing: existing });
      return this.traceToolPromise(name, Promise.resolve(self.wrapStructured(buildSkillBlockText(createdSkill), [{
        type: "skill",
        title: existing ? "技能已更新" : "技能已保存",
        entries: [
          { label: "编号", value: createdSkill.id },
          { label: "名称", value: createdSkill.name || "" },
          { label: "说明", value: createdSkill.description || "" },
          { label: "范围", value: createdSkill.scope || "global" },
          { label: "目录", value: createdSkill.packageDir || "-" },
          { label: "SKILL.md", value: createdSkill.skillFilePath || "-" },
          { label: "附件数", value: String((createdSkill.attachments || []).length) }
        ]
      }])));
    }
    if (name === "edit_skill") {
      var editable = getSkillById(toolArgs.id);
      if (!editable) return this.traceToolPromise(name, Promise.resolve(self.wrapText("未找到技能：" + String(toolArgs.id || ""))));
      var updatedSkill = upsertSkillRecord({
        id: editable.id,
        name: typeof toolArgs.name === "string" && toolArgs.name.trim() ? toolArgs.name.trim() : editable.name,
        description: typeof toolArgs.description === "string" && toolArgs.description.trim() ? toolArgs.description.trim() : editable.description,
        instructions: typeof toolArgs.instructions === "string" && toolArgs.instructions.trim() ? toolArgs.instructions.trim() : editable.instructions,
        scope: editable.scope,
        attachments: Array.isArray(toolArgs.attachments) ? toolArgs.attachments : editable.attachments
      }, { existing: editable });
      return this.traceToolPromise(name, Promise.resolve(self.wrapStructured(buildSkillBlockText(updatedSkill), [{
        type: "skill",
        title: "技能已更新",
        entries: [
          { label: "编号", value: updatedSkill.id },
          { label: "名称", value: updatedSkill.name || "" },
          { label: "说明", value: updatedSkill.description || "" },
          { label: "范围", value: updatedSkill.scope || "global" },
          { label: "目录", value: updatedSkill.packageDir || "-" },
          { label: "SKILL.md", value: updatedSkill.skillFilePath || "-" },
          { label: "附件数", value: String((updatedSkill.attachments || []).length) }
        ]
      }])));
    }
    if (name === "use_skill") {
      var chosen = null;
      if (toolArgs.id) chosen = getSkillById(toolArgs.id);
      if (!chosen && toolArgs.query) chosen = findSkillByQuery(toolArgs.query);
      if (!chosen) return this.traceToolPromise(name, Promise.resolve(self.wrapText("没有找到匹配的技能。")));
      return this.traceToolPromise(name, Promise.resolve(self.wrapStructured(buildSkillBlockText(chosen), [{
        type: "skill",
        title: "技能已载入",
        entries: [
          { label: "编号", value: chosen.id },
          { label: "名称", value: chosen.name || "" },
          { label: "说明", value: chosen.description || "" },
          { label: "范围", value: chosen.scope || "global" },
          { label: "目录", value: chosen.packageDir || "-" },
          { label: "SKILL.md", value: chosen.skillFilePath || "-" },
          { label: "附件数", value: String((chosen.attachments || []).length) }
        ]
      }])));
    }
    if (name === "save_custom_panel_schema") {
      if (!String(toolArgs.title || "").trim()) {
        return this.traceToolPromise(name, Promise.resolve(self.wrapText("保存自定义面板失败：title 必填。")));
      }
      return this.traceToolPromise(name, Promise.resolve().then(function () {
        var savedPanel = saveCustomPanelSchema(toolArgs);
        var notified = dispatchCustomPanelSchemaChanged(savedPanel.slot);
        return self.wrapStructured(JSON.stringify(savedPanel, null, 2), [{
          type: "kv",
          title: "Custom Panel Schema Saved",
          entries: [
            { label: "Slot", value: String(savedPanel.slot || "") },
            { label: "Title", value: String(savedPanel.schema && savedPanel.schema.title || "") },
            { label: "Actions", value: String(savedPanel.schema && savedPanel.schema.actions ? savedPanel.schema.actions.length : 0) },
            { label: "Open panels notified", value: notified ? "Y" : "N" },
            { label: "Path", value: String(savedPanel.path || "") }
          ]
        }], savedPanel);
      }));
    }
    if (name === "list_custom_panels") {
      return this.traceToolPromise(name, Promise.resolve().then(function () {
        var rows = listCustomPanelSchemas();
        return self.wrapStructured(JSON.stringify(rows, null, 2), [{
          type: "table",
          title: "Custom Panel Schemas",
          headers: ["Slot", "Exists", "Title", "Actions", "Path"],
          rows: rows.map(function (row) {
            return [
              String(row.slot || ""),
              row.exists ? "Y" : "N",
              String(row.title || ""),
              String(row.actionCount || 0),
              String(row.path || "")
            ];
          })
        }], rows);
      }));
    }
    if (name === "open_custom_panel_slot") {
      return this.traceToolPromise(name, Promise.resolve().then(function () {
        var result = openCustomPanelSlot(toolArgs.slot);
        return self.wrapStructured(JSON.stringify(result, null, 2), [{
          type: "kv",
          title: "Custom Panel Open",
          entries: [
            { label: "Slot", value: String(result.slot || "") },
            { label: "Extension", value: String(result.extensionId || "") },
            { label: "Method", value: String(result.method || "-") },
            { label: "Status", value: result.ok ? "ok" : "failed" },
            { label: "Error", value: String(result.error || "-") }
          ]
        }], result);
      }));
    }
    if (name === "import_local_assets") {
      return this.traceToolPromise(name, Promise.resolve().then(function () {
        var files = Array.isArray(toolArgs.files) ? toolArgs.files : [];
        if (!files.length && toolArgs.path) files = [{ path: toolArgs.path }];
        files = files.filter(function (row) { return row && String(row.path || row || "").trim(); });
        if (!files.length) throw new Error("import_local_assets requires explicit local file path(s).");
        return self.bridge.importLocalAssets({
          folderName: String(toolArgs.folderName || "TaoAtom"),
          files: files
        }).then(function (result) {
          return self.wrapStructured(JSON.stringify(result, null, 2), [{
            type: "kv",
            title: "Local asset import",
            entries: [
              { label: "Folder", value: String(result.folderName || "TaoAtom") },
              { label: "Imported", value: String((result.imported || []).length) },
              { label: "Failed", value: String((result.failed || []).length) }
            ]
          }, {
            type: "code",
            title: "Import result",
            text: JSON.stringify(result, null, 2)
          }], result);
        });
      }));
    }
    if (name === "generate_image") {
      var apiKey = getOpenRouterApiKey();
      if (!apiKey) {
        var setupOutput = buildGenerateImageSetupOutput();
        return this.traceToolPromise(name, Promise.resolve(self.wrapStructured(setupOutput.summaryText, setupOutput.blocks, { setupRequired: true })));
      }
      return this.traceToolPromise(name, Promise.resolve().then(function () {
        var settings = getImageGenerationSettings();
        var shots = normalizeGenerateImageArgs(toolArgs);
        return self.bridge.getProjectId().then(function (projectPath) {
          var generatedShots = [];
          var sequence = Promise.resolve();
          for (var si = 0; si < shots.length; si++) {
            (function (shotIndex) {
              for (var ci = 0; ci < shots[shotIndex].count; ci++) {
                (function (variationIndex) {
                  sequence = sequence.then(function () {
                    return generateOpenRouterShot(shots[shotIndex].prompt, shots[shotIndex].aspectRatio, apiKey, settings).then(function (response) {
                      generatedShots.push({
                        shotIndex: shotIndex,
                        variationIndex: variationIndex,
                        prompt: shots[shotIndex].prompt,
                        aspectRatio: shots[shotIndex].aspectRatio,
                        assistantText: response.text || "",
                        images: response.images || [],
                        raw: response.raw || {}
                      });
                    });
                  });
                })(ci);
              }
            })(si);
          }
          return sequence.then(function () {
            return persistGeneratedImages(generatedShots, projectPath).then(function (persisted) {
              return self.bridge.importGeneratedImages({
                folderName: "TaoAtom",
                files: persisted.files.map(function (row) {
                  return {
                    path: row.path,
                    prompt: row.prompt,
                    aspectRatio: row.aspectRatio,
                    shotIndex: row.shotIndex,
                    variationIndex: row.variationIndex
                  };
                })
              }).then(function (importResult) {
                latestGeneratedImageResult = {
                  model: settings.model,
                  outputDir: persisted.outputDir,
                  files: persisted.files,
                  importResult: importResult
                };
                var output = buildGenerateImageOutput({
                  model: settings.model,
                  outputDir: persisted.outputDir,
                  files: persisted.files,
                  importResult: importResult
                });
                return {
                  content: output.content,
                  summaryText: output.summaryText,
                  blocks: output.blocks,
                  rawResult: {
                    model: settings.model,
                    outputDir: persisted.outputDir,
                    files: persisted.files,
                    importResult: importResult
                  }
                };
              });
            });
          });
        });
      }));
    }
    if (name === "run_extendscript") {
      var scriptGuard = validateRunExtendScriptArgs(toolArgs);
      return this.traceToolPromise(name, this.bridge.runExtendScript(scriptGuard.code, {
        undoGroupName: toolArgs.undoGroupName || scriptGuard.intentSummary || "TaoAtom Agent Run",
        checkpointLabel: toolArgs.checkpointLabel || toolArgs.undoGroupName || scriptGuard.intentSummary || "TaoAtom Agent Run"
      }).then(function (result) {
        if (result && typeof result === "object") {
          result.agentGuard = {
            destructive: scriptGuard.destructive,
            explicitTargetIds: scriptGuard.targetIds,
            intentSummary: scriptGuard.intentSummary
          };
        }
        function wrapWithSummary() {
          var summary = buildRunExtendScriptSummary(result);
          return self.wrapStructured(summary.text, summary.blocks, result);
        }
        if (toolArgs.previewAfter === false) return wrapWithSummary();
        return self.bridge.previewFrames(toolArgs.previewArgs || { count: 1, useCurrentTime: true }).then(function (previewResult) {
          if (result && typeof result === "object") result.previewAfter = previewResult;
          return appendPreviewEvidenceToOutput(wrapWithSummary(), previewResult);
        }).catch(function (previewErr) {
          if (result && typeof result === "object") {
            result.previewAfter = {
              ok: false,
              error: previewErr && previewErr.message ? previewErr.message : String(previewErr || "Preview failed")
            };
          }
          return appendPreviewEvidenceToOutput(wrapWithSummary(), result.previewAfter);
        });
      }));
    }
    if (name === "preview_frames") {
      return this.traceToolPromise(name, this.bridge.previewFrames(toolArgs).then(function (result) {
        if (!result || !result.ok) {
          return self.wrapText(JSON.stringify(result, null, 2));
        }
        var content = [];
        var lines = [];
        lines.push('合成："' + String(result.compName || "") + '" [ID:' + String(result.compId || "") + "] | 帧数：" + String((result.frames || []).length));
        if (result.sampleStrategy) lines.push("采样策略：" + String(result.sampleStrategy || ""));
        if (result.warnings && result.warnings.length) lines.push("警告：" + result.warnings.join(" | "));
        if (result.failures && result.failures.length) lines.push("失败数：" + result.failures.length);
        content.push({ type: "text", text: lines.join("\n") });
        if (result.overviewDataUrl) {
          var overviewIndex = String(result.overviewDataUrl || "").indexOf(",");
          if (overviewIndex > 0) {
            content.push({
              type: "image",
              data: result.overviewDataUrl.slice(overviewIndex + 1),
              mimeType: "image/png"
            });
          }
        }
        for (var i = 0; i < (result.frames || []).length; i++) {
          var frame = result.frames[i];
          var dataUrl = String(frame.dataUrl || "");
          var idx = dataUrl.indexOf(",");
          if (idx > 0) {
            content.push({
              type: "image",
              data: dataUrl.slice(idx + 1),
              mimeType: "image/png"
            });
          }
        }
        return {
          content: content,
          summaryText: lines.join("\n"),
          blocks: [
            {
              type: "kv",
              title: "预览摘要",
              entries: [
                { label: "合成", value: String(result.compName || "") },
                { label: "帧数", value: String((result.frames || []).length) },
                { label: "策略", value: String(result.sampleStrategy || "-") },
                { label: "重试次数", value: String(result.retryStats && result.retryStats.totalAttempts || 0) },
                { label: "警告", value: result.warnings && result.warnings.length ? result.warnings.join(" | ") : "-" }
              ]
            },
            { type: "images", title: "预览帧" }
          ],
          rawResult: result
        };
      }));
    }
    return this.traceToolPromise(name, Promise.reject(new Error("Unknown tool: " + name)));
  };

  MCPServer.prototype.handleJsonRpc = function (body) {
    var self = this;
    var hasId = body && typeof body.id !== "undefined" && body.id !== null;
    var id = hasId ? body.id : null;
    var method = String((body && body.method) || "");
    var params = (body && body.params) || {};

    function ok(result) {
      return { jsonrpc: "2.0", id: id, result: result };
    }

    function err(code, message) {
      return { jsonrpc: "2.0", id: id, error: { code: code, message: message } };
    }

    if (method === "initialize") {
      return Promise.resolve(ok({
        protocolVersion: "2025-06-18",
        capabilities: { tools: {}, resources: {}, prompts: {} },
        instructions: 'START HERE FOR AFTER EFFECTS WORK: call initialize_session before any other TaoAtom tool in a new session. Use initialize_session({ include: ["project_state"] }) later to refresh live project state.',
        serverInfo: { name: "atom-ae", version: TAOATOM_VERSION }
      }));
    }
    if (method === "notifications/initialized") return Promise.resolve(hasId ? ok({}) : null);
    if (method === "resources/list") return Promise.resolve(ok({ resources: [] }));
    if (method === "resources/templates/list") return Promise.resolve(ok({ resourceTemplates: [] }));
    if (method === "prompts/list") return Promise.resolve(ok({ prompts: [] }));
    if (method === "tools/list") return Promise.resolve(ok({ tools: this.buildToolList() }));
    if (method === "tools/call") {
      runtimeLogger.log("info", "MCP tools/call", { name: params.name, arguments: params.arguments || {} });
      return this.handleToolCall(String(params.name || ""), params.arguments || {}).then(function (result) {
        return ok(result);
      }).catch(function (toolErr) {
        runtimeLogger.log("error", "MCP tool error", {
          name: params.name,
          error: toolErr && toolErr.stack ? toolErr.stack : String(toolErr)
        });
        return ok({
          content: [{ type: "text", text: "Tool error: " + ((toolErr && toolErr.message) || String(toolErr)) }],
          isError: true
        });
      });
    }
    return Promise.resolve(err(-32601, "Method not found: " + method));
  };

  MCPServer.prototype.start = function () {
    var self = this;
    if (this.isRunning()) return Promise.resolve(this.port);
    if (!http) return Promise.reject(new Error("http module unavailable."));
    return new Promise(function (resolve, reject) {
      var server = http.createServer(function (req, res) {
        var requestPath = String(req.url || "/");
        if (req.method === "GET" && requestPath === "/health") {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ status: "ready", port: self.port || 0 }));
          return;
        }
        if (requestPath !== "/mcp") {
          res.writeHead(404, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Not found" }));
          return;
        }
        if (req.method !== "POST") {
          res.writeHead(405, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Method not allowed" }));
          return;
        }
        var body = "";
        req.on("data", function (chunk) { body += chunk.toString(); });
        req.on("end", function () {
          var payload = null;
          try { payload = JSON.parse(body); } catch (_) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }));
            return;
          }
          runtimeLogger.log("info", "MCP request received", {
            method: String((payload && payload.method) || ""),
            hasId: !!(payload && typeof payload.id !== "undefined" && payload.id !== null),
            path: requestPath
          });
          if (!payload || typeof payload.id === "undefined" || payload.id === null) {
            self.handleJsonRpc(payload).then(function () {
              res.writeHead(202);
              res.end();
            }).catch(function (serverErr) {
              res.writeHead(500, { "Content-Type": "application/json" });
              res.end(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32000, message: (serverErr && serverErr.message) || String(serverErr) } }));
            });
            return;
          }
          self.handleJsonRpc(payload).then(function (result) {
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify(result));
          }).catch(function (serverErr) {
            res.writeHead(500, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ jsonrpc: "2.0", id: payload.id || null, error: { code: -32000, message: (serverErr && serverErr.message) || String(serverErr) } }));
          });
        });
      });

      server.listen(0, "127.0.3.1", function () {
        var addr = server.address();
        self.server = server;
        self.port = addr && addr.port ? addr.port : 0;
        runtimeLogger.log("info", "MCP server started", { port: self.port });
        resolve(self.port);
      });
      server.on("error", reject);
    });
  };

  MCPServer.prototype.stop = function () {
    var self = this;
    if (!this.server) return Promise.resolve();
    return new Promise(function (resolve) {
      try {
        self.server.close(function () {
          runtimeLogger.log("info", "MCP server stopped", { port: self.port });
          self.server = null;
          self.port = 0;
          resolve();
        });
      } catch (_) {
        self.server = null;
        self.port = 0;
        resolve();
      }
    });
  };

  var mcpServer = new MCPServer(bridge);

  function modelRuntimeAvailable(model, detection) {
    if (!detection || !detection.ok) return false;
    if (model === "codex") return !!(detection.codex && (detection.codex.commandFound || detection.codex.desktopPaths.length));
    if (model === "claude") return !!(detection.claude && (detection.claude.commandFound || detection.claude.desktopPaths.length));
    if (model === "opencode") return !!(detection.opencode && (detection.opencode.commandFound || detection.opencode.desktopPaths.length));
    return false;
  }

  function isFreshTimestamp(value, ttlMs) {
    var ts = Number(value || 0) || 0;
    var ttl = Math.max(1000, Number(ttlMs || 0) || 0);
    return !!ts && Date.now() - ts < ttl;
  }

  function getFreshModelHealth(model, ttlMs) {
    var store = ensureHealthStore();
    var row = store[String(model || "")];
    if (!row || typeof row !== "object") return null;
    if (!isFreshTimestamp(row.checkedAt, ttlMs || MODEL_HEALTH_CACHE_TTL_MS)) return null;
    if (String(row.status || "") !== "healthy" && String(row.status || "") !== "warning") return null;
    if (!row.localOk) return null;
    return row;
  }

  function getCachedLocalDetection(ttlMs) {
    var detection = appState && appState.settings ? appState.settings.lastDetection : null;
    if (!detection || typeof detection !== "object" || !detection.ok) return null;
    if (!isFreshTimestamp(detection.detectedAt || detection.checkedAt, ttlMs || LOCAL_DETECTION_CACHE_TTL_MS)) return null;
    return detection;
  }

  function getLocalToolsDetection(options) {
    var force = !!(options && options.force);
    var ttl = Number(options && options.ttlMs || LOCAL_DETECTION_CACHE_TTL_MS) || LOCAL_DETECTION_CACHE_TTL_MS;
    if (!force) {
      var cached = getCachedLocalDetection(ttl);
      if (cached) return cached;
    }
    var detection = detectLocalTools();
    detection.detectedAt = Date.now();
    appState.settings.lastDetection = detection;
    saveAppState();
    return detection;
  }

  function getLastModelWarning(model) {
    var session = getCurrentSession();
    var text = "";
    if (session && session.runtimeState && session.runtimeState.lastError) text += " " + String(session.runtimeState.lastError || "");
    if (session && Array.isArray(session.messages)) {
      for (var i = session.messages.length - 1; i >= 0 && i >= session.messages.length - 4; i--) {
        text += " " + String(session.messages[i] && session.messages[i].text || "");
      }
    }
    if (/(quota|billing|credit|rate limit|insufficient|额度|余额|账单|限额)/i.test(text)) return "疑似额度、账单或限流问题。";
    if (/(auth|login|api key|unauthorized|认证|登录|密钥)/i.test(text)) return "疑似认证或登录问题。";
    return "";
  }

  function saveAndRenderHealth(model, result, options) {
    var store = ensureHealthStore();
    store[model] = result;
    if (!(options && options.skipSave)) saveAppState();
    if ($("detectBox")) $("detectBox").textContent = formatHealthDetail(result);
    renderModelHealth();
    return result;
  }

  function runCurrentModelHealthCheck(options) {
    var now = Date.now();
    var force = !!(options && options.force);
    var model = getCurrentHealthModel();
    if (healthCheckInFlight) return healthCheckInFlight;
    if (!force) {
      var fresh = getFreshModelHealth(model, MODEL_HEALTH_CACHE_TTL_MS);
      if (fresh) return Promise.resolve(fresh);
    }
    if (!force && healthCheckFinishedAt && now - healthCheckFinishedAt < 1500) {
      var cachedModel = model;
      var cached = ensureHealthStore()[cachedModel];
      if (cached) return Promise.resolve(cached);
    }
    healthCheckStartedAt = now;
    saveAndRenderHealth(model, {
      model: model,
      status: "checking",
      label: "检测中",
      checkedAt: Date.now(),
      localOk: false,
      aeOk: false,
      mcpOk: false
    }, { skipSave: true });
    healthCheckInFlight = Promise.resolve()
      .then(function () {
        var detection = getLocalToolsDetection({ force: force, ttlMs: LOCAL_DETECTION_CACHE_TTL_MS });
        var localOk = modelRuntimeAvailable(model, detection);
        if (!localOk) {
          return saveAndRenderHealth(model, {
            model: model,
            status: "error",
            label: "不通",
            checkedAt: Date.now(),
            localOk: false,
            aeOk: false,
            mcpOk: false,
            error: "当前模型命令不可用，请先安装或修复 " + model + "。"
          }, options);
        }
        var warning = getLastModelWarning(model);
        return bridge.requireInit()
          .then(function () {
            return bridge.listLayers({ offset: 0, limit: 1 });
          })
          .then(function () {
            return mcpServer.start();
          })
          .then(function (port) {
            return saveAndRenderHealth(model, {
              model: model,
              status: warning ? "warning" : "healthy",
              label: warning ? "需注意" : "健康",
              checkedAt: Date.now(),
              localOk: true,
              aeOk: true,
              mcpOk: true,
              warning: warning,
              detail: "MCP 服务已就绪：http://127.0.3.1:" + String(port) + "/mcp"
            }, options);
          })
          .catch(function (err) {
            var message = err && err.message ? err.message : String(err || "");
            var status = warning ? "warning" : "error";
            return saveAndRenderHealth(model, {
              model: model,
              status: status,
              label: status === "warning" ? "需注意" : "不通",
              checkedAt: Date.now(),
              localOk: true,
              aeOk: false,
              mcpOk: false,
              warning: warning,
              error: message
            }, options);
          });
      });
    healthCheckInFlight = healthCheckInFlight.then(function (result) {
        healthCheckFinishedAt = Date.now();
        healthCheckInFlight = null;
        return result;
      }, function (err) {
        healthCheckFinishedAt = Date.now();
        healthCheckInFlight = null;
        throw err;
      });
    return healthCheckInFlight;
  }

  function readUsageMetric(usage, keys) {
    if (!usage || typeof usage !== "object") return 0;
    for (var i = 0; i < keys.length; i++) {
      if (usage[keys[i]] !== undefined && usage[keys[i]] !== null) {
        var n = Number(usage[keys[i]]);
        if (isFinite(n) && n >= 0) return Math.floor(n);
      }
    }
    return 0;
  }

  function captureSessionUsage(session, usage) {
    if (!session || !usage || typeof usage !== "object") return;
    session.usage = usage;
    session.contextTokens = Math.max(session.contextTokens || 0, readUsageMetric(usage, ["input_tokens", "inputTokens", "prompt_tokens", "promptTokens", "context_tokens"]));
    session.contextLimit = Math.max(session.contextLimit || 0, readUsageMetric(usage, ["context_limit", "contextLimit", "max_tokens", "maxTokens"]));
  }

  function estimateTextTokens(text) {
    var raw = String(text || "");
    if (!raw) return 0;
    return Math.max(1, Math.ceil(raw.length / 4));
  }

  function estimateMessageTokens(messages) {
    var list = Array.isArray(messages) ? messages : [];
    var total = 0;
    for (var i = 0; i < list.length; i++) {
      total += estimateTextTokens(list[i] && list[i].text ? list[i].text : "");
    }
    return total;
  }

  function summarizeMessageForReplay(message, maxChars) {
    var msg = message && typeof message === "object" ? message : {};
    var text = String(msg.text || "");
    if (text.length <= maxChars) return text;
    return text.slice(0, Math.max(0, maxChars - 3)) + "...";
  }

  function selectReplayMessages(messages, charBudget, maxMessages) {
    var list = Array.isArray(messages) ? messages.slice() : [];
    if (!list.length) return [];
    var budget = Math.max(2000, Number(charBudget || 24000) || 24000);
    var maxCount = Math.max(2, Number(maxMessages || 14) || 14);
    var selected = [];
    var used = 0;
    for (var i = list.length - 1; i >= 0; i--) {
      var row = list[i] || {};
      var text = String(row.text || "");
      var cost = text.length + 80;
      if (selected.length >= maxCount) break;
      if (selected.length > 0 && used + cost > budget) break;
      selected.push(row);
      used += cost;
    }
    selected.reverse();
    if (!selected.length && list.length) selected.push(list[list.length - 1]);
    return selected;
  }

  function buildTrimmedConversationReplay(messages, options) {
    var runtimeSettings = getRuntimeSettings();
    var source = Array.isArray(messages) ? messages : [];
    var selected = selectReplayMessages(
      source,
      options && options.charBudget ? options.charBudget : runtimeSettings.historyCharBudget,
      options && options.maxMessages ? options.maxMessages : runtimeSettings.maxReplayMessages
    );
    var replay = buildConversationReplay(selected, getCurrentSession() && getCurrentSession().attachments);
    return {
      text: replay,
      selectedCount: selected.length,
      omittedCount: Math.max(0, source.length - selected.length),
      estimatedTokens: estimateMessageTokens(selected)
    };
  }

  function taskLooksAeSpecific(task) {
    var text = String(task || "").toLowerCase();
    if (!text) return false;
    if (/(选中|图层|文字层|文本层|形状层|调整层|预合成|合成|关键帧|表达式|蒙版|遮罩|父子级|父级|子级|效果|预览|渲染|时间线|检查点)/i.test(String(task || ""))) return true;
    return /(after effects|\bae\b|extendscript|jsx|comp\b|composition|layer|keyframe|timeline|effect\b|preview_frames|run_extendscript|list_layers|scan_property_tree|get_properties|project_overview|\u56fe\u5c42|\u5408\u6210|\u5173\u952e\u5e27|\u65f6\u95f4\u7ebf|\u8868\u8fbe\u5f0f|\u811a\u672c|\u5c5e\u6027\u6811|\u9884\u89c8\u5e27|\u8fd0\u884c\u811a\u672c|\u5de5\u7a0b|\u9879\u76ee|\u56de\u9000|\u68c0\u67e5\u70b9|\u52a8\u753b|\u6548\u679c|\u5207\u6362)/i.test(text);
  }

  function taskLooksAeMutation(task) {
    var text = String(task || "").toLowerCase();
    if (!text) return false;
    return /(change|modify|edit|move|scale|resize|color|colour|add|create|delete|remove|clean|apply|animate|keyframe|effect|rename|replace|import|generate|adjust|align|layout|revert|prune|\u6539|\u8c03|\u52a0|\u521b\u5efa|\u5220|\u79fb\u52a8|\u7f29\u653e|\u989c\u8272|\u52a8\u753b|\u5173\u952e\u5e27|\u6548\u679c|\u91cd\u547d\u540d|\u66ff\u6362|\u5bfc\u5165|\u751f\u6210|\u6574\u7406|\u5bf9\u9f50|\u6392\u7248|\u56de\u9000|\u6e05\u7406)/i.test(text);
  }

  function analyzeAgentRunEvidence(session, task, lightweightMode, previewFrames) {
    var transcript = normalizeAgentTranscript(session && session.agentTranscript);
    var events = transcript.events || [];
    var names = {};
    var toolCalls = 0;
    var toolResults = 0;
    var hasInitialize = false;
    var hasRunScript = false;
    var hasPreview = !!(previewFrames && previewFrames.ok);
    var hasCheckpoint = false;
    var checkpointIds = {};
    for (var i = 0; i < events.length; i++) {
      var ev = events[i] || {};
      var type = String(ev.type || "");
      var detail = ev.detail || {};
      var name = String(detail.name || "");
      if (name) names[name] = true;
      if (type === "tool_call" || type === "runtime_tool_call_started") {
        toolCalls++;
        if (name === "initialize_session") hasInitialize = true;
        if (name === "run_extendscript") hasRunScript = true;
        if (name === "preview_frames") hasPreview = true;
      }
      if (type === "tool_result" || type === "runtime_tool_call_completed") {
        toolResults++;
        if (name === "initialize_session") hasInitialize = true;
        if (name === "run_extendscript") {
          hasRunScript = true;
          var payload = detail.payload && typeof detail.payload === "object" ? detail.payload : {};
          var rawPayload = payload && payload.rawResult !== undefined ? payload.rawResult : payload;
          if (rawPayload && typeof rawPayload === "object" && (rawPayload.checkpoint || rawPayload.preCheckpoint)) {
            hasCheckpoint = true;
            if (rawPayload.checkpoint && rawPayload.checkpoint.id) checkpointIds[String(rawPayload.checkpoint.id || "")] = true;
            if (rawPayload.preCheckpoint) checkpointIds[String(rawPayload.preCheckpoint || "")] = true;
          }
        }
        if (name === "preview_frames") hasPreview = true;
      }
    }
    var aeSpecific = taskLooksAeSpecific(task);
    var mutation = aeSpecific && taskLooksAeMutation(task);
    var issues = [];
    if (!lightweightMode && aeSpecific && toolCalls <= 0) issues.push("AE request returned without MCP tool calls.");
    if (!lightweightMode && aeSpecific && !hasInitialize) issues.push("initialize_session was not observed before AE work.");
    if (!lightweightMode && mutation && !hasRunScript) issues.push("Mutation-like request did not run run_extendscript.");
    if (!lightweightMode && mutation && !hasCheckpoint) issues.push("Mutation-like request has no checkpoint evidence.");
    if (!lightweightMode && mutation && !hasPreview) issues.push("Mutation-like request has no preview evidence.");
    return {
      status: issues.length ? "needs_verification" : "verified",
      aeSpecific: aeSpecific,
      mutation: mutation,
      lightweight: !!lightweightMode,
      toolCalls: toolCalls,
      toolResults: toolResults,
      hasInitialize: hasInitialize,
      hasRunScript: hasRunScript,
      hasCheckpoint: hasCheckpoint,
      checkpointIds: Object.keys(checkpointIds).sort(),
      hasPreview: hasPreview,
      toolNames: Object.keys(names).sort(),
      issues: issues
    };
  }

  function buildAgentEvidenceOutput(evidence) {
    return {
      summaryText: evidence && evidence.status === "verified" ? "Agent evidence verified" : "Agent evidence needs verification",
      blocks: [{
        type: "kv",
        title: "Agent completion evidence",
        entries: [
          { label: "Status", value: String(evidence && evidence.status || "-") },
          { label: "AE request", value: evidence && evidence.aeSpecific ? "Y" : "N" },
          { label: "Mutation-like", value: evidence && evidence.mutation ? "Y" : "N" },
          { label: "Tool calls", value: String(evidence && evidence.toolCalls || 0) },
          { label: "Tool results", value: String(evidence && evidence.toolResults || 0) },
          { label: "initialize_session", value: evidence && evidence.hasInitialize ? "Y" : "N" },
          { label: "run_extendscript", value: evidence && evidence.hasRunScript ? "Y" : "N" },
          { label: "Checkpoint", value: evidence && evidence.hasCheckpoint ? "Y" : "N" },
          { label: "Preview", value: evidence && evidence.hasPreview ? "Y" : "N" }
        ]
      }, {
        type: "code",
        title: "Evidence issues",
        text: evidence && evidence.issues && evidence.issues.length ? evidence.issues.join("\n") : "No evidence gaps detected."
      }, {
        type: "code",
        title: "Observed tools",
        text: evidence && evidence.toolNames && evidence.toolNames.length ? evidence.toolNames.join("\n") : "-"
      }, {
        type: "code",
        title: "Run checkpoint ids",
        text: evidence && evidence.checkpointIds && evidence.checkpointIds.length ? evidence.checkpointIds.join("\n") : "-"
      }]
    };
  }

  function shouldUseLightweightAgentMode(task, attachments) {
    var attachmentList = Array.isArray(attachments) ? attachments : [];
    var hasBinaryAttachment = attachmentList.some(function (item) {
      var kind = String(item && item.kind || "");
      return kind === "image" || kind === "document";
    });
    if (hasBinaryAttachment) return false;
    return !taskLooksAeSpecific(task);
  }

  function getReplayOptionsForTask(task, lightweight, intent) {
    if (lightweight) {
      return { charBudget: 4000, maxMessages: 4 };
    }
    var mode = intent && typeof intent === "object" ? String(intent.mode || "send") : "send";
    if (mode === "branch" || mode === "replace") {
      return { charBudget: 3200, maxMessages: 3 };
    }
    return {
      charBudget: Math.min(Number(getRuntimeSettings().historyCharBudget || 24000) || 24000, 6000),
      maxMessages: Math.min(Number(getRuntimeSettings().maxReplayMessages || 14) || 14, 4)
    };
  }

  function shouldResumeAgentSession(session, model, modelId, workingDir) {
    if (!session) return false;
    if (String(session.agentId || "") !== String(model || "")) return false;
    if (String(session.modelId || "") !== String(modelId || "")) return false;
    if (!String(session.runtimeThreadId || session.runtimeSessionId || "")) return false;
    if (session.pendingRewind && session.pendingRewind.checkpointId) return false;
    if (workingDir && lastAgentSessionState.workingDir && String(lastAgentSessionState.workingDir || "") !== String(workingDir || "")) {
      return false;
    }
    return true;
  }

  function validateEnvironmentForModel(model) {
    var freshHealth = getFreshModelHealth(model, MODEL_HEALTH_CACHE_TTL_MS);
    if (freshHealth) {
      appState.settings.gateChecks[model] = {
        checkedAt: Date.now(),
        ok: true,
        cached: true,
        source: "modelHealth",
        detail: freshHealth
      };
      saveAppState();
      return appState.settings.lastDetection || { ok: true, cached: true, model: model };
    }
    var detection = getLocalToolsDetection({ force: false, ttlMs: LOCAL_DETECTION_CACHE_TTL_MS });
    appState.settings.gateChecks[model] = {
      checkedAt: Date.now(),
      ok: !!(detection && detection.ok),
      cached: !!getCachedLocalDetection(LOCAL_DETECTION_CACHE_TTL_MS),
      source: "localDetection",
      detail: detection
    };
    saveAppState();
    if (!detection || !detection.ok) throw new Error((detection && detection.error) || "Local runtime detection failed.");
    if (model === "codex" && !(detection.codex && detection.codex.commandFound)) {
      throw new Error("Codex CLI is not available on this machine.");
    }
    if (model === "claude") {
      if (!(detection.claude && detection.claude.commandFound)) throw new Error("Claude CLI is not available on this machine.");
      if (!(detection.node && detection.node.commandFound)) throw new Error("Claude requires node.exe, but TaoAtom could not resolve it.");
    }
    if (model === "opencode" && !((detection.opencode && detection.opencode.commandFound) || (detection.opencode && detection.opencode.desktopPaths && detection.opencode.desktopPaths.length))) {
      throw new Error("OpenCode CLI is not available on this machine.");
    }
    return detection;
  }

  function updateSessionRuntimeState(session, patch) {
    if (!session) return;
    var next = cloneJSON(session.runtimeState || {});
    var input = patch && typeof patch === "object" ? patch : {};
    var keys = Object.keys(input);
    for (var i = 0; i < keys.length; i++) {
      next[keys[i]] = input[keys[i]];
    }
    session.runtimeState = normalizeRuntimeState(next);
    session.updatedAt = Date.now();
  }

  function AgentRunner() {
    this.childProcess = null;
    this.currentSession = null;
    this.logLines = [];
    this.watchdogTimer = null;
  }

  AgentRunner.prototype.setPhase = function (phase, tone) {
    var label = "Agent: " + phase;
    setStatus(label, tone || "warn");
    this.pushLog(label);
    runtimeLogger.log("info", "Agent phase changed", { phase: phase, tone: tone || "warn" });
  };

  AgentRunner.prototype.pushLog = function (line) {
    this.logLines.push(line);
    if (this.logLines.length > 120) this.logLines.shift();
    setAgentLog(this.logLines);
  };

  AgentRunner.prototype.resetLog = function () {
    this.logLines = [];
    setAgentLog(this.logLines);
  };

  AgentRunner.prototype.stop = function () {
    if (this.watchdogTimer) {
      try { clearInterval(this.watchdogTimer); } catch (_) {}
      this.watchdogTimer = null;
    }
    if (this.childProcess) {
      try { this.childProcess.kill(); } catch (_) {}
      this.childProcess = null;
    }
    this.currentSession = null;
    lastAgentSessionState = {
      agentId: "",
      modelId: "",
      threadId: "",
      workingDir: ""
    };
  };

  AgentRunner.prototype.clearWatchdog = function () {
    if (this.watchdogTimer) {
      try { clearInterval(this.watchdogTimer); } catch (_) {}
      this.watchdogTimer = null;
    }
  };

  AgentRunner.prototype.startWatchdog = function (session, proc, opts) {
    var self = this;
    var runtimeSettings = getRuntimeSettings();
    var timeoutMs = Math.max(30000, Number((opts && opts.stallTimeoutMs) || runtimeSettings.stallTimeoutMs) || runtimeSettings.stallTimeoutMs);
    this.clearWatchdog();
    session.lastActivityAt = Date.now();
    session.stallTimeoutMs = timeoutMs;
    this.watchdogTimer = setInterval(function () {
      if (!proc || proc.killed) return;
      var idleMs = Date.now() - Number(session.lastActivityAt || Date.now());
      if (idleMs < timeoutMs) return;
      session.fatalError = "STALL_TIMEOUT: Agent produced no output for " + String(Math.round(idleMs / 1000)) + "s.";
      runtimeLogger.log("warn", "Agent stall timeout", {
        idleMs: idleMs,
        timeoutMs: timeoutMs,
        sessionDir: session.dir || ""
      });
      self.pushLog("Stall detected after " + String(Math.round(idleMs / 1000)) + "s. Restarting or failing...");
      self.setPhase("stall detected", "warn");
      try { proc.kill(); } catch (_) {}
      self.clearWatchdog();
    }, 2000);
  };

  AgentRunner.prototype.resolveNode = function () {
    if (!fs || !path || !os) return null;
    var env = (processObj || {}).env || {};
    var candidates = [
      "C:\\Program Files\\Adobe\\Adobe Creative Cloud Experience\\libs\\node.exe",
      "C:\\Program Files\\Common Files\\Adobe\\Creative Cloud Libraries\\libs\\node.exe",
      path.join(os.homedir() || "", "AppData", "Local", "Programs", "nodejs", "node.exe"),
      path.join(env.LOCALAPPDATA || "", "Programs", "nodejs", "node.exe"),
      path.join(env.LOCALAPPDATA || "", "Volta", "bin", "node.exe"),
      "C:\\Program Files\\nodejs\\node.exe",
      "C:\\Program Files (x86)\\nodejs\\node.exe"
    ];
    for (var i = 0; i < candidates.length; i++) {
      if (candidates[i] && fs.existsSync(candidates[i])) return candidates[i];
    }
    try {
      var where = child.spawnSync("where", ["node"], { encoding: "utf8", windowsHide: true });
      if (where.status === 0) {
        var lines = String(where.stdout || "").split(/\r?\n/).filter(Boolean);
        if (lines.length) return lines[0];
      }
    } catch (_) {}
    try {
      var whereCmd = child.spawnSync("cmd.exe", ["/d", "/s", "/c", "where node"], { encoding: "utf8", windowsHide: true });
      if (whereCmd.status === 0) {
        var cmdLines = String(whereCmd.stdout || "").split(/\r?\n/).filter(Boolean);
        if (cmdLines.length) return cmdLines[0];
      }
    } catch (_) {}
    return null;
  };

  AgentRunner.prototype.resolveCommand = function (agentId) {
    if (!fs || !path || !os) throw new Error("CEP Node modules unavailable.");
    var home = os.homedir() || "";
    var referenceAtomRoot = getReferenceAtomRootPath();
    function referencePath(relativePath) {
      return referenceAtomRoot ? path.join(referenceAtomRoot, relativePath) : "";
    }
    if (agentId === "codex") {
      var bundledCodex = referencePath(path.join("node_modules", "@openai", "codex-win32-x64", "vendor", "x86_64-pc-windows-msvc", "bin", "codex.exe"));
      if (bundledCodex && fs.existsSync(bundledCodex)) return { command: bundledCodex, prefixArgs: [] };
      var bundledCodexCli = referencePath(path.join("node_modules", "@openai", "codex", "bin", "codex.js"));
      var bundledNodeForCodex = this.resolveNode();
      if (bundledNodeForCodex && bundledCodexCli && fs.existsSync(bundledCodexCli)) return { command: bundledNodeForCodex, prefixArgs: [bundledCodexCli] };
      var nativeCodex = path.join(home, "AppData", "Roaming", "npm", "node_modules", "@openai", "codex", "node_modules", "@openai", "codex-win32-x64", "vendor", "x86_64-pc-windows-msvc", "codex", "codex.exe");
      if (fs.existsSync(nativeCodex)) return { command: nativeCodex, prefixArgs: [] };
      var nodePath = this.resolveNode();
      var codexCli = path.join(home, "AppData", "Roaming", "npm", "node_modules", "@openai", "codex", "bin", "codex.js");
      if (nodePath && fs.existsSync(codexCli)) return { command: nodePath, prefixArgs: [codexCli] };
      throw new Error("Codex runtime not found.");
    }
    if (agentId === "claude") {
      var bundledClaudeNative = referencePath(path.join("node_modules", "@anthropic-ai", "claude-code-win32-x64", "claude.exe"));
      if (bundledClaudeNative && fs.existsSync(bundledClaudeNative)) return { command: bundledClaudeNative, prefixArgs: [] };
      var bundledClaude = referencePath(path.join("node_modules", "@anthropic-ai", "claude-code", "bin", "claude.exe"));
      if (bundledClaude && fs.existsSync(bundledClaude)) return { command: bundledClaude, prefixArgs: [] };
      var claudeCmdWrapper = path.join(home, "AppData", "Roaming", "npm", "claude.cmd");
      if (fs.existsSync(claudeCmdWrapper)) return { command: claudeCmdWrapper, prefixArgs: [] };
      var nodeForClaude = this.resolveNode();
      var claudeCli = path.join(home, "AppData", "Roaming", "npm", "node_modules", "@anthropic-ai", "claude-code", "cli.js");
      if (!nodeForClaude) throw new Error("Claude CLI is installed, but node.exe was not found on this machine.");
      if (!fs.existsSync(claudeCli)) throw new Error("Claude CLI entry script was not found.");
      return { command: nodeForClaude, prefixArgs: [claudeCli] };
    }
    if (agentId === "opencode") {
      var bundledOpencode = referencePath(path.join("node_modules", "opencode-windows-x64", "bin", "opencode.exe"));
      if (bundledOpencode && fs.existsSync(bundledOpencode)) return { command: bundledOpencode, prefixArgs: [] };
      var bundledOpencodeCli = referencePath(path.join("node_modules", "opencode-ai", "bin", "opencode.exe"));
      if (bundledOpencodeCli && fs.existsSync(bundledOpencodeCli)) return { command: bundledOpencodeCli, prefixArgs: [] };
      var nativeOpencode = path.join(home, "AppData", "Roaming", "npm", "node_modules", "opencode-ai", "node_modules", "opencode-windows-x64", "bin", "opencode.exe");
      if (fs.existsSync(nativeOpencode)) return { command: nativeOpencode, prefixArgs: [] };
      var baselineOpencode = path.join(home, "AppData", "Roaming", "npm", "node_modules", "opencode-ai", "node_modules", "opencode-windows-x64-baseline", "bin", "opencode.exe");
      if (fs.existsSync(baselineOpencode)) return { command: baselineOpencode, prefixArgs: [] };
      var nodeForOpenCode = this.resolveNode();
      var opencodeCli = path.join(home, "AppData", "Roaming", "npm", "node_modules", "opencode-ai", "bin", "opencode");
      if (nodeForOpenCode && fs.existsSync(opencodeCli)) return { command: nodeForOpenCode, prefixArgs: [opencodeCli] };
      var opencodeCmdWrapper = path.join(home, "AppData", "Roaming", "npm", "opencode.cmd");
      if (fs.existsSync(opencodeCmdWrapper)) return { command: opencodeCmdWrapper, prefixArgs: [] };
      throw new Error("OpenCode runtime not found.");
    }
    throw new Error("Unsupported agent: " + agentId);
  };

  AgentRunner.prototype.buildSchemaFile = function (sessionDir) {
    var schemaPath = path.join(sessionDir, "agent-output-schema.json");
    var schema = {
      type: "object",
      additionalProperties: false,
      properties: {
        summary: { type: "string" },
        extendscript: { type: "string" },
        notes: { type: "string" }
      },
      required: ["summary", "extendscript", "notes"]
    };
    fs.writeFileSync(schemaPath, JSON.stringify(schema, null, 2), "utf8");
    return schemaPath;
  };

  AgentRunner.prototype.parseAgentJsonText = function (text) {
    var raw = String(text || "").trim();
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (_) {}
    var fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) {
      try { return JSON.parse(fenced[1].trim()); } catch (_) {}
    }
    return null;
  };

  AgentRunner.prototype.extractCodeBlock = function (text) {
    var raw = String(text || "");
    var jsxFence = raw.match(/```(?:jsx|js|javascript)?\s*([\s\S]*?)```/i);
    if (jsxFence) return jsxFence[1].trim();
    return raw.trim();
  };

  AgentRunner.prototype.buildClaudeMcpConfig = function (sessionDir, toolServerConfig) {
    var configPath = path.join(sessionDir, "claude-mcp-config.json");
    var payload = {
      mcpServers: toolServerConfig || {}
    };
    fs.writeFileSync(configPath, JSON.stringify(payload, null, 2), "utf8");
    return configPath;
  };

  AgentRunner.prototype.buildOpencodeConfig = function (toolServerConfig) {
    var config = { mcp: {} };
    var source = toolServerConfig && typeof toolServerConfig === "object" ? toolServerConfig : {};
    for (var key in source) {
      if (!Object.prototype.hasOwnProperty.call(source, key)) continue;
      var item = source[key] || {};
      if (String(item.type || "") === "http" || String(item.type || "") === "remote") {
        config.mcp[key] = {
          type: "remote",
          url: String(item.url || ""),
          enabled: true,
          oauth: false,
          timeout: 10000
        };
      }
    }
    return config;
  };

  AgentRunner.prototype.recordRuntimeEvent = function (session, type, detail) {
    if (!session) return;
    if (!Array.isArray(session.runtimeEvents)) session.runtimeEvents = [];
    session.runtimeEvents.push({
      ts: Date.now(),
      type: String(type || "runtime_event"),
      detail: detail && typeof detail === "object" ? cloneJSON(detail) : { text: String(detail || "") }
    });
    if (session.runtimeEvents.length > 300) session.runtimeEvents = session.runtimeEvents.slice(-300);
  };

  AgentRunner.prototype.recordUnifiedRuntimeEvent = function (session, provider, eventType, detail) {
    var payload = detail && typeof detail === "object" ? cloneJSON(detail) : { text: String(detail || "") };
    payload.provider = String(provider || "");
    this.recordRuntimeEvent(session, String(eventType || "runtime_event"), payload);
  };

  AgentRunner.prototype.handleCodexEvent = function (line, session) {
    var event = null;
    try { event = JSON.parse(line); } catch (_) { return; }
    if (!event || typeof event !== "object") return;
    this.recordRuntimeEvent(session, "codex_event", {
      type: String(event.type || ""),
      itemType: event.item && event.item.type ? String(event.item.type || "") : "",
      toolName: event.item && (event.item.tool_name || event.item.name) ? String(event.item.tool_name || event.item.name || "") : "",
      hasUsage: !!event.usage
    });

    if (event.type === "thread.started") {
      session.threadId = event.thread_id || "";
      this.recordUnifiedRuntimeEvent(session, "codex", "runtime_session_started", { sessionId: session.threadId || "" });
      this.setPhase("session started", "warn");
      return;
    }
    if (event.type === "turn.started") {
      this.recordUnifiedRuntimeEvent(session, "codex", "runtime_turn_started", {});
      this.setPhase("model thinking", "warn");
      return;
    }
    if ((event.type === "item.started" || event.type === "item.updated" || event.type === "item.completed") && event.item) {
      if (event.item.type === "mcp_tool_call") {
        var toolName = String((event.item.tool_name || event.item.name || "tool")).trim();
        if (event.type === "item.started") {
          this.recordUnifiedRuntimeEvent(session, "codex", "runtime_tool_call_started", { toolName: toolName });
          this.setPhase("calling " + toolName, "warn");
          this.pushLog("Tool started: " + toolName);
        } else if (event.type === "item.completed") {
          this.recordUnifiedRuntimeEvent(session, "codex", "runtime_tool_call_completed", { toolName: toolName });
          this.pushLog("Tool completed: " + toolName);
        }
        return;
      }
      if (event.item.type === "reasoning") {
        if (event.type === "item.started") this.pushLog("Reasoning started.");
        return;
      }
    }
    if (event.type === "item.completed" && event.item) {
      if (event.item.type === "agent_message") {
        session.lastAgentMessage = String(event.item.text || "");
        this.recordUnifiedRuntimeEvent(session, "codex", "runtime_message", { textPreview: String(event.item.text || "").slice(0, 500) });
        this.setPhase("model replied", "warn");
        this.pushLog("Agent message received.");
      } else {
        this.pushLog("Completed item: " + event.item.type);
      }
      return;
    }
    if (event.type === "turn.completed") {
      captureSessionUsage(session, event.usage || null);
      this.recordUnifiedRuntimeEvent(session, "codex", "runtime_turn_completed", { usage: event.usage || null });
      this.setPhase("turn completed", "ok");
      return;
    }
    if (event.type === "error") {
      var errText = event.message || (event.error && event.error.message) || "Unknown error";
      if (isTransientCodexReconnectMessage(errText)) {
        session.transientMessages.push(String(errText));
        this.pushLog("Transient Codex reconnect: " + errText);
        this.setPhase("reconnecting", "warn");
        return;
      }
      session.fatalError = String(errText);
      this.recordUnifiedRuntimeEvent(session, "codex", "runtime_error", { message: String(errText || "") });
      this.pushLog("Agent error: " + errText);
      this.setPhase("turn failed", "warn");
      return;
    }
    if (event.type === "turn.failed") {
      session.fatalError = String((event.error && event.error.message) || event.message || "Codex turn failed");
      this.recordUnifiedRuntimeEvent(session, "codex", "runtime_error", { message: session.fatalError });
      this.pushLog("Agent error: " + session.fatalError);
      this.setPhase("turn failed", "warn");
    }
  };

  AgentRunner.prototype.handleClaudeEvent = function (line, session) {
    var event = null;
    try { event = JSON.parse(line); } catch (_) { return; }
    if (!event || typeof event !== "object") return;
    this.recordRuntimeEvent(session, "claude_event", {
      type: String(event.type || ""),
      subtype: String(event.subtype || ""),
      sessionId: String(event.session_id || ""),
      hasUsage: !!event.usage
    });

    if (event.type === "system" && event.subtype === "init") {
      session.threadId = String(event.session_id || "");
      this.recordUnifiedRuntimeEvent(session, "claude", "runtime_session_started", { sessionId: session.threadId || "" });
      this.setPhase("session started", "warn");
      this.pushLog("Claude session initialized.");
      return;
    }

    if (event.type === "assistant") {
      this.recordUnifiedRuntimeEvent(session, "claude", "runtime_turn_started", { subtype: String(event.subtype || "") });
      this.setPhase("model thinking", "warn");
      var message = event.message || event;
      var content = Array.isArray(message.content) ? message.content : [];
      var usage = message.usage || null;
      if (usage) captureSessionUsage(session, usage);
      for (var i = 0; i < content.length; i++) {
        var item = content[i] || {};
        if (item.type === "text" && item.text) {
          session.lastAgentMessage = session.lastAgentMessage ? (session.lastAgentMessage + "\n" + String(item.text)) : String(item.text);
          this.recordUnifiedRuntimeEvent(session, "claude", "runtime_message", { textPreview: String(item.text || "").slice(0, 500) });
          this.setPhase("model replied", "warn");
          this.pushLog("Agent message received.");
        } else if (item.type === "tool_use") {
          var toolName = String(item.name || "tool").trim();
          this.recordUnifiedRuntimeEvent(session, "claude", "runtime_tool_call_started", { toolName: toolName, toolUseId: String(item.id || "") });
          this.setPhase("calling " + toolName, "warn");
          this.pushLog("Tool started: " + toolName);
        }
      }
      return;
    }

    if (event.type === "user") {
      var userMessage = event.message || event;
      var userContent = Array.isArray(userMessage.content) ? userMessage.content : [];
      for (var j = 0; j < userContent.length; j++) {
        var userItem = userContent[j] || {};
        if (userItem.type === "tool_result") {
          this.recordUnifiedRuntimeEvent(session, "claude", "runtime_tool_call_completed", { toolUseId: String(userItem.tool_use_id || "tool") });
          this.pushLog("Tool completed: " + String(userItem.tool_use_id || "tool"));
        }
      }
      return;
    }

    if (event.type === "result") {
      if (event.usage) captureSessionUsage(session, event.usage);
      var resultText = "";
      if (typeof event.result === "string") resultText = event.result;
      if (!resultText && event.error && event.error.message) resultText = String(event.error.message);
      if (!resultText && event.subtype) resultText = String(event.subtype);
      if (event.is_error || /^error/i.test(String(event.subtype || ""))) {
        session.fatalError = resultText || "Claude turn failed";
        this.recordUnifiedRuntimeEvent(session, "claude", "runtime_error", { message: session.fatalError });
        this.pushLog("Agent error: " + session.fatalError);
        this.setPhase("turn failed", "warn");
        return;
      }
      this.recordUnifiedRuntimeEvent(session, "claude", "runtime_turn_completed", { usage: event.usage || null, subtype: String(event.subtype || "") });
      this.setPhase("turn completed", "ok");
      return;
    }
  };

  AgentRunner.prototype.handleOpencodeEvent = function (line, session) {
    var event = null;
    try { event = JSON.parse(line); } catch (_) { return; }
    if (!event || typeof event !== "object") return;
    this.recordRuntimeEvent(session, "opencode_event", {
      type: String(event.type || ""),
      sessionID: String(event.sessionID || ""),
      toolName: event.part && (event.part.tool || event.part.name) ? String(event.part.tool || event.part.name || "") : ""
    });

    if (event.sessionID) session.threadId = String(event.sessionID || "");
    if (event.type === "step_start") {
      this.recordUnifiedRuntimeEvent(session, "opencode", "runtime_turn_started", { sessionId: String(event.sessionID || "") });
      this.setPhase("model thinking", "warn");
      this.pushLog("OpenCode step started.");
      return;
    }
    if (event.type === "tool_use" && event.part) {
      var toolName = String(event.part.tool || event.part.name || "tool").trim();
      var toolStatus = event.part.state && event.part.state.status ? String(event.part.state.status) : "";
      this.recordUnifiedRuntimeEvent(session, "opencode", toolStatus === "completed" ? "runtime_tool_call_completed" : "runtime_tool_call_started", { toolName: toolName, status: toolStatus });
      this.setPhase("calling " + toolName, "warn");
      this.pushLog("Tool " + toolStatus + ": " + toolName);
      return;
    }
    if (event.type === "text" && event.part && event.part.text) {
      session.lastAgentMessage = session.lastAgentMessage ? (session.lastAgentMessage + "\n" + String(event.part.text)) : String(event.part.text);
      this.recordUnifiedRuntimeEvent(session, "opencode", "runtime_message", { textPreview: String(event.part.text || "").slice(0, 500) });
      this.setPhase("model replied", "warn");
      this.pushLog("Agent message received.");
      return;
    }
    if (event.type === "step_finish") {
      var usage = null;
      if (event.part && event.part.tokens) {
        usage = {
          input_tokens: Number(event.part.tokens.input || 0) || 0,
          output_tokens: Number(event.part.tokens.output || 0) || 0,
          total_tokens: Number(event.part.tokens.total || 0) || 0
        };
      }
      if (usage) captureSessionUsage(session, usage);
      this.recordUnifiedRuntimeEvent(session, "opencode", "runtime_turn_completed", { usage: usage });
      this.setPhase("turn completed", "ok");
      return;
    }
    if (event.type === "error") {
      session.fatalError = String(event.message || "OpenCode turn failed");
      this.recordUnifiedRuntimeEvent(session, "opencode", "runtime_error", { message: session.fatalError });
      this.pushLog("Agent error: " + session.fatalError);
      this.setPhase("turn failed", "warn");
    }
  };

  AgentRunner.prototype.runAgent = function (opts) {
    var self = this;
    if (!child || !fs || !path || !os) {
      return Promise.reject(new Error("Node child_process/filesystem modules are unavailable."));
    }

    var agentId = String(opts.agentId || "codex");
    var task = String(opts.prompt || "").trim();
    if (!task) return Promise.reject(new Error("Prompt is empty."));

    var cmd = this.resolveCommand(agentId);
    runtimeLogger.log("info", "Preparing agent run", {
      agentId: agentId,
      modelId: opts.modelId || "",
      cwd: opts.cwd || getDefaultAgentCwd(),
      command: cmd.command,
      prefixArgs: cmd.prefixArgs || [],
      promptLength: task.length,
      sessionName: opts.sessionName || "",
      attachmentCount: Array.isArray(opts.attachments) ? opts.attachments.length : 0,
      imageCount: Array.isArray(opts.images) ? opts.images.length : 0
    });
    var sessionRoot = path.join(getExtensionRootPath() || path.join(os.homedir() || "", "AppData", "Roaming", "Adobe", "CEP", "extensions", "TaoAtom"), ".sessions");
    ensureDirSync(sessionRoot);
    var sessionDir = path.join(sessionRoot, Date.now() + "_" + safeFileName(opts.sessionName || "agent_run"));
    ensureDirSync(sessionDir);
    var outputFile = path.join(sessionDir, "last-message.txt");
    var promptPath = path.join(sessionDir, "prompt.md");
    fs.writeFileSync(promptPath, opts.prompt, "utf8");
    var args = [];
    var promptDelivery = "stdin";
    var mcpConfigPath = "";
    var spawnEnv = Object.assign({}, processObj && processObj.env ? processObj.env : {});
    spawnEnv = applyRuntimeProviderEnv(agentId, spawnEnv);
    if (agentId === "claude") {
      args = []
        .concat(cmd.prefixArgs || [])
        .concat([
          "--output-format", "stream-json",
          "--input-format", "stream-json",
          "--model", opts.modelId || "claude-sonnet-4-6",
          "--dangerously-skip-permissions",
          "--verbose"
        ]);
      if (opts.resumeSessionId) {
        args = args.concat(["--resume", String(opts.resumeSessionId)]);
      }
      if (opts.toolServerConfig) {
        mcpConfigPath = this.buildClaudeMcpConfig(sessionDir, opts.toolServerConfig);
        args = args.concat(["--mcp-config", mcpConfigPath]);
      }
      if (opts.systemPrompt && !opts.resumeSessionId) {
        args = args.concat(["--system-prompt", String(opts.systemPrompt)]);
      }
      promptDelivery = "stdin-stream-json";
    } else if (agentId === "opencode") {
      args = []
        .concat(cmd.prefixArgs || [])
        .concat(["run", "--format", "json"]);
      if (opts.cwd) args = args.concat(["--dir", opts.cwd]);
      if (opts.modelId) args = args.concat(["--model", opts.modelId]);
      if (opts.resumeSessionId) args = args.concat(["--session", String(opts.resumeSessionId)]);
      if (opts.attachments && opts.attachments.length) {
        for (var oa = 0; oa < opts.attachments.length; oa++) {
          args = args.concat(["--file", opts.attachments[oa].path || opts.attachments[oa]]);
        }
      }
      args = args.concat(["--file", promptPath]);
      args.push("Read the attached prompt.md as the full instruction set. Use the available tools directly and return the final answer in plain text.");
      promptDelivery = "argv+files";
      if (opts.toolServerConfig) {
        spawnEnv.OPENCODE_CONFIG_CONTENT = JSON.stringify(this.buildOpencodeConfig(opts.toolServerConfig));
      }
    } else {
      args = []
        .concat(cmd.prefixArgs || [])
        .concat(["--ask-for-approval", "never", "exec", "--json"]);

      if (opts.toolServerConfig) {
        var configArgs = flattenConfigValue({ mcp_servers: opts.toolServerConfig });
        for (var c = 0; c < configArgs.length; c++) {
          args = args.concat(["--config", configArgs[c]]);
        }
      }

      args = args.concat(["--sandbox", "danger-full-access", "--skip-git-repo-check"]);

      if (opts.modelInstructionsFile) {
        args = args.concat(["--config", "model_instructions_file=" + JSON.stringify(String(opts.modelInstructionsFile))]);
      }
      if (opts.reasoningEffort) {
        args = args.concat(["--config", "model_reasoning_effort=" + JSON.stringify(String(opts.reasoningEffort))]);
      }
      if (opts.cwd) {
        args = args.concat(["--cd", opts.cwd]);
      } else {
        args = args.concat(["--cd", getDefaultAgentCwd()]);
      }
      args = args.concat(["-o", outputFile]);

      if (opts.expectJsonObject !== false) {
        args = args.concat(["--output-schema", this.buildSchemaFile(sessionDir)]);
      }

      if (opts.modelId) args = args.concat(["--model", opts.modelId]);
      if (opts.resumeSessionId) {
        args.push("resume");
      }
      if (opts.images && opts.images.length) {
        for (var i = 0; i < opts.images.length; i++) {
          args = args.concat(["-i", opts.images[i]]);
        }
      }
      if (opts.resumeSessionId) {
        args.push(String(opts.resumeSessionId));
      }
    }
    runtimeLogger.log("info", "Spawning agent process", {
      command: cmd.command,
      args: args,
      promptLength: opts.prompt ? opts.prompt.length : 0,
      promptDelivery: promptDelivery,
      mcpConfigPath: mcpConfigPath,
      attachments: Array.isArray(opts.attachments) ? opts.attachments : []
    });

    this.resetLog();
    this.pushLog("Launching " + agentId + "...");

    return new Promise(function (resolve, reject) {
      var proc = child.spawn(cmd.command, args, {
        cwd: opts.cwd || getDefaultAgentCwd(),
        windowsHide: true,
        env: spawnEnv
      });
      runtimeLogger.log("info", "Agent process spawned", {
        pid: proc.pid || null
      });

      self.childProcess = proc;
      self.currentSession = { dir: sessionDir, outputFile: outputFile };

      try {
        if (proc.stdin && agentId !== "opencode") {
          var promptText = String(opts.prompt || "");
          var stdinPayload = promptText;
          if (agentId === "claude") {
            var claudeContent = [{
              type: "text",
              text: promptText
            }];
            var claudeAttachmentItems = buildClaudeAttachmentContentItems(
              Array.isArray(opts.attachments) ? opts.attachments : [],
              appState.settings && appState.settings.attachmentPolicy ? appState.settings.attachmentPolicy.maxInlineTextBytes : 16000
            );
            if (claudeAttachmentItems.length) {
              claudeContent = claudeContent.concat(claudeAttachmentItems);
            }
            stdinPayload = JSON.stringify({
              type: "user",
              message: {
                role: "user",
                content: claudeContent
              }
            }) + "\n";
          }
          var promptBytes = stdinPayload.length;
          try {
            if (typeof Buffer !== "undefined" && Buffer.byteLength) {
              promptBytes = Buffer.byteLength(stdinPayload, "utf8");
            }
          } catch (_) {}
          runtimeLogger.log("info", "Writing prompt to agent stdin", {
            bytes: promptBytes
          });
          proc.stdin.write(stdinPayload, "utf8");
          proc.stdin.end();
          runtimeLogger.log("info", "Agent stdin closed");
        }
      } catch (stdinErr) {
        runtimeLogger.log("error", "Failed to write prompt to agent stdin", {
          error: stdinErr && stdinErr.stack ? stdinErr.stack : String(stdinErr)
        });
      }

      var stdoutBuf = "";
      var stderrBuf = "";
      var session = {
        dir: sessionDir,
        threadId: "",
        usage: null,
        lastAgentMessage: "",
        fatalError: "",
        transientMessages: [],
        runtimeEvents: [],
        lastActivityAt: Date.now(),
        stallTimeoutMs: 0
      };

      self.startWatchdog(session, proc, opts);

      function markActivity(reason) {
        session.lastActivityAt = Date.now();
        if (reason) {
          runtimeLogger.log("info", "Agent activity", {
            reason: reason,
            threadId: session.threadId || ""
          });
        }
      }

      proc.stdout.on("data", function (chunk) {
        markActivity("stdout");
        stdoutBuf += chunk.toString();
        runtimeLogger.log("info", "Agent stdout chunk", {
          text: chunk.toString()
        });
        var lines = stdoutBuf.split(/\r?\n/);
        stdoutBuf = lines.pop();
        for (var j = 0; j < lines.length; j++) {
          var line = String(lines[j] || "").trim();
          if (!line) continue;
          if (agentId === "claude") {
            self.handleClaudeEvent(line, session);
          } else if (agentId === "opencode") {
            self.handleOpencodeEvent(line, session);
          } else {
            self.handleCodexEvent(line, session);
          }
        }
      });

      proc.stderr.on("data", function (chunk) {
        markActivity("stderr");
        var text = chunk.toString();
        stderrBuf += text;
        runtimeLogger.log("warn", "Agent stderr chunk", { text: text });
        var trimmed = String(text || "").trim();
        if (trimmed) self.pushLog("stderr: " + trimmed);
      });

      proc.on("error", function (err) {
        self.clearWatchdog();
        self.childProcess = null;
        runtimeLogger.log("error", "Agent process error", {
          error: err && err.stack ? err.stack : String(err)
        });
        reject(err);
      });

      proc.on("close", function (code) {
        self.clearWatchdog();
        self.childProcess = null;
        runtimeLogger.log("info", "Agent process closed", {
          exitCode: code,
          remainingStdout: stdoutBuf,
          stderr: stderrBuf
        });
        if (stdoutBuf.trim()) {
          if (agentId === "claude") {
            self.handleClaudeEvent(stdoutBuf.trim(), session);
          } else if (agentId === "opencode") {
            self.handleOpencodeEvent(stdoutBuf.trim(), session);
          } else {
            self.handleCodexEvent(stdoutBuf.trim(), session);
          }
        }
        try {
          if (mcpConfigPath && fs.existsSync(mcpConfigPath)) fs.unlinkSync(mcpConfigPath);
        } catch (_) {}
        if (code !== 0) {
          reject(new Error((session.fatalError || stderrBuf || "Agent process failed") + " (exit " + code + ")"));
          return;
        }

        var finalText = "";
        try {
          if (fs.existsSync(outputFile)) finalText = fs.readFileSync(outputFile, "utf8");
        } catch (_) {}
        runtimeLogger.log("info", "Agent output file read", {
          outputFile: outputFile,
          finalTextPreview: String(finalText || "").slice(0, 1000)
        });
        if (!finalText && session.lastAgentMessage) finalText = session.lastAgentMessage;
        if (finalText && !fs.existsSync(outputFile)) {
          try { fs.writeFileSync(outputFile, finalText, "utf8"); } catch (_) {}
        }
        if (!finalText && session.fatalError) {
          reject(new Error(session.fatalError));
          return;
        }

        var parsed = null;
        if (opts.expectJsonObject !== false) {
          parsed = self.parseAgentJsonText(finalText);
        }
        if (!parsed) {
          parsed = {
            summary: "",
            extendscript: self.extractCodeBlock(finalText),
            notes: ""
          };
        }

        resolve({
          sessionDir: sessionDir,
          threadId: session.threadId,
          usage: session.usage,
          rawText: finalText,
          runtimeEvents: Array.isArray(session.runtimeEvents) ? session.runtimeEvents : [],
          parsed: parsed
        });
      });
    });
  };

  var runner = new AgentRunner();

  function runAgentWithRetry(opts) {
    var runtimeSettings = getRuntimeSettings();
    var attempts = 0;
    var maxAttempts = Math.max(0, Number(runtimeSettings.retryLimit || 2) || 2);
    function shouldRetry(message) {
      return isTransientCodexReconnectMessage(message) || /^STALL_TIMEOUT:/i.test(String(message || ""));
    }
    function next(runOpts) {
      return runner.runAgent(runOpts).catch(function (err) {
        var message = err && err.message ? err.message : String(err);
        if (!shouldRetry(message) || attempts >= maxAttempts) throw err;
        attempts += 1;
        runtimeLogger.log("warn", "Retrying agent run after transient or stall failure", {
          attempt: attempts,
          maxAttempts: maxAttempts,
          error: message
        });
        runner.pushLog("Transient runtime failure detected. Retrying attempt " + String(attempts) + "...");
        if (typeof runOpts.onRetry === "function") {
          try {
            runOpts.onRetry({
              attempt: attempts,
              maxAttempts: maxAttempts,
              message: message,
              reason: /^STALL_TIMEOUT:/i.test(message) ? "stall_timeout" : "transient_disconnect"
            });
          } catch (_) {}
        }
        var retryOpts = cloneJSON(runOpts || {});
        if (typeof runOpts.onRetry === "function") retryOpts.onRetry = runOpts.onRetry;
        if (/^STALL_TIMEOUT:/i.test(message)) {
          retryOpts.resumeSessionId = "";
        }
        return next(retryOpts);
      });
    }
    return next(opts);
  }

  function branchCurrentSession() {
    var current = getCurrentSession();
    if (!current) throw new Error("当前没有可分叉的活动会话。");
    var sourceMessageId = getLastMessageIdForRole(current, "assistant") || getLastMessageIdForRole(current, "user") || "";
    var branched = createBranchSessionFromMessage(current, sourceMessageId, {
      branchLabel: "分支",
      branchOrigin: "explicit",
      reason: "branch"
    });
    renderSessionList();
    return branched;
  }

  function activateSession(sessionId) {
    return openHistorySession(sessionId);
  }

  function createFreshSession() {
    pendingReplaceRun = false;
    resetComposerIntent({ keepText: false });
    lastAgentSessionState = {
      agentId: "",
      modelId: "",
      threadId: "",
      workingDir: ""
    };
  var created = createSessionRecord({ title: "新会话" });
    renderSessionList();
    if ($("taskInput")) $("taskInput").value = "";
    if ($("scriptInput")) $("scriptInput").value = "";
    clearPreviewGallery();
    setOutput("新会话已就绪");
    return created;
  }

  function replaceLastUserMessageInCurrentSession(newText) {
    var session = getCurrentSession();
    if (!session) throw new Error("当前没有活动会话。");
    var messages = Array.isArray(session.messages) ? session.messages : [];
    var lastUserId = "";
    for (var i = messages.length - 1; i >= 0; i--) {
      if (String(messages[i].role || "") === "user") {
        lastUserId = String(messages[i].id || "");
        break;
      }
    }
    if (!lastUserId) throw new Error("当前会话里没有用户消息。");
    replaceMessageInSession(session, lastUserId, newText);
    lastAgentSessionState = {
      agentId: "",
      modelId: "",
      threadId: "",
      workingDir: ""
    };
    pendingReplaceRun = true;
    saveAppState();
    renderSessionList();
    return session;
  }

  function prepareReplaceLastUserMessage() {
    var session = getCurrentSession();
    if (!session) throw new Error("当前没有活动会话。");
    var lastUserId = getLastMessageIdForRole(session, "user");
    if (!lastUserId) throw new Error("当前会话里没有用户消息。");
    return prepareReplaceFromMessage(lastUserId);
  }

  function prepareBranchCurrentSession() {
    var session = getCurrentSession();
    if (!session) throw new Error("当前没有可分支的活动会话。");
    var sourceMessageId = getLastMessageIdForRole(session, "assistant") || getLastMessageIdForRole(session, "user") || "";
    if (!sourceMessageId) throw new Error("当前会话里没有可分支的消息。");
    return prepareBranchFromMessage(sourceMessageId);
  }


  function detectLocalAgentIntent(task) {
    var raw = String(task || "").trim();
    var text = raw.toLowerCase();
    function containsAny(words) {
      for (var i = 0; i < words.length; i++) {
        if (text.indexOf(String(words[i]).toLowerCase()) >= 0) return true;
      }
      return false;
    }
    function match(re) { return re.test(text); }
    if (containsAny(["devtools", "dev tools", "\u5de5\u5177", "\u8bca\u65ad\u9762\u677f", "\u5f00\u53d1\u8005"])) return { id: "devtools", label: "Open DevTools" };
    if (containsAny(["\u5bfc\u51fa\u8def\u7531\u5386\u53f2", "\u5bfc\u51fa\u8def\u7531\u8bb0\u5f55", "export route history", "export local routes"])) return { id: "export_route_history", label: "Export local route history" };
    if (containsAny(["\u8def\u7531\u5386\u53f2", "\u8def\u7531\u8bb0\u5f55", "route history", "local routes"])) return { id: "route_history", label: "Show local route history" };
    if (containsAny(["\u5065\u5eb7", "health", "runtime", "\u8fd0\u884c\u65f6"])) return { id: "health", label: "Runtime health" };
    if (containsAny(["\u521d\u59cb\u5316", "init", "bridge"]) || match(/\u8fde\u63a5\s*ae/)) return { id: "init", label: "Initialize AE" };
    if (containsAny(["\u4e00\u952e\u9a8c\u6536", "\u5b8c\u6574\u9a8c\u6536", "\u81ea\u52a8\u9a8c\u6536", "agent verification", "agent self test", "run verification"])) return { id: "agent_verification", label: "Run Agent verification" };
    if ((containsAny(["\u5bfc\u51fa"]) && containsAny(["\u9a8c\u6536"])) || match(/export.*acceptance|acceptance.*export/) || containsAny(["\u9a8c\u6536\u5305"])) return { id: "export_acceptance", label: "Export acceptance pack" };
    if (containsAny(["\u9a8c\u6536", "acceptance"])) return { id: "acceptance", label: "Acceptance final" };
    if (containsAny(["\u8bca\u65ad", "audit", "diagnostic", "run all"])) return { id: "diagnostics", label: "Run diagnostics" };
    if (containsAny(["\u9884\u89c8", "preview", "\u622a\u56fe", "\u753b\u9762"])) return { id: "preview", label: "Preview current frame" };
    if ((containsAny(["\u521b\u5efa", "create"]) && containsAny(["\u68c0\u67e5\u70b9", "checkpoint"])) || containsAny(["\u4fdd\u5b58\u7248\u672c"])) return { id: "checkpoint_create", label: "Create checkpoint" };
    if ((containsAny(["\u5217\u51fa", "list"]) && containsAny(["\u68c0\u67e5\u70b9", "checkpoint"])) || containsAny(["history", "\u5386\u53f2\u7248\u672c"])) return { id: "checkpoint_list", label: "List checkpoints" };
    if (containsAny(["\u5b57\u4f53", "font", "fonts"])) return { id: "fonts", label: "List fonts" };
    if (containsAny(["\u5408\u6210", "comps", "composition", "compositions"])) return { id: "comps", label: "List compositions" };
    if (containsAny(["\u7d20\u6750", "footage", "media"])) return { id: "footage", label: "List footage" };
    if (containsAny(["\u7f3a\u5931\u7d20\u6750", "missing footage", "missing media"])) return { id: "missing_footage", label: "List missing footage" };
    if (containsAny(["\u6587\u672c", "text layer", "text layers"])) return { id: "text_layers", label: "List text layers" };
    if (containsAny(["\u7279\u6548", "effects", "effect usage"])) return { id: "effects", label: "List effects" };
    if (containsAny(["\u6807\u8bb0", "marker", "markers"])) return { id: "markers", label: "List markers" };
    if (containsAny(["\u6e32\u67d3\u961f\u5217", "render queue"])) return { id: "render_queue", label: "List render queue" };
    if (containsAny(["\u6587\u4ef6\u5939", "folders", "project folders"])) return { id: "folders", label: "List project folders" };
    if (containsAny(["\u9009\u4e2d", "selected", "selection"])) return { id: "selection", label: "List selected layers" };
    if (containsAny(["\u8868\u8fbe\u5f0f", "expression", "expressions"])) return { id: "expressions", label: "List expressions" };
    if (containsAny(["\u56fe\u5c42", "layers", "layer list"]) || (containsAny(["\u5217\u51fa"]) && containsAny(["\u5c42"]))) return { id: "layers", label: "List layers" };
    if (containsAny(["\u641c\u7d22", "\u67e5\u627e", "search", "find"])) {
      var query = raw.replace(/^(please\s+|search\s+|find\s+)/i, "").replace(/^\s*(\u8bf7|\u5e2e\u6211|\u5e2e\u5fd9)?\s*(\u641c\u7d22|\u67e5\u627e)\s*/i, "").trim();
      if (query) return { id: "search", label: "Search project", query: query };
    }
    if (containsAny(["\u6982\u89c8", "overview", "\u9879\u76ee\u60c5\u51b5", "\u5de5\u7a0b\u60c5\u51b5", "project summary"])) return { id: "overview", label: "Project overview" };
    return null;
  }

  function enrichLocalAgentIntent(task, intent) {
    if (!intent) return null;
    var text = String(task || "").toLowerCase();
    var dictionary = {
      devtools: ["devtools", "dev tools", "\u5de5\u5177", "\u8bca\u65ad\u9762\u677f", "\u5f00\u53d1\u8005"],
      export_route_history: ["\u5bfc\u51fa\u8def\u7531\u5386\u53f2", "\u5bfc\u51fa\u8def\u7531\u8bb0\u5f55", "export route history", "export local routes"],
      route_history: ["\u8def\u7531\u5386\u53f2", "\u8def\u7531\u8bb0\u5f55", "route history", "local routes"],
      health: ["\u5065\u5eb7", "health", "runtime", "\u8fd0\u884c\u65f6"],
      init: ["\u521d\u59cb\u5316", "init", "bridge", "\u8fde\u63a5"],
      agent_verification: ["\u4e00\u952e\u9a8c\u6536", "\u5b8c\u6574\u9a8c\u6536", "\u81ea\u52a8\u9a8c\u6536", "agent verification", "agent self test", "run verification"],
      export_acceptance: ["\u5bfc\u51fa", "\u9a8c\u6536", "export", "acceptance", "\u9a8c\u6536\u5305"],
      acceptance: ["\u9a8c\u6536", "acceptance"],
      diagnostics: ["\u8bca\u65ad", "audit", "diagnostic", "run all"],
      preview: ["\u9884\u89c8", "preview", "\u622a\u56fe", "\u753b\u9762"],
      checkpoint_create: ["\u521b\u5efa", "create", "\u68c0\u67e5\u70b9", "checkpoint", "\u4fdd\u5b58\u7248\u672c"],
      checkpoint_list: ["\u5217\u51fa", "list", "\u68c0\u67e5\u70b9", "checkpoint", "history", "\u5386\u53f2\u7248\u672c"],
      fonts: ["\u5b57\u4f53", "font", "fonts"],
      comps: ["\u5408\u6210", "comps", "composition", "compositions"],
      footage: ["\u7d20\u6750", "footage", "media"],
      missing_footage: ["\u7f3a\u5931\u7d20\u6750", "missing footage", "missing media"],
      text_layers: ["\u6587\u672c", "text layer", "text layers"],
      effects: ["\u7279\u6548", "effects", "effect usage"],
      markers: ["\u6807\u8bb0", "marker", "markers"],
      render_queue: ["\u6e32\u67d3\u961f\u5217", "render queue"],
      folders: ["\u6587\u4ef6\u5939", "folders", "project folders"],
      selection: ["\u9009\u4e2d", "selected", "selection"],
      expressions: ["\u8868\u8fbe\u5f0f", "expression", "expressions"],
      layers: ["\u56fe\u5c42", "layers", "layer list", "\u5217\u51fa", "\u5c42"],
      search: ["\u641c\u7d22", "\u67e5\u627e", "search", "find"],
      overview: ["\u6982\u89c8", "overview", "\u9879\u76ee\u60c5\u51b5", "\u5de5\u7a0b\u60c5\u51b5", "project summary"]
    };
    var words = dictionary[intent.id] || [];
    var matched = [];
    for (var i = 0; i < words.length; i++) {
      if (text.indexOf(String(words[i]).toLowerCase()) >= 0) matched.push(words[i]);
    }
    intent.matchedTerms = matched;
    intent.confidence = matched.length >= 2 ? "high" : (matched.length === 1 ? "medium" : "low");
    return intent;
  }

  function detectGuardedAgentIntent(task) {
    var text = String(task || "").toLowerCase();
    function containsAny(words) {
      for (var i = 0; i < words.length; i++) {
        if (text.indexOf(String(words[i]).toLowerCase()) >= 0) return true;
      }
      return false;
    }
    if (containsAny(["revert", "\u56de\u9000", "\u6062\u590d\u5230", "\u64a4\u56de\u5230"])) return { id: "guard_revert", label: "Checkpoint revert requires explicit checkpoint id" };
    if (containsAny(["prune", "\u6e05\u7406\u68c0\u67e5\u70b9", "\u5220\u9664\u68c0\u67e5\u70b9"])) return { id: "guard_prune", label: "Checkpoint prune requires explicit checkpoint id" };
    if (containsAny(["run script", "extendscript", "\u6267\u884c\u811a\u672c", "\u8fd0\u884c\u811a\u672c"])) return { id: "guard_script", label: "Script execution requires explicit script input" };
    if (containsAny(["delete", "remove", "\u5220\u9664", "\u79fb\u9664"])) return { id: "guard_delete", label: "Destructive project changes require explicit tool flow" };
    return null;
  }

  function guardedIntentGuidance(guardId) {
    if (guardId === "guard_revert") return "Use DevTools > Revert ID with an explicit checkpoint id.";
    if (guardId === "guard_prune") return "Use DevTools > Prune with explicit checkpoint id(s).";
    if (guardId === "guard_script") return "Use DevTools > Run Script after entering the exact ExtendScript source.";
    if (guardId === "guard_delete") return "Use a future explicit edit tool with confirmation; broad delete/remove text is blocked.";
    return "Use an explicit guarded control with required inputs.";
  }

  function recordLocalAgentRoute(mode, intentId, task) {
    localAgentRouteHistory.push({
      mode: String(mode || ""),
      intent: String(intentId || ""),
      task: String(task || ""),
      createdAt: new Date().toISOString()
    });
    if (localAgentRouteHistory.length > 50) localAgentRouteHistory.shift();
    return localAgentRouteHistory.length;
  }

  function localAgentRouteHistoryText() {
    var rows = [];
    for (var i = 0; i < localAgentRouteHistory.length; i++) {
      var row = localAgentRouteHistory[i];
      rows.push([i + 1, row.mode || "-", row.intent || "-", row.createdAt || "-", String(row.task || "").slice(0, 80)]);
    }
    if (!rows.length) rows.push(["-", "-", "-", "-", "No local routes recorded in this panel runtime"]);
    return buildPanelTable("Local agent route history count=" + localAgentRouteHistory.length + " max=50", ["#", "mode", "intent", "createdAt", "task"], rows);
  }

  function exportLocalAgentRouteHistoryText() {
    return writeToolExport("local_route_history", "json", JSON.stringify({
      generatedAt: new Date().toISOString(),
      version: TAOATOM_VERSION,
      count: localAgentRouteHistory.length,
      maxRoutes: 50,
      routes: localAgentRouteHistory
    }, null, 2));
  }

  function shouldHandleChatAsLocalCommand(task, intent) {
    if (!intent || !intent.id) return false;
    var text = String(task || "").trim().toLowerCase();
    if (!text) return false;
    if (text.charAt(0) === "/") return true;
    if (intent.id === "agent_verification") {
      return [
        "一键验收",
        "完整验收",
        "自动验收",
        "agent verification",
        "agent self test",
        "run verification"
      ].indexOf(text) >= 0;
    }
    if (intent.id === "route_history") {
      return text === "路由历史" || text === "路由记录" || text === "route history" || text === "local routes";
    }
    if (intent.id === "export_route_history") {
      return text === "导出路由历史" || text === "导出路由记录" || text === "export route history" || text === "export local routes";
    }
    return false;
  }

  function runGuardedAgentIntent(task, guard) {
    var session = ensureCurrentSession(summarizeTitle(task));
    appendSessionMessage(session, "user", task, { command: "guarded_agent_intent", toolName: guard.id });
    updateSessionRuntimeState(session, {
      status: "guarded_intent_blocked",
      connectionStall: "none",
      retryCount: 0,
      lastError: "",
      lastRunStartedAt: Date.now(),
      lastRunFinishedAt: Date.now(),
      lastModel: "guard",
      lastModelId: guard.id
    });
    var routeNumber = recordLocalAgentRoute("guarded_intent", guard.id, task);
    var result = {
      summaryText: "Guarded intent blocked: " + guard.label,
      blocks: [{
        type: "kv",
        title: "Agent guard",
        entries: [
          { label: "Mode", value: "guarded_intent" },
          { label: "Intent", value: guard.id },
          { label: "Reason", value: guard.label },
          { label: "Required path", value: guardedIntentGuidance(guard.id) },
          { label: "Fallback", value: "blocked" },
          { label: "Route #", value: String(routeNumber) },
          { label: "Task", value: task }
        ]
      }]
    };
    appendSessionMessage(session, "assistant", formatOutputValue(result), { command: "guarded_agent_intent", toolName: guard.id });
    saveAppState();
    renderSessionList();
    setStatus("Guarded: " + guard.label, "warn");
    return Promise.resolve(result);
  }

  function runLocalAgentIntent(task, intent) {
    var session = ensureCurrentSession(summarizeTitle(task));
    appendSessionMessage(session, "user", task, { command: "local_agent_intent", toolName: intent.id });
    updateSessionRuntimeState(session, {
      status: "local_tool_running",
      connectionStall: "none",
      retryCount: 0,
      lastError: "",
      lastRunStartedAt: Date.now(),
      lastModel: "local",
      lastModelId: intent.id
    });
    renderSessionList();
    setStatus("Local agent: " + intent.label, "warn");
    runtimeLogger.log("info", "Local agent intent matched", { task: task, intent: intent });
    var routeNumber = recordLocalAgentRoute("local_intent", intent.id, task);
    function buildLocalIntentOutput(result, text) {
      return {
        summaryText: "Local agent executed: " + intent.label,
        blocks: [
          {
            type: "kv",
            title: "Agent route",
            entries: [
              { label: "Mode", value: "local_intent" },
              { label: "Intent", value: intent.id },
              { label: "Label", value: intent.label },
              { label: "Confidence", value: String(intent.confidence || "-") },
              { label: "Matched", value: (intent.matchedTerms && intent.matchedTerms.length) ? intent.matchedTerms.join(", ") : "-" },
              { label: "Fallback", value: "not used" },
              { label: "Route #", value: String(routeNumber) },
              { label: "Task", value: task }
            ]
          },
          {
            type: "code",
            title: "Tool output",
            text: text || stringifyDiagnosticOutput(result)
          }
        ],
        rawResult: result
      };
    }
    function finish(result) {
      var text = formatOutputValue(result);
      appendSessionMessage(session, "assistant", "Local agent executed: " + intent.label + (text ? "\n\n" + text : ""), {
        command: "local_agent_intent",
        toolName: intent.id
      });
      updateSessionRuntimeState(session, {
        status: "local_tool_completed",
        connectionStall: "none",
        retryCount: 0,
        lastError: "",
        lastRunFinishedAt: Date.now(),
        lastModel: "local",
        lastModelId: intent.id
      });
      saveAppState();
      renderSessionList();
      return buildLocalIntentOutput(result, text);
    }
    function fail(err) {
      updateSessionRuntimeState(session, {
        status: "local_tool_failed",
        lastError: String(err && err.message ? err.message : err || ""),
        lastRunFinishedAt: Date.now(),
        lastModel: "local",
        lastModelId: intent.id
      });
      saveAppState();
      throw err;
    }
    return Promise.resolve()
      .then(function () {
        if (intent.id === "devtools") {
          var tab = document.querySelector('[data-workflow-view-target="tools"]');
          if (tab) tab.click();
          return "DevTools opened.";
        }
        if (intent.id === "route_history") return localAgentRouteHistoryText();
        if (intent.id === "export_route_history") return exportLocalAgentRouteHistoryText();
        if (intent.id === "health") {
          return runCurrentModelHealthCheck({ skipSave: false }).then(function () {
            return "Runtime health check completed.";
          });
        }
        if (intent.id === "agent_verification") return runAgentVerificationSuite();
        if (intent.id === "init") return bridge.initialize();
        if (intent.id === "overview") return bridge.projectOverview();
        if (intent.id === "layers") return bridge.listLayers({ offset: 0, limit: 120 });
        if (intent.id === "fonts") return bridge.getFonts({ limit: 1000 }).then(function (result) { return enrichFontsWithCepFallback(result, { limit: 1000 }); });
        if (intent.id === "comps") return bridge.listCompositions({ limit: 1000 });
        if (intent.id === "footage") return bridge.listFootageItems({ limit: 1000 });
        if (intent.id === "missing_footage") return bridge.listMissingFootage({ limit: 1000 });
        if (intent.id === "text_layers") return bridge.listTextLayers({ limit: 1000 });
        if (intent.id === "effects") return bridge.listEffectUsage({ limit: 1000 });
        if (intent.id === "markers") return bridge.listMarkers({ limit: 1000 });
        if (intent.id === "render_queue") return bridge.listRenderQueue({});
        if (intent.id === "folders") return bridge.listProjectFolders({});
        if (intent.id === "selection") return bridge.listSelectedLayers({});
        if (intent.id === "expressions") return bridge.activeCompExpressions({});
        if (intent.id === "search") return bridge.searchProject({ query: intent.query });
        if (intent.id === "preview") {
          return bridge.previewFrames({ count: 1, useCurrentTime: true }).then(function (result) {
            renderPreviewFrames(result);
            return result;
          });
        }
        if (intent.id === "checkpoint_create") return bridge.createCheckpoint({ label: "Agent checkpoint", notes: task });
        if (intent.id === "checkpoint_list") {
          return bridge.listCheckpoints({ limit: 20, offset: 0 }).then(function (result) {
            renderCheckpointManifest(result);
            return result;
          });
        }
        if (intent.id === "diagnostics") return runAllDiagnostics();
        if (intent.id === "acceptance") return acceptanceFinalText();
        if (intent.id === "export_acceptance") return exportAcceptancePackText();
        throw new Error("Unsupported local agent intent: " + intent.id);
      })
      .then(finish, fail);
  }

  function runAgentWorkflow() {
    var taskInputEl = $("taskInput");
    var task = taskInputEl ? String(taskInputEl.value || "").trim() : "";
    var model = $("modelSelect").value;
    var providerSettings = getRuntimeProviderSettings(model);
    var modelId = providerSettings.modelId || (model === "claude" ? "claude-sonnet-4-6" : (model === "opencode" ? "" : "gpt-5.4"));
    var finalFrames = null;
    var toolServerConfig = null;
    var promptText = "";
    var workingDir = "";
    var modelInstructionsFile = "";
    var resumeSessionId = "";
    var sessionRecord = null;
    var sessionHistoryBlock = "";
    var appendedUserMessage = null;
    var agentAttachments = [];
    var imageAttachmentPaths = [];
    var replayInfo = null;
    var retryAttemptCount = 0;
    var lightweightMode = false;
    var activeIntent = cloneJSON(composerIntent);
    var skipAppendUserMessage = false;

    if (!task) {
      setStatus("请输入任务。");
      return Promise.resolve();
    }
    var localIntent = enrichLocalAgentIntent(task, detectLocalAgentIntent(task));
    if (shouldHandleChatAsLocalCommand(task, localIntent)) {
      clearPreviewGallery();
      runner.resetLog();
      setOutput("");
      return runLocalAgentIntent(task, localIntent);
    }
    runtimeLogger.log("info", "runAgentWorkflow started", {
      task: task,
      model: model,
      modelId: modelId,
      logPath: runtimeLogger.getLogPath()
    });

    clearPreviewGallery();
    runner.resetLog();
    setOutput("");
    lightweightMode = shouldUseLightweightAgentMode(task, []);
    sessionRecord = ensureCurrentSession(summarizeTitle(task));
    if (activeIntent.mode === "replace" && activeIntent.messageId) {
      replaceMessage(activeIntent.messageId, task);
      pendingReplaceRun = true;
      lastAgentSessionState = {
        agentId: "",
        modelId: "",
        threadId: "",
        workingDir: ""
      };
      sessionRecord = getCurrentSession() || sessionRecord;
      appendPanelNotice("已切换到改写重跑模式", {
        summaryText: "已切换到改写重跑模式",
        blocks: [{
          type: "kv",
          title: "当前动作",
          entries: [
            { label: "模式", value: "改写上一轮" },
            { label: "说明", value: "发送后会替换选中的用户消息并从那里重跑。" }
          ]
        }]
      }, { source: "composer" });
      appendOutput("将从选中的用户消息替换重跑。");
    } else if (activeIntent.mode === "branch" && activeIntent.messageId) {
      sessionRecord = branchFromMessage(activeIntent.messageId, task);
      appState.currentSessionId = sessionRecord.id;
      skipAppendUserMessage = true;
      appendPanelNotice("已切换到分支重跑模式", {
        summaryText: "已切换到分支重跑模式",
        blocks: [{
          type: "kv",
          title: "当前动作",
          entries: [
            { label: "模式", value: "从这里分支" },
            { label: "说明", value: "会保留原会话结果，并从选中的消息另开分支。" }
          ]
        }]
      }, { source: "composer" });
      appendOutput("将从选中的消息分支重跑。");
    }
    resetComposerIntent({ keepText: false });
    updateSessionRuntimeState(sessionRecord, {
      status: "preparing",
      connectionStall: "none",
      retryCount: 0,
      lastError: "",
      lastRunStartedAt: Date.now(),
      lastModel: model,
      lastModelId: modelId
    });
    if (sessionRecord.pendingRewind && sessionRecord.pendingRewind.checkpointId) {
      sessionRecord = materializePendingRewindBranch(sessionRecord);
      appState.currentSessionId = sessionRecord.id;
      renderSessionList();
      appendPanelNotice("已生成回退分支", {
        summaryText: "已生成回退分支",
        blocks: [{
          type: "kv",
          title: "回退信息",
          entries: [
            { label: "分支", value: String(sessionRecord.branchLabel || "") },
            { label: "会话", value: String(sessionRecord.id || "") }
          ]
        }]
      }, { source: "checkpoint" });
      appendOutput("已生成回退分支：\n" + String(sessionRecord.branchLabel || sessionRecord.pendingRewind && sessionRecord.pendingRewind.checkpointId || ""));
    }
    if (!pendingReplaceRun && !skipAppendUserMessage) {
      appendedUserMessage = appendSessionMessage(sessionRecord, "user", task, {
        agentId: model,
        modelId: modelId,
        command: "send"
      });
    } else {
      pendingReplaceRun = false;
    }
    renderSessionList();

    return Promise.resolve()
      .then(function () {
        validateEnvironmentForModel(model);
        if (lightweightMode) return getDefaultAgentCwd();
        return bridge.requireInit().then(function () {
          return getPreferredAgentWorkingDir();
        });
      })
      .then(function (dir) {
        workingDir = dir || getDefaultAgentCwd();
        appendOutput("工作目录：\n" + workingDir);
        agentAttachments = collectAgentAttachments();
        imageAttachmentPaths = agentAttachments
          .filter(function (item) { return String(item.kind || "") === "image"; })
          .map(function (item) { return item.path; });
        lightweightMode = shouldUseLightweightAgentMode(task, agentAttachments);
        runtimeLogger.log("info", "Collected agent attachments", {
          total: agentAttachments.length,
          images: imageAttachmentPaths.length,
          lightweightMode: lightweightMode,
          attachments: agentAttachments
        });
        if ((sessionRecord.messages || []).length > 1) {
          replayInfo = buildTrimmedConversationReplay((sessionRecord.messages || []).slice(0, -1), getReplayOptionsForTask(task, lightweightMode, activeIntent));
          sessionHistoryBlock = replayInfo.text;
          updateSessionRuntimeState(sessionRecord, {
            lastReplayMessageCount: replayInfo.selectedCount,
            lastReplayOmittedCount: replayInfo.omittedCount,
            lastReplayEstimatedTokens: replayInfo.estimatedTokens
          });
        }
        if (sessionRecord) {
          sessionRecord.contextTokens = Math.max(Number(sessionRecord.contextTokens || 0) || 0, estimateTextTokens(task) + estimateMessageTokens((sessionRecord.messages || []).slice(-6)));
          saveAppState();
        }
        if (agentAttachments.length) {
          appendOutput({
        summaryText: "已收集代理附件",
            blocks: [buildAttachmentOutputBlock(agentAttachments)].filter(Boolean)
          });
        }
        return null;
      })
      .then(function () {
        if (lightweightMode) {
          runner.setPhase("sending lightweight chat request", "warn");
          return 0;
        }
        runner.setPhase("starting MCP tool server", "warn");
        return mcpServer.start();
      })
      .then(function (port) {
        if (lightweightMode) {
          toolServerConfig = null;
          startAgentTranscript(sessionRecord, {
            agentId: model,
            modelId: modelId,
            promptPreview: task,
            mcpUrl: ""
          });
          appendPanelNotice("当前任务使用轻量聊天模式", {
            summaryText: "当前任务使用轻量聊天模式",
            blocks: [{
              type: "kv",
              title: "运行模式",
              entries: [
                { label: "模式", value: "轻量聊天" },
                { label: "说明", value: "未注入 AE 工具链，只保留会话上下文和模型回复。" }
              ]
            }]
          }, { source: "runtime" });
          return readEffectivePromptTemplate(model);
        }
        toolServerConfig = {
          "atom-ae": {
            type: "http",
            url: "http://127.0.3.1:" + String(port) + "/mcp"
          }
        };
        startAgentTranscript(sessionRecord, {
          agentId: model,
          modelId: modelId,
          promptPreview: task,
          mcpUrl: toolServerConfig["atom-ae"].url
        });
        appendPanelNotice("AE 工具链已接入", {
          summaryText: "AE 工具链已接入",
          blocks: [{
            type: "kv",
            title: "运行模式",
            entries: [
              { label: "模式", value: "完整 AE 流程" },
              { label: "工具服务", value: String(toolServerConfig["atom-ae"].url || "") }
            ]
          }]
        }, { source: "runtime" });
        appendOutput("工具服务：\n" + JSON.stringify(toolServerConfig, null, 2));
        return readEffectivePromptTemplate(model);
      })
      .then(function (systemPrompt) {
        if (model === "codex") {
          modelInstructionsFile = ensureCodexModelInstructionsFile(systemPrompt);
          promptText = sessionHistoryBlock ? [sessionHistoryBlock, buildUserRequestPrompt(task, agentAttachments, { intent: activeIntent, session: sessionRecord })].join("\n\n") : buildUserRequestPrompt(task, agentAttachments, { intent: activeIntent, session: sessionRecord });
        } else if (model === "opencode") {
          promptText = [
            systemPrompt,
            sessionHistoryBlock,
            buildUserRequestPrompt(task, agentAttachments, { intent: activeIntent, session: sessionRecord })
          ].filter(Boolean).join("\n\n");
        } else {
          promptText = sessionHistoryBlock ? [sessionHistoryBlock, buildUserRequestPrompt(task, agentAttachments, { intent: activeIntent, session: sessionRecord })].join("\n\n") : buildUserRequestPrompt(task, agentAttachments, { intent: activeIntent, session: sessionRecord });
        }
        if (model === "codex" && shouldResumeAgentSession(sessionRecord, model, modelId, workingDir)) {
          resumeSessionId = sessionRecord.runtimeThreadId || sessionRecord.runtimeSessionId;
        }
        runtimeLogger.log("info", "Prepared lightweight agent prompt", {
          promptPreview: promptText.slice(0, 1500),
          toolServerConfig: toolServerConfig,
          workingDir: workingDir,
          modelInstructionsFile: modelInstructionsFile,
          resumeSessionId: resumeSessionId,
          replayInfo: replayInfo
        });
        var promptEnvelope = exportAgentPromptEnvelope(sessionRecord, {
          agentId: model,
          modelId: modelId,
          lightweight: lightweightMode,
          mcpUrl: toolServerConfig && toolServerConfig["atom-ae"] ? toolServerConfig["atom-ae"].url : "",
          workingDir: workingDir,
          modelInstructionsFile: modelInstructionsFile,
          replayInfo: replayInfo,
          attachments: agentAttachments,
          task: task,
          systemPrompt: systemPrompt,
          promptText: promptText
        });
        if (promptEnvelope && promptEnvelope.path) {
          appendPanelNotice("Agent prompt envelope exported", {
            summaryText: "Agent prompt envelope exported",
            blocks: [{
              type: "kv",
              title: "Prompt envelope",
              entries: [
                { label: "Markdown", value: String(promptEnvelope.path || "") },
                { label: "JSON", value: String(promptEnvelope.jsonPath || "") },
                { label: "Prompt chars", value: String(promptEnvelope.promptTextChars || 0) }
              ]
            }]
          }, { source: "runtime" });
        }
        if (replayInfo && replayInfo.selectedCount) {
          appendOutput({
            summaryText: "上下文重放已准备",
            blocks: [{
              type: "kv",
              title: "重放上下文",
              entries: [
                { label: "纳入消息", value: String(replayInfo.selectedCount) },
                { label: "省略消息", value: String(replayInfo.omittedCount) },
                { label: "估算 Tokens", value: String(replayInfo.estimatedTokens) }
              ]
            }]
          });
        }
        if (modelInstructionsFile) appendOutput("Codex 指令文件：\n" + modelInstructionsFile);
        if (model === "opencode" && toolServerConfig) appendOutput("OpenCode MCP 配置：\n已通过 OPENCODE_CONFIG_CONTENT 注入");
        if (resumeSessionId) appendOutput("恢复会话：\n" + resumeSessionId);
        updateSessionRuntimeState(sessionRecord, {
          status: resumeSessionId ? "resuming" : "running",
          lastResumeSessionId: String(resumeSessionId || "")
        });
        runner.setPhase("sending prompt to " + model, "warn");
        return runAgentWithRetry({
          agentId: model,
          modelId: modelId,
          cwd: workingDir,
          prompt: promptText,
          sessionName: "generate",
          expectJsonObject: false,
          toolServerConfig: toolServerConfig,
          systemPrompt: model === "claude" ? systemPrompt : "",
          modelInstructionsFile: modelInstructionsFile,
          reasoningEffort: model === "codex" ? String(appState.settings.preferredReasoning || "high") : "",
          resumeSessionId: resumeSessionId,
          attachments: agentAttachments,
          images: imageAttachmentPaths,
          onRetry: function (info) {
            retryAttemptCount = Math.max(retryAttemptCount, Number(info && info.attempt || 0) || 0);
            updateSessionRuntimeState(sessionRecord, {
              retryCount: retryAttemptCount,
              connectionStall: String(info && info.reason || "retrying"),
              status: "retrying",
              lastError: String(info && info.message || "")
            });
            saveAppState();
            renderSessionList();
          }
        });
      })
      .then(function (result) {
        var finalText = String(result.rawText || "").trim();
        var generatedScript = runner.extractCodeBlock(finalText);
        runtimeLogger.log("info", "Agent workflow completed", {
          threadId: result.threadId || "",
          usage: result.usage || null,
          rawTextPreview: finalText.slice(0, 1500)
        });
        if (sessionRecord && Array.isArray(result.runtimeEvents)) {
          for (var rei = 0; rei < result.runtimeEvents.length; rei++) {
            appendAgentTranscriptEvent(sessionRecord, String(result.runtimeEvents[rei].type || "runtime_event"), result.runtimeEvents[rei].detail || {});
          }
        }
        if (result.threadId) {
          lastAgentSessionState = {
            agentId: model,
            modelId: modelId,
            threadId: result.threadId,
            workingDir: workingDir
          };
          if (sessionRecord) {
            sessionRecord.runtimeThreadId = result.threadId;
            sessionRecord.runtimeSessionId = result.threadId;
            sessionRecord.agentId = model;
            sessionRecord.modelId = modelId;
          }
        }
        if (sessionRecord) captureSessionUsage(sessionRecord, result.usage || null);
        finishAgentTranscript(sessionRecord, "completed", {
          threadId: String(result.threadId || ""),
          usage: result.usage || null,
          rawTextLength: finalText.length
        });
        var transcriptPath = exportAgentTranscript(sessionRecord, result);
        appendPanelNotice("Agent transcript ready", buildAgentTranscriptSummary(sessionRecord), { source: "runtime" });
        if (transcriptPath) appendOutput("Agent transcript：\n" + transcriptPath);
        updateSessionRuntimeState(sessionRecord, {
          status: "completed",
          connectionStall: "none",
          retryCount: retryAttemptCount,
          lastError: "",
          lastRunFinishedAt: Date.now()
        });
        appendOutput("模型回复：\n" + (finalText || "（空）"));
        if (sessionRecord && finalText) {
          var assistantMessage = appendSessionMessage(sessionRecord, "assistant", finalText, {
            agentId: model,
            modelId: modelId,
            threadId: result.threadId || "",
            command: "send"
          });
          if (sessionRecord.checkpointState && sessionRecord.checkpointState.followLatest && assistantMessage) {
            sessionRecord.checkpointState.anchorMessageId = assistantMessage.id;
            saveAppState();
          }
          renderSessionList();
        }
        if (generatedScript && generatedScript !== finalText) {
          if ($("scriptInput")) $("scriptInput").value = generatedScript;
          appendOutput("已提取脚本块：\n" + generatedScript);
        }
        if (lightweightMode) {
          return {
            agent: result,
            frames: null
          };
        }
        runner.setPhase("refreshing final preview", "warn");
        return bridge.previewFrames({ count: 3 }).then(function (frames) {
          finalFrames = frames;
          return {
            agent: result,
            frames: frames
          };
        }, function () {
          return {
            agent: result,
            frames: null
          };
        });
      })
      .then(function (payload) {
        if (payload.frames && payload.frames.ok) {
          renderPreviewFrames(payload.frames);
          appendOutput("最终预览：\n" + formatOutputValue(payload.frames));
        }
        setStatus("执行完成", "ok");
        var evidence = analyzeAgentRunEvidence(sessionRecord, task, lightweightMode, payload.frames || null);
        if (sessionRecord && sessionRecord.agentTranscript) {
          sessionRecord.agentTranscript.evidence = cloneJSON(evidence);
          if (evidence.status !== "verified") {
            finishAgentTranscript(sessionRecord, "needs_verification", { evidence: evidence });
          } else {
            appendAgentTranscriptEvent(sessionRecord, "run_evidence_verified", evidence);
          }
          try { exportAgentTranscript(sessionRecord, payload.agent || {}); } catch (_) {}
        }
        appendPanelNotice(evidence.status === "verified" ? "Agent evidence verified" : "Agent evidence needs verification", buildAgentEvidenceOutput(evidence), { source: "runtime" });
        if (sessionRecord) {
          updateSessionRuntimeState(sessionRecord, {
            status: evidence.status === "verified" ? "completed" : "needs_verification",
            lastRunFinishedAt: Date.now()
          });
        }
        setStatus(evidence.status === "verified" ? "Agent evidence verified" : "Agent evidence needs verification", evidence.status === "verified" ? "ok" : "warn");
        return {
          __preserveOutput: true,
          ok: evidence.status === "verified",
          rawText: payload.agent.rawText || "",
          threadId: payload.agent.threadId || "",
          usage: payload.agent.usage || null,
          previewFrames: finalFrames,
          evidence: evidence
        };
      })
      .catch(function (err) {
        runtimeLogger.log("error", "runAgentWorkflow failed", {
          error: err && err.stack ? err.stack : String(err)
        });
        updateSessionRuntimeState(sessionRecord, {
          status: "failed",
          connectionStall: /^STALL_TIMEOUT:/i.test(String(err && err.message || err || "")) ? "stall_timeout" : (isTransientCodexReconnectMessage(String(err && err.message || err || "")) ? "transient_disconnect" : "error"),
          retryCount: retryAttemptCount,
          lastError: String(err && err.message ? err.message : String(err)),
          lastRunFinishedAt: Date.now()
        });
        setStatus("执行失败", "warn");
        finishAgentTranscript(sessionRecord, "failed", {
          error: String(err && err.message ? err.message : String(err))
        });
        try {
          var failedTranscriptPath = exportAgentTranscript(sessionRecord, {
            threadId: "",
            usage: null,
            rawText: String(err && err.stack ? err.stack : err || "")
          });
          if (failedTranscriptPath) appendOutput("Agent transcript：\n" + failedTranscriptPath);
        } catch (_) {}
        appendOutput("执行错误：\n" + (err && err.stack ? err.stack : String(err)));
        throw err;
      })
      .then(function (result) {
        return mcpServer.stop().then(function () {
          return result;
        }, function () {
          return result;
        });
      }, function (err) {
        return mcpServer.stop().then(function () {
          throw err;
        }, function () {
          throw err;
        });
      });
  }

  function buttonAction(fn) {
    return function () {
      runtimeLogger.log("info", "Button action started");
      Promise.resolve()
        .then(fn)
        .then(function (result) {
          runtimeLogger.log("info", "Button action resolved", { result: result });
          if (result !== undefined && !(result && result.__preserveOutput)) setOutput(result);
          var statusBox = $("statusBox");
          if (!statusBox || String(statusBox.textContent || "").indexOf("Agent:") !== 0) {
            setStatus("完成", "ok");
          }
        })
        .catch(function (err) {
          runtimeLogger.log("error", "Button action failed", {
            error: err && err.stack ? err.stack : String(err)
          });
          setStatus("失败", "warn");
          setOutput(err && err.stack ? err.stack : String(err));
        });
    };
  }

  function bindButtonAction(id, handler) {
    var el = $(id);
    if (!el) return;
    el.__taoatomBound = true;
    el.addEventListener("click", buttonAction(handler));
  }

  function bindButtonMirror(id, targetId) {
    var el = $(id);
    if (!el) return;
    el.__taoatomBound = true;
    el.addEventListener("click", function () {
      var target = $(targetId);
      if (!target) throw new Error("Missing mirrored action: " + targetId);
      target.click();
    });
  }

  function bindChangeHandler(id, handler) {
    var el = $(id);
    if (!el) return;
    el.addEventListener("change", handler);
  }

  bindChangeHandler("toolFilterInput", applyToolFilter);
  if ($("toolFilterInput")) $("toolFilterInput").addEventListener("keyup", applyToolFilter);
  bindButtonAction("toolFilterAgentBtn", function () {
    if ($("toolFilterInput")) $("toolFilterInput").value = "";
    setToolFilterMode("agent");
    return { __preserveOutput: true };
  });
  bindButtonAction("toolFilterAllBtn", function () {
    if ($("toolFilterInput")) $("toolFilterInput").value = "";
    setToolFilterMode("all");
    return { __preserveOutput: true };
  });
  bindButtonAction("toolFilterAeBtn", function () {
    setToolFilterMode("ae");
    return { __preserveOutput: true };
  });
  bindButtonAction("toolFilterExportBtn", function () {
    setToolFilterMode("export");
    return { __preserveOutput: true };
  });
  bindButtonAction("toolFilterActiveBtn", function () {
    setToolFilterMode("active");
    return { __preserveOutput: true };
  });
  bindButtonAction("toolFilterSelectedBtn", function () {
    setToolFilterMode("selected");
    return { __preserveOutput: true };
  });
  bindButtonAction("toolFilterNamingBtn", function () {
    setToolFilterMode("naming");
    return { __preserveOutput: true };
  });
  bindButtonAction("toolFilterCheckpointBtn", function () {
    setToolFilterMode("checkpoint");
    return { __preserveOutput: true };
  });

  bindButtonAction("buildPromptBtn", function () {
    return readEffectivePromptTemplate(getPreferredModel()).then(function (systemPrompt) {
      var pack = buildPromptPackage(systemPrompt, $("taskInput").value, collectAgentAttachments());
      appendPanelNotice("提示词包已生成", {
        summaryText: "提示词包已生成",
        blocks: [{ type: "code", title: "提示词包", text: pack }]
      }, { source: "prompt" });
      setOutput(pack);
      return { __preserveOutput: true };
      return "提示词包已生成";
    });
  });

  bindButtonAction("copyPromptBtn", function () {
    return readEffectivePromptTemplate(getPreferredModel()).then(function (systemPrompt) {
      var pack = buildPromptPackage(systemPrompt, $("taskInput").value, collectAgentAttachments());
      return copyText(pack).then(function () {
        appendPanelNotice("提示词包已复制", {
          summaryText: "提示词包已复制",
          blocks: [{ type: "code", title: "已复制内容", text: pack }]
        }, { source: "prompt" });
        return { __preserveOutput: true };
        return "提示词包已复制";
      });
    });
  });

  bindButtonAction("addAttachmentsBtn", function () {
    var result = addCurrentSessionAttachments($("attachmentPathsInput") ? $("attachmentPathsInput").value : "");
    return {
      summaryText: "会话附件已更新",
      blocks: [
        result.added.length ? buildAttachmentOutputBlock(result.added.map(function (row) {
          return normalizeModelAttachment(row.path, row.source, row.label, { addedAt: row.addedAt });
        }).filter(Boolean)) : null,
        result.skipped.length ? {
          type: "list",
          title: "已跳过",
          items: result.skipped.map(function (row) { return { title: row }; })
        } : null
      ].filter(Boolean)
    };
  });

  bindButtonAction("clearAttachmentsBtn", function () {
    clearCurrentSessionAttachments();
    return "会话附件已清空";
  });

  bindButtonAction("initBtn", function () {
    setStatus("处理中...", "warn");
    return bridge.initialize();
  });

  bindButtonAction("detectBtn", function () {
    setStatus("??????...", "warn");
    return runCurrentModelHealthCheck({ skipSave: false, force: true }).then(function () {
      return { __preserveOutput: true };
    });
  });

  bindButtonAction("healthCheckBtn", function () {
    setStatus("??????...", "warn");
    return runCurrentModelHealthCheck({ skipSave: false, force: true }).then(function () {
      return { __preserveOutput: true };
    });
  });

  bindButtonAction("openDashboardBtn", function () {
    if (openDashboardWindow()) return "已打开 DevTools 页面";
    throw new Error("无法打开 DevTools 页面。");
  });

  bindButtonAction("overviewBtn", function () {
    setStatus("处理中...", "warn");
    return bridge.projectOverview();
  });

  bindButtonAction("layersBtn", function () {
    setStatus("处理中...", "warn");
    return bridge.listLayers({ offset: 0, limit: 120 });
  });


  bindButtonAction("fontsBtn", function () {
    setStatus("Listing fonts...", "warn");
    var options = { limit: 1000 };
    return bridge.getFonts(options).then(function (result) {
      var enriched = enrichFontsWithCepFallback(result, options);
      return {
        summaryText: "Fonts listed",
        blocks: [{
          type: "code",
          title: "AE fonts",
          text: JSON.stringify(enriched, null, 2)
        }]
      };
    });
  });

  function runReadonlyAeReport(title, promise) {
    setStatus("Reading AE project...", "warn");
    return promise.then(function (result) {
      return {
        summaryText: title,
        blocks: [{
          type: "code",
          title: title,
          text: typeof result === "string" ? result : JSON.stringify(result, null, 2)
        }]
      };
    });
  }

  bindButtonAction("compsBtn", function () {
    return runReadonlyAeReport("Compositions listed", bridge.listCompositions({ limit: 1000 }));
  });

  bindButtonAction("footageBtn", function () {
    return runReadonlyAeReport("Footage listed", bridge.listFootageItems({ limit: 1000 }));
  });

  bindButtonAction("missingFootageBtn", function () {
    return runReadonlyAeReport("Missing footage listed", bridge.listMissingFootage({ limit: 1000 }));
  });

  bindButtonAction("textLayersBtn", function () {
    return runReadonlyAeReport("Text layers listed", bridge.listTextLayers({ limit: 1000 }));
  });

  bindButtonAction("effectsBtn", function () {
    return runReadonlyAeReport("Effect usage listed", bridge.listEffectUsage({ limit: 1000 }));
  });

  bindButtonAction("markersBtn", function () {
    return runReadonlyAeReport("Markers listed", bridge.listMarkers({ limit: 1000 }));
  });

  bindButtonAction("renderQueueBtn", function () {
    return runReadonlyAeReport("Render queue listed", bridge.listRenderQueue({}));
  });

  bindButtonAction("foldersBtn", function () {
    return runReadonlyAeReport("Project folders listed", bridge.listProjectFolders({}));
  });

  bindButtonAction("selectionBtn", function () {
    return runReadonlyAeReport("Selected layers listed", bridge.listSelectedLayers({}));
  });

  bindButtonAction("projectStatsBtn", function () {
    return runReadonlyAeReport("Project stats listed", bridge.projectStats({}));
  });

  bindButtonAction("layerTypeSummaryBtn", function () {
    return runReadonlyAeReport("Layer type summary listed", bridge.layerTypeSummary({}));
  });

  bindButtonAction("precompUsageBtn", function () {
    return runReadonlyAeReport("Precomp usage listed", bridge.listPrecompUsage({ limit: 1000 }));
  });

  bindButtonAction("expressionErrorsBtn", function () {
    return runReadonlyAeReport("Expression errors listed", bridge.listExpressionErrors({ limit: 1000 }));
  });

  bindButtonAction("disabledLayersBtn", function () {
    return runReadonlyAeReport("Disabled layers listed", bridge.listDisabledLayers({}));
  });

  bindButtonAction("lockedShyLayersBtn", function () {
    return runReadonlyAeReport("Locked/Shy layers listed", bridge.listLockedShyLayers({}));
  });

  bindButtonAction("threeDSceneBtn", function () {
    return runReadonlyAeReport("3D scene layers listed", bridge.list3DLayersCamerasLights({}));
  });

  bindButtonAction("parentMatteBtn", function () {
    return runReadonlyAeReport("Parenting/Track mattes listed", bridge.listParentingTrackMattes({}));
  });

  bindButtonAction("audioLayersBtn", function () {
    return runReadonlyAeReport("Audio layers listed", bridge.listAudioLayers({}));
  });

  bindButtonAction("masksBtn", function () {
    return runReadonlyAeReport("Masked layers listed", bridge.listMasks({}));
  });

  bindButtonAction("nullLayersBtn", function () {
    return runReadonlyAeReport("Null layers listed", bridge.listNullLayers({}));
  });

  bindButtonAction("adjustmentLayersBtn", function () {
    return runReadonlyAeReport("Adjustment layers listed", bridge.listAdjustmentLayers({}));
  });

  bindButtonAction("guideLayersBtn", function () {
    return runReadonlyAeReport("Guide layers listed", bridge.listGuideLayers({}));
  });

  bindButtonAction("timeStretchBtn", function () {
    return runReadonlyAeReport("Time-stretched layers listed", bridge.listTimeStretchedLayers({}));
  });

  bindButtonAction("blendModesBtn", function () {
    return runReadonlyAeReport("Blend modes listed", bridge.listBlendModes({}));
  });

  bindButtonAction("labelColorsBtn", function () {
    return runReadonlyAeReport("Label colors listed", bridge.listLabelColors({}));
  });

  bindButtonAction("motionBlurBtn", function () {
    return runReadonlyAeReport("Motion blur layers listed", bridge.listMotionBlurLayers({}));
  });

  bindButtonAction("collapseTransformsBtn", function () {
    return runReadonlyAeReport("Collapse transformations listed", bridge.listCollapseTransforms({}));
  });

  bindButtonAction("layerCommentsBtn", function () {
    return runReadonlyAeReport("Layer comments listed", bridge.listLayerComments({}));
  });

  bindButtonAction("projectPathsBtn", function () {
    return runReadonlyAeReport("Project paths listed", bridge.listProjectPaths({ limit: 1000 }));
  });

  bindButtonAction("footageUsageBtn", function () {
    return runReadonlyAeReport("Footage usage listed", bridge.listFootageUsage({ limit: 1000 }));
  });

  bindButtonAction("unusedFootageBtn", function () {
    return runReadonlyAeReport("Unused footage listed", bridge.listUnusedFootage({}));
  });

  bindButtonAction("duplicateFootageBtn", function () {
    return runReadonlyAeReport("Duplicate footage paths listed", bridge.listDuplicateFootagePaths({}));
  });

  bindButtonAction("proxyFootageBtn", function () {
    return runReadonlyAeReport("Proxy footage listed", bridge.listProxyFootage({}));
  });

  bindButtonAction("imageSequencesBtn", function () {
    return runReadonlyAeReport("Image sequence candidates listed", bridge.listImageSequences({}));
  });

  bindButtonAction("footageAlphaBtn", function () {
    return runReadonlyAeReport("Footage alpha modes listed", bridge.listFootageAlpha({}));
  });

  bindButtonAction("compDependenciesBtn", function () {
    return runReadonlyAeReport("Comp dependencies listed", bridge.listCompDependencies({}));
  });

  bindButtonAction("compConsumersBtn", function () {
    return runReadonlyAeReport("Comp consumers listed", bridge.listCompConsumers({}));
  });

  bindButtonAction("layerSourcesBtn", function () {
    return runReadonlyAeReport("Layer sources listed", bridge.listLayerSources({ limit: 1000 }));
  });

  bindButtonAction("solidsBtn", function () {
    return runReadonlyAeReport("Solids listed", bridge.listSolids({}));
  });

  bindButtonAction("compSettingsBtn", function () {
    return runReadonlyAeReport("Comp settings listed", bridge.listCompSettings({ limit: 1000 }));
  });

  bindButtonAction("workAreasBtn", function () {
    return runReadonlyAeReport("Comp work areas listed", bridge.listWorkAreas({}));
  });

  bindButtonAction("layerTimingBtn", function () {
    return runReadonlyAeReport("Layer timing listed", bridge.listLayerTiming({ limit: 1000 }));
  });

  bindButtonAction("outOfRangeBtn", function () {
    return runReadonlyAeReport("Out-of-range layers listed", bridge.listOutOfRangeLayers({}));
  });

  bindButtonAction("timeRemapBtn", function () {
    return runReadonlyAeReport("Time remap layers listed", bridge.listTimeRemapLayers({}));
  });

  bindButtonAction("frameRatesBtn", function () {
    return runReadonlyAeReport("Frame rate summary listed", bridge.listFrameRateSummary({}));
  });

  bindButtonAction("resolutionsBtn", function () {
    return runReadonlyAeReport("Resolution summary listed", bridge.listResolutionSummary({}));
  });

  bindButtonAction("durationsBtn", function () {
    return runReadonlyAeReport("Duration summary listed", bridge.listDurationSummary({}));
  });

  bindButtonAction("nestedTimingBtn", function () {
    return runReadonlyAeReport("Nested comp timing listed", bridge.listNestedCompTiming({}));
  });

  bindButtonAction("layerBoundsBtn", function () {
    return runReadonlyAeReport("Layer bounds listed", bridge.listLayerBounds({ limit: 1000 }));
  });

  bindButtonAction("activeSettingsBtn", function () {
    return runReadonlyAeReport("Active comp settings listed", bridge.activeCompSettings({}));
  });

  bindButtonAction("activeWorkAreaBtn", function () {
    return runReadonlyAeReport("Active comp work area listed", bridge.activeCompWorkArea({}));
  });

  bindButtonAction("activeTimingBtn", function () {
    return runReadonlyAeReport("Active comp layer timing listed", bridge.activeCompLayerTiming({}));
  });

  bindButtonAction("activeSwitchesBtn", function () {
    return runReadonlyAeReport("Active comp layer switches listed", bridge.activeCompLayerSwitches({}));
  });

  bindButtonAction("activeEffectsBtn", function () {
    return runReadonlyAeReport("Active comp effects listed", bridge.activeCompEffects({}));
  });

  bindButtonAction("activeExpressionsBtn", function () {
    return runReadonlyAeReport("Active comp expressions listed", bridge.activeCompExpressions({}));
  });

  bindButtonAction("activeTextBtn", function () {
    return runReadonlyAeReport("Active comp text listed", bridge.activeCompText({}));
  });

  bindButtonAction("activeMasksBtn", function () {
    return runReadonlyAeReport("Active comp masks listed", bridge.activeCompMasks({}));
  });

  bindButtonAction("activeSourcesBtn", function () {
    return runReadonlyAeReport("Active comp sources listed", bridge.activeCompSources({}));
  });

  bindButtonAction("activeBoundsBtn", function () {
    return runReadonlyAeReport("Active comp bounds listed", bridge.activeCompBounds({}));
  });

  bindButtonAction("selectedSummaryBtn", function () {
    return runReadonlyAeReport("Selected layer summary listed", bridge.selectedLayerSummary({}));
  });

  bindButtonAction("selectedTimingBtn", function () {
    return runReadonlyAeReport("Selected layer timing listed", bridge.selectedLayerTiming({}));
  });

  bindButtonAction("selectedSwitchesBtn", function () {
    return runReadonlyAeReport("Selected layer switches listed", bridge.selectedLayerSwitches({}));
  });

  bindButtonAction("selectedEffectsBtn", function () {
    return runReadonlyAeReport("Selected layer effects listed", bridge.selectedLayerEffects({}));
  });

  bindButtonAction("selectedExpressionsBtn", function () {
    return runReadonlyAeReport("Selected layer expressions listed", bridge.selectedLayerExpressions({}));
  });

  bindButtonAction("selectedTextBtn", function () {
    return runReadonlyAeReport("Selected layer text listed", bridge.selectedLayerText({}));
  });

  bindButtonAction("selectedMasksBtn", function () {
    return runReadonlyAeReport("Selected layer masks listed", bridge.selectedLayerMasks({}));
  });

  bindButtonAction("selectedSourcesBtn", function () {
    return runReadonlyAeReport("Selected layer sources listed", bridge.selectedLayerSources({}));
  });

  bindButtonAction("selectedBoundsBtn", function () {
    return runReadonlyAeReport("Selected layer bounds listed", bridge.selectedLayerBounds({}));
  });

  bindButtonAction("selectedKeyframesBtn", function () {
    return runReadonlyAeReport("Selected layer keyframes listed", bridge.selectedLayerKeyframes({}));
  });

  bindButtonAction("copyResultBtn", function () {
    var text = getCurrentOutputText() || getVisibleToolText();
    return copyText(text).then(function () {
      return "Current result copied.";
    });
  });

  bindButtonAction("exportResultTxtBtn", function () {
    return writeToolExport("result", "txt", getCurrentOutputText() || getVisibleToolText());
  });

  bindButtonAction("exportResultJsonBtn", function () {
    return writeToolExport("result", "json", JSON.stringify(outputState || {}, null, 2));
  });

  bindButtonAction("exportVisibleLogBtn", function () {
    return writeToolExport("visible_log", "txt", getVisibleToolText());
  });

  bindButtonAction("clearResultBtn", function () {
    setOutput("");
    return { __preserveOutput: true };
  });

  bindButtonAction("exportRuntimeLogBtn", function () {
    var logPath = runtimeLogger && runtimeLogger.latestPath ? runtimeLogger.latestPath : "";
    var text = logPath && fs && fs.existsSync(logPath) ? fs.readFileSync(logPath, "utf8") : "";
    return writeToolExport("runtime_log", "txt", text || "Runtime log is empty or unavailable.");
  });

  bindButtonAction("exportSessionSnapshotBtn", function () {
    return writeToolExport("session_snapshot", "json", JSON.stringify(getCurrentSession() || {}, null, 2));
  });

  bindButtonAction("exportSettingsSnapshotBtn", function () {
    return writeToolExport("settings_snapshot", "json", JSON.stringify(buildSettingsPayload(), null, 2));
  });

  bindButtonAction("exportValidationChecklistBtn", function () {
    return writeToolExport("validation_checklist", "md", buildGeneratedValidationChecklist());
  });

  bindButtonAction("exportToolIndexBtn", function () {
    return writeToolExport("tool_index", "txt", buildToolIndexText());
  });

  bindButtonAction("duplicateCompNamesBtn", function () {
    return runReadonlyAeReport("Duplicate comp names listed", bridge.listDuplicateCompNames({}));
  });

  bindButtonAction("duplicateFootageNamesBtn", function () {
    return runReadonlyAeReport("Duplicate footage names listed", bridge.listDuplicateFootageNames({}));
  });

  bindButtonAction("duplicateLayerNamesBtn", function () {
    return runReadonlyAeReport("Duplicate layer names listed", bridge.listDuplicateLayerNames({}));
  });

  bindButtonAction("longItemNamesBtn", function () {
    return runReadonlyAeReport("Long item names listed", bridge.listLongItemNames({ maxLength: 60 }));
  });

  bindButtonAction("longLayerNamesBtn", function () {
    return runReadonlyAeReport("Long layer names listed", bridge.listLongLayerNames({ maxLength: 60 }));
  });

  bindButtonAction("nonAsciiNamesBtn", function () {
    return runReadonlyAeReport("Non-ASCII names listed", bridge.listNonAsciiNames({}));
  });

  bindButtonAction("emptyNamesBtn", function () {
    return runReadonlyAeReport("Empty names listed", bridge.listEmptyNameItems({}));
  });

  bindButtonAction("unusedCompsBtn", function () {
    return runReadonlyAeReport("Unused comps listed", bridge.listUnusedComps({}));
  });

  bindButtonAction("singleLayerCompsBtn", function () {
    return runReadonlyAeReport("Single-layer comps listed", bridge.listSingleLayerComps({}));
  });

  bindButtonAction("nameSummaryBtn", function () {
    return runReadonlyAeReport("Name summary listed", bridge.listNameSummary({}));
  });

  bindButtonAction("runAllDiagnosticsBtn", function () {
    return runAllDiagnostics();
  });

  bindButtonAction("latestAuditBtn", function () {
    return runReadonlyAeReport("Latest audit listed", Promise.resolve(latestAuditText()));
  });

  bindButtonAction("auditSummaryBtn", function () {
    return runReadonlyAeReport("Audit summary listed", Promise.resolve(auditSummaryText()));
  });

  bindButtonAction("auditFailuresBtn", function () {
    return runReadonlyAeReport("Audit failures listed", Promise.resolve(auditFailuresText()));
  });

  bindButtonAction("auditCoverageBtn", function () {
    return runReadonlyAeReport("Audit coverage listed", Promise.resolve(auditCoverageText()));
  });

  bindButtonAction("auditSelectedBtn", function () {
    return runReadonlyAeReport("Audit selected scope listed", Promise.resolve(auditSelectedText()));
  });

  bindButtonAction("auditSideEffectsBtn", function () {
    return runReadonlyAeReport("Audit side-effect boundary listed", Promise.resolve(auditSideEffectsText()));
  });

  bindButtonAction("auditTextBtn", function () {
    return runReadonlyAeReport("Audit text coverage listed", Promise.resolve(auditTextCoverageText()));
  });

  bindButtonAction("auditTimelineBtn", function () {
    return runReadonlyAeReport("Audit timeline coverage listed", Promise.resolve(auditTimelineCoverageText()));
  });

  bindButtonAction("auditMediaBtn", function () {
    return runReadonlyAeReport("Audit media coverage listed", Promise.resolve(auditMediaCoverageText()));
  });

  bindButtonAction("auditEvidenceBtn", function () {
    return runReadonlyAeReport("Audit evidence listed", Promise.resolve(auditEvidenceText()));
  });

  bindButtonAction("saveAuditBaselineBtn", function () {
    return runReadonlyAeReport("Audit baseline saved", Promise.resolve(saveAuditBaselineText()));
  });

  bindButtonAction("auditBaselineSummaryBtn", function () {
    return runReadonlyAeReport("Audit baseline summary listed", Promise.resolve(auditBaselineSummaryText()));
  });

  bindButtonAction("compareAuditBaselineBtn", function () {
    return runReadonlyAeReport("Audit baseline compared", Promise.resolve(compareAuditBaselineText()));
  });

  bindButtonAction("auditCountDriftBtn", function () {
    return runReadonlyAeReport("Audit count drift listed", Promise.resolve(auditCountDriftText()));
  });

  bindButtonAction("auditCoverageDriftBtn", function () {
    return runReadonlyAeReport("Audit coverage drift listed", Promise.resolve(auditCoverageDriftText()));
  });

  bindButtonAction("auditSelectedDriftBtn", function () {
    return runReadonlyAeReport("Audit selected drift listed", Promise.resolve(auditSelectedDriftText()));
  });

  bindButtonAction("auditErrorDriftBtn", function () {
    return runReadonlyAeReport("Audit error drift listed", Promise.resolve(auditErrorDriftText()));
  });

  bindButtonAction("exportAuditDiffBtn", function () {
    return exportAuditDiffText();
  });

  bindButtonAction("auditBaselinePathBtn", function () {
    return runReadonlyAeReport("Audit baseline path listed", Promise.resolve(auditBaselinePathText()));
  });

  bindButtonAction("auditBaselineResetGuardBtn", function () {
    return runReadonlyAeReport("Audit baseline reset guard listed", Promise.resolve(auditBaselineResetGuardText()));
  });

  bindButtonAction("fixtureChecklistBtn", function () {
    return runReadonlyAeReport("Fixture checklist listed", Promise.resolve(fixtureChecklistText()));
  });

  bindButtonAction("fixtureGapsBtn", function () {
    return runReadonlyAeReport("Fixture gaps listed", Promise.resolve(fixtureGapsText()));
  });

  bindButtonAction("fixtureTextBtn", function () {
    return runReadonlyAeReport("Fixture text evidence listed", Promise.resolve(fixtureTextText()));
  });

  bindButtonAction("fixtureMediaBtn", function () {
    return runReadonlyAeReport("Fixture media evidence listed", Promise.resolve(fixtureMediaText()));
  });

  bindButtonAction("fixtureTimelineBtn", function () {
    return runReadonlyAeReport("Fixture timeline evidence listed", Promise.resolve(fixtureTimelineText()));
  });

  bindButtonAction("fixtureSceneBtn", function () {
    return runReadonlyAeReport("Fixture scene evidence listed", Promise.resolve(fixtureSceneText()));
  });

  bindButtonAction("fixtureSelectionBtn", function () {
    return runReadonlyAeReport("Fixture selected-layer evidence listed", Promise.resolve(fixtureSelectionText()));
  });

  bindButtonAction("fixtureNamingBtn", function () {
    return runReadonlyAeReport("Fixture naming evidence listed", Promise.resolve(fixtureNamingText()));
  });

  bindButtonAction("fixtureRisksBtn", function () {
    return runReadonlyAeReport("Fixture risks listed", Promise.resolve(fixtureRisksText()));
  });

  bindButtonAction("exportFixturePlanBtn", function () {
    return exportFixturePlanText();
  });

  bindButtonAction("registryOverviewBtn", function () {
    return runReadonlyAeReport("Tool registry overview listed", Promise.resolve(registryOverviewText()));
  });

  bindButtonAction("registryButtonsBtn", function () {
    return runReadonlyAeReport("Tool registry buttons listed", Promise.resolve(registryButtonsText()));
  });

  bindButtonAction("registryHandlersBtn", function () {
    return runReadonlyAeReport("Tool registry handlers listed", Promise.resolve(registryHandlersText()));
  });

  bindButtonAction("registryUnboundBtn", function () {
    return runReadonlyAeReport("Tool registry unbound buttons listed", Promise.resolve(registryUnboundText()));
  });

  bindButtonAction("registryTagsBtn", function () {
    return runReadonlyAeReport("Tool registry tags listed", Promise.resolve(registryTagsText()));
  });

  bindButtonAction("registryGroupsBtn", function () {
    return runReadonlyAeReport("Tool registry groups listed", Promise.resolve(registryGroupsText()));
  });

  bindButtonAction("registryMirrorBtn", function () {
    return runReadonlyAeReport("Tool registry mirror listed", Promise.resolve(registryMirrorText()));
  });

  bindButtonAction("registryDuplicatesBtn", function () {
    return runReadonlyAeReport("Tool registry duplicate ids listed", Promise.resolve(registryDuplicatesText()));
  });

  bindButtonAction("registryFilterMapBtn", function () {
    return runReadonlyAeReport("Tool registry filter map listed", Promise.resolve(registryFilterMapText()));
  });

  bindButtonAction("exportRegistryBtn", function () {
    return exportRegistryText();
  });

  bindButtonAction("routeOverviewBtn", function () {
    return runReadonlyAeReport("Agent route overview listed", Promise.resolve(routeOverviewText()));
  });

  bindButtonAction("routeToolsBtn", function () {
    return runReadonlyAeReport("Agent route tools listed", Promise.resolve(routeToolsText()));
  });

  bindButtonAction("routeReadonlyBtn", function () {
    return runReadonlyAeReport("Agent readonly routes listed", Promise.resolve(routeReadonlyText()));
  });

  bindButtonAction("routeWriteGuardBtn", function () {
    return runReadonlyAeReport("Agent write-guarded routes listed", Promise.resolve(routeWriteGuardText()));
  });

  bindButtonAction("routeRequiredArgsBtn", function () {
    return runReadonlyAeReport("Agent route arguments listed", Promise.resolve(routeRequiredArgsText()));
  });

  bindButtonAction("routeInitContractBtn", function () {
    return runReadonlyAeReport("Agent route init contract listed", Promise.resolve(routeInitContractText()));
  });

  bindButtonAction("routeCheckpointGuardBtn", function () {
    return runReadonlyAeReport("Agent checkpoint routes listed", Promise.resolve(routeCheckpointGuardText()));
  });

  bindButtonAction("routePreviewBtn", function () {
    return runReadonlyAeReport("Agent preview routes listed", Promise.resolve(routePreviewText()));
  });

  bindButtonAction("routeSmokeBtn", function () {
    return runReadonlyAeReport("Agent route smoke listed", Promise.resolve(routeSmokeText()));
  });

  bindButtonAction("exportRouteMapBtn", function () {
    return exportRouteMapText();
  });

  bindButtonAction("checkpointUxBtn", function () {
    return runReadonlyAeReport("Checkpoint UX listed", Promise.resolve(checkpointUxText()));
  });

  bindButtonAction("checkpointTimelineBtn", function () {
    return runReadonlyAeReport("Checkpoint timeline listed", Promise.resolve(checkpointTimelineText()));
  });

  bindButtonAction("checkpointPendingBtn", function () {
    return runReadonlyAeReport("Checkpoint pending rewind listed", Promise.resolve(checkpointPendingText()));
  });

  bindButtonAction("checkpointInputsBtn", function () {
    return runReadonlyAeReport("Checkpoint inputs listed", Promise.resolve(checkpointInputsText()));
  });

  bindButtonAction("checkpointManifestViewBtn", function () {
    return runReadonlyAeReport("Checkpoint manifest view listed", Promise.resolve(checkpointManifestViewText()));
  });

  bindButtonAction("checkpointManifestRowsBtn", function () {
    return runReadonlyAeReport("Checkpoint manifest rows listed", Promise.resolve(checkpointManifestRowsText()));
  });

  bindButtonAction("checkpointExplicitGuardBtn", function () {
    return runReadonlyAeReport("Checkpoint explicit guard listed", Promise.resolve(checkpointExplicitGuardText()));
  });

  bindButtonAction("checkpointRouteGuardBtn", function () {
    return runReadonlyAeReport("Checkpoint route guard listed", Promise.resolve(checkpointRouteGuardText()));
  });

  bindButtonAction("checkpointSmokeBtn", function () {
    return runReadonlyAeReport("Checkpoint smoke listed", Promise.resolve(checkpointSmokeText()));
  });

  bindButtonAction("exportCheckpointStateBtn", function () {
    return exportCheckpointStateText();
  });

  bindButtonAction("previewEvidenceBtn", function () {
    return runReadonlyAeReport("Preview evidence listed", Promise.resolve(previewEvidenceText()));
  });

  bindButtonAction("previewFilesBtn", function () {
    return runReadonlyAeReport("Preview evidence files listed", Promise.resolve(previewFilesText()));
  });

  bindButtonAction("previewLatestBtn", function () {
    return runReadonlyAeReport("Latest preview evidence listed", Promise.resolve(previewLatestText()));
  });

  bindButtonAction("previewImagesBtn", function () {
    return runReadonlyAeReport("Preview image files listed", Promise.resolve(previewImagesText()));
  });

  bindButtonAction("previewJsonBtn", function () {
    return runReadonlyAeReport("Preview JSON files listed", Promise.resolve(previewJsonText()));
  });

  bindButtonAction("previewPairsBtn", function () {
    return runReadonlyAeReport("Preview evidence pairs listed", Promise.resolve(previewPairsText()));
  });

  bindButtonAction("previewSizeBtn", function () {
    return runReadonlyAeReport("Preview evidence size listed", Promise.resolve(previewSizeText()));
  });

  bindButtonAction("previewMissingBtn", function () {
    return runReadonlyAeReport("Preview evidence missing checks listed", Promise.resolve(previewMissingText()));
  });

  bindButtonAction("previewHandoffBtn", function () {
    return runReadonlyAeReport("Preview handoff listed", Promise.resolve(previewHandoffText()));
  });

  bindButtonAction("exportPreviewEvidenceBtn", function () {
    return exportPreviewEvidenceText();
  });

  bindButtonAction("runtimeOverviewBtn", function () {
    return runReadonlyAeReport("Runtime overview listed", Promise.resolve(runtimeOverviewText()));
  });

  bindButtonAction("runtimeDetectionBtn", function () {
    return runReadonlyAeReport("Runtime detection listed", Promise.resolve(runtimeDetectionText()));
  });

  bindButtonAction("runtimeModelsBtn", function () {
    return runReadonlyAeReport("Runtime model health listed", Promise.resolve(runtimeModelsText()));
  });

  bindButtonAction("runtimeMcpBtn", function () {
    return runReadonlyAeReport("Runtime MCP listed", Promise.resolve(runtimeMcpText()));
  });

  bindButtonAction("runtimeBridgeBtn", function () {
    return runReadonlyAeReport("Runtime bridge listed", Promise.resolve(runtimeBridgeText()));
  });

  bindButtonAction("runtimeSessionBtn", function () {
    return runReadonlyAeReport("Runtime session listed", Promise.resolve(runtimeSessionText()));
  });

  bindButtonAction("runtimePathsBtn", function () {
    return runReadonlyAeReport("Runtime paths listed", Promise.resolve(runtimePathsText()));
  });

  bindButtonAction("runtimeLogTailBtn", function () {
    return runReadonlyAeReport("Runtime log tail listed", Promise.resolve(runtimeLogTailText()));
  });

  bindButtonAction("runtimeSmokeBtn", function () {
    return runReadonlyAeReport("Runtime smoke listed", Promise.resolve(runtimeSmokeText()));
  });

  bindButtonAction("exportRuntimeEvidenceBtn", function () {
    return exportRuntimeEvidenceText();
  });

  bindButtonAction("surfaceOverviewBtn", function () {
    return runReadonlyAeReport("Product surface overview listed", Promise.resolve(surfaceOverviewText()));
  });

  bindButtonAction("surfaceCategoriesBtn", function () {
    return runReadonlyAeReport("Product surface categories listed", Promise.resolve(surfaceCategoriesText()));
  });

  bindButtonAction("surfaceLabelsBtn", function () {
    return runReadonlyAeReport("Product surface labels listed", Promise.resolve(surfaceLabelsText()));
  });

  bindButtonAction("surfaceLongLabelsBtn", function () {
    return runReadonlyAeReport("Product surface long labels listed", Promise.resolve(surfaceLongLabelsText()));
  });

  bindButtonAction("surfaceDuplicateLabelsBtn", function () {
    return runReadonlyAeReport("Product surface duplicate labels listed", Promise.resolve(surfaceDuplicateLabelsText()));
  });

  bindButtonAction("surfaceFiltersBtn", function () {
    return runReadonlyAeReport("Product surface filters listed", Promise.resolve(surfaceFiltersText()));
  });

  bindButtonAction("surfacePrimaryFlowBtn", function () {
    return runReadonlyAeReport("Product surface primary flow listed", Promise.resolve(surfacePrimaryFlowText()));
  });

  bindButtonAction("surfaceHiddenBtn", function () {
    return runReadonlyAeReport("Product surface hidden buttons listed", Promise.resolve(surfaceHiddenText()));
  });

  bindButtonAction("surfaceAcceptanceBtn", function () {
    return runReadonlyAeReport("Product surface acceptance listed", Promise.resolve(surfaceAcceptanceText()));
  });

  bindButtonAction("exportSurfaceReportBtn", function () {
    return exportSurfaceReportText();
  });

  bindButtonAction("acceptanceOverviewBtn", function () {
    return runReadonlyAeReport("Integrated acceptance overview listed", Promise.resolve(acceptanceOverviewText()));
  });

  bindButtonAction("acceptanceAuditBtn", function () {
    return runReadonlyAeReport("Integrated acceptance audit listed", Promise.resolve(acceptanceAuditText()));
  });

  bindButtonAction("acceptanceFixtureBtn", function () {
    return runReadonlyAeReport("Integrated acceptance fixture listed", Promise.resolve(acceptanceFixtureText()));
  });

  bindButtonAction("acceptanceRuntimeBtn", function () {
    return runReadonlyAeReport("Integrated acceptance runtime listed", Promise.resolve(acceptanceRuntimeText()));
  });

  bindButtonAction("acceptanceRegistryBtn", function () {
    return runReadonlyAeReport("Integrated acceptance registry listed", Promise.resolve(acceptanceRegistryText()));
  });

  bindButtonAction("acceptanceRoutesBtn", function () {
    return runReadonlyAeReport("Integrated acceptance routes listed", Promise.resolve(acceptanceRoutesText()));
  });

  bindButtonAction("acceptanceCheckpointsBtn", function () {
    return runReadonlyAeReport("Integrated acceptance checkpoints listed", Promise.resolve(acceptanceCheckpointsText()));
  });

  bindButtonAction("acceptancePreviewBtn", function () {
    return runReadonlyAeReport("Integrated acceptance preview listed", Promise.resolve(acceptancePreviewText()));
  });

  bindButtonAction("acceptanceFinalBtn", function () {
    return runReadonlyAeReport("Integrated acceptance final listed", Promise.resolve(acceptanceFinalText()));
  });

  bindButtonAction("exportAcceptancePackBtn", function () {
    return exportAcceptancePackText();
  });

  bindButtonAction("agentVerificationRunBtn", function () {
    var task = "\u4e00\u952e\u9a8c\u6536";
    var input = $("taskInput");
    if (input) input.value = task;
    clearPreviewGallery();
    runner.resetLog();
    setOutput("");
    return runLocalAgentIntent(task, enrichLocalAgentIntent(task, { id: "agent_verification", label: "Run Agent verification" }));
  });

  bindButtonAction("agentVerificationPromptBtn", function () {
    var prompt = agentVerificationPromptText();
    var input = $("taskInput");
    if (input) input.value = prompt;
    return copyText(prompt).then(function () {
      return {
        summaryText: "Agent verification prompt copied",
        blocks: [{
          type: "code",
          title: "Prompt",
          text: prompt
        }]
      };
    });
  });

  bindButtonMirror("agentQuickRunBtn", "agentRunBtn");
  bindButtonMirror("agentQuickInitBtn", "initBtn");
  bindButtonMirror("agentQuickHealthBtn", "detectBtn");
  bindButtonMirror("agentQuickOverviewBtn", "overviewBtn");
  bindButtonMirror("agentQuickPreviewBtn", "previewCurrentBtn");
  bindButtonMirror("agentQuickCheckpointBtn", "checkpointBtn");
  bindButtonMirror("agentQuickListCheckpointsBtn", "listCheckpointsBtn");
  bindButtonMirror("agentQuickDiagnosticsBtn", "runAllDiagnosticsBtn");
  bindButtonMirror("agentQuickAcceptanceBtn", "acceptanceFinalBtn");
  bindButtonMirror("agentQuickExportPackBtn", "exportAcceptancePackBtn");

  bindButtonAction("toolHealthBtn", function () {
    return runReadonlyAeReport("Tool health listed", Promise.resolve(panelToolHealthText()));
  });

  bindButtonAction("duplicateIdsBtn", function () {
    return runReadonlyAeReport("Duplicate DOM ids listed", Promise.resolve(duplicateIdsText()));
  });

  bindButtonAction("missingHandlersBtn", function () {
    return runReadonlyAeReport("Missing handlers listed", Promise.resolve(missingHandlersText()));
  });

  bindButtonAction("hiddenToolsBtn", function () {
    return runReadonlyAeReport("Hidden tools listed", Promise.resolve(hiddenToolsText()));
  });

  bindButtonAction("tagSummaryBtn", function () {
    return runReadonlyAeReport("Tool tag summary listed", Promise.resolve(tagSummaryText()));
  });

  bindButtonAction("outputHealthBtn", function () {
    return runReadonlyAeReport("Output health listed", Promise.resolve(outputHealthText()));
  });

  bindButtonAction("cepNodeHealthBtn", function () {
    return runReadonlyAeReport("CEP Node health listed", Promise.resolve(cepNodeHealthText()));
  });

  bindButtonAction("bridgeStateBtn", function () {
    return runReadonlyAeReport("Bridge state listed", Promise.resolve(bridgeStateText()));
  });

  bindButtonAction("exportDirBtn", function () {
    return runReadonlyAeReport("Export directory listed", Promise.resolve(exportDirText()));
  });

  bindButtonAction("panelVersionBtn", function () {
    return runReadonlyAeReport("Panel version listed", Promise.resolve(panelVersionText()));
  });

  bindButtonAction("expressionsBtn", function () {
    setStatus("处理中...", "warn");
    return bridge.getExpressions(buildExploreOptions());
  });

  bindButtonAction("propTreeBtn", function () {
    setStatus("处理中...", "warn");
    var opts = buildExploreOptions();
    if (!opts.path) delete opts.path;
    if (!opts.query) delete opts.query;
    opts.depth = 3;
    opts.limit = 160;
    return bridge.scanPropertyTree(opts);
  });

  bindButtonAction("propsBtn", function () {
    setStatus("处理中...", "warn");
    return bridge.getProperties(buildExploreOptions());
  });

  bindButtonAction("capsBtn", function () {
    setStatus("处理中...", "warn");
    var opts = buildExploreOptions();
    if (!opts.path) throw new Error("请先输入属性路径或查询词。");
    return bridge.inspectPropertyCapabilities(opts);
  });

  bindButtonAction("keyframesBtn", function () {
    setStatus("处理中...", "warn");
    return bridge.getKeyframes(buildExploreOptions());
  });

  bindButtonAction("searchBtn", function () {
    setStatus("处理中...", "warn");
    var query = $("searchQueryInput") ? String($("searchQueryInput").value || "").trim() : "";
    if (!query) throw new Error("请先输入搜索词。");
    return bridge.searchProject({ query: query });
  });

  bindButtonAction("saveBtn", function () {
    setStatus("处理中...", "warn");
    return bridge.saveProject();
  });

  bindButtonAction("checkpointBtn", function () {
    setStatus("处理中...", "warn");
    return bridge.createCheckpoint({
      label: $("checkpointLabel") ? ($("checkpointLabel").value || "Manual checkpoint") : "Manual checkpoint",
      notes: $("taskInput") ? ($("taskInput").value || "") : ""
    });
  });

  bindButtonAction("listCheckpointsBtn", function () {
    setStatus("读取检查点...", "warn");
    return bridge.listCheckpoints({ limit: 20, offset: 0 }).then(function (result) {
      renderCheckpointManifest(result);
      return {
        summaryText: "检查点列表已更新",
        blocks: [{
          type: "code",
          title: "AE manifest",
          text: JSON.stringify(result, null, 2)
        }]
      };
    });
  });


  bindButtonAction("pruneCheckpointsBtn", function () {
    var input = $("pruneCheckpointIdsInput") ? String($("pruneCheckpointIdsInput").value || "") : "";
    var ids = input.split(/[\s,;]+/).map(function (id) { return String(id || "").trim(); }).filter(Boolean);
    if (!ids.length) throw new Error("Enter explicit checkpoint id(s) before pruning.");
    setStatus("Pruning explicit checkpoint id(s)...", "warn");
    return bridge.pruneCheckpoints({ checkpointIds: ids }).then(function (result) {
      renderCheckpointManifest(result);
      return {
        summaryText: "Explicit checkpoint prune complete",
        blocks: [{
          type: "code",
          title: "Prune result",
          text: JSON.stringify(result, null, 2)
        }]
      };
    });
  });

  bindButtonAction("revertBtn", function () {
    setStatus("处理中...", "warn");
    return bridge.revertLastCheckpoint();
  });


  bindButtonAction("revertCheckpointBtn", function () {
    var checkpointId = $("revertCheckpointIdInput") ? String($("revertCheckpointIdInput").value || "").trim() : "";
    if (!checkpointId) throw new Error("Enter an explicit checkpoint id before reverting.");
    setStatus("Reverting explicit checkpoint id...", "warn");
    return bridge.revertCheckpoint(checkpointId, { branchBeforeRevert: false }).then(function (result) {
      return {
        summaryText: "Explicit checkpoint revert complete",
        blocks: [{
          type: "code",
          title: "Revert result",
          text: JSON.stringify(result, null, 2)
        }]
      };
    });
  });

  bindButtonAction("runBtn", function () {
    setStatus("处理中...", "warn");
    return bridge.runExtendScript($("scriptInput").value, {
      undoGroupName: $("checkpointLabel") ? ($("checkpointLabel").value || "TaoAtom Script") : "TaoAtom Script"
    });
  });

  bindButtonAction("agentRunBtn", function () {
    return runAgentWorkflow();
  });

  bindButtonAction("previewCurrentBtn", function () {
    setStatus("处理中...", "warn");
    return bridge.previewFrames({ count: 1, useCurrentTime: true }).then(function (result) {
      renderPreviewFrames(result);
      return result;
    });
  });

  bindButtonAction("previewRangeBtn", function () {
    setStatus("处理中...", "warn");
    var count = Number($("previewCountInput").value || 3);
    if (!isFinite(count) || count < 1) count = 3;
    return bridge.previewFrames({ count: count }).then(function (result) {
      renderPreviewFrames(result);
      return result;
    });
  });

  bindButtonAction("previewCustomBtn", function () {
    setStatus("处理中...", "warn");
    var times = parseTimesInput($("previewTimesInput").value);
    if (!times.length) throw new Error("请至少输入一个有效的预览时间。");
    return bridge.previewFrames({ times: times, count: times.length }).then(function (result) {
      renderPreviewFrames(result);
      return result;
    });
  });

  bindButtonAction("stopAgentBtn", function () {
    runner.stop();
    setStatus("已停止", "warn");
    return "模型进程已停止";
  });

  bindButtonAction("newSessionBtn", function () {
    return createFreshSession();
  });

  bindButtonAction("loadSessionBtn", function () {
    var sessionId = $("sessionSelect") ? $("sessionSelect").value : "";
    return activateSession(sessionId);
  });

  bindButtonAction("branchSessionBtn", function () {
    return prepareBranchCurrentSession();
  });

  bindButtonAction("replaceLastUserBtn", function () {
    return prepareReplaceLastUserMessage();
  });

  bindChangeHandler("sessionSelect", function () {
    var sessionId = $("sessionSelect").value;
    if (!sessionId) return;
    try {
      activateSession(sessionId);
    } catch (_) {}
  });

  if ($("checkpointTimeline")) {
    $("checkpointTimeline").addEventListener("click", function (event) {
      var target = event && event.target ? event.target : null;
      if (!target || !target.getAttribute) return;
      var action = String(target.getAttribute("data-footer-action") || "");
      var checkpointId = String(target.getAttribute("data-footer-id") || "");
      if (!action || !checkpointId) return;
      buttonAction(function () {
        if (action === "inspect") return inspectCheckpointFooter(checkpointId);
        if (action === "queue-rewind") return queueCheckpointRewind(checkpointId);
        return "Unknown checkpoint action";
      })();
    });
  }

  if ($("conversationTimeline")) {
    $("conversationTimeline").addEventListener("click", function (event) {
      var target = event && event.target ? event.target : null;
      if (!target || !target.getAttribute) return;
      var action = String(target.getAttribute("data-message-action") || "");
      var messageId = String(target.getAttribute("data-message-id") || "");
      if (!action || !messageId) return;
      buttonAction(function () {
        if (action === "replace-compose") return prepareReplaceFromMessage(messageId);
        if (action === "branch-compose") return prepareBranchFromMessage(messageId);
        return "Unknown message action";
      })();
    });
  }

  bindButtonAction("saveCustomInstructionsBtn", function () {
    saveGeneralSettingsFromUI({ skipSave: false });
    renderStateUI();
    return "自定义规则已保存";
  });

  bindButtonAction("loadBrainBtn", function () {
    return bridge.getProjectId().then(function (projectPath) {
      refreshProjectBrainUI(projectPath);
      return "项目脑图已读取";
    });
  });

  bindButtonAction("saveBrainBtn", function () {
    var projectPath = getCurrentProjectPath();
    setProjectBrainText(projectPath, $("brainInput") ? $("brainInput").value : "");
    refreshProjectBrainUI(projectPath);
    return "项目脑图已保存";
  });

  bindButtonAction("newSkillBtn", function () {
    renderSkillEditor(null);
    return "技能编辑器已清空";
  });

  bindButtonAction("saveSkillBtn", function () {
    saveSkillFromEditor();
    renderSkillList();
    var selected = getSelectedSkills();
    renderSkillEditor(selected.length ? selected[0] : null);
    return "技能已保存";
  });

  bindButtonAction("loadSkillBtn", function () {
    var selectEl = $("skillList");
    var id = selectEl && selectEl.value ? selectEl.value : "";
    var skill = getSkillById(id);
    if (!skill) throw new Error("请先选择一个技能。");
    renderSkillEditor(skill);
    return skill;
  });

  bindChangeHandler("skillList", function () {
    setSelectedSkillIds(readSelectedValues($("skillList")));
    renderSkillList();
  });

  bindChangeHandler("modelSelect", function () {
    saveGeneralSettingsFromUI({ skipSave: false });
    renderRuntimeConfigDrawer(getPreferredModel());
  });

  bindButtonAction("saveGeneralSettingsBtn", function () {
    saveGeneralSettingsFromUI({ skipSave: false });
    return "通用设置已保存";
  });

  bindButtonAction("saveRuntimeSettingsBtn", function () {
    saveRuntimeSettingsFromUI({ skipSave: false });
    return "运行时设置已保存";
  });

  loadAppState();
  if (ensureDefaultTaoAtomSkills()) saveAppState();
  renderStateUI();
  if (appState.currentSessionId && getCurrentSession()) {
    activateSession(appState.currentSessionId);
  } else {
    createFreshSession();
  }
  if (typeof setTimeout === "function") {
    setTimeout(function () {
      bridge.getProjectId().then(function (projectPath) {
        refreshProjectBrainUI(projectPath);
      }, function () {
        refreshProjectBrainUI("UNSAVED_PROJECT");
      });
    }, 800);
  }
  if ($("modelHealthPill")) renderModelHealth();
  if (typeof window !== "undefined" && window.addEventListener) {
    window.addEventListener("focus", function () {
      syncAppStateFromDiskIfChanged();
    });
    window.addEventListener("beforeunload", function () {
      saveGeneralSettingsFromUI({ skipSave: false });
      saveRuntimeSettingsFromUI({ skipSave: false });
    });
  }
  if (typeof setInterval === "function") {
    setInterval(function () {
      syncAppStateFromDiskIfChanged();
    }, STATE_SYNC_INTERVAL_MS);
  }
})();
