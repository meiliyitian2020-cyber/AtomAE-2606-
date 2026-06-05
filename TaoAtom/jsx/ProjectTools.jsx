// Project exploration helpers adapted from the original Atom tool layer.
// Exposes:
//   atom_projectOverview()
//   atom_listLayers(optionsJson)
//   atom_getExpressions(optionsJson)
//   atom_scanPropertyTree(optionsJson)
//   atom_getProperties(optionsJson)
//   atom_inspectPropertyCapabilities(optionsJson)
//   atom_getKeyframes(optionsJson)
//   atom_searchProject(optionsJson)
//   atom_listCompositions(optionsJson)
//   atom_listFootageItems(optionsJson)
//   atom_listMissingFootage(optionsJson)
//   atom_listTextLayers(optionsJson)
//   atom_listEffectUsage(optionsJson)
//   atom_listMarkers(optionsJson)
//   atom_listRenderQueue(optionsJson)
//   atom_listProjectFolders(optionsJson)
//   atom_listSelectedLayers(optionsJson)
//   atom_projectStats(optionsJson)
//   atom_layerTypeSummary(optionsJson)
//   atom_listPrecompUsage(optionsJson)
//   atom_listExpressionErrors(optionsJson)
//   atom_listDisabledLayers(optionsJson)
//   atom_listLockedShyLayers(optionsJson)
//   atom_list3DLayersCamerasLights(optionsJson)
//   atom_listParentingTrackMattes(optionsJson)
//   atom_listAudioLayers(optionsJson)
//   atom_listMasks(optionsJson)
//   atom_listNullLayers(optionsJson)
//   atom_listAdjustmentLayers(optionsJson)
//   atom_listGuideLayers(optionsJson)
//   atom_listTimeStretchedLayers(optionsJson)
//   atom_listBlendModes(optionsJson)
//   atom_listLabelColors(optionsJson)
//   atom_listMotionBlurLayers(optionsJson)
//   atom_listCollapseTransforms(optionsJson)
//   atom_listLayerComments(optionsJson)
//   atom_listProjectPaths(optionsJson)
//   atom_listFootageUsage(optionsJson)
//   atom_listUnusedFootage(optionsJson)
//   atom_listDuplicateFootagePaths(optionsJson)
//   atom_listProxyFootage(optionsJson)
//   atom_listImageSequences(optionsJson)
//   atom_listFootageAlpha(optionsJson)
//   atom_listCompDependencies(optionsJson)
//   atom_listCompConsumers(optionsJson)
//   atom_listLayerSources(optionsJson)
//   atom_listSolids(optionsJson)
//   atom_listCompSettings(optionsJson)
//   atom_listWorkAreas(optionsJson)
//   atom_listLayerTiming(optionsJson)
//   atom_listOutOfRangeLayers(optionsJson)
//   atom_listTimeRemapLayers(optionsJson)
//   atom_listFrameRateSummary(optionsJson)
//   atom_listResolutionSummary(optionsJson)
//   atom_listDurationSummary(optionsJson)
//   atom_listNestedCompTiming(optionsJson)
//   atom_listLayerBounds(optionsJson)
//   atom_activeCompSettings(optionsJson)
//   atom_activeCompWorkArea(optionsJson)
//   atom_activeCompLayerTiming(optionsJson)
//   atom_activeCompLayerSwitches(optionsJson)
//   atom_activeCompEffects(optionsJson)
//   atom_activeCompExpressions(optionsJson)
//   atom_activeCompText(optionsJson)
//   atom_activeCompMasks(optionsJson)
//   atom_activeCompSources(optionsJson)
//   atom_activeCompBounds(optionsJson)
//   atom_selectedLayerSummary(optionsJson)
//   atom_selectedLayerTiming(optionsJson)
//   atom_selectedLayerSwitches(optionsJson)
//   atom_selectedLayerEffects(optionsJson)
//   atom_selectedLayerExpressions(optionsJson)
//   atom_selectedLayerText(optionsJson)
//   atom_selectedLayerMasks(optionsJson)
//   atom_selectedLayerSources(optionsJson)
//   atom_selectedLayerBounds(optionsJson)
//   atom_selectedLayerKeyframes(optionsJson)
//   atom_listDuplicateCompNames(optionsJson)
//   atom_listDuplicateFootageNames(optionsJson)
//   atom_listDuplicateLayerNames(optionsJson)
//   atom_listLongItemNames(optionsJson)
//   atom_listLongLayerNames(optionsJson)
//   atom_listNonAsciiNames(optionsJson)
//   atom_listEmptyNameItems(optionsJson)
//   atom_listUnusedComps(optionsJson)
//   atom_listSingleLayerComps(optionsJson)
//   atom_listNameSummary(optionsJson)

function __atom_fmtTime(seconds) {
    var s = Number(seconds);
    if (!isFinite(s)) s = 0;
    return (Math.round(s * 100) / 100).toString();
}

function __atom_roundNumber(value, digits) {
    var n = Number(value);
    var p = Math.pow(10, digits || 2);
    if (!isFinite(n)) return 0;
    return Math.round(n * p) / p;
}

function __atom_safeString(value) {
    if (value === null || value === undefined) return "";
    try { return String(value); } catch (_) {}
    return "";
}

function __atom_formatValue(value) {
    if (value === null) return "null";
    if (value === undefined) return "undefined";
    if (typeof value === "number") return String(__atom_roundNumber(value, 3));
    if (typeof value === "boolean") return value ? "true" : "false";
    if (typeof value === "string") return value;
    if (value instanceof Array) {
        var parts = [];
        for (var i = 0; i < value.length; i++) {
            parts.push(__atom_formatValue(value[i]));
        }
        return "[" + parts.join(", ") + "]";
    }
    try { return value.toString(); } catch (_) {}
    return "[unavailable]";
}

function __atom_getLayerType(layer) {
    try {
        if (layer instanceof CameraLayer) return "camera";
    } catch (_) {}
    try {
        if (layer instanceof LightLayer) return "light";
    } catch (_) {}
    try {
        if (layer.nullLayer === true) return "null";
    } catch (_) {}
    try {
        if (layer instanceof ShapeLayer) return "shape";
    } catch (_) {}
    try {
        if (layer.property && layer.property("ADBE Text Properties")) return "text";
    } catch (_) {}
    try {
        if (layer.adjustmentLayer === true) return "adjustment";
    } catch (_) {}
    return "av";
}

function __atom_propHasKeyframes(prop, depth) {
    if (!prop || depth > 8) return false;
    try {
        if (prop.propertyType === PropertyType.PROPERTY) {
            return (prop.numKeys || 0) > 0;
        }
    } catch (_) {}
    try {
        var total = prop.numProperties || 0;
        for (var i = 1; i <= total; i++) {
            var child = null;
            try { child = prop.property(i); } catch (_) { child = null; }
            if (child && __atom_propHasKeyframes(child, depth + 1)) return true;
        }
    } catch (_) {}
    return false;
}

function __atom_getLayerFxCount(layer) {
    try {
        var parade = layer.property("ADBE Effect Parade");
        if (parade) return parade.numProperties || 0;
    } catch (_) {}
    return 0;
}

function __atom_resolveComp(compId) {
    var comp = null;
    if (typeof compId === "number" && isFinite(compId)) {
        try { comp = app.project.itemByID(compId); } catch (_) { comp = null; }
    }
    if (!comp) {
        try {
            if (app.project.activeItem && (app.project.activeItem instanceof CompItem)) {
                comp = app.project.activeItem;
            }
        } catch (_) {}
    }
    if (!comp) {
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = null;
            try { item = app.project.item(i); } catch (_) { item = null; }
            if (item && item instanceof CompItem) {
                comp = item;
                break;
            }
        }
    }
    return (comp && comp instanceof CompItem) ? comp : null;
}

function __atom_findLayerById(comp, layerId) {
    if (!comp || !layerId) return null;
    for (var i = 1; i <= (comp.numLayers || 0); i++) {
        var layer = null;
        try { layer = comp.layer(i); } catch (_) { layer = null; }
        if (!layer) continue;
        try {
            if (layer.id === layerId) return layer;
        } catch (_) {}
    }
    return null;
}

function __atom_getLayerTargets(comp, layerIds) {
    var layers = [];
    var i;
    if (layerIds && layerIds.length) {
        for (i = 0; i < layerIds.length; i++) {
            var target = __atom_findLayerById(comp, Number(layerIds[i]));
            if (target) layers.push(target);
        }
        return layers;
    }
    for (i = 1; i <= (comp.numLayers || 0); i++) {
        try { layers.push(comp.layer(i)); } catch (_) {}
    }
    return layers;
}

function __atom_getPropertyMatchPath(prop) {
    var parts = [];
    var current = prop;
    while (current) {
        try {
            if (current.matchName) parts.unshift(String(current.matchName));
        } catch (_) {}
        try { current = current.parentProperty; } catch (_) { current = null; }
    }
    return parts.join(" > ");
}

function __atom_findChildProperty(container, segment) {
    if (!container || !segment) return null;
    var wanted = String(segment).replace(/^\s+|\s+$/g, "");
    var total = 0;
    try { total = container.numProperties || 0; } catch (_) { total = 0; }
    for (var i = 1; i <= total; i++) {
        var child = null;
        try { child = container.property(i); } catch (_) { child = null; }
        if (!child) continue;
        var matchName = "";
        var name = "";
        try { matchName = String(child.matchName || ""); } catch (_) { matchName = ""; }
        try { name = String(child.name || ""); } catch (_) { name = ""; }
        if (matchName === wanted || name === wanted) return child;
    }
    return null;
}

function __atom_findPropertyByPath(container, propPath) {
    if (!container || !propPath) return container;
    var path = String(propPath).replace(/^\s+|\s+$/g, "");
    if (!path) return container;
    var parts = path.split(">");
    var current = container;
    for (var i = 0; i < parts.length; i++) {
        var segment = String(parts[i] || "").replace(/^\s+|\s+$/g, "");
        if (!segment) continue;
        current = __atom_findChildProperty(current, segment);
        if (!current) return null;
    }
    return current;
}

function __atom_walkProperties(container, visitor, depth, maxDepth, parentPath) {
    if (!container) return;
    var total = 0;
    try { total = container.numProperties || 0; } catch (_) { total = 0; }
    for (var i = 1; i <= total; i++) {
        var child = null;
        try { child = container.property(i); } catch (_) { child = null; }
        if (!child) continue;

        var segment = "";
        try { segment = String(child.matchName || child.name || ("#" + i)); } catch (_) { segment = "#" + i; }
        var path = parentPath ? (parentPath + " > " + segment) : segment;

        visitor(child, path, depth + 1);

        var childCount = 0;
        try { childCount = child.numProperties || 0; } catch (_) { childCount = 0; }
        if (childCount > 0 && depth + 1 < maxDepth) {
            __atom_walkProperties(child, visitor, depth + 1, maxDepth, path);
        }
    }
}

function __atom_matchText(haystack, needle) {
    var h = __atom_safeString(haystack).toLowerCase();
    var n = __atom_safeString(needle).toLowerCase();
    if (!n) return true;
    return h.indexOf(n) !== -1;
}

function __atom_collectExpressionRows(comp, layerIds, propFilter) {
    var rows = [];
    var layers = __atom_getLayerTargets(comp, layerIds);
    for (var i = 0; i < layers.length; i++) {
        var layer = layers[i];
        __atom_walkProperties(layer, function (prop, path) {
            var expr = "";
            var canSet = false;
            try { canSet = prop.canSetExpression === true; } catch (_) { canSet = false; }
            if (!canSet) return;
            try { expr = String(prop.expression || ""); } catch (_) { expr = ""; }
            if (!expr) return;
            if (propFilter && !__atom_matchText(path, propFilter) && !__atom_matchText(expr, propFilter)) return;
            rows.push({
                layerId: (function () { try { return layer.id; } catch (_) { return -1; } })(),
                layerName: layer.name || "",
                path: path,
                expression: expr,
                error: (function () { try { return String(prop.expressionError || ""); } catch (_) { return ""; } })()
            });
        }, 0, 12, "");
    }
    return rows;
}

function __atom_collectExpressionIssues(comp) {
    var rows = [];
    if (!comp) return rows;
    var layers = __atom_getLayerTargets(comp, null);
    for (var i = 0; i < layers.length; i++) {
        var layer = layers[i];
        __atom_walkProperties(layer, function (prop, path) {
            var canSet = false;
            var enabled = false;
            var err = "";
            try { canSet = prop.canSetExpression === true; } catch (_) { canSet = false; }
            if (!canSet) return;
            try { enabled = prop.expressionEnabled === true; } catch (_) { enabled = false; }
            if (!enabled) return;
            try { err = String(prop.expressionError || ""); } catch (_) { err = ""; }
            if (!err) return;
            rows.push({
                key: String(comp.id) + "|" + String(layer.id) + "|" + path,
                compId: comp.id,
                compName: comp.name || "",
                layerId: layer.id,
                layerName: layer.name || "",
                path: path,
                error: err
            });
        }, 0, 12, "");
    }
    return rows;
}

function __atom_scanPropertyTreeRows(comp, layerIds, startPath, depth, offset, limit, query) {
    var rows = [];
    var layers = __atom_getLayerTargets(comp, layerIds);
    var maxDepth = Math.max(1, Number(depth || 3));
    var search = __atom_safeString(query).toLowerCase();

    for (var i = 0; i < layers.length; i++) {
        var layer = layers[i];
        var root = layer;
        var prefix = "";
        if (startPath) {
            root = __atom_findPropertyByPath(layer, startPath);
            prefix = __atom_safeString(startPath);
        }
        if (!root) continue;
        __atom_walkProperties(root, function (prop, path, rowDepth) {
            var fullPath = prefix && path.indexOf(prefix) !== 0 ? (prefix + " > " + path) : path;
            if (search && fullPath.toLowerCase().indexOf(search) === -1) return;
            rows.push({
                layerId: (function () { try { return layer.id; } catch (_) { return -1; } })(),
                path: fullPath,
                isGroup: (function () { try { return (prop.numProperties || 0) > 0; } catch (_) { return false; } })(),
                isReadOnly: (function () {
                    try { return prop.propertyType !== PropertyType.PROPERTY || prop.propertyValueType === PropertyValueType.NO_VALUE; } catch (_) { return false; }
                })(),
                depth: rowDepth
            });
        }, 0, maxDepth + 1, prefix);
    }

    var pageOffset = Math.max(0, Number(offset || 0));
    var pageLimit = Math.max(1, Math.min(500, Number(limit || 100)));
    return {
        total: rows.length,
        rows: rows.slice(pageOffset, pageOffset + pageLimit),
        offset: pageOffset,
        limit: pageLimit
    };
}

function __atom_collectPropertyValues(comp, layerIds, query, limit) {
    var rows = [];
    var layers = __atom_getLayerTargets(comp, layerIds);
    var maxRows = Math.max(1, Math.min(500, Number(limit || 120)));
    for (var i = 0; i < layers.length; i++) {
        var layer = layers[i];
        __atom_walkProperties(layer, function (prop, path) {
            if (rows.length >= maxRows) return;
            try {
                if (prop.propertyType !== PropertyType.PROPERTY) return;
            } catch (_) {
                return;
            }
            if (query && !__atom_matchText(path, query) && !__atom_matchText(prop.name, query)) return;
            var valueText = "-";
            try { valueText = __atom_formatValue(prop.value); } catch (_) { valueText = "[unavailable]"; }
            rows.push({
                layerId: (function () { try { return layer.id; } catch (_) { return -1; } })(),
                path: path,
                value: valueText,
                keys: (function () { try { return prop.numKeys || 0; } catch (_) { return 0; } })()
            });
        }, 0, 12, "");
        if (rows.length >= maxRows) break;
    }
    return rows;
}

function __atom_interpLabel(kind) {
    try {
        if (kind === KeyframeInterpolationType.LINEAR) return "linear";
        if (kind === KeyframeInterpolationType.BEZIER) return "bezier";
        if (kind === KeyframeInterpolationType.HOLD) return "hold";
    } catch (_) {}
    return String(kind);
}

function __atom_easeSummary(prop, keyIndex, incoming) {
    try {
        var arr = incoming ? prop.keyInTemporalEase(keyIndex) : prop.keyOutTemporalEase(keyIndex);
        if (arr && arr.length > 0) {
            return __atom_roundNumber(arr[0].speed, 2) + "/" + __atom_roundNumber(arr[0].influence, 2);
        }
    } catch (_) {}
    return "-";
}

function __atom_collectAnimatedProps(layer, rows) {
    __atom_walkProperties(layer, function (prop, path) {
        var keyCount = 0;
        try {
            if (prop.propertyType !== PropertyType.PROPERTY) return;
            keyCount = prop.numKeys || 0;
        } catch (_) { keyCount = 0; }
        if (keyCount > 0) {
            rows.push({
                layerId: (function () { try { return layer.id; } catch (_) { return -1; } })(),
                layerName: layer.name || "",
                path: path,
                keys: keyCount,
                prop: prop
            });
        }
    }, 0, 12, "");
}

function atom_projectOverview() {
    try {
        if (!app || !app.project) return "No active project";

        var lines = [];
        var activeComp = __atom_resolveComp(null);
        if (activeComp) {
            lines.push('Active Composition: "' + activeComp.name + '" [ID:' + activeComp.id + '] (' +
                activeComp.width + 'x' + activeComp.height + ', ' +
                __atom_fmtTime(activeComp.duration) + 's, ' +
                __atom_fmtTime(activeComp.frameRate) + 'fps)');
        } else {
            lines.push("No active composition");
        }

        var comps = [];
        var solids = {};
        var footage = [];
        var folders = [];
        for (var i = 1; i <= app.project.items.length; i++) {
            var item = null;
            try { item = app.project.item(i); } catch (_) { item = null; }
            if (!item) continue;
            try {
                if (item instanceof CompItem) {
                    comps.push(item);
                } else if (item instanceof FolderItem) {
                    folders.push(item);
                } else if (item instanceof FootageItem) {
                    var src = null;
                    try { src = item.mainSource; } catch (_) { src = null; }
                    if (src instanceof SolidSource) {
                        var c = src.color;
                        var key = item.width + "x" + item.height + "|" +
                            Math.round(c[0] * 255) + "," + Math.round(c[1] * 255) + "," + Math.round(c[2] * 255);
                        if (!solids[key]) solids[key] = { w: item.width, h: item.height, color: c, names: [] };
                        solids[key].names.push(item.name);
                    } else {
                        footage.push(item);
                    }
                }
            } catch (_) {}
        }

        if (comps.length > 0) {
            lines.push("");
            lines.push("Compositions (" + comps.length + "):");
            for (i = 0; i < comps.length; i++) {
                var comp = comps[i];
                lines.push('- [ID:' + comp.id + '] "' + comp.name + '" (' + comp.width + 'x' + comp.height + ', ' +
                    __atom_fmtTime(comp.duration) + 's, ' + (comp.numLayers || 0) + ' layers)');
            }
        }

        var solidKeys = [];
        for (var sk in solids) {
            if (solids.hasOwnProperty(sk)) solidKeys.push(sk);
        }
        if (solidKeys.length > 0) {
            lines.push("");
            lines.push("Solids (" + solidKeys.length + " unique):");
            for (i = 0; i < solidKeys.length; i++) {
                var solid = solids[solidKeys[i]];
                lines.push('- ' + solid.w + 'x' + solid.h + ' rgb(' +
                    Math.round(solid.color[0] * 255) + ',' +
                    Math.round(solid.color[1] * 255) + ',' +
                    Math.round(solid.color[2] * 255) + ') names=' + solid.names.join(', '));
            }
        }

        if (footage.length > 0) {
            lines.push("");
            lines.push("Footage (" + footage.length + "):");
            for (i = 0; i < footage.length; i++) {
                lines.push('- [ID:' + footage[i].id + '] "' + footage[i].name + '"');
            }
        }

        if (folders.length > 0) {
            lines.push("");
            lines.push("Folders (" + folders.length + "):");
            for (i = 0; i < folders.length; i++) {
                lines.push('- [ID:' + folders[i].id + '] "' + folders[i].name + '"');
            }
        }

        return lines.join("\n");
    } catch (e) {
        return "ERROR: " + e.toString();
    }
}

function atom_listLayers(optionsJson) {
    try {
        var opts = {};
        try { opts = optionsJson ? JSON.parse(optionsJson) : {}; } catch (_) { opts = {}; }
        if (!app || !app.project) return "No active project";

        var comp = __atom_resolveComp((typeof opts.compId === "number") ? opts.compId : null);
        if (!comp) return "No active composition";

        var totalLayers = comp.numLayers || 0;
        var pageOffset = Math.max(0, Number(opts.offset || 0));
        var pageLimit = Math.max(1, Math.min(500, Number(opts.limit || 100)));
        var endIndex = pageOffset + pageLimit;
        if (endIndex > totalLayers) endIndex = totalLayers;

        var lines = [];
        lines.push('Comp: "' + comp.name + '" [ID:' + comp.id + '] (' + totalLayers + ' layers, ' + __atom_fmtTime(comp.duration) + 's)');
        lines.push("Page: offset=" + pageOffset + " limit=" + pageLimit + " returned=" + (endIndex - pageOffset) +
            " total=" + totalLayers + " hasMore=" + (endIndex < totalLayers ? "Y" : "N"));
        if (endIndex < totalLayers) {
            lines.push("More layers available. If needed, call list_layers with offset=" + endIndex + " limit=" + pageLimit + " to continue.");
        }
        lines.push("id | name | type | state | fx");

        for (var i = pageOffset + 1; i <= endIndex; i++) {
            var layer = comp.layers[i];
            var state = [];
            var hasAnim = false;
            try {
                var topCount = layer.numProperties || 0;
                for (var t = 1; t <= topCount && !hasAnim; t++) {
                    var topProp = null;
                    try { topProp = layer.property(t); } catch (_) { topProp = null; }
                    if (topProp && __atom_propHasKeyframes(topProp, 0)) hasAnim = true;
                }
            } catch (_) {}
            try { if (layer.enabled === false) state.push("disabled"); } catch (_) {}
            try { if (layer.locked === true) state.push("locked"); } catch (_) {}
            try { if (layer.threeDLayer === true) state.push("3D"); } catch (_) {}
            if (hasAnim) state.push("KF");
            try {
                var parentLayer = layer.parent;
                if (parentLayer) state.push("parent:" + parentLayer.index);
            } catch (_) {}
            try {
                if (layer.inPoint > 0.001) state.push("in:" + __atom_fmtTime(layer.inPoint) + "s");
                if (layer.outPoint < comp.duration - 0.001) state.push("out:" + __atom_fmtTime(layer.outPoint) + "s");
            } catch (_) {}

            lines.push(layer.id + " | " + layer.name + " | " + __atom_getLayerType(layer) +
                " | " + (state.length ? state.join(", ") : "-") +
                " | " + (__atom_getLayerFxCount(layer) || "-"));
        }

        return lines.join("\n");
    } catch (e) {
        return "ERROR: " + e.toString();
    }
}

function atom_getExpressions(optionsJson) {
    try {
        var opts = {};
        try { opts = optionsJson ? JSON.parse(optionsJson) : {}; } catch (_) { opts = {}; }
        var comp = __atom_resolveComp((typeof opts.compId === "number") ? opts.compId : null);
        if (!comp) return "Error: No active composition";
        var rows = __atom_collectExpressionRows(comp, opts.layerIds || null, opts.prop || opts.query || "");
        var lines = ['Comp: "' + comp.name + '" | Expressions: ' + rows.length];
        if (!rows.length) return lines.join("\n");

        var currentLayerId = null;
        for (var i = 0; i < rows.length; i++) {
            var row = rows[i];
            if (currentLayerId !== row.layerId) {
                currentLayerId = row.layerId;
                lines.push('Layer ' + row.layerId + ' "' + row.layerName + '"');
            }
            lines.push("  " + row.path + " = " + row.expression.replace(/\r?\n/g, " "));
            if (row.error) lines.push("    ERROR: " + row.error);
        }
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_scanPropertyTree(optionsJson) {
    try {
        var opts = {};
        try { opts = optionsJson ? JSON.parse(optionsJson) : {}; } catch (_) { opts = {}; }
        var comp = __atom_resolveComp((typeof opts.compId === "number") ? opts.compId : null);
        if (!comp) return "Error: No active composition";

        var layerIds = null;
        if (opts.layerId) layerIds = [opts.layerId];
        else if (opts.layerIds && opts.layerIds.length) layerIds = opts.layerIds;

        var result = __atom_scanPropertyTreeRows(comp, layerIds, opts.path || "", opts.depth || 3, opts.offset || 0, opts.limit || 100, opts.query || "");
        var lines = [];
        lines.push('Comp: "' + comp.name + '" | Depth: ' + Math.max(1, Number(opts.depth || 3)) + ' | Offset: ' + result.offset + ' | Limit: ' + result.limit + ' | Returned: ' + result.rows.length + ' | Total: ' + result.total);
        if (opts.path) lines.push("Path: " + opts.path);
        if (opts.query) lines.push('Query: "' + opts.query + '"');
        for (var i = 0; i < result.rows.length; i++) {
            var row = result.rows[i];
            lines.push('[' + row.layerId + '] ' + row.path + (row.isGroup ? ' [GROUP]' : ' [PROP]') + (row.isReadOnly ? ' [READONLY]' : ''));
        }
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_getProperties(optionsJson) {
    try {
        var opts = {};
        try { opts = optionsJson ? JSON.parse(optionsJson) : {}; } catch (_) { opts = {}; }
        var comp = __atom_resolveComp((typeof opts.compId === "number") ? opts.compId : null);
        if (!comp) return "Error: No active composition";
        var layerIds = null;
        if (opts.layerId) layerIds = [opts.layerId];
        else if (opts.layerIds && opts.layerIds.length) layerIds = opts.layerIds;

        var query = opts.query || opts.path || "";
        var rows = __atom_collectPropertyValues(comp, layerIds, query, opts.limit || 120);
        var lines = ['Comp: "' + comp.name + '" | Query: "' + query + '" | Results: ' + rows.length];
        for (var i = 0; i < rows.length; i++) {
            lines.push("[" + rows[i].layerId + "] " + rows[i].path + " = " + rows[i].value + " (" + rows[i].keys + " keys)");
        }
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_inspectPropertyCapabilities(optionsJson) {
    try {
        var opts = {};
        try { opts = optionsJson ? JSON.parse(optionsJson) : {}; } catch (_) { opts = {}; }
        var comp = __atom_resolveComp((typeof opts.compId === "number") ? opts.compId : null);
        if (!comp) return "Error: No active composition";
        var layer = opts.layerId ? __atom_findLayerById(comp, Number(opts.layerId)) : null;
        if (!layer) layer = __atom_getLayerTargets(comp, null)[0];
        if (!layer) return "Error: No layer found";
        if (!opts.path) return "Error: path is required";

        var prop = __atom_findPropertyByPath(layer, opts.path);
        if (!prop) return "Error: Property not found";

        var lines = [];
        lines.push('COMP [' + comp.id + '] "' + comp.name + '"');
        lines.push('LAYER [' + layer.id + '] "' + layer.name + '"');
        lines.push("PROP " + opts.path);
        lines.push("NAME " + __atom_safeString(prop.name || ""));
        lines.push("CAPS readOnly=" + ((function () {
            try { return prop.propertyType !== PropertyType.PROPERTY || prop.propertyValueType === PropertyValueType.NO_VALUE; } catch (_) { return false; }
        })() ? "true" : "false") +
            " canVaryOverTime=" + ((function () { try { return prop.canVaryOverTime === true; } catch (_) { return false; } })() ? "true" : "false") +
            " expression=" + ((function () { try { return prop.canSetExpression === true; } catch (_) { return false; } })() ? "true" : "false") +
            " dimensionsSeparated=" + ((function () { try { return prop.dimensionsSeparated === true; } catch (_) { return false; } })() ? "true" : "false"));
        lines.push("RANGE min=" + ((function () { try { return prop.hasMin ? __atom_formatValue(prop.minValue) : "-"; } catch (_) { return "-"; } })()) +
            " max=" + ((function () { try { return prop.hasMax ? __atom_formatValue(prop.maxValue) : "-"; } catch (_) { return "-"; } })()));
        lines.push("VALUE " + ((function () { try { return __atom_formatValue(prop.value); } catch (_) { return "[unavailable]"; } })()));
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_getKeyframes(optionsJson) {
    try {
        var opts = {};
        try { opts = optionsJson ? JSON.parse(optionsJson) : {}; } catch (_) { opts = {}; }
        var comp = __atom_resolveComp((typeof opts.compId === "number") ? opts.compId : null);
        if (!comp) return "Error: No active composition";

        var layer = opts.layerId ? __atom_findLayerById(comp, Number(opts.layerId)) : null;
        var layerIds = (opts.layerIds && opts.layerIds.length) ? opts.layerIds : null;
        var propPath = opts.prop || opts.path || "";

        if (!propPath) {
            var lines = ['Comp: "' + comp.name + '" | Mode: scan'];
            var layers = __atom_getLayerTargets(comp, layer ? [layer.id] : layerIds);
            var totalAnimatedProps = 0;
            for (var i = 0; i < layers.length; i++) {
                var layerRows = [];
                __atom_collectAnimatedProps(layers[i], layerRows);
                if (!layerRows.length) continue;
                totalAnimatedProps += layerRows.length;
                lines.push('Layer ' + layers[i].id + ' "' + layers[i].name + '" - ' + layerRows.length + ' animated properties');
                for (var j = 0; j < layerRows.length; j++) {
                    lines.push("  " + layerRows[j].path + " (" + layerRows[j].keys + " keys)");
                }
            }
            if (totalAnimatedProps === 0) lines.push("No animated properties found.");
            return lines.join("\n");
        }

        if (!layer) layer = __atom_getLayerTargets(comp, null)[0];
        if (!layer) return "Error: No layer found";

        var prop = __atom_findPropertyByPath(layer, propPath);
        if (!prop) return "Error: Property not found";

        var detailLines = ['Comp: "' + comp.name + '" | Prop: ' + propPath + " | Mode: detail"];
        var keyCount = 0;
        try { keyCount = prop.numKeys || 0; } catch (_) { keyCount = 0; }
        detailLines.push('Layer ' + layer.id + ' "' + layer.name + '" - ' + propPath + ' (' + keyCount + ' keys)');
        detailLines.push("  idx | time | value | inInterp | outInterp | easeIn | easeOut");
        for (var k = 1; k <= keyCount; k++) {
            detailLines.push("  " + k +
                " | " + __atom_fmtTime((function () { try { return prop.keyTime(k); } catch (_) { return 0; } })()) +
                " | " + (function () { try { return __atom_formatValue(prop.keyValue(k)); } catch (_) { return "[unavailable]"; } })() +
                " | " + __atom_interpLabel((function () { try { return prop.keyInInterpolationType(k); } catch (_) { return "-"; } })()) +
                " | " + __atom_interpLabel((function () { try { return prop.keyOutInterpolationType(k); } catch (_) { return "-"; } })()) +
                " | " + __atom_easeSummary(prop, k, true) +
                " | " + __atom_easeSummary(prop, k, false));
        }
        return detailLines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_searchProject(optionsJson) {
    try {
        var opts = {};
        try { opts = optionsJson ? JSON.parse(optionsJson) : {}; } catch (_) { opts = {}; }
        var query = __atom_safeString(opts.query || "").toLowerCase();
        if (!query) return "Error: query is empty";

        var lines = ['Search: "' + query + '" | Results: 0'];
        var resultLines = [];
        var count = 0;

        for (var i = 1; i <= app.project.numItems; i++) {
            var item = null;
            try { item = app.project.item(i); } catch (_) { item = null; }
            if (!item || !(item instanceof CompItem)) continue;
            var compMatches = [];
            for (var j = 1; j <= (item.numLayers || 0); j++) {
                var layer = null;
                try { layer = item.layer(j); } catch (_) { layer = null; }
                if (!layer) continue;
                var layerName = __atom_safeString(layer.name || "").toLowerCase();
                if (layerName.indexOf(query) === -1) continue;
                compMatches.push("  " + layer.id + " | " + layer.name);
                count += 1;
            }
            if (compMatches.length) {
                resultLines.push('Comp "' + item.name + '" [ID:' + item.id + ']');
                for (var m = 0; m < compMatches.length; m++) resultLines.push(compMatches[m]);
            }
        }

        lines[0] = 'Search: "' + query + '" | Results: ' + count;
        return lines.concat(resultLines).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function __atom_parseOptions(optionsJson) {
    try { return optionsJson ? JSON.parse(optionsJson) : {}; } catch (_) {}
    return {};
}

function __atom_limitNumber(value, fallback, maxValue) {
    var n = Number(value);
    if (!isFinite(n) || n <= 0) n = fallback;
    if (maxValue && n > maxValue) n = maxValue;
    return Math.floor(n);
}

function __atom_itemFilePath(item) {
    try {
        if (item && item.file) return item.file.fsName || item.file.fullName || "";
    } catch (_) {}
    try {
        if (item && item.mainSource && item.mainSource.file) return item.mainSource.file.fsName || item.mainSource.file.fullName || "";
    } catch (_) {}
    return "";
}

function __atom_markerLines(prefix, markerProp, limit) {
    var rows = [];
    if (!markerProp) return rows;
    var total = 0;
    try { total = markerProp.numKeys || 0; } catch (_) { total = 0; }
    for (var i = 1; i <= total && rows.length < limit; i++) {
        var mv = null;
        try { mv = markerProp.keyValue(i); } catch (_) { mv = null; }
        rows.push(prefix + " @ " + __atom_fmtTime((function () { try { return markerProp.keyTime(i); } catch (_) { return 0; } })()) +
            " | " + __atom_safeString(mv && mv.comment || "") +
            (mv && mv.duration ? " | duration=" + __atom_fmtTime(mv.duration) : ""));
    }
    return rows;
}

function atom_listCompositions(optionsJson) {
    try {
        var opts = __atom_parseOptions(optionsJson);
        var limit = __atom_limitNumber(opts.limit, 200, 1000);
        var offset = Math.max(0, Math.floor(Number(opts.offset || 0) || 0));
        var rows = [];
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = null;
            try { item = app.project.item(i); } catch (_) { item = null; }
            if (!item || !(item instanceof CompItem)) continue;
            rows.push(item);
        }
        var lines = ["Compositions: offset=" + offset + " limit=" + limit + " returned=" + Math.max(0, Math.min(limit, rows.length - offset)) + " total=" + rows.length];
        lines.push("id | name | size | duration | fps | layers | workArea");
        for (var r = offset; r < rows.length && r < offset + limit; r++) {
            var comp = rows[r];
            lines.push(comp.id + " | " + comp.name + " | " + comp.width + "x" + comp.height + " | " + __atom_fmtTime(comp.duration) + "s | " + __atom_fmtTime(comp.frameRate) + " | " + comp.numLayers + " | " + __atom_fmtTime(comp.workAreaStart) + "-" + __atom_fmtTime(comp.workAreaStart + comp.workAreaDuration));
        }
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listFootageItems(optionsJson) {
    try {
        var opts = __atom_parseOptions(optionsJson);
        var limit = __atom_limitNumber(opts.limit, 200, 1000);
        var lines = ["Footage items:"];
        lines.push("id | name | size | duration | missing | path");
        var total = 0;
        for (var i = 1; i <= app.project.numItems && total < limit; i++) {
            var item = null;
            try { item = app.project.item(i); } catch (_) { item = null; }
            if (!item || !(item instanceof FootageItem)) continue;
            total++;
            var missing = "-";
            try { missing = item.footageMissing ? "Y" : "N"; } catch (_) {}
            lines.push(item.id + " | " + item.name + " | " + (item.width || "-") + "x" + (item.height || "-") + " | " + __atom_fmtTime(item.duration || 0) + "s | " + missing + " | " + __atom_itemFilePath(item));
        }
        lines[0] = "Footage items: returned=" + total + " limit=" + limit;
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listMissingFootage(optionsJson) {
    try {
        var opts = __atom_parseOptions(optionsJson);
        var limit = __atom_limitNumber(opts.limit, 200, 1000);
        var lines = ["Missing footage: 0"];
        var count = 0;
        for (var i = 1; i <= app.project.numItems && count < limit; i++) {
            var item = null;
            try { item = app.project.item(i); } catch (_) { item = null; }
            if (!item || !(item instanceof FootageItem)) continue;
            var missing = false;
            try { missing = !!item.footageMissing; } catch (_) { missing = false; }
            if (!missing) continue;
            count++;
            lines.push(item.id + " | " + item.name + " | " + __atom_itemFilePath(item));
        }
        lines[0] = "Missing footage: " + count;
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listTextLayers(optionsJson) {
    try {
        var opts = __atom_parseOptions(optionsJson);
        var limit = __atom_limitNumber(opts.limit, 200, 1000);
        var lines = ["Text layers:"];
        var count = 0;
        for (var i = 1; i <= app.project.numItems && count < limit; i++) {
            var comp = null;
            try { comp = app.project.item(i); } catch (_) { comp = null; }
            if (!comp || !(comp instanceof CompItem)) continue;
            for (var j = 1; j <= comp.numLayers && count < limit; j++) {
                var layer = null;
                try { layer = comp.layer(j); } catch (_) { layer = null; }
                if (!layer || __atom_getLayerType(layer) !== "text") continue;
                var doc = null;
                try { doc = layer.property("ADBE Text Properties").property("ADBE Text Document").value; } catch (_) { doc = null; }
                count++;
                lines.push('Comp "' + comp.name + '" [' + comp.id + '] | Layer ' + layer.id + ' "' + layer.name + '" | font=' + __atom_safeString(doc && doc.font || "") + " | size=" + __atom_safeString(doc && doc.fontSize || "") + " | text=" + __atom_safeString(doc && doc.text || "").replace(/\r?\n/g, "\\n").slice(0, 120));
            }
        }
        lines[0] = "Text layers: " + count;
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listEffectUsage(optionsJson) {
    try {
        var opts = __atom_parseOptions(optionsJson);
        var limit = __atom_limitNumber(opts.limit, 240, 1000);
        var lines = ["Effect usage:"];
        var count = 0;
        for (var i = 1; i <= app.project.numItems && count < limit; i++) {
            var comp = null;
            try { comp = app.project.item(i); } catch (_) { comp = null; }
            if (!comp || !(comp instanceof CompItem)) continue;
            for (var j = 1; j <= comp.numLayers && count < limit; j++) {
                var layer = null;
                try { layer = comp.layer(j); } catch (_) { layer = null; }
                if (!layer) continue;
                var parade = null;
                try { parade = layer.property("ADBE Effect Parade"); } catch (_) { parade = null; }
                var fxCount = 0;
                try { fxCount = parade ? (parade.numProperties || 0) : 0; } catch (_) { fxCount = 0; }
                if (!fxCount) continue;
                var fx = [];
                for (var k = 1; k <= fxCount; k++) {
                    try { fx.push(parade.property(k).name); } catch (_) {}
                }
                count++;
                lines.push('Comp "' + comp.name + '" [' + comp.id + '] | Layer ' + layer.id + ' "' + layer.name + '" | fx=' + fx.join(", "));
            }
        }
        lines[0] = "Effect usage: " + count + " layers with effects";
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listMarkers(optionsJson) {
    try {
        var opts = __atom_parseOptions(optionsJson);
        var limit = __atom_limitNumber(opts.limit, 240, 1000);
        var lines = ["Markers:"];
        var rows = [];
        for (var i = 1; i <= app.project.numItems && rows.length < limit; i++) {
            var comp = null;
            try { comp = app.project.item(i); } catch (_) { comp = null; }
            if (!comp || !(comp instanceof CompItem)) continue;
            rows = rows.concat(__atom_markerLines('Comp "' + comp.name + '" [' + comp.id + ']', comp.markerProperty, limit - rows.length));
            for (var j = 1; j <= comp.numLayers && rows.length < limit; j++) {
                var layer = null;
                try { layer = comp.layer(j); } catch (_) { layer = null; }
                if (!layer) continue;
                rows = rows.concat(__atom_markerLines('Comp "' + comp.name + '" [' + comp.id + '] | Layer ' + layer.id + ' "' + layer.name + '"', layer.property("ADBE Marker"), limit - rows.length));
            }
        }
        lines[0] = "Markers: " + rows.length;
        return lines.concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listRenderQueue(optionsJson) {
    try {
        var lines = ["Render Queue:"];
        var rq = app.project.renderQueue;
        var total = 0;
        try { total = rq.numItems || 0; } catch (_) { total = 0; }
        lines[0] = "Render Queue: " + total;
        lines.push("index | status | comp | output modules");
        for (var i = 1; i <= total; i++) {
            var item = null;
            try { item = rq.item(i); } catch (_) { item = null; }
            if (!item) continue;
            var compName = "";
            try { compName = item.comp ? item.comp.name : ""; } catch (_) {}
            lines.push(i + " | " + __atom_safeString(item.status) + " | " + compName + " | " + __atom_safeString(item.numOutputModules || 0));
        }
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listProjectFolders(optionsJson) {
    try {
        var lines = ["Project folders:"];
        var count = 0;
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = null;
            try { item = app.project.item(i); } catch (_) { item = null; }
            if (!item || !(item instanceof FolderItem)) continue;
            count++;
            lines.push(item.id + " | " + item.name + " | items=" + __atom_safeString(item.numItems || 0));
        }
        lines[0] = "Project folders: " + count;
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listSelectedLayers(optionsJson) {
    try {
        var comp = __atom_resolveComp(null);
        if (!comp) return "Error: no active composition";
        var selected = [];
        try { selected = comp.selectedLayers || []; } catch (_) { selected = []; }
        var lines = ['Selected layers in "' + comp.name + '" [' + comp.id + ']: ' + selected.length];
        lines.push("id | index | name | type | in-out | enabled | locked | shy");
        for (var i = 0; i < selected.length; i++) {
            var layer = selected[i];
            lines.push(layer.id + " | " + layer.index + " | " + layer.name + " | " + __atom_getLayerType(layer) + " | " + __atom_fmtTime(layer.inPoint) + "-" + __atom_fmtTime(layer.outPoint) + " | " + (layer.enabled ? "Y" : "N") + " | " + (layer.locked ? "Y" : "N") + " | " + (layer.shy ? "Y" : "N"));
        }
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function __atom_eachLayer(visitor, limit) {
    var count = 0;
    var max = __atom_limitNumber(limit, 1000, 5000);
    for (var i = 1; i <= app.project.numItems && count < max; i++) {
        var comp = null;
        try { comp = app.project.item(i); } catch (_) { comp = null; }
        if (!comp || !(comp instanceof CompItem)) continue;
        for (var j = 1; j <= comp.numLayers && count < max; j++) {
            var layer = null;
            try { layer = comp.layer(j); } catch (_) { layer = null; }
            if (!layer) continue;
            count++;
            visitor(comp, layer);
        }
    }
}

function __atom_maskCount(layer) {
    try {
        var masks = layer.property("ADBE Mask Parade");
        return masks ? (masks.numProperties || 0) : 0;
    } catch (_) {}
    return 0;
}

function __atom_layerSourceName(layer) {
    try {
        if (layer.source) return layer.source.name || "";
    } catch (_) {}
    return "";
}

function __atom_enumText(value) {
    if (value === null || value === undefined) return "-";
    try { return String(value); } catch (_) {}
    return "-";
}

function __atom_layerRow(comp, layer) {
    return 'Comp "' + comp.name + '" [' + comp.id + '] | Layer ' + layer.id + ' "' + layer.name + '"';
}

function atom_projectStats(optionsJson) {
    try {
        var stats = {
            items: app.project.numItems || 0,
            comps: 0,
            footage: 0,
            folders: 0,
            missingFootage: 0,
            layers: 0,
            effects: 0,
            expressions: 0,
            keyframedLayers: 0,
            masks: 0
        };
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = null;
            try { item = app.project.item(i); } catch (_) { item = null; }
            if (!item) continue;
            if (item instanceof CompItem) stats.comps++;
            else if (item instanceof FootageItem) {
                stats.footage++;
                try { if (item.footageMissing) stats.missingFootage++; } catch (_) {}
            } else if (item instanceof FolderItem) stats.folders++;
        }
        __atom_eachLayer(function (comp, layer) {
            stats.layers++;
            stats.effects += __atom_getLayerFxCount(layer);
            stats.masks += __atom_maskCount(layer);
            if (__atom_propHasKeyframes(layer, 0)) stats.keyframedLayers++;
            __atom_walkProperties(layer, function (prop) {
                try { if (prop.expressionEnabled && prop.expression) stats.expressions++; } catch (_) {}
            }, 0, 8, "");
        }, 5000);
        var lines = ["Project stats"];
        lines.push("items | comps | footage | folders | missing | layers | effects | expressions | keyframedLayers | masks");
        lines.push(stats.items + " | " + stats.comps + " | " + stats.footage + " | " + stats.folders + " | " + stats.missingFootage + " | " + stats.layers + " | " + stats.effects + " | " + stats.expressions + " | " + stats.keyframedLayers + " | " + stats.masks);
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_layerTypeSummary(optionsJson) {
    try {
        var counts = {};
        __atom_eachLayer(function (comp, layer) {
            var type = __atom_getLayerType(layer);
            counts[type] = (counts[type] || 0) + 1;
        }, 5000);
        var keys = [];
        for (var key in counts) if (counts.hasOwnProperty(key)) keys.push(key);
        keys.sort();
        var lines = ["Layer type summary: " + keys.length + " types", "type | count"];
        for (var i = 0; i < keys.length; i++) lines.push(keys[i] + " | " + counts[keys[i]]);
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listPrecompUsage(optionsJson) {
    try {
        var opts = __atom_parseOptions(optionsJson);
        var limit = __atom_limitNumber(opts.limit, 300, 1000);
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            var source = null;
            try { source = layer.source; } catch (_) { source = null; }
            if (source && source instanceof CompItem) {
                rows.push('Comp "' + comp.name + '" [' + comp.id + '] | Layer ' + layer.id + ' "' + layer.name + '" -> Source "' + source.name + '" [' + source.id + ']');
            }
        }, 5000);
        var lines = ["Precomp usage: " + rows.length];
        return lines.concat(rows.slice(0, limit)).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listExpressionErrors(optionsJson) {
    try {
        var opts = __atom_parseOptions(optionsJson);
        var limit = __atom_limitNumber(opts.limit, 300, 1000);
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            __atom_walkProperties(layer, function (prop, path) {
                var err = "";
                try { err = prop.expressionError || ""; } catch (_) { err = ""; }
                if (!err) return;
                rows.push('Comp "' + comp.name + '" [' + comp.id + '] | Layer ' + layer.id + ' "' + layer.name + '" | ' + path + " | " + err.replace(/\r?\n/g, " "));
            }, 0, 8, "");
        }, 5000);
        var lines = ["Expression errors: " + rows.length];
        return lines.concat(rows.slice(0, limit)).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listDisabledLayers(optionsJson) {
    try {
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            try {
                if (!layer.enabled) rows.push('Comp "' + comp.name + '" [' + comp.id + '] | Layer ' + layer.id + ' "' + layer.name + '" | type=' + __atom_getLayerType(layer));
            } catch (_) {}
        }, 5000);
        return ["Disabled layers: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listLockedShyLayers(optionsJson) {
    try {
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            var locked = false, shy = false;
            try { locked = !!layer.locked; } catch (_) {}
            try { shy = !!layer.shy; } catch (_) {}
            if (locked || shy) rows.push('Comp "' + comp.name + '" [' + comp.id + '] | Layer ' + layer.id + ' "' + layer.name + '" | locked=' + (locked ? "Y" : "N") + " | shy=" + (shy ? "Y" : "N"));
        }, 5000);
        return ["Locked/Shy layers: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_list3DLayersCamerasLights(optionsJson) {
    try {
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            var type = __atom_getLayerType(layer);
            var is3d = false;
            try { is3d = !!layer.threeDLayer; } catch (_) {}
            if (is3d || type === "camera" || type === "light") rows.push('Comp "' + comp.name + '" [' + comp.id + '] | Layer ' + layer.id + ' "' + layer.name + '" | type=' + type + " | 3D=" + (is3d ? "Y" : "N"));
        }, 5000);
        return ["3D/Camera/Light layers: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listParentingTrackMattes(optionsJson) {
    try {
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            var parentText = "";
            var matteText = "";
            try { if (layer.parent) parentText = layer.parent.id + ' "' + layer.parent.name + '"'; } catch (_) {}
            try {
                var matteType = layer.trackMatteType;
                var noMatte = false;
                try { noMatte = matteType === TrackMatteType.NO_TRACK_MATTE; } catch (_) {}
                var matteRaw = String(matteType || "");
                if (!noMatte && matteRaw && matteRaw !== "5012" && matteRaw !== "TrackMatteType.NO_TRACK_MATTE") matteText = __atom_enumText(matteType);
            } catch (_) {}
            if (parentText || matteText) rows.push('Comp "' + comp.name + '" [' + comp.id + '] | Layer ' + layer.id + ' "' + layer.name + '" | parent=' + (parentText || "-") + " | trackMatte=" + (matteText || "-"));
        }, 5000);
        return ["Parenting/Track mattes: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listAudioLayers(optionsJson) {
    try {
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            var hasAudio = false, audioEnabled = false;
            try { hasAudio = !!layer.hasAudio; } catch (_) {}
            try { if (!hasAudio && layer.source) hasAudio = !!layer.source.hasAudio; } catch (_) {}
            try { if (!hasAudio && layer.source && layer.source.mainSource) hasAudio = !!layer.source.mainSource.hasAudio; } catch (_) {}
            try { audioEnabled = !!layer.audioEnabled; } catch (_) {}
            if (hasAudio) rows.push('Comp "' + comp.name + '" [' + comp.id + '] | Layer ' + layer.id + ' "' + layer.name + '" | source=' + __atom_layerSourceName(layer) + " | audioEnabled=" + (audioEnabled ? "Y" : "N"));
        }, 5000);
        return ["Audio layers: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listMasks(optionsJson) {
    try {
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            var count = __atom_maskCount(layer);
            if (count > 0) rows.push('Comp "' + comp.name + '" [' + comp.id + '] | Layer ' + layer.id + ' "' + layer.name + '" | masks=' + count);
        }, 5000);
        return ["Masked layers: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listNullLayers(optionsJson) {
    try {
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            try {
                if (layer.nullLayer === true) rows.push(__atom_layerRow(comp, layer) + " | enabled=" + (layer.enabled ? "Y" : "N"));
            } catch (_) {}
        }, 5000);
        return ["Null layers: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listAdjustmentLayers(optionsJson) {
    try {
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            try {
                if (layer.adjustmentLayer === true) rows.push(__atom_layerRow(comp, layer) + " | fx=" + __atom_getLayerFxCount(layer) + " | enabled=" + (layer.enabled ? "Y" : "N"));
            } catch (_) {}
        }, 5000);
        return ["Adjustment layers: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listGuideLayers(optionsJson) {
    try {
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            try {
                if (layer.guideLayer === true) rows.push(__atom_layerRow(comp, layer) + " | enabled=" + (layer.enabled ? "Y" : "N"));
            } catch (_) {}
        }, 5000);
        return ["Guide layers: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listTimeStretchedLayers(optionsJson) {
    try {
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            var stretch = 100;
            try { stretch = Number(layer.stretch); } catch (_) { stretch = 100; }
            if (isFinite(stretch) && Math.abs(stretch - 100) > 0.001) {
                rows.push(__atom_layerRow(comp, layer) + " | stretch=" + __atom_roundNumber(stretch, 3) + " | in-out=" + __atom_fmtTime(layer.inPoint) + "-" + __atom_fmtTime(layer.outPoint));
            }
        }, 5000);
        return ["Time-stretched layers: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listBlendModes(optionsJson) {
    try {
        var counts = {};
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            var mode = "-";
            try { mode = __atom_enumText(layer.blendingMode); } catch (_) {}
            counts[mode] = (counts[mode] || 0) + 1;
            if (mode !== "-" && mode !== "BlendingMode.NORMAL") rows.push(__atom_layerRow(comp, layer) + " | blendingMode=" + mode);
        }, 5000);
        var keys = [];
        for (var key in counts) if (counts.hasOwnProperty(key)) keys.push(key);
        keys.sort();
        var lines = ["Blend modes: " + keys.length + " modes", "mode | count"];
        for (var i = 0; i < keys.length; i++) lines.push(keys[i] + " | " + counts[keys[i]]);
        if (rows.length) lines = lines.concat(["", "Non-normal blend layers: " + rows.length]).concat(rows);
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listLabelColors(optionsJson) {
    try {
        var counts = {};
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            var label = 0;
            try { label = Number(layer.label); } catch (_) { label = 0; }
            if (!isFinite(label)) label = 0;
            counts[label] = (counts[label] || 0) + 1;
            if (label > 0) rows.push(__atom_layerRow(comp, layer) + " | label=" + label);
        }, 5000);
        var keys = [];
        for (var key in counts) if (counts.hasOwnProperty(key)) keys.push(key);
        keys.sort(function (a, b) { return Number(a) - Number(b); });
        var lines = ["Label colors: " + keys.length + " labels", "label | count"];
        for (var i = 0; i < keys.length; i++) lines.push(keys[i] + " | " + counts[keys[i]]);
        if (rows.length) lines = lines.concat(["", "Labeled layers: " + rows.length]).concat(rows);
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listMotionBlurLayers(optionsJson) {
    try {
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            try {
                if (layer.motionBlur === true) rows.push(__atom_layerRow(comp, layer) + " | compMotionBlur=" + (comp.motionBlur ? "Y" : "N"));
            } catch (_) {}
        }, 5000);
        return ["Motion blur layers: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listCollapseTransforms(optionsJson) {
    try {
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            try {
                if (layer.collapseTransformation === true) rows.push(__atom_layerRow(comp, layer) + " | source=" + __atom_layerSourceName(layer));
            } catch (_) {}
        }, 5000);
        return ["Collapse transformations: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listLayerComments(optionsJson) {
    try {
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            var comment = "";
            try { comment = __atom_safeString(layer.comment); } catch (_) { comment = ""; }
            if (comment) rows.push(__atom_layerRow(comp, layer) + " | comment=" + comment.replace(/\r?\n/g, " "));
        }, 5000);
        return ["Layer comments: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listProjectPaths(optionsJson) {
    try {
        var opts = __atom_parseOptions(optionsJson);
        var limit = __atom_limitNumber(opts.limit, 300, 1000);
        var rows = [];
        var projectPath = "";
        try { if (app.project.file) projectPath = app.project.file.fsName || app.project.file.fullName || ""; } catch (_) {}
        for (var i = 1; i <= app.project.numItems && rows.length < limit; i++) {
            var item = null;
            try { item = app.project.item(i); } catch (_) { item = null; }
            if (!item || !(item instanceof FootageItem)) continue;
            var pathText = "";
            try {
                if (item.file) pathText = item.file.fsName || item.file.fullName || "";
            } catch (_) {}
            if (pathText) rows.push("Footage [" + item.id + '] "' + item.name + '" | ' + pathText);
        }
        var lines = ["Project paths", "project=" + (projectPath || "UNSAVED_PROJECT"), "footagePaths=" + rows.length];
        return lines.concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function __atom_collectSourceUsage(limit) {
    var usage = {};
    __atom_eachLayer(function (comp, layer) {
        var source = null;
        try { source = layer.source; } catch (_) { source = null; }
        if (!source || !source.id) return;
        var key = String(source.id);
        if (!usage[key]) usage[key] = { item: source, count: 0, rows: [] };
        usage[key].count++;
        if (usage[key].rows.length < 20) usage[key].rows.push(__atom_layerRow(comp, layer));
    }, limit || 5000);
    return usage;
}

function __atom_footagePath(item) {
    try {
        if (item.file) return item.file.fsName || item.file.fullName || "";
    } catch (_) {}
    return "";
}

function atom_listFootageUsage(optionsJson) {
    try {
        var opts = __atom_parseOptions(optionsJson);
        var limit = __atom_limitNumber(opts.limit, 500, 1000);
        var usage = __atom_collectSourceUsage(5000);
        var rows = [];
        for (var i = 1; i <= app.project.numItems && rows.length < limit; i++) {
            var item = null;
            try { item = app.project.item(i); } catch (_) { item = null; }
            if (!item || !(item instanceof FootageItem)) continue;
            var row = usage[String(item.id)];
            rows.push("Footage [" + item.id + '] "' + item.name + '" | uses=' + (row ? row.count : 0) + " | path=" + __atom_footagePath(item));
        }
        return ["Footage usage: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listUnusedFootage(optionsJson) {
    try {
        var usage = __atom_collectSourceUsage(5000);
        var rows = [];
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = null;
            try { item = app.project.item(i); } catch (_) { item = null; }
            if (item && item instanceof FootageItem && !usage[String(item.id)]) rows.push("Footage [" + item.id + '] "' + item.name + '" | path=' + __atom_footagePath(item));
        }
        return ["Unused footage: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listDuplicateFootagePaths(optionsJson) {
    try {
        var byPath = {};
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = null;
            try { item = app.project.item(i); } catch (_) { item = null; }
            if (!item || !(item instanceof FootageItem)) continue;
            var pathText = __atom_footagePath(item);
            if (!pathText) continue;
            var key = pathText.toLowerCase();
            if (!byPath[key]) byPath[key] = { path: pathText, items: [] };
            byPath[key].items.push("[" + item.id + '] "' + item.name + '"');
        }
        var rows = [];
        for (var key in byPath) if (byPath.hasOwnProperty(key) && byPath[key].items.length > 1) rows.push(byPath[key].path + " | " + byPath[key].items.join(", "));
        return ["Duplicate footage paths: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listProxyFootage(optionsJson) {
    try {
        var rows = [];
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = null;
            try { item = app.project.item(i); } catch (_) { item = null; }
            if (!item || !(item instanceof FootageItem)) continue;
            var useProxy = false, proxyPath = "";
            try { useProxy = !!item.useProxy; } catch (_) {}
            try { if (item.proxySource && item.proxySource.file) proxyPath = item.proxySource.file.fsName || item.proxySource.file.fullName || ""; } catch (_) {}
            if (useProxy || proxyPath) rows.push("Footage [" + item.id + '] "' + item.name + '" | useProxy=' + (useProxy ? "Y" : "N") + " | proxy=" + (proxyPath || "-"));
        }
        return ["Proxy footage: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listImageSequences(optionsJson) {
    try {
        var rows = [];
        var pattern = /(?:^|[^0-9])([0-9]{3,})(?:\.[^.]+)$/;
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = null;
            try { item = app.project.item(i); } catch (_) { item = null; }
            if (!item || !(item instanceof FootageItem)) continue;
            var pathText = __atom_footagePath(item);
            var isStill = false;
            try { isStill = !!item.mainSource.isStill; } catch (_) {}
            if (pathText && pattern.test(pathText) && !isStill) rows.push("Footage [" + item.id + '] "' + item.name + '" | path=' + pathText);
        }
        return ["Image sequence candidates: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listFootageAlpha(optionsJson) {
    try {
        var rows = [];
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = null;
            try { item = app.project.item(i); } catch (_) { item = null; }
            if (!item || !(item instanceof FootageItem)) continue;
            var alpha = "", premul = "";
            try { alpha = __atom_enumText(item.mainSource.alphaMode); } catch (_) {}
            try { premul = __atom_formatValue(item.mainSource.premulColor); } catch (_) {}
            if (alpha || premul) rows.push("Footage [" + item.id + '] "' + item.name + '" | alphaMode=' + (alpha || "-") + " | premulColor=" + (premul || "-"));
        }
        return ["Footage alpha modes: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listCompDependencies(optionsJson) {
    try {
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            var source = null;
            try { source = layer.source; } catch (_) { source = null; }
            if (source && source instanceof CompItem) rows.push('Comp "' + comp.name + '" [' + comp.id + '] -> "' + source.name + '" [' + source.id + '] via layer ' + layer.id + ' "' + layer.name + '"');
        }, 5000);
        return ["Comp dependencies: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listCompConsumers(optionsJson) {
    try {
        var consumers = {};
        __atom_eachLayer(function (comp, layer) {
            var source = null;
            try { source = layer.source; } catch (_) { source = null; }
            if (!source || !(source instanceof CompItem)) return;
            var key = String(source.id);
            if (!consumers[key]) consumers[key] = { item: source, rows: [] };
            consumers[key].rows.push('"' + comp.name + '" [' + comp.id + '] layer ' + layer.id + ' "' + layer.name + '"');
        }, 5000);
        var lines = [];
        var sourceCount = 0;
        for (var key in consumers) {
            if (!consumers.hasOwnProperty(key)) continue;
            sourceCount++;
            lines.push('Source comp "' + consumers[key].item.name + '" [' + consumers[key].item.id + '] | consumers=' + consumers[key].rows.length);
            lines = lines.concat(consumers[key].rows);
        }
        return ["Comp consumers: " + sourceCount].concat(lines).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listLayerSources(optionsJson) {
    try {
        var opts = __atom_parseOptions(optionsJson);
        var limit = __atom_limitNumber(opts.limit, 500, 1000);
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            if (rows.length >= limit) return;
            var source = null;
            try { source = layer.source; } catch (_) { source = null; }
            if (source && source.id) rows.push(__atom_layerRow(comp, layer) + ' | source=[' + source.id + '] "' + source.name + '" | sourceType=' + (source instanceof CompItem ? "comp" : source instanceof FootageItem ? "footage" : "item"));
        }, 5000);
        return ["Layer sources: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listSolids(optionsJson) {
    try {
        var rows = [];
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = null;
            try { item = app.project.item(i); } catch (_) { item = null; }
            if (!item || !(item instanceof FootageItem)) continue;
            var isSolid = false, color = "";
            try { isSolid = item.mainSource instanceof SolidSource; } catch (_) {}
            if (!isSolid) continue;
            try { color = __atom_formatValue(item.mainSource.color); } catch (_) {}
            rows.push("Solid [" + item.id + '] "' + item.name + '" | ' + item.width + "x" + item.height + " | color=" + color);
        }
        return ["Solids: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listCompSettings(optionsJson) {
    try {
        var opts = __atom_parseOptions(optionsJson);
        var limit = __atom_limitNumber(opts.limit, 500, 1000);
        var rows = [];
        for (var i = 1; i <= app.project.numItems && rows.length < limit; i++) {
            var comp = null;
            try { comp = app.project.item(i); } catch (_) { comp = null; }
            if (!comp || !(comp instanceof CompItem)) continue;
            var renderer = "";
            try { renderer = comp.renderer || ""; } catch (_) {}
            rows.push("[" + comp.id + '] "' + comp.name + '" | ' + comp.width + "x" + comp.height + " | duration=" + __atom_fmtTime(comp.duration) + " | fps=" + __atom_roundNumber(comp.frameRate, 3) + " | pixelAspect=" + __atom_roundNumber(comp.pixelAspect, 3) + " | renderer=" + (renderer || "-"));
        }
        return ["Comp settings: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listWorkAreas(optionsJson) {
    try {
        var rows = [];
        for (var i = 1; i <= app.project.numItems; i++) {
            var comp = null;
            try { comp = app.project.item(i); } catch (_) { comp = null; }
            if (!comp || !(comp instanceof CompItem)) continue;
            rows.push("[" + comp.id + '] "' + comp.name + '" | workArea=' + __atom_fmtTime(comp.workAreaStart) + "-" + __atom_fmtTime(comp.workAreaStart + comp.workAreaDuration) + " | duration=" + __atom_fmtTime(comp.duration));
        }
        return ["Comp work areas: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listLayerTiming(optionsJson) {
    try {
        var opts = __atom_parseOptions(optionsJson);
        var limit = __atom_limitNumber(opts.limit, 500, 1000);
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            if (rows.length >= limit) return;
            rows.push(__atom_layerRow(comp, layer) + " | start=" + __atom_fmtTime(layer.startTime) + " | in-out=" + __atom_fmtTime(layer.inPoint) + "-" + __atom_fmtTime(layer.outPoint) + " | stretch=" + __atom_roundNumber(layer.stretch, 3));
        }, 5000);
        return ["Layer timing: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listOutOfRangeLayers(optionsJson) {
    try {
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            var inPoint = Number(layer.inPoint);
            var outPoint = Number(layer.outPoint);
            if (inPoint < 0 || outPoint > comp.duration || outPoint <= inPoint) {
                rows.push(__atom_layerRow(comp, layer) + " | compDuration=" + __atom_fmtTime(comp.duration) + " | in-out=" + __atom_fmtTime(inPoint) + "-" + __atom_fmtTime(outPoint));
            }
        }, 5000);
        return ["Out-of-range layers: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listTimeRemapLayers(optionsJson) {
    try {
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            var prop = null;
            try { prop = layer.property("ADBE Time Remapping"); } catch (_) { prop = null; }
            if (!prop) return;
            var enabled = false;
            try { enabled = !!layer.timeRemapEnabled; } catch (_) {}
            if (enabled || (prop.numKeys || 0) > 0) rows.push(__atom_layerRow(comp, layer) + " | enabled=" + (enabled ? "Y" : "N") + " | keys=" + (prop.numKeys || 0));
        }, 5000);
        return ["Time remap layers: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listFrameRateSummary(optionsJson) {
    try {
        var counts = {};
        for (var i = 1; i <= app.project.numItems; i++) {
            var comp = null;
            try { comp = app.project.item(i); } catch (_) { comp = null; }
            if (!comp || !(comp instanceof CompItem)) continue;
            var key = String(__atom_roundNumber(comp.frameRate, 3));
            counts[key] = (counts[key] || 0) + 1;
        }
        var keys = [];
        for (var key in counts) if (counts.hasOwnProperty(key)) keys.push(key);
        keys.sort(function (a, b) { return Number(a) - Number(b); });
        var lines = ["Frame rates: " + keys.length, "fps | comps"];
        for (var j = 0; j < keys.length; j++) lines.push(keys[j] + " | " + counts[keys[j]]);
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listResolutionSummary(optionsJson) {
    try {
        var counts = {};
        for (var i = 1; i <= app.project.numItems; i++) {
            var comp = null;
            try { comp = app.project.item(i); } catch (_) { comp = null; }
            if (!comp || !(comp instanceof CompItem)) continue;
            var key = comp.width + "x" + comp.height;
            counts[key] = (counts[key] || 0) + 1;
        }
        var keys = [];
        for (var key in counts) if (counts.hasOwnProperty(key)) keys.push(key);
        keys.sort();
        var lines = ["Resolutions: " + keys.length, "size | comps"];
        for (var j = 0; j < keys.length; j++) lines.push(keys[j] + " | " + counts[keys[j]]);
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listDurationSummary(optionsJson) {
    try {
        var rows = [];
        for (var i = 1; i <= app.project.numItems; i++) {
            var comp = null;
            try { comp = app.project.item(i); } catch (_) { comp = null; }
            if (!comp || !(comp instanceof CompItem)) continue;
            rows.push("[" + comp.id + '] "' + comp.name + '" | duration=' + __atom_fmtTime(comp.duration) + " | frames=" + Math.round(comp.duration * comp.frameRate));
        }
        return ["Comp durations: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listNestedCompTiming(optionsJson) {
    try {
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            var source = null;
            try { source = layer.source; } catch (_) { source = null; }
            if (!source || !(source instanceof CompItem)) return;
            rows.push(__atom_layerRow(comp, layer) + ' | source="' + source.name + '" [' + source.id + "] | layerDuration=" + __atom_fmtTime(layer.outPoint - layer.inPoint) + " | sourceDuration=" + __atom_fmtTime(source.duration) + " | stretch=" + __atom_roundNumber(layer.stretch, 3));
        }, 5000);
        return ["Nested comp timing: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listLayerBounds(optionsJson) {
    try {
        var opts = __atom_parseOptions(optionsJson);
        var limit = __atom_limitNumber(opts.limit, 300, 1000);
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            if (rows.length >= limit) return;
            var rect = null;
            try { rect = layer.sourceRectAtTime(comp.time, false); } catch (_) { rect = null; }
            if (!rect) return;
            rows.push(__atom_layerRow(comp, layer) + " | bounds left/top/width/height=" + __atom_roundNumber(rect.left, 2) + "/" + __atom_roundNumber(rect.top, 2) + "/" + __atom_roundNumber(rect.width, 2) + "/" + __atom_roundNumber(rect.height, 2));
        }, 5000);
        return ["Layer bounds: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function __atom_activeCompOrError(optionsJson) {
    var opts = __atom_parseOptions(optionsJson);
    var comp = __atom_resolveComp(opts.compId);
    if (!comp) throw new Error("no active composition");
    return comp;
}

function atom_activeCompSettings(optionsJson) {
    try {
        var comp = __atom_activeCompOrError(optionsJson);
        var renderer = "";
        try { renderer = comp.renderer || ""; } catch (_) {}
        var lines = ['Active comp settings: "' + comp.name + '" [' + comp.id + "]"];
        lines.push("size=" + comp.width + "x" + comp.height);
        lines.push("duration=" + __atom_fmtTime(comp.duration));
        lines.push("fps=" + __atom_roundNumber(comp.frameRate, 3));
        lines.push("pixelAspect=" + __atom_roundNumber(comp.pixelAspect, 3));
        lines.push("renderer=" + (renderer || "-"));
        lines.push("layers=" + comp.numLayers);
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_activeCompWorkArea(optionsJson) {
    try {
        var comp = __atom_activeCompOrError(optionsJson);
        return ['Active comp work area: "' + comp.name + '" [' + comp.id + "]", "workArea=" + __atom_fmtTime(comp.workAreaStart) + "-" + __atom_fmtTime(comp.workAreaStart + comp.workAreaDuration), "duration=" + __atom_fmtTime(comp.duration)].join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_activeCompLayerTiming(optionsJson) {
    try {
        var comp = __atom_activeCompOrError(optionsJson);
        var lines = ['Active comp layer timing: "' + comp.name + '" [' + comp.id + "]", "id | index | name | start | in | out | stretch"];
        for (var i = 1; i <= comp.numLayers; i++) {
            var layer = comp.layer(i);
            lines.push(layer.id + " | " + layer.index + " | " + layer.name + " | " + __atom_fmtTime(layer.startTime) + " | " + __atom_fmtTime(layer.inPoint) + " | " + __atom_fmtTime(layer.outPoint) + " | " + __atom_roundNumber(layer.stretch, 3));
        }
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_activeCompLayerSwitches(optionsJson) {
    try {
        var comp = __atom_activeCompOrError(optionsJson);
        var lines = ['Active comp layer switches: "' + comp.name + '" [' + comp.id + "]", "id | name | enabled | locked | shy | solo | 3d | motionBlur | adjustment | guide"];
        for (var i = 1; i <= comp.numLayers; i++) {
            var layer = comp.layer(i);
            var solo = false, is3d = false, motion = false, adjustment = false, guide = false;
            try { solo = !!layer.solo; } catch (_) {}
            try { is3d = !!layer.threeDLayer; } catch (_) {}
            try { motion = !!layer.motionBlur; } catch (_) {}
            try { adjustment = !!layer.adjustmentLayer; } catch (_) {}
            try { guide = !!layer.guideLayer; } catch (_) {}
            lines.push(layer.id + " | " + layer.name + " | " + (layer.enabled ? "Y" : "N") + " | " + (layer.locked ? "Y" : "N") + " | " + (layer.shy ? "Y" : "N") + " | " + (solo ? "Y" : "N") + " | " + (is3d ? "Y" : "N") + " | " + (motion ? "Y" : "N") + " | " + (adjustment ? "Y" : "N") + " | " + (guide ? "Y" : "N"));
        }
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_activeCompEffects(optionsJson) {
    try {
        var comp = __atom_activeCompOrError(optionsJson);
        var lines = ['Active comp effects: "' + comp.name + '" [' + comp.id + "]"];
        var rows = 0;
        for (var i = 1; i <= comp.numLayers; i++) {
            var layer = comp.layer(i);
            var fx = null;
            try { fx = layer.property("ADBE Effect Parade"); } catch (_) { fx = null; }
            if (!fx || !fx.numProperties) continue;
            rows++;
            lines.push("Layer " + layer.id + ' "' + layer.name + '" fx=' + fx.numProperties);
            for (var j = 1; j <= fx.numProperties; j++) {
                var effect = fx.property(j);
                lines.push("  - " + effect.name + " (" + effect.matchName + ")");
            }
        }
        lines.splice(1, 0, "layersWithEffects=" + rows);
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_activeCompExpressions(optionsJson) {
    try {
        var comp = __atom_activeCompOrError(optionsJson);
        return atom_getExpressions(JSON.stringify({ compId: comp.id, limit: 500 }));
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_activeCompText(optionsJson) {
    try {
        var comp = __atom_activeCompOrError(optionsJson);
        var lines = ['Active comp text layers: "' + comp.name + '" [' + comp.id + "]"];
        var count = 0;
        for (var i = 1; i <= comp.numLayers; i++) {
            var layer = comp.layer(i);
            var textProp = null;
            try { textProp = layer.property("ADBE Text Properties").property("ADBE Text Document"); } catch (_) { textProp = null; }
            if (!textProp) continue;
            count++;
            var doc = null;
            try { doc = textProp.value; } catch (_) { doc = null; }
            lines.push(layer.id + ' | "' + layer.name + '" | font=' + __atom_safeString(doc && doc.font || "") + " | size=" + __atom_formatValue(doc && doc.fontSize) + " | text=" + __atom_safeString(doc && doc.text || "").replace(/\r?\n/g, " ").slice(0, 160));
        }
        lines.splice(1, 0, "textLayers=" + count);
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_activeCompMasks(optionsJson) {
    try {
        var comp = __atom_activeCompOrError(optionsJson);
        var lines = ['Active comp masks: "' + comp.name + '" [' + comp.id + "]"];
        var count = 0;
        for (var i = 1; i <= comp.numLayers; i++) {
            var layer = comp.layer(i);
            var masks = __atom_maskCount(layer);
            if (masks > 0) {
                count++;
                lines.push(layer.id + ' | "' + layer.name + '" | masks=' + masks);
            }
        }
        lines.splice(1, 0, "maskedLayers=" + count);
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_activeCompSources(optionsJson) {
    try {
        var comp = __atom_activeCompOrError(optionsJson);
        var lines = ['Active comp sources: "' + comp.name + '" [' + comp.id + "]", "id | layer | sourceId | sourceName | sourceType"];
        for (var i = 1; i <= comp.numLayers; i++) {
            var layer = comp.layer(i);
            var source = null;
            try { source = layer.source; } catch (_) { source = null; }
            if (!source || !source.id) continue;
            lines.push(layer.id + " | " + layer.name + " | " + source.id + " | " + source.name + " | " + (source instanceof CompItem ? "comp" : source instanceof FootageItem ? "footage" : "item"));
        }
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_activeCompBounds(optionsJson) {
    try {
        var comp = __atom_activeCompOrError(optionsJson);
        var lines = ['Active comp bounds: "' + comp.name + '" [' + comp.id + "]"];
        var count = 0;
        for (var i = 1; i <= comp.numLayers; i++) {
            var layer = comp.layer(i);
            var rect = null;
            try { rect = layer.sourceRectAtTime(comp.time, false); } catch (_) { rect = null; }
            if (!rect) continue;
            count++;
            lines.push(layer.id + ' | "' + layer.name + '" | left/top/width/height=' + __atom_roundNumber(rect.left, 2) + "/" + __atom_roundNumber(rect.top, 2) + "/" + __atom_roundNumber(rect.width, 2) + "/" + __atom_roundNumber(rect.height, 2));
        }
        lines.splice(1, 0, "boundedLayers=" + count);
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function __atom_selectedLayersOrEmpty(optionsJson) {
    var comp = __atom_activeCompOrError(optionsJson);
    var selected = [];
    try { selected = comp.selectedLayers || []; } catch (_) { selected = []; }
    return { comp: comp, layers: selected };
}

function atom_selectedLayerSummary(optionsJson) {
    try {
        var ctx = __atom_selectedLayersOrEmpty(optionsJson);
        var lines = ['Selected layer summary: "' + ctx.comp.name + '" [' + ctx.comp.id + "] | selected=" + ctx.layers.length, "id | index | name | type | enabled | locked | shy | source"];
        for (var i = 0; i < ctx.layers.length; i++) {
            var layer = ctx.layers[i];
            lines.push(layer.id + " | " + layer.index + " | " + layer.name + " | " + __atom_getLayerType(layer) + " | " + (layer.enabled ? "Y" : "N") + " | " + (layer.locked ? "Y" : "N") + " | " + (layer.shy ? "Y" : "N") + " | " + __atom_layerSourceName(layer));
        }
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_selectedLayerTiming(optionsJson) {
    try {
        var ctx = __atom_selectedLayersOrEmpty(optionsJson);
        var lines = ['Selected layer timing: "' + ctx.comp.name + '" [' + ctx.comp.id + "] | selected=" + ctx.layers.length, "id | name | start | in | out | stretch | duration"];
        for (var i = 0; i < ctx.layers.length; i++) {
            var layer = ctx.layers[i];
            lines.push(layer.id + " | " + layer.name + " | " + __atom_fmtTime(layer.startTime) + " | " + __atom_fmtTime(layer.inPoint) + " | " + __atom_fmtTime(layer.outPoint) + " | " + __atom_roundNumber(layer.stretch, 3) + " | " + __atom_fmtTime(layer.outPoint - layer.inPoint));
        }
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_selectedLayerSwitches(optionsJson) {
    try {
        var ctx = __atom_selectedLayersOrEmpty(optionsJson);
        var lines = ['Selected layer switches: "' + ctx.comp.name + '" [' + ctx.comp.id + "] | selected=" + ctx.layers.length, "id | name | enabled | locked | shy | solo | 3d | motionBlur | adjustment | guide | collapse"];
        for (var i = 0; i < ctx.layers.length; i++) {
            var layer = ctx.layers[i];
            var solo = false, is3d = false, motion = false, adjustment = false, guide = false, collapse = false;
            try { solo = !!layer.solo; } catch (_) {}
            try { is3d = !!layer.threeDLayer; } catch (_) {}
            try { motion = !!layer.motionBlur; } catch (_) {}
            try { adjustment = !!layer.adjustmentLayer; } catch (_) {}
            try { guide = !!layer.guideLayer; } catch (_) {}
            try { collapse = !!layer.collapseTransformation; } catch (_) {}
            lines.push(layer.id + " | " + layer.name + " | " + (layer.enabled ? "Y" : "N") + " | " + (layer.locked ? "Y" : "N") + " | " + (layer.shy ? "Y" : "N") + " | " + (solo ? "Y" : "N") + " | " + (is3d ? "Y" : "N") + " | " + (motion ? "Y" : "N") + " | " + (adjustment ? "Y" : "N") + " | " + (guide ? "Y" : "N") + " | " + (collapse ? "Y" : "N"));
        }
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_selectedLayerEffects(optionsJson) {
    try {
        var ctx = __atom_selectedLayersOrEmpty(optionsJson);
        var lines = ['Selected layer effects: "' + ctx.comp.name + '" [' + ctx.comp.id + "] | selected=" + ctx.layers.length];
        for (var i = 0; i < ctx.layers.length; i++) {
            var layer = ctx.layers[i];
            var fx = null;
            try { fx = layer.property("ADBE Effect Parade"); } catch (_) { fx = null; }
            lines.push("Layer " + layer.id + ' "' + layer.name + '" fx=' + (fx ? (fx.numProperties || 0) : 0));
            if (!fx) continue;
            for (var j = 1; j <= fx.numProperties; j++) {
                var effect = fx.property(j);
                lines.push("  - " + effect.name + " (" + effect.matchName + ")");
            }
        }
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_selectedLayerExpressions(optionsJson) {
    try {
        var ctx = __atom_selectedLayersOrEmpty(optionsJson);
        var ids = [];
        for (var i = 0; i < ctx.layers.length; i++) ids.push(ctx.layers[i].id);
        if (!ids.length) return 'Selected layer expressions: "' + ctx.comp.name + '" [' + ctx.comp.id + "] | selected=0";
        return atom_getExpressions(JSON.stringify({ compId: ctx.comp.id, layerIds: ids, limit: 500 }));
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_selectedLayerText(optionsJson) {
    try {
        var ctx = __atom_selectedLayersOrEmpty(optionsJson);
        var lines = ['Selected layer text: "' + ctx.comp.name + '" [' + ctx.comp.id + "] | selected=" + ctx.layers.length];
        var count = 0;
        for (var i = 0; i < ctx.layers.length; i++) {
            var layer = ctx.layers[i];
            var textProp = null;
            try { textProp = layer.property("ADBE Text Properties").property("ADBE Text Document"); } catch (_) { textProp = null; }
            if (!textProp) continue;
            count++;
            var doc = null;
            try { doc = textProp.value; } catch (_) { doc = null; }
            lines.push(layer.id + ' | "' + layer.name + '" | font=' + __atom_safeString(doc && doc.font || "") + " | size=" + __atom_formatValue(doc && doc.fontSize) + " | text=" + __atom_safeString(doc && doc.text || "").replace(/\r?\n/g, " ").slice(0, 160));
        }
        lines.splice(1, 0, "textLayers=" + count);
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_selectedLayerMasks(optionsJson) {
    try {
        var ctx = __atom_selectedLayersOrEmpty(optionsJson);
        var lines = ['Selected layer masks: "' + ctx.comp.name + '" [' + ctx.comp.id + "] | selected=" + ctx.layers.length];
        var count = 0;
        for (var i = 0; i < ctx.layers.length; i++) {
            var layer = ctx.layers[i];
            var masks = __atom_maskCount(layer);
            if (masks > 0) {
                count++;
                lines.push(layer.id + ' | "' + layer.name + '" | masks=' + masks);
            }
        }
        lines.splice(1, 0, "maskedLayers=" + count);
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_selectedLayerSources(optionsJson) {
    try {
        var ctx = __atom_selectedLayersOrEmpty(optionsJson);
        var lines = ['Selected layer sources: "' + ctx.comp.name + '" [' + ctx.comp.id + "] | selected=" + ctx.layers.length, "id | layer | sourceId | sourceName | sourceType"];
        for (var i = 0; i < ctx.layers.length; i++) {
            var layer = ctx.layers[i];
            var source = null;
            try { source = layer.source; } catch (_) { source = null; }
            if (!source || !source.id) continue;
            lines.push(layer.id + " | " + layer.name + " | " + source.id + " | " + source.name + " | " + (source instanceof CompItem ? "comp" : source instanceof FootageItem ? "footage" : "item"));
        }
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_selectedLayerBounds(optionsJson) {
    try {
        var ctx = __atom_selectedLayersOrEmpty(optionsJson);
        var lines = ['Selected layer bounds: "' + ctx.comp.name + '" [' + ctx.comp.id + "] | selected=" + ctx.layers.length];
        var count = 0;
        for (var i = 0; i < ctx.layers.length; i++) {
            var layer = ctx.layers[i];
            var rect = null;
            try { rect = layer.sourceRectAtTime(ctx.comp.time, false); } catch (_) { rect = null; }
            if (!rect) continue;
            count++;
            lines.push(layer.id + ' | "' + layer.name + '" | left/top/width/height=' + __atom_roundNumber(rect.left, 2) + "/" + __atom_roundNumber(rect.top, 2) + "/" + __atom_roundNumber(rect.width, 2) + "/" + __atom_roundNumber(rect.height, 2));
        }
        lines.splice(1, 0, "boundedLayers=" + count);
        return lines.join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_selectedLayerKeyframes(optionsJson) {
    try {
        var ctx = __atom_selectedLayersOrEmpty(optionsJson);
        var ids = [];
        for (var i = 0; i < ctx.layers.length; i++) ids.push(ctx.layers[i].id);
        if (!ids.length) return 'Selected layer keyframes: "' + ctx.comp.name + '" [' + ctx.comp.id + "] | selected=0";
        return atom_getKeyframes(JSON.stringify({ compId: ctx.comp.id, layerIds: ids }));
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function __atom_nameKey(name) {
    return String(name || "").toLowerCase();
}

function __atom_pushDuplicateRows(map, label) {
    var rows = [];
    for (var key in map) {
        if (!map.hasOwnProperty(key) || map[key].length < 2) continue;
        rows.push(label + ' "' + key + '" | count=' + map[key].length + " | " + map[key].join(", "));
    }
    return rows;
}

function atom_listDuplicateCompNames(optionsJson) {
    try {
        var names = {};
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = app.project.item(i);
            if (!(item instanceof CompItem)) continue;
            var key = __atom_nameKey(item.name);
            if (!names[key]) names[key] = [];
            names[key].push("[" + item.id + '] "' + item.name + '"');
        }
        var rows = __atom_pushDuplicateRows(names, "Comp name");
        return ["Duplicate comp names: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listDuplicateFootageNames(optionsJson) {
    try {
        var names = {};
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = app.project.item(i);
            if (!(item instanceof FootageItem)) continue;
            var key = __atom_nameKey(item.name);
            if (!names[key]) names[key] = [];
            names[key].push("[" + item.id + '] "' + item.name + '"');
        }
        var rows = __atom_pushDuplicateRows(names, "Footage name");
        return ["Duplicate footage names: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listDuplicateLayerNames(optionsJson) {
    try {
        var rows = [];
        for (var i = 1; i <= app.project.numItems; i++) {
            var comp = app.project.item(i);
            if (!(comp instanceof CompItem)) continue;
            var names = {};
            for (var j = 1; j <= comp.numLayers; j++) {
                var layer = comp.layer(j);
                var key = __atom_nameKey(layer.name);
                if (!names[key]) names[key] = [];
                names[key].push(layer.id + ' "' + layer.name + '"');
            }
            for (var key in names) {
                if (names.hasOwnProperty(key) && names[key].length > 1) rows.push('Comp "' + comp.name + '" [' + comp.id + '] | name="' + key + '" | count=' + names[key].length + " | " + names[key].join(", "));
            }
        }
        return ["Duplicate layer names: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listLongItemNames(optionsJson) {
    try {
        var opts = __atom_parseOptions(optionsJson);
        var maxLen = Number(opts.maxLength || 60) || 60;
        var rows = [];
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = app.project.item(i);
            if (String(item.name || "").length > maxLen) rows.push("[" + item.id + '] "' + item.name + '" | length=' + String(item.name || "").length);
        }
        return ["Long item names: " + rows.length + " | maxLength=" + maxLen].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listLongLayerNames(optionsJson) {
    try {
        var opts = __atom_parseOptions(optionsJson);
        var maxLen = Number(opts.maxLength || 60) || 60;
        var rows = [];
        __atom_eachLayer(function (comp, layer) {
            if (String(layer.name || "").length > maxLen) rows.push(__atom_layerRow(comp, layer) + " | length=" + String(layer.name || "").length);
        }, 5000);
        return ["Long layer names: " + rows.length + " | maxLength=" + maxLen].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listNonAsciiNames(optionsJson) {
    try {
        var rows = [];
        var pattern = /[^\x00-\x7F]/;
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = app.project.item(i);
            if (pattern.test(String(item.name || ""))) rows.push("Item [" + item.id + '] "' + item.name + '"');
        }
        __atom_eachLayer(function (comp, layer) {
            if (pattern.test(String(layer.name || ""))) rows.push(__atom_layerRow(comp, layer));
        }, 5000);
        return ["Non-ASCII names: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listEmptyNameItems(optionsJson) {
    try {
        var rows = [];
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = app.project.item(i);
            if (!String(item.name || "").replace(/\s+/g, "")) rows.push("Item [" + item.id + "] has empty name");
        }
        __atom_eachLayer(function (comp, layer) {
            if (!String(layer.name || "").replace(/\s+/g, "")) rows.push(__atom_layerRow(comp, layer) + " has empty name");
        }, 5000);
        return ["Empty names: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listUnusedComps(optionsJson) {
    try {
        var used = {};
        __atom_eachLayer(function (comp, layer) {
            var source = null;
            try { source = layer.source; } catch (_) { source = null; }
            if (source && source instanceof CompItem) used[String(source.id)] = true;
        }, 5000);
        var rows = [];
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = app.project.item(i);
            if (item instanceof CompItem && !used[String(item.id)]) rows.push("[" + item.id + '] "' + item.name + '" | layers=' + item.numLayers);
        }
        return ["Comps not used as precomps: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listSingleLayerComps(optionsJson) {
    try {
        var rows = [];
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = app.project.item(i);
            if (item instanceof CompItem && item.numLayers <= 1) rows.push("[" + item.id + '] "' + item.name + '" | layers=' + item.numLayers);
        }
        return ["Single-layer comps: " + rows.length].concat(rows).join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}

function atom_listNameSummary(optionsJson) {
    try {
        var stats = { items: 0, layers: 0, nonAsciiItems: 0, nonAsciiLayers: 0, emptyItems: 0, emptyLayers: 0, maxItemLength: 0, maxLayerLength: 0 };
        var pattern = /[^\x00-\x7F]/;
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = app.project.item(i);
            var name = String(item.name || "");
            stats.items++;
            if (pattern.test(name)) stats.nonAsciiItems++;
            if (!name.replace(/\s+/g, "")) stats.emptyItems++;
            if (name.length > stats.maxItemLength) stats.maxItemLength = name.length;
        }
        __atom_eachLayer(function (comp, layer) {
            var name = String(layer.name || "");
            stats.layers++;
            if (pattern.test(name)) stats.nonAsciiLayers++;
            if (!name.replace(/\s+/g, "")) stats.emptyLayers++;
            if (name.length > stats.maxLayerLength) stats.maxLayerLength = name.length;
        }, 5000);
        return ["Name summary", "items | layers | nonAsciiItems | nonAsciiLayers | emptyItems | emptyLayers | maxItemLength | maxLayerLength", stats.items + " | " + stats.layers + " | " + stats.nonAsciiItems + " | " + stats.nonAsciiLayers + " | " + stats.emptyItems + " | " + stats.emptyLayers + " | " + stats.maxItemLength + " | " + stats.maxLayerLength].join("\n");
    } catch (e) {
        return "Error: " + e.toString();
    }
}
