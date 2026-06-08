(function () {
  var recipes = {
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

  window.TaoAtomBuildAeEditRecipe = function (kind) {
    var key = String(kind || "").toLowerCase().trim();
    if (!key || !recipes[key]) {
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
    return recipes[key].join("\n");
  };
})();
