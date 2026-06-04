(function () {
  var currentScript = document.currentScript;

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

  function loadAppScript() {
    var script = document.createElement("script");
    script.src = resolveUrl("../app.js");
    document.body.appendChild(script);
  }

  function renderIcon(name) {
    var icons = {
      add: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14"/><path d="M5 12h14"/></svg>',
      settings: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 3v3"/><path d="M12 18v3"/><path d="M3 12h3"/><path d="M18 12h3"/><path d="m5.6 5.6 2.1 2.1"/><path d="m16.3 16.3 2.1 2.1"/><path d="m18.4 5.6-2.1 2.1"/><path d="m7.7 16.3-2.1 2.1"/></svg>',
      replace: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10"/><path d="M4 12h8"/><path d="M4 17h10"/><path d="m16 8 4 4-4 4"/></svg>',
      branch: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4v12"/><path d="M6 8h7a5 5 0 0 1 5 5v6"/><circle cx="6" cy="4" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="20" r="2"/></svg>',
      prompt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v16H6z"/><path d="M9 8h6"/><path d="M9 12h6"/><path d="M9 16h4"/></svg>',
      copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="10" height="10" rx="2"/><path d="M6 15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1"/></svg>',
      detect: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h4l2-7 4 14 2-7h4"/><path d="M4 20h16"/></svg>',
      health: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
      stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
      send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12 20 4l-4 16-4-6-7-2z"/><path d="M20 4 11.5 13"/></svg>',
      tool: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.7 6.3 3 3"/><path d="M12 8 4 16v4h4l8-8"/><path d="M15 5l4 4"/></svg>'
    };
    return icons[name] || "";
  }

  function renderButton(id, className, title, iconName, attrs) {
    return [
      '<button',
      id ? ' id="' + id + '"' : "",
      ' class="' + className + '"',
      ' type="button"',
      ' title="' + title + '"',
      ' aria-label="' + title + '"',
      attrs ? " " + attrs : "",
      ">",
      renderIcon(iconName),
      "</button>"
    ].join("");
  }

  function render() {
    document.body.setAttribute("data-app-surface", "panel");
    document.body.innerHTML = [
      '<div class="atom-panel">',
      '  <header class="topbar">',
      '    <div class="brand-mark"><img src="./icon.png" alt="TaoAtom" /></div>',
      '    <div class="workflow-tabs" role="group" aria-label="Workflow">',
      '      <button type="button" class="workflow-tab" data-workflow-view-target="chat">Chat</button>',
      '      <button type="button" class="workflow-tab" data-workflow-view-target="tools">Tools</button>',
      '      <button type="button" class="workflow-tab" data-workflow-view-target="prompt">Prompt</button>',
      '      <button type="button" class="workflow-tab" data-workflow-view-target="context">Context</button>',
      '      <button type="button" class="workflow-tab" data-workflow-view-target="logs">Logs</button>',
      '    </div>',
      '    <div class="model-tabs" role="group" aria-label="Model">',
      '      <select id="modelSelect" hidden>',
      '        <option value="codex">Codex</option>',
      '        <option value="claude">Claude</option>',
      '        <option value="opencode">OpenCode</option>',
      '      </select>',
      '      <button type="button" class="tab-btn" data-model-option="codex">Codex</button>',
      '      <button type="button" class="tab-btn" data-model-option="claude">Claude</button>',
      '      <button type="button" class="tab-btn compact" data-model-option="opencode">OC</button>',
      '    </div>',
      renderButton("healthCheckBtn", "health-btn", "检测当前模型健康度", "health"),
      '    <div id="modelHealthPill" class="health-pill is-checking"><span class="health-dot"></span><span id="modelHealthText">检测中</span></div>',
      '    <div id="shellStatusPill" class="status-pill">Idle</div>',
      '  </header>',
      '  <section class="contextbar">',
      '    <select id="sessionSelect" class="session-select" title="Session"></select>',
      renderButton("newSessionBtn", "icon-btn", "New session", "add"),
      renderButton("", "icon-btn", "Settings", "settings", 'data-open-settings-section="runtime"'),
      '  </section>',
      '  <section class="meta-strip" aria-label="Current context">',
      '    <span>Session <strong id="shellCurrentSession">New session</strong></span>',
      '    <span>Project <strong id="shellCurrentProject">Unsaved project</strong></span>',
      '    <span>View <strong id="workflowViewLabel">Chat</strong></span>',
      '    <span id="workflowPromptMeter">Empty prompt</span>',
      '  </section>',
      '  <pre id="detectBox" class="mini-detect"></pre>',
      '  <main class="workflow-main">',
      '    <section class="workflow-view workflow-chat" data-workflow-panel="chat">',
      '      <main id="conversationTimeline" class="conversation-timeline" aria-label="Conversation"></main>',
      '    </section>',
      '    <aside class="workflow-view workflow-tools" data-workflow-panel="tools" aria-label="Tools">',
      '      <div class="tool-row">',
      '        <button id="initBtn" type="button">Init AE</button>',
      '        <button id="overviewBtn" type="button">Overview</button>',
      '        <button id="layersBtn" type="button">Layers</button>',
      '        <button id="fontsBtn" type="button">Fonts</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <button id="compsBtn" type="button">Comps</button>',
      '        <button id="footageBtn" type="button">Footage</button>',
      '        <button id="missingFootageBtn" type="button">Missing</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <button id="textLayersBtn" type="button">Text</button>',
      '        <button id="effectsBtn" type="button">Effects</button>',
      '        <button id="markersBtn" type="button">Markers</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <button id="renderQueueBtn" type="button">Render Queue</button>',
      '        <button id="foldersBtn" type="button">Folders</button>',
      '        <button id="selectionBtn" type="button">Selection</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <button id="projectStatsBtn" type="button">Stats</button>',
      '        <button id="layerTypeSummaryBtn" type="button">Layer Types</button>',
      '        <button id="precompUsageBtn" type="button">Precomps</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <button id="expressionErrorsBtn" type="button">Expr Errors</button>',
      '        <button id="disabledLayersBtn" type="button">Disabled</button>',
      '        <button id="lockedShyLayersBtn" type="button">Locked/Shy</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <button id="threeDSceneBtn" type="button">3D Scene</button>',
      '        <button id="parentMatteBtn" type="button">Parent/Matte</button>',
      '        <button id="audioLayersBtn" type="button">Audio</button>',
      '        <button id="masksBtn" type="button">Masks</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <button id="nullLayersBtn" type="button">Nulls</button>',
      '        <button id="adjustmentLayersBtn" type="button">Adjustments</button>',
      '        <button id="guideLayersBtn" type="button">Guides</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <button id="timeStretchBtn" type="button">Time Stretch</button>',
      '        <button id="blendModesBtn" type="button">Blend Modes</button>',
      '        <button id="labelColorsBtn" type="button">Labels</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <button id="motionBlurBtn" type="button">Motion Blur</button>',
      '        <button id="collapseTransformsBtn" type="button">Collapse</button>',
      '        <button id="layerCommentsBtn" type="button">Comments</button>',
      '        <button id="projectPathsBtn" type="button">Paths</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <button id="footageUsageBtn" type="button">Usage</button>',
      '        <button id="unusedFootageBtn" type="button">Unused</button>',
      '        <button id="duplicateFootageBtn" type="button">Duplicates</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <button id="proxyFootageBtn" type="button">Proxies</button>',
      '        <button id="imageSequencesBtn" type="button">Sequences</button>',
      '        <button id="footageAlphaBtn" type="button">Alpha</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <button id="compDependenciesBtn" type="button">Comp Deps</button>',
      '        <button id="compConsumersBtn" type="button">Consumers</button>',
      '        <button id="layerSourcesBtn" type="button">Sources</button>',
      '        <button id="solidsBtn" type="button">Solids</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <button id="compSettingsBtn" type="button">Comp Settings</button>',
      '        <button id="workAreasBtn" type="button">Work Areas</button>',
      '        <button id="layerTimingBtn" type="button">Timing</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <button id="outOfRangeBtn" type="button">Out Range</button>',
      '        <button id="timeRemapBtn" type="button">Time Remap</button>',
      '        <button id="frameRatesBtn" type="button">FPS</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <button id="resolutionsBtn" type="button">Resolutions</button>',
      '        <button id="durationsBtn" type="button">Durations</button>',
      '        <button id="nestedTimingBtn" type="button">Nested Timing</button>',
      '        <button id="layerBoundsBtn" type="button">Bounds</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <input id="searchQueryInput" placeholder="Search project" />',
      '        <button id="searchBtn" type="button">Search</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <input id="exploreCompIdInput" placeholder="Comp ID optional" />',
      '        <input id="exploreLayerIdInput" placeholder="Layer ID optional" />',
      '      </div>',
      '      <div class="tool-row">',
      '        <input id="propertyQueryInput" placeholder="Property path or query" />',
      '        <button id="expressionsBtn" type="button">Expressions</button>',
      '        <button id="propTreeBtn" type="button">Tree</button>',
      '        <button id="propsBtn" type="button">Props</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <button id="capsBtn" type="button">Caps</button>',
      '        <button id="keyframesBtn" type="button">Keyframes</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <input id="checkpointLabel" placeholder="Checkpoint label" />',
      '        <button id="checkpointBtn" type="button">Create</button>',
      '        <button id="listCheckpointsBtn" type="button">List</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <input id="revertCheckpointIdInput" placeholder="Checkpoint id to revert" />',
      '        <button id="revertCheckpointBtn" type="button">Revert ID</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <input id="pruneCheckpointIdsInput" placeholder="Explicit checkpoint id(s)" />',
      '        <button id="pruneCheckpointsBtn" type="button">Prune</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <button id="previewCurrentBtn" type="button">Preview Now</button>',
      '        <input id="previewCountInput" type="number" min="1" max="12" placeholder="3" />',
      '        <button id="previewRangeBtn" type="button">Preview Range</button>',
      '      </div>',
      '      <div class="tool-row">',
      '        <input id="previewTimesInput" placeholder="0,1,2" />',
      '        <button id="previewCustomBtn" type="button">Preview Times</button>',
      '      </div>',
      '      <textarea id="scriptInput" rows="6" placeholder="ExtendScript telemetry run"></textarea>',
      '      <div class="tool-row"><button id="runBtn" type="button">Run Script</button><button id="saveBtn" type="button">Save Project</button></div>',
      '      <div id="previewGallery" class="preview-gallery"></div>',
      '      <div id="checkpointManifestSummary" class="status-line">Checkpoint manifest</div>',
      '      <div id="checkpointManifestList" class="checkpoint-timeline"></div>',
      '    </aside>',
      '    <aside class="workflow-view workflow-prompt" data-workflow-panel="prompt" aria-label="Prompt">',
      '      <div class="workflow-card"><span>Prompt Package</span><strong>Build or copy from the composer toolbar</strong><pre id="promptPackageMirror">No package yet.</pre></div>',
      '      <div class="workflow-card"><span>Session Attachments</span><pre id="sessionAttachmentsBox">No manual attachments.</pre></div>',
      '    </aside>',
      '    <aside class="workflow-view workflow-context" data-workflow-panel="context" aria-label="Context">',
      '      <div class="workflow-card"><span>Activity</span><strong id="workflowActivityText">Ready</strong><small id="workflowActivityTime"></small></div>',
      '      <div class="workflow-card"><span>Status</span><pre id="workflowStatusMirror">Idle</pre></div>',
      '      <div class="workflow-card"><span>Agent Output</span><div id="outputBox" class="output-renderer"></div></div>',
      '    </aside>',
      '    <aside class="workflow-view workflow-logs" data-workflow-panel="logs" aria-label="Logs">',
      '      <pre id="agentLogBox" class="workflow-log"></pre>',
      '      <pre id="runtimeLogBox" class="workflow-log"></pre>',
      '      <pre id="outputRawBox" class="workflow-log"></pre>',
      '    </aside>',
      '  </main>',
      '  <section class="composer">',
      '    <div id="composerModeBadge" class="composer-mode"><strong>续聊</strong><span id="composerModeText">当前会话</span></div>',
      '    <textarea id="taskInput" rows="3" placeholder="告诉 TaoAtom 要在 After Effects 里做什么..."></textarea>',
      '    <div class="actionbar">',
      '      <div class="action-group">',
      renderButton("detectBtn", "icon-btn", "检测当前模型健康度", "detect"),
      renderButton("replaceLastUserBtn", "icon-btn", "Rewrite last message", "replace"),
      renderButton("branchSessionBtn", "icon-btn", "Branch session", "branch"),
      renderButton("buildPromptBtn", "icon-btn", "Build prompt package", "prompt"),
      renderButton("copyPromptBtn", "icon-btn", "Copy prompt package", "copy"),
      '      </div>',
      '      <div class="action-group">',
      renderButton("stopAgentBtn", "icon-btn muted", "Stop current run", "stop"),
      renderButton("agentRunBtn", "icon-btn primary", "Send", "send"),
      '      </div>',
      '    </div>',
      '  </section>',
      '  <div class="debug-sink" hidden>',
      '    <div id="statusBox" class="status">Idle</div>',
      '  </div>',
      '</div>'
    ].join("");
  }

  function mount() {
    injectStylesheet(resolveUrl("./main.css"));
    render();
    var workflowScript = document.createElement("script");
    workflowScript.src = resolveUrl("./atom-workflow.js");
    workflowScript.async = false;
    document.body.appendChild(workflowScript);
    loadAppScript();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
