(function () {
  window.TaoAtomDefaultSkills = [
    {
      id: "builtin-project-organizer",
      name: "Project organizer",
      description: "Organize AE project structure, naming, footage references, and comp hierarchy after reading project state first.",
      instructions: "Call initialize_session first. Read overview, folders, footage, missing footage, comps, and layers. Propose a safe plan before changes. Only mutate after clear user intent. Create checkpoint before mutation and preview afterward."
    },
    {
      id: "builtin-text-layout",
      name: "Text layout",
      description: "Improve text-layer hierarchy, font size, position, alignment, color, readability, and simple text motion.",
      instructions: "Read active_comp_text, selected_layer_text, or list_text_layers first. Prefer selected text layers. For text, color, position, or animation changes, use run_extendscript and then preview_frames."
    },
    {
      id: "builtin-layer-naming",
      name: "Layer naming",
      description: "Inspect and improve consistency of layer, comp, and footage naming.",
      instructions: "Use naming diagnostics and list_layers first. For rename work, list a mapping table before execution. Only execute after clear user confirmation. Create checkpoint first and output diff afterward."
    },
    {
      id: "builtin-comp-diagnostics",
      name: "Composition diagnostics",
      description: "Analyze active comp layers, expressions, keyframes, masks, parenting, audio, and timing ranges.",
      instructions: "Call initialize_session, then use active_comp_*, selected_layer_*, get_expressions, and get_keyframes as needed. Return a plain user-facing summary and actionable suggestions."
    },
    {
      id: "builtin-render-preflight",
      name: "Render preflight",
      description: "Check missing footage, expression errors, render queue, time ranges, comp settings, and hidden render risks before output.",
      instructions: "Read missing footage, expression errors, render queue, comp settings, work areas, duration, and out-of-range layers. Do not mutate the project unless the user explicitly asks to fix an item."
    }
  ];
})();
