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

  function loadScript(src, onload, onerror) {
    var script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = onload || null;
    script.onerror = onerror || null;
    document.body.appendChild(script);
  }

  function loadAppScript() {
    if (window.__TAOATOM_APP_LOADING__) return;
    window.__TAOATOM_APP_LOADING__ = true;
    document.body.setAttribute("data-runtime-state", "loading");
    var statusPill = document.getElementById("shellStatusPill");
    if (statusPill) statusPill.textContent = "Loading runtime";
    function fail() {
      document.body.setAttribute("data-runtime-state", "error");
      if (statusPill) statusPill.textContent = "Runtime load failed";
    }
    loadScript(resolveUrl("./runtime-default-skills.js"), function () {
      loadScript(resolveUrl("./runtime-agent-recipes.js"), function () {
        loadScript(resolveUrl("./runtime-diagnostics-specs.js"), function () {
          loadScript(resolveUrl("./runtime-mcp-tool-list.js"), function () {
            loadScript(resolveUrl("../app.js"), function () {
              document.body.setAttribute("data-runtime-state", "ready");
              window.__TAOATOM_APP_READY__ = true;
              if (statusPill && statusPill.textContent === "Loading runtime") statusPill.textContent = "Idle";
            }, fail);
          }, fail);
        }, fail);
      }, fail);
    }, fail);
  }

  function scheduleAppScriptLoad() {
    var start = function () {
      if (typeof window.requestIdleCallback === "function") {
        window.requestIdleCallback(loadAppScript, { timeout: 1200 });
      } else {
        setTimeout(loadAppScript, 60);
      }
    };
    if (typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(function () {
        setTimeout(start, 0);
      });
    } else {
      setTimeout(start, 0);
    }
  }

  function option(value, label) {
    return '<option value="' + value + '">' + label + '</option>';
  }

  function field(label, control) {
    return '<label class="field"><span>' + label + '</span>' + control + '</label>';
  }

  function numberInput(id, min, max) {
    return '<input id="' + id + '" type="number" min="' + min + '" max="' + max + '" />';
  }

  function render() {
    document.body.setAttribute("data-app-surface", "settings");
    document.body.setAttribute("data-active-section", "general");
    document.body.innerHTML = [
      '<div class="settings-panel-shell">',
      '  <header class="settings-top">',
      '    <div class="brand-lockup"><img src="./icon.png" alt="TaoAtom" /><strong>TaoAtom</strong><span id="shellStatusPill">Idle</span></div>',
      '    <nav class="settings-tabs" aria-label="Settings">',
      '      <button type="button" data-settings-section="general">General</button>',
      '      <button type="button" data-settings-section="brain">Memory</button>',
      '      <button type="button" data-settings-section="skills">Skills</button>',
      '      <button type="button" data-settings-section="runtime">Runtime</button>',
      '    </nav>',
      '  </header>',
      '  <section class="compact-context">',
      '    <span>Session <strong id="shellCurrentSession">New session</strong></span>',
      '    <span>Project <strong id="shellCurrentProject">Unsaved project</strong></span>',
      '    <span>Model <strong id="shellModelBadge">codex</strong></span>',
      '    <span>Sessions <strong id="shellSessionCount">0</strong></span>',
      '    <span>Skills <strong id="shellSkillCount">0</strong></span>',
      '  </section>',
      '  <main class="settings-body">',
      '    <section class="settings-section" data-settings-panel="general">',
      '      <div class="section-title"><h1>General</h1><button id="saveGeneralSettingsBtn" type="button">Save</button></div>',
      '      <div class="form-grid two">',
      field("Default model", '<select id="modelSelect">' + option("codex", "Codex") + option("claude", "Claude") + option("opencode", "OpenCode") + '</select>'),
      field("Reasoning", '<select id="preferredReasoningSelect">' + option("high", "High") + option("medium", "Medium") + option("low", "Low") + '</select>'),
      field("Image provider", '<input id="imageProviderInput" placeholder="openrouter" />'),
      field("Image model", '<input id="imageModelInput" placeholder="google/gemini-2.5-flash-image" />'),
      field("Image size", '<input id="imageSizeInput" placeholder="1K" />'),
      field("App name", '<input id="imageAppNameInput" placeholder="TaoAtom" />'),
      field("Image API key", '<input id="imageApiKeyInput" type="password" placeholder="optional" />'),
      '      </div>',
      '      <div class="section-title slim"><h2>Custom Instructions</h2><button id="saveCustomInstructionsBtn" type="button">Save Rules</button></div>',
      field("Rules", '<textarea id="customInstructionsInput" rows="5" placeholder="Persistent style, naming, output, and project constraints."></textarea>'),
      '      <div class="section-title slim"><h2>Session Attachments</h2><div class="button-row"><button id="addAttachmentsBtn" type="button">Add</button><button id="clearAttachmentsBtn" type="button">Clear</button></div></div>',
      field("Paths", '<textarea id="attachmentPathsInput" rows="4" placeholder="One local file path per line."></textarea>'),
      '      <pre id="sessionAttachmentsBox" class="output-box">No manual attachments.</pre>',
      '    </section>',
      '    <section class="settings-section" data-settings-panel="brain" hidden>',
      '      <div class="section-title"><h1>Project Memory</h1><div class="button-row"><button id="loadBrainBtn" type="button">Load</button><button id="saveBrainBtn" type="button">Save</button></div></div>',
      '      <div id="brainProjectPath" class="status-line">Unsaved project</div>',
      field("Notes", '<textarea id="brainInput" rows="12" placeholder="Long-lived AE project context, style goals, important layers, and known limits."></textarea>'),
      '    </section>',
      '    <section class="settings-section" data-settings-panel="skills" hidden>',
      '      <div class="section-title"><h1>Skills</h1><div class="button-row"><button id="newSkillBtn" type="button">New</button><button id="loadSkillBtn" type="button">Load</button><button id="saveSkillBtn" type="button">Save</button></div></div>',
      '      <div class="skills-grid">',
      field("Library", '<select id="skillList" multiple size="12"></select>'),
      '        <div class="skill-editor">',
      '          <div class="form-grid two">',
      field("ID", '<input id="skillEditorId" placeholder="blank for auto id" />'),
      field("Scope", '<select id="skillScopeSelect">' + option("global", "Global") + option("project", "Project") + '</select>'),
      field("Name", '<input id="skillNameInput" />'),
      field("Description", '<input id="skillDescInput" />'),
      '          </div>',
      field("Instructions", '<textarea id="skillInstructionsInput" rows="9"></textarea>'),
      '        </div>',
      '      </div>',
      '    </section>',
      '    <section class="settings-section" data-settings-panel="runtime" hidden>',
      '      <div class="section-title"><h1>Runtime</h1><button id="saveRuntimeSettingsBtn" type="button">Save</button></div>',
      '      <div class="form-grid three">',
      field("Stall timeout", numberInput("runtimeStallTimeoutInput", 30, 300)),
      field("Retry limit", numberInput("runtimeRetryLimitInput", 0, 4)),
      field("Replay messages", numberInput("runtimeReplayCountInput", 4, 40)),
      field("History budget", numberInput("runtimeHistoryBudgetInput", 6000, 120000)),
      field("Inline text budget", numberInput("inlineTextBudgetInput", 4000, 64000)),
      field("Inline image count", numberInput("inlineImageCountInput", 1, 6)),
      '      </div>',
      '      <div class="check-grid">',
      '        <label><input id="includePreviewFramesInput" type="checkbox" /> Preview frames</label>',
      '        <label><input id="includeGeneratedImagesInput" type="checkbox" /> Generated images</label>',
      '        <label><input id="includeSkillPackagesInput" type="checkbox" /> Skill packages</label>',
      '      </div>',
      '      <div id="runtimeStatusMirror" class="status-line">Runtime status appears here.</div>',
      '      <div id="runtimeReadinessBox" class="readiness-grid"></div>',
      '      <div class="section-title slim"><h2>Log Filters</h2><span class="settings-note">Local display only</span></div>',
      '      <div id="logFilterBox" class="check-grid compact"></div>',
      '      <div class="button-row runtime-actions"><button id="detectBtn" type="button">Health</button><button id="openDashboardBtn" type="button">DevTools</button><button id="initBtn" type="button">Init AE</button><button id="overviewBtn" type="button">Overview</button><button id="layersBtn" type="button">Layers</button><button id="fontsBtn" type="button">Fonts</button></div>',
      '      <div class="button-row runtime-actions"><button id="compsBtn" type="button">Comps</button><button id="footageBtn" type="button">Footage</button><button id="missingFootageBtn" type="button">Missing</button><button id="textLayersBtn" type="button">Text</button><button id="effectsBtn" type="button">Effects</button></div>',
      '      <div class="button-row runtime-actions"><button id="markersBtn" type="button">Markers</button><button id="renderQueueBtn" type="button">Render Queue</button><button id="foldersBtn" type="button">Folders</button><button id="selectionBtn" type="button">Selection</button></div>',
      '      <div class="button-row runtime-actions"><button id="projectStatsBtn" type="button">Stats</button><button id="layerTypeSummaryBtn" type="button">Layer Types</button><button id="precompUsageBtn" type="button">Precomps</button><button id="expressionErrorsBtn" type="button">Expr Errors</button><button id="disabledLayersBtn" type="button">Disabled</button></div>',
      '      <div class="button-row runtime-actions"><button id="lockedShyLayersBtn" type="button">Locked/Shy</button><button id="threeDSceneBtn" type="button">3D Scene</button><button id="parentMatteBtn" type="button">Parent/Matte</button><button id="audioLayersBtn" type="button">Audio</button><button id="masksBtn" type="button">Masks</button></div>',
      '      <div class="button-row runtime-actions"><button id="nullLayersBtn" type="button">Nulls</button><button id="adjustmentLayersBtn" type="button">Adjustments</button><button id="guideLayersBtn" type="button">Guides</button><button id="timeStretchBtn" type="button">Time Stretch</button><button id="blendModesBtn" type="button">Blend Modes</button></div>',
      '      <div class="button-row runtime-actions"><button id="labelColorsBtn" type="button">Labels</button><button id="motionBlurBtn" type="button">Motion Blur</button><button id="collapseTransformsBtn" type="button">Collapse</button><button id="layerCommentsBtn" type="button">Comments</button><button id="projectPathsBtn" type="button">Paths</button></div>',
      '      <div class="button-row runtime-actions"><button id="footageUsageBtn" type="button">Usage</button><button id="unusedFootageBtn" type="button">Unused</button><button id="duplicateFootageBtn" type="button">Duplicates</button><button id="proxyFootageBtn" type="button">Proxies</button><button id="imageSequencesBtn" type="button">Sequences</button></div>',
      '      <div class="button-row runtime-actions"><button id="footageAlphaBtn" type="button">Alpha</button><button id="compDependenciesBtn" type="button">Comp Deps</button><button id="compConsumersBtn" type="button">Consumers</button><button id="layerSourcesBtn" type="button">Sources</button><button id="solidsBtn" type="button">Solids</button></div>',
      '      <div class="button-row runtime-actions"><button id="compSettingsBtn" type="button">Comp Settings</button><button id="workAreasBtn" type="button">Work Areas</button><button id="layerTimingBtn" type="button">Timing</button><button id="outOfRangeBtn" type="button">Out Range</button><button id="timeRemapBtn" type="button">Time Remap</button></div>',
      '      <div class="button-row runtime-actions"><button id="frameRatesBtn" type="button">FPS</button><button id="resolutionsBtn" type="button">Resolutions</button><button id="durationsBtn" type="button">Durations</button><button id="nestedTimingBtn" type="button">Nested Timing</button><button id="layerBoundsBtn" type="button">Bounds</button></div>',
      '      <div class="button-row runtime-actions"><button id="activeSettingsBtn" type="button">Active Settings</button><button id="activeWorkAreaBtn" type="button">Active Work</button><button id="activeTimingBtn" type="button">Active Timing</button><button id="activeSwitchesBtn" type="button">Active Switches</button><button id="activeEffectsBtn" type="button">Active FX</button></div>',
      '      <div class="button-row runtime-actions"><button id="activeExpressionsBtn" type="button">Active Expr</button><button id="activeTextBtn" type="button">Active Text</button><button id="activeMasksBtn" type="button">Active Masks</button><button id="activeSourcesBtn" type="button">Active Sources</button><button id="activeBoundsBtn" type="button">Active Bounds</button></div>',
      '      <div class="button-row runtime-actions"><button id="selectedSummaryBtn" type="button">Sel Summary</button><button id="selectedTimingBtn" type="button">Sel Timing</button><button id="selectedSwitchesBtn" type="button">Sel Switches</button><button id="selectedEffectsBtn" type="button">Sel FX</button><button id="selectedExpressionsBtn" type="button">Sel Expr</button></div>',
      '      <div class="button-row runtime-actions"><button id="selectedTextBtn" type="button">Sel Text</button><button id="selectedMasksBtn" type="button">Sel Masks</button><button id="selectedSourcesBtn" type="button">Sel Sources</button><button id="selectedBoundsBtn" type="button">Sel Bounds</button><button id="selectedKeyframesBtn" type="button">Sel Keys</button></div>',
      '      <div class="button-row runtime-actions"><button id="copyResultBtn" type="button">Copy Result</button><button id="exportResultTxtBtn" type="button">Export TXT</button><button id="exportResultJsonBtn" type="button">Export JSON</button><button id="exportVisibleLogBtn" type="button">Export Visible</button><button id="clearResultBtn" type="button">Clear Result</button></div>',
      '      <div class="button-row runtime-actions"><button id="exportRuntimeLogBtn" type="button">Runtime Log</button><button id="exportSessionSnapshotBtn" type="button">Session JSON</button><button id="exportSettingsSnapshotBtn" type="button">Settings JSON</button><button id="exportValidationChecklistBtn" type="button">Checklist</button><button id="exportToolIndexBtn" type="button">Tool Index</button></div>',
      '      <div class="button-row runtime-actions"><button id="duplicateCompNamesBtn" type="button">Dup Comps</button><button id="duplicateFootageNamesBtn" type="button">Dup Footage</button><button id="duplicateLayerNamesBtn" type="button">Dup Layers</button><button id="longItemNamesBtn" type="button">Long Items</button><button id="longLayerNamesBtn" type="button">Long Layers</button></div>',
      '      <div class="button-row runtime-actions"><button id="nonAsciiNamesBtn" type="button">Non-ASCII</button><button id="emptyNamesBtn" type="button">Empty Names</button><button id="unusedCompsBtn" type="button">Unused Comps</button><button id="singleLayerCompsBtn" type="button">Single Layer</button><button id="nameSummaryBtn" type="button">Name Summary</button></div>',
      '      <div class="button-row runtime-actions"><button id="runAllDiagnosticsBtn" type="button">Run All Diagnostics</button></div>',
      '      <div class="button-row runtime-actions"><button id="latestAuditBtn" type="button">Latest Audit</button><button id="auditSummaryBtn" type="button">Audit Summary</button><button id="auditFailuresBtn" type="button">Audit Failures</button><button id="auditCoverageBtn" type="button">Audit Coverage</button><button id="auditSelectedBtn" type="button">Audit Selected</button></div>',
      '      <div class="button-row runtime-actions"><button id="auditSideEffectsBtn" type="button">Audit Side Effects</button><button id="auditTextBtn" type="button">Audit Text</button><button id="auditTimelineBtn" type="button">Audit Timeline</button><button id="auditMediaBtn" type="button">Audit Media</button><button id="auditEvidenceBtn" type="button">Audit Evidence</button></div>',
      '      <div class="button-row runtime-actions"><button id="saveAuditBaselineBtn" type="button">Save Baseline</button><button id="auditBaselineSummaryBtn" type="button">Baseline Summary</button><button id="compareAuditBaselineBtn" type="button">Compare Baseline</button><button id="auditCountDriftBtn" type="button">Count Drift</button><button id="auditCoverageDriftBtn" type="button">Coverage Drift</button></div>',
      '      <div class="button-row runtime-actions"><button id="auditSelectedDriftBtn" type="button">Selected Drift</button><button id="auditErrorDriftBtn" type="button">Error Drift</button><button id="exportAuditDiffBtn" type="button">Export Diff</button><button id="auditBaselinePathBtn" type="button">Baseline Path</button><button id="auditBaselineResetGuardBtn" type="button">Baseline Reset Guard</button></div>',
      '      <div class="button-row runtime-actions"><button id="fixtureChecklistBtn" type="button">Fixture Checklist</button><button id="fixtureGapsBtn" type="button">Fixture Gaps</button><button id="fixtureTextBtn" type="button">Fixture Text</button><button id="fixtureMediaBtn" type="button">Fixture Media</button><button id="fixtureTimelineBtn" type="button">Fixture Timeline</button></div>',
      '      <div class="button-row runtime-actions"><button id="fixtureSceneBtn" type="button">Fixture Scene</button><button id="fixtureSelectionBtn" type="button">Fixture Selection</button><button id="fixtureNamingBtn" type="button">Fixture Naming</button><button id="fixtureRisksBtn" type="button">Fixture Risks</button><button id="exportFixturePlanBtn" type="button">Export Fixture Plan</button></div>',
      '      <div class="button-row runtime-actions"><button id="registryOverviewBtn" type="button">Registry Overview</button><button id="registryButtonsBtn" type="button">Registry Buttons</button><button id="registryHandlersBtn" type="button">Registry Handlers</button><button id="registryUnboundBtn" type="button">Registry Unbound</button><button id="registryTagsBtn" type="button">Registry Tags</button></div>',
      '      <div class="button-row runtime-actions"><button id="registryGroupsBtn" type="button">Registry Groups</button><button id="registryMirrorBtn" type="button">Registry Mirror</button><button id="registryDuplicatesBtn" type="button">Registry Duplicates</button><button id="registryFilterMapBtn" type="button">Registry Filter Map</button><button id="exportRegistryBtn" type="button">Export Registry</button></div>',
      '      <div class="button-row runtime-actions"><button id="routeOverviewBtn" type="button">Route Overview</button><button id="routeToolsBtn" type="button">Route Tools</button><button id="routeReadonlyBtn" type="button">Route Readonly</button><button id="routeWriteGuardBtn" type="button">Route Write Guard</button><button id="routeRequiredArgsBtn" type="button">Route Args</button></div>',
      '      <div class="button-row runtime-actions"><button id="routeInitContractBtn" type="button">Route Init</button><button id="routeCheckpointGuardBtn" type="button">Route Checkpoints</button><button id="routePreviewBtn" type="button">Route Preview</button><button id="routeSmokeBtn" type="button">Route Smoke</button><button id="exportRouteMapBtn" type="button">Export Route Map</button></div>',
      '      <div class="button-row runtime-actions"><button id="checkpointUxBtn" type="button">Checkpoint UX</button><button id="checkpointTimelineBtn" type="button">Checkpoint Timeline</button><button id="checkpointPendingBtn" type="button">Checkpoint Pending</button><button id="checkpointInputsBtn" type="button">Checkpoint Inputs</button><button id="checkpointManifestViewBtn" type="button">Checkpoint Manifest View</button></div>',
      '      <div class="button-row runtime-actions"><button id="checkpointManifestRowsBtn" type="button">Checkpoint Manifest Rows</button><button id="checkpointExplicitGuardBtn" type="button">Checkpoint Explicit Guard</button><button id="checkpointRouteGuardBtn" type="button">Checkpoint Route Guard</button><button id="checkpointSmokeBtn" type="button">Checkpoint Smoke</button><button id="exportCheckpointStateBtn" type="button">Export Checkpoint State</button></div>',
      '      <div class="button-row runtime-actions"><button id="previewEvidenceBtn" type="button">Preview Evidence</button><button id="previewFilesBtn" type="button">Preview Files</button><button id="previewLatestBtn" type="button">Preview Latest</button><button id="previewImagesBtn" type="button">Preview Images</button><button id="previewJsonBtn" type="button">Preview JSON</button></div>',
      '      <div class="button-row runtime-actions"><button id="previewPairsBtn" type="button">Preview Pairs</button><button id="previewSizeBtn" type="button">Preview Size</button><button id="previewMissingBtn" type="button">Preview Missing</button><button id="previewHandoffBtn" type="button">Preview Handoff</button><button id="exportPreviewEvidenceBtn" type="button">Export Preview Evidence</button></div>',
      '      <div class="button-row runtime-actions"><button id="runtimeOverviewBtn" type="button">Runtime Overview</button><button id="runtimeDetectionBtn" type="button">Runtime Detection</button><button id="runtimeModelsBtn" type="button">Runtime Models</button><button id="runtimeMcpBtn" type="button">Runtime MCP</button><button id="runtimeBridgeBtn" type="button">Runtime Bridge</button></div>',
      '      <div class="button-row runtime-actions"><button id="runtimeSessionBtn" type="button">Runtime Session</button><button id="runtimePathsBtn" type="button">Runtime Paths</button><button id="runtimeLogTailBtn" type="button">Runtime Log Tail</button><button id="runtimeSmokeBtn" type="button">Runtime Smoke</button><button id="exportRuntimeEvidenceBtn" type="button">Export Runtime Evidence</button></div>',
      '      <div class="button-row runtime-actions"><button id="surfaceOverviewBtn" type="button">Surface Overview</button><button id="surfaceCategoriesBtn" type="button">Surface Categories</button><button id="surfaceLabelsBtn" type="button">Surface Labels</button><button id="surfaceLongLabelsBtn" type="button">Surface Long Labels</button><button id="surfaceDuplicateLabelsBtn" type="button">Surface Duplicate Labels</button></div>',
      '      <div class="button-row runtime-actions"><button id="surfaceFiltersBtn" type="button">Surface Filters</button><button id="surfacePrimaryFlowBtn" type="button">Surface Primary Flow</button><button id="surfaceHiddenBtn" type="button">Surface Hidden</button><button id="surfaceAcceptanceBtn" type="button">Surface Acceptance</button><button id="exportSurfaceReportBtn" type="button">Export Surface Report</button></div>',
      '      <div class="button-row runtime-actions"><button id="acceptanceOverviewBtn" type="button">Acceptance Overview</button><button id="acceptanceAuditBtn" type="button">Acceptance Audit</button><button id="acceptanceFixtureBtn" type="button">Acceptance Fixture</button><button id="acceptanceRuntimeBtn" type="button">Acceptance Runtime</button><button id="acceptanceRegistryBtn" type="button">Acceptance Registry</button></div>',
      '      <div class="button-row runtime-actions"><button id="acceptanceRoutesBtn" type="button">Acceptance Routes</button><button id="acceptanceCheckpointsBtn" type="button">Acceptance Checkpoints</button><button id="acceptancePreviewBtn" type="button">Acceptance Preview</button><button id="acceptanceFinalBtn" type="button">Acceptance Final</button><button id="exportAcceptancePackBtn" type="button">Export Acceptance Pack</button></div>',
      '      <div class="button-row runtime-actions"><input id="exploreCompIdInput" placeholder="Comp ID optional" /><input id="exploreLayerIdInput" placeholder="Layer ID optional" /><input id="propertyQueryInput" placeholder="Property path or query" /></div>',
      '      <div class="button-row runtime-actions"><button id="expressionsBtn" type="button">Expressions</button><button id="propTreeBtn" type="button">Property Tree</button><button id="propsBtn" type="button">Properties</button><button id="capsBtn" type="button">Capabilities</button><button id="keyframesBtn" type="button">Keyframes</button></div>',
      '      <div class="search-row"><input id="searchQueryInput" placeholder="Search project" /><button id="searchBtn" type="button">Search</button></div>',
      field("ExtendScript", '<textarea id="scriptInput" rows="8" placeholder="Manual JSX diagnostic script."></textarea>'),
      '      <div class="button-row runtime-actions"><button id="runBtn" type="button">Run</button><button id="saveBtn" type="button">Save Project</button><input id="checkpointLabel" placeholder="Checkpoint label" /><button id="checkpointBtn" type="button">Create Checkpoint</button><button id="listCheckpointsBtn" type="button">List Checkpoints</button><button id="revertBtn" type="button">Revert Last</button></div>',
      '      <div class="button-row runtime-actions"><input id="revertCheckpointIdInput" placeholder="checkpoint id to revert" /><button id="revertCheckpointBtn" type="button">Revert explicit</button></div>',
      '      <div class="button-row runtime-actions"><input id="pruneCheckpointIdsInput" placeholder="checkpoint id(s), explicit only" /><button id="pruneCheckpointsBtn" type="button">Prune explicit</button></div>',
      '      <div class="button-row runtime-actions"><button id="previewCurrentBtn" type="button">Preview Current</button><input id="previewCountInput" type="number" min="1" max="12" /><button id="previewRangeBtn" type="button">Preview Range</button><input id="previewTimesInput" placeholder="0,1,2" /><button id="previewCustomBtn" type="button">Preview Times</button></div>',
      '      <pre id="toolResultBox" class="output-box">Tool results appear here.</pre>',
      '      <pre id="detectBox" class="output-box">Click Health to inspect the selected model, CEP, AE, and MCP connectivity.</pre>',
      '      <pre id="agentLogBox" class="output-box compact"></pre>',
      '      <pre id="projectContextBox" class="output-box compact"></pre>',
      '      <pre id="runtimeLogBox" class="output-box compact"></pre>',
      '      <div id="previewGallery" class="preview-gallery"></div>',
      '      <div id="checkpointSummary" class="status-line">Session checkpoint state appears here.</div>',
      '      <div id="checkpointTimeline" class="checkpoint-timeline"></div>',
      '      <div id="checkpointManifestSummary" class="status-line">AE manifest checkpoint state appears here.</div>',
      '      <div id="checkpointManifestList" class="checkpoint-timeline"></div>',
      '    </section>',
      '  </main>',
      '  <div class="debug-sink" hidden><select id="sessionSelect"></select><div id="statusBox"></div><div id="outputBox"></div><pre id="outputRawBox"></pre></div>',
      '</div>'
    ].join("");
  }

  function mount() {
    injectStylesheet(resolveUrl("./settings.css"));
    render();
    var workflowScript = document.createElement("script");
    workflowScript.src = resolveUrl("./atom-settings-workflow.js");
    workflowScript.async = false;
    document.body.appendChild(workflowScript);
    scheduleAppScriptLoad();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
