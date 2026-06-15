(function () {
  var MCP_AGENT_FLAT_TOOL_ORDER = [
    "initialize_session",
    "run_extendscript",
    "revert_checkpoint",
    "list_checkpoints",
    "prune_checkpoints",
    "project_overview",
    "list_layers",
    "list_selected_layers",
    "selected_edit_context",
    "list_footage",
    "list_missing_footage",
    "get_expressions",
    "get_properties",
    "inspect_property_capabilities",
    "scan_property_tree",
    "get_keyframes",
    "search_project",
    "preview_frames",
    "create_skill",
    "edit_skill",
    "use_skill",
    "generate_image",
    "import_local_assets",
    "save_custom_panel_schema",
    "list_custom_panels",
    "open_custom_panel_slot"
  ];

  function indexToolsByName(tools) {
    var map = {};
    var list = Array.isArray(tools) ? tools : [];
    for (var i = 0; i < list.length; i++) {
      var tool = list[i];
      if (tool && tool.name) map[String(tool.name)] = tool;
    }
    return map;
  }

  function cloneTool(tool) {
    try { return JSON.parse(JSON.stringify(tool)); } catch (_) { return tool; }
  }

  function sanitizeRunExtendScriptTool(tool) {
    var copy = cloneTool(tool);
    if (!copy || copy.name !== "run_extendscript") return copy;
    copy.description = "Execute ExtendScript in AE with checkpoint, diff, diagnostics, and default post-run preview evidence. Destructive removal requires explicit scoped ids and confirmDestructive=true.";
    return copy;
  }

  window.TaoAtomBuildMcpAgentFlatToolList = function () {
    var full = typeof window.TaoAtomBuildMcpToolList === "function" ? window.TaoAtomBuildMcpToolList() : [];
    var byName = indexToolsByName(full);
    var out = [];
    for (var i = 0; i < MCP_AGENT_FLAT_TOOL_ORDER.length; i++) {
      var name = MCP_AGENT_FLAT_TOOL_ORDER[i];
      var tool = byName[name];
      if (!tool) continue;
      out.push(name === "run_extendscript" ? sanitizeRunExtendScriptTool(tool) : cloneTool(tool));
    }
    return out;
  };

  window.TaoAtomMcpAgentFlatToolOrder = MCP_AGENT_FLAT_TOOL_ORDER.slice();
})();
