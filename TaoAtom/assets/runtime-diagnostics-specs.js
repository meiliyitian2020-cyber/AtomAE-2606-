(function () {
  window.TaoAtomBuildDiagnosticToolSpecs = function (ctx) {
    ctx = ctx || {};
    var bridge = ctx.bridge;
    var enrichFontsWithCepFallback = ctx.enrichFontsWithCepFallback;
    var panelToolHealthText = ctx.panelToolHealthText;
    var duplicateIdsText = ctx.duplicateIdsText;
    var missingHandlersText = ctx.missingHandlersText;
    var hiddenToolsText = ctx.hiddenToolsText;
    var tagSummaryText = ctx.tagSummaryText;
    var outputHealthText = ctx.outputHealthText;
    var cepNodeHealthText = ctx.cepNodeHealthText;
    var bridgeStateText = ctx.bridgeStateText;
    var exportDirText = ctx.exportDirText;
    var panelVersionText = ctx.panelVersionText;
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
    return buildDiagnosticToolSpecs();
  };
})();
