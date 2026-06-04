// Telemetry-enabled ExtendScript runner inspired by Atom's run_extendscript tool.
// Exposes:
//   atom_runExtendScriptWithTelemetry(optionsJson)

function __atom_rt_collectCompSnapshot(comp) {
    if (!comp) return null;
    var snapshot = {
        id: comp.id,
        name: comp.name || "",
        numLayers: comp.numLayers || 0,
        duration: Number(comp.duration || 0),
        width: Number(comp.width || 0),
        height: Number(comp.height || 0),
        layers: []
    };
    for (var i = 1; i <= (comp.numLayers || 0); i++) {
        var layer = null;
        try { layer = comp.layer(i); } catch (_) { layer = null; }
        if (!layer) continue;
        snapshot.layers.push({
            id: (function () { try { return layer.id; } catch (_) { return -1; } })(),
            index: i,
            name: layer.name || "",
            type: __atom_getLayerType(layer),
            enabled: (function () { try { return layer.enabled !== false; } catch (_) { return true; } })(),
            locked: (function () { try { return layer.locked === true; } catch (_) { return false; } })(),
            threeD: (function () { try { return layer.threeDLayer === true; } catch (_) { return false; } })(),
            parentId: (function () { try { return layer.parent ? layer.parent.id : null; } catch (_) { return null; } })(),
            fxCount: __atom_getLayerFxCount(layer),
            inPoint: (function () { try { return Number(layer.inPoint || 0); } catch (_) { return 0; } })(),
            outPoint: (function () { try { return Number(layer.outPoint || 0); } catch (_) { return 0; } })()
        });
    }
    return snapshot;
}

function __atom_rt_snapshotProjectState() {
    var state = {
        itemCount: 0,
        compCount: 0,
        activeCompId: null,
        activeCompName: "",
        activeComp: null,
        comps: []
    };
    if (!app || !app.project) return state;

    state.itemCount = Number(app.project.numItems || 0);
    for (var i = 1; i <= app.project.numItems; i++) {
        var item = null;
        try { item = app.project.item(i); } catch (_) { item = null; }
        if (!item || !(item instanceof CompItem)) continue;
        state.compCount += 1;
        state.comps.push({
            id: item.id,
            name: item.name || "",
            numLayers: item.numLayers || 0
        });
    }

    var activeComp = __atom_resolveComp(null);
    if (activeComp) {
        state.activeCompId = activeComp.id;
        state.activeCompName = activeComp.name || "";
        state.activeComp = __atom_rt_collectCompSnapshot(activeComp);
    }
    return state;
}

function __atom_rt_indexById(rows) {
    var map = {};
    var list = rows || [];
    for (var i = 0; i < list.length; i++) {
        var row = list[i];
        if (!row || !row.id) continue;
        map[String(row.id)] = row;
    }
    return map;
}

function __atom_rt_layerChangeKeys(beforeLayer, afterLayer) {
    var changes = [];
    if (!beforeLayer || !afterLayer) return changes;
    if (beforeLayer.name !== afterLayer.name) changes.push("name");
    if (beforeLayer.type !== afterLayer.type) changes.push("type");
    if (!!beforeLayer.enabled !== !!afterLayer.enabled) changes.push("enabled");
    if (!!beforeLayer.locked !== !!afterLayer.locked) changes.push("locked");
    if (!!beforeLayer.threeD !== !!afterLayer.threeD) changes.push("threeD");
    if (String(beforeLayer.parentId) !== String(afterLayer.parentId)) changes.push("parent");
    if (Number(beforeLayer.fxCount) !== Number(afterLayer.fxCount)) changes.push("fx");
    if (Math.abs(Number(beforeLayer.inPoint) - Number(afterLayer.inPoint)) > 0.001) changes.push("inPoint");
    if (Math.abs(Number(beforeLayer.outPoint) - Number(afterLayer.outPoint)) > 0.001) changes.push("outPoint");
    return changes;
}

function __atom_rt_diffProjectState(beforeState, afterState) {
    var diff = {
        itemCountBefore: Number(beforeState.itemCount || 0),
        itemCountAfter: Number(afterState.itemCount || 0),
        compCountBefore: Number(beforeState.compCount || 0),
        compCountAfter: Number(afterState.compCount || 0),
        activeCompBefore: beforeState.activeCompName || "",
        activeCompAfter: afterState.activeCompName || "",
        layersAdded: [],
        layersRemoved: [],
        layersChanged: []
    };

    var beforeComp = beforeState.activeComp;
    var afterComp = afterState.activeComp;
    if (!beforeComp || !afterComp || beforeComp.id !== afterComp.id) {
        return diff;
    }

    var beforeLayers = __atom_rt_indexById(beforeComp.layers || []);
    var afterLayers = __atom_rt_indexById(afterComp.layers || []);
    var key;

    for (key in afterLayers) {
        if (!afterLayers.hasOwnProperty(key)) continue;
        if (!beforeLayers[key]) {
            diff.layersAdded.push(afterLayers[key]);
        }
    }

    for (key in beforeLayers) {
        if (!beforeLayers.hasOwnProperty(key)) continue;
        if (!afterLayers[key]) {
            diff.layersRemoved.push(beforeLayers[key]);
        } else {
            var changed = __atom_rt_layerChangeKeys(beforeLayers[key], afterLayers[key]);
            if (changed.length) {
                diff.layersChanged.push({
                    layerId: afterLayers[key].id,
                    name: afterLayers[key].name,
                    changed: changed
                });
            }
        }
    }

    return diff;
}

function __atom_rt_summarizeDiff(diff) {
    var lines = [];
    var itemDelta = Number(diff.itemCountAfter || 0) - Number(diff.itemCountBefore || 0);
    var compDelta = Number(diff.compCountAfter || 0) - Number(diff.compCountBefore || 0);

    if (itemDelta !== 0) lines.push("items: " + diff.itemCountBefore + " -> " + diff.itemCountAfter + " (" + (itemDelta > 0 ? "+" : "") + itemDelta + ")");
    if (compDelta !== 0) lines.push("comps: " + diff.compCountBefore + " -> " + diff.compCountAfter + " (" + (compDelta > 0 ? "+" : "") + compDelta + ")");
    if (diff.activeCompBefore || diff.activeCompAfter) {
        lines.push('active comp: "' + (diff.activeCompBefore || "-") + '" -> "' + (diff.activeCompAfter || "-") + '"');
    }

    var i;
    for (i = 0; i < diff.layersAdded.length; i++) {
        lines.push('+ layer [' + diff.layersAdded[i].id + '] "' + diff.layersAdded[i].name + '"');
    }
    for (i = 0; i < diff.layersRemoved.length; i++) {
        lines.push('- layer [' + diff.layersRemoved[i].id + '] "' + diff.layersRemoved[i].name + '"');
    }
    for (i = 0; i < diff.layersChanged.length; i++) {
        lines.push('~ layer [' + diff.layersChanged[i].layerId + '] "' + diff.layersChanged[i].name + '" changed: ' + diff.layersChanged[i].changed.join(", "));
    }

    if (!lines.length) lines.push("No project changes detected.");
    return lines.join("\n");
}

function __atom_rt_expressionMap(rows) {
    var map = {};
    var i;
    for (i = 0; i < rows.length; i++) {
        map[String(rows[i].key)] = rows[i];
    }
    return map;
}

function __atom_rt_newExpressionErrors(beforeRows, afterRows) {
    var out = [];
    var beforeMap = __atom_rt_expressionMap(beforeRows);
    for (var i = 0; i < afterRows.length; i++) {
        if (!beforeMap[String(afterRows[i].key)]) out.push(afterRows[i]);
    }
    return out;
}

function __atom_rt_formatExpressionErrors(newRows, currentRows) {
    var lines = [];
    var list = newRows && newRows.length ? newRows : currentRows;
    if (!list || !list.length) return "";
    for (var i = 0; i < list.length; i++) {
        lines.push('[' + list[i].layerId + '] ' + list[i].layerName + " | " + list[i].path + " | " + list[i].error);
    }
    return lines.join("\n");
}

function __atom_rt_collectPropertyTreeText(compId) {
    try {
        return atom_scanPropertyTree(JSON.stringify({
            compId: compId,
            depth: 2,
            limit: 120
        }));
    } catch (_) {}
    return "";
}

function __atom_rt_trim(text) {
    return String(text || "").replace(/^\s+|\s+$/g, "");
}

function __atom_rt_extractMutationAttempts(code) {
    var text = String(code || "");
    var lines = text.split(/\r?\n/);
    var out = [];
    var patterns = [
        { op: "addProperty", re: /\.addProperty\s*\(/ },
        { op: "setValue", re: /\.setValue\s*\(/ },
        { op: "setValueAtTime", re: /\.setValueAtTime\s*\(/ },
        { op: "setValuesAtTimes", re: /\.setValuesAtTimes\s*\(/ },
        { op: "setTemporalEaseAtKey", re: /\.setTemporalEaseAtKey\s*\(/ },
        { op: "setInterpolationTypeAtKey", re: /\.setInterpolationTypeAtKey\s*\(/ },
        { op: "expression", re: /\.expression\s*=/ },
        { op: "moveBefore", re: /\.moveBefore\s*\(/ },
        { op: "moveAfter", re: /\.moveAfter\s*\(/ },
        { op: "parent", re: /\.parent\s*=/ },
        { op: "enabled", re: /\.enabled\s*=/ },
        { op: "opacity", re: /Opacity/i },
        { op: "name", re: /\.name\s*=/ }
    ];
    var i, j;
    for (i = 0; i < lines.length; i++) {
        var line = __atom_rt_trim(lines[i]);
        if (!line) continue;
        for (j = 0; j < patterns.length; j++) {
            if (patterns[j].re.test(line)) {
                out.push({
                    line: i + 1,
                    op: patterns[j].op,
                    code: line
                });
                break;
            }
        }
    }
    return out;
}

function __atom_rt_buildFailedMutations(executionError, attempts) {
    var err = __atom_rt_trim(executionError);
    if (!err) return [];
    var failed = [];
    if (attempts && attempts.length) {
        failed.push({
            op: attempts[attempts.length - 1].op,
            line: attempts[attempts.length - 1].line,
            code: attempts[attempts.length - 1].code,
            error: err
        });
    } else {
        failed.push({
            op: "unknown",
            line: 0,
            code: "",
            error: err
        });
    }
    return failed;
}

function __atom_rt_formatMutationAttempts(attempts) {
    if (!attempts || !attempts.length) return "";
    var lines = [];
    for (var i = 0; i < attempts.length; i++) {
        lines.push("#" + String(i + 1) + " L" + String(attempts[i].line || 0) + " | " + attempts[i].op + " | " + attempts[i].code);
    }
    return lines.join("\n");
}

function __atom_rt_previewArg(value) {
    if (value === null) return "null";
    if (value === undefined) return "undefined";
    var t = typeof value;
    if (t === "string") return '"' + value.replace(/\s+/g, " ").slice(0, 80) + '"';
    if (t === "number" || t === "boolean") return String(value);
    try {
        if (value.length !== undefined && t !== "function") return "[len=" + String(value.length) + "]";
    } catch (_) {}
    try {
        if (value.name) return String(value.name);
    } catch (_) {}
    return "[" + t + "]";
}

function __atom_rt_previewArgs(argsLike) {
    var out = [];
    var i;
    for (i = 0; i < argsLike.length; i++) {
        out.push(__atom_rt_previewArg(argsLike[i]));
    }
    return out.join(", ");
}

function __atom_rt_findOwningLayer(target) {
    if (!target) return null;
    try {
        if (target.containingComp && target.index !== undefined) {
            return {
                id: target.id,
                name: target.name || "",
                index: target.index
            };
        }
    } catch (_) {}
    try {
        if (target.propertyDepth && typeof target.propertyGroup === "function") {
            for (var depth = target.propertyDepth; depth >= 1; depth--) {
                var group = null;
                try { group = target.propertyGroup(depth); } catch (__){ group = null; }
                if (!group) continue;
                try {
                    if (group.containingComp && group.index !== undefined) {
                        return {
                            id: group.id,
                            name: group.name || "",
                            index: group.index
                        };
                    }
                } catch (_e) {}
            }
        }
    } catch (_d) {}
    return null;
}

function __atom_rt_getPropertyPath(target) {
    if (!target) return "";
    var names = [];
    try {
        if (target.propertyDepth && typeof target.propertyGroup === "function") {
            for (var depth = target.propertyDepth; depth >= 1; depth--) {
                var group = null;
                try { group = target.propertyGroup(depth); } catch (_){ group = null; }
                if (!group) continue;
                try {
                    names.unshift(group.matchName || group.name || ("group" + String(depth)));
                } catch (__){}
            }
            names.push(target.matchName || target.name || "property");
            return names.join(" > ");
        }
    } catch (_) {}
    try {
        return target.matchName || target.name || "";
    } catch (__){
        return "";
    }
}

function __atom_rt_describeTarget(target) {
    var layer = __atom_rt_findOwningLayer(target);
    var path = __atom_rt_getPropertyPath(target);
    var targetName = "";
    try { targetName = target.matchName || target.name || ""; } catch (_) { targetName = ""; }
    return {
        target: path || targetName || "",
        layerId: layer ? layer.id : null,
        layerName: layer ? layer.name : "",
        propertyPath: path
    };
}

function __atom_rt_buildAttemptBuckets(attempts) {
    var buckets = {};
    var list = attempts || [];
    var i;
    for (i = 0; i < list.length; i++) {
        var op = String(list[i].op || "");
        if (!buckets[op]) buckets[op] = [];
        buckets[op].push(list[i]);
    }
    return buckets;
}

function __atom_rt_takeAttempt(op, buckets) {
    var key = String(op || "");
    if (!buckets || !buckets[key] || !buckets[key].length) return null;
    return buckets[key].shift();
}

function __atom_rt_pushLimitedRow(sink, row, overflowRef) {
    if (!sink) return;
    if (!overflowRef) overflowRef = { value: 0 };
    if (sink.length >= 2000) {
        overflowRef.value += 1;
        return;
    }
    sink.push(row);
}

function __atom_rt_pushRuntimeMutation(sink, op, target, argsLike, ok, err, buckets, overflowRef) {
    var matched = __atom_rt_takeAttempt(op, buckets);
    var desc = __atom_rt_describeTarget(target);
    __atom_rt_pushLimitedRow(sink, {
        op: String(op || ""),
        line: matched ? Number(matched.line || 0) : 0,
        code: matched ? String(matched.code || "") : "",
        target: String(desc.target || ""),
        layerId: desc.layerId,
        layerName: desc.layerName || "",
        propertyPath: desc.propertyPath || "",
        detail: __atom_rt_previewArgs(argsLike),
        ok: ok === true,
        error: err ? String(err) : ""
    }, overflowRef);
}

function __atom_rt_wrapPrototypeMethod(ctorName, methodName, opName, sink, buckets, restoreFns, overflowRef) {
    var ctor = null;
    try { ctor = $.global[ctorName]; } catch (_) { ctor = null; }
    if (!ctor || !ctor.prototype || typeof ctor.prototype[methodName] !== "function") return;
    var original = ctor.prototype[methodName];
    if (!original || original.__atomRtWrapped === true) return;
    ctor.prototype[methodName] = function () {
        try {
            var result = original.apply(this, arguments);
            __atom_rt_pushRuntimeMutation(sink, opName, this, arguments, true, "", buckets, overflowRef);
            return result;
        } catch (err) {
            __atom_rt_pushRuntimeMutation(sink, opName, this, arguments, false, err, buckets, overflowRef);
            throw err;
        }
    };
    ctor.prototype[methodName].__atomRtWrapped = true;
    restoreFns.push(function () {
        try { ctor.prototype[methodName] = original; } catch (_) {}
    });
}

function __atom_rt_installRuntimePatches(sink, attempts, overflowRef) {
    var restoreFns = [];
    var buckets = __atom_rt_buildAttemptBuckets(attempts);
    var specs = [
        ["Property", "setValue", "setValue"],
        ["Property", "setValueAtTime", "setValueAtTime"],
        ["Property", "setValuesAtTimes", "setValuesAtTimes"],
        ["Property", "setTemporalEaseAtKey", "setTemporalEaseAtKey"],
        ["Property", "setInterpolationTypeAtKey", "setInterpolationTypeAtKey"],
        ["Property", "setSpatialTangentsAtKey", "setSpatialTangentsAtKey"],
        ["Property", "setSpatialAutoBezierAtKey", "setSpatialAutoBezierAtKey"],
        ["Property", "setTemporalAutoBezierAtKey", "setTemporalAutoBezierAtKey"],
        ["Property", "removeKey", "removeKey"],
        ["PropertyGroup", "addProperty", "addProperty"],
        ["Layer", "moveBefore", "moveBefore"],
        ["Layer", "moveAfter", "moveAfter"],
        ["Layer", "duplicate", "duplicate"],
        ["Layer", "remove", "remove"]
    ];
    var i;
    for (i = 0; i < specs.length; i++) {
        try {
            __atom_rt_wrapPrototypeMethod(specs[i][0], specs[i][1], specs[i][2], sink, buckets, restoreFns, overflowRef);
        } catch (_) {}
    }
    return function () {
        for (var j = restoreFns.length - 1; j >= 0; j--) {
            try { restoreFns[j](); } catch (_) {}
        }
    };
}

function __atom_rt_collectPropTouches(runtimeMutations) {
    var rows = [];
    var seen = {};
    var i;
    for (i = 0; i < (runtimeMutations || []).length; i++) {
        var row = runtimeMutations[i];
        var path = String(row && (row.propertyPath || row.target) || "");
        if (!path) continue;
        var key = String(row.layerId || "") + "::" + path;
        if (seen[key]) continue;
        seen[key] = true;
        rows.push({
            layerId: row.layerId,
            layerName: row.layerName || "",
            path: path,
            op: row.op || "",
            line: row.line || 0
        });
    }
    return rows;
}

function __atom_rt_collectLayerTouches(touchedLayers) {
    var rows = [];
    var list = touchedLayers || [];
    for (var i = 0; i < list.length; i++) {
        rows.push({
            layerId: list[i].id,
            layerName: list[i].name || "",
            reason: list[i].reason || ""
        });
    }
    return rows;
}

function __atom_rt_collectTouchedLayers(runtimeMutations, diff) {
    var rows = [];
    var byId = {};
    var i;
    function pushRow(id, name, reason) {
        var key = String(id || "");
        if (!key) return;
        if (!byId[key]) {
            byId[key] = {
                id: id,
                name: name || "",
                reason: reason || ""
            };
            rows.push(byId[key]);
            return;
        }
        if (reason && byId[key].reason.indexOf(reason) < 0) {
            byId[key].reason = byId[key].reason ? (byId[key].reason + ", " + reason) : reason;
        }
        if (!byId[key].name && name) byId[key].name = name;
    }
    for (i = 0; i < (runtimeMutations || []).length; i++) {
        pushRow(runtimeMutations[i].layerId, runtimeMutations[i].layerName, runtimeMutations[i].op);
    }
    for (i = 0; i < (diff.layersAdded || []).length; i++) {
        pushRow(diff.layersAdded[i].id, diff.layersAdded[i].name, "added");
    }
    for (i = 0; i < (diff.layersChanged || []).length; i++) {
        pushRow(diff.layersChanged[i].layerId, diff.layersChanged[i].name, "changed");
    }
    for (i = 0; i < (diff.layersRemoved || []).length; i++) {
        pushRow(diff.layersRemoved[i].id, diff.layersRemoved[i].name, "removed");
    }
    return rows;
}

function __atom_rt_collectPropertyTreeTextForLayers(compId, touchedRows) {
    var ids = [];
    var i;
    for (i = 0; i < (touchedRows || []).length; i++) {
        if (touchedRows[i] && touchedRows[i].id !== null && touchedRows[i].id !== undefined) ids.push(Number(touchedRows[i].id));
    }
    try {
        if (ids.length) {
            return atom_scanPropertyTree(JSON.stringify({
                compId: compId,
                layerIds: ids,
                depth: 2,
                limit: 200
            }));
        }
    } catch (_) {}
    return __atom_rt_collectPropertyTreeText(compId);
}

function __atom_rt_buildFailedMutationsFromRuntime(executionError, attempts, runtimeMutations) {
    var runtimeFailures = [];
    var i;
    for (i = 0; i < (runtimeMutations || []).length; i++) {
        if (runtimeMutations[i].ok === false) {
            runtimeFailures.push({
                op: runtimeMutations[i].op || "unknown",
                line: runtimeMutations[i].line || 0,
                code: runtimeMutations[i].code || "",
                error: runtimeMutations[i].error || executionError || ""
            });
        }
    }
    if (runtimeFailures.length) return runtimeFailures;
    return __atom_rt_buildFailedMutations(executionError, attempts);
}

function atom_runExtendScriptWithTelemetry(optionsJson) {
    var opts = {};
    try { opts = optionsJson ? JSON.parse(optionsJson) : {}; } catch (_) { opts = {}; }

    var code = String(opts.code || "");
var undoGroupName = String(opts.undoGroupName || "TaoAtom Script");
var checkpointLabel = String(opts.checkpointLabel || undoGroupName || "TaoAtom Script");

    if (!code.replace(/\s+/g, "")) {
        return JSON.stringify({ ok: false, error: "code is required" });
    }

    var diagnostics = [];
    var originalWriteln = $.writeln;
    var beforeState = __atom_rt_snapshotProjectState();
    var beforeComp = __atom_resolveComp(null);
    var beforeExpr = beforeComp ? __atom_collectExpressionIssues(beforeComp) : [];
    var checkpointResult = null;
    var execution = { ok: false, error: "", value: "" };
    var propertyTreeText = "";
    var mutationAttempts = __atom_rt_extractMutationAttempts(code);
    var runtimeMutations = [];
    var mutationOverflow = { value: 0 };
    var restoreRuntimePatches = function () {};

    try {
        try {
            checkpointResult = JSON.parse(atom_createCheckpoint(JSON.stringify({
                label: checkpointLabel,
                notes: checkpointLabel
            })));
        } catch (_) {
            checkpointResult = null;
        }

        $.writeln = function (message) {
            diagnostics.push(String(message));
            try { originalWriteln(message); } catch (__){}
        };
        try {
            restoreRuntimePatches = __atom_rt_installRuntimePatches(runtimeMutations, mutationAttempts, mutationOverflow);
        } catch (_) {
            restoreRuntimePatches = function () {};
        }

        var started = false;
        try {
            app.beginUndoGroup(undoGroupName);
            started = true;
            execution.value = eval(code);
            execution.ok = true;
        } catch (runErr) {
            execution.ok = false;
            execution.error = String(runErr);
            var exprCode = code.replace(/^\s+|\s+$/g, '').replace(/;\s*$/, '');
            if (exprCode && exprCode.indexOf('\n') < 0 && !/^(var|if|for|while|function|try|app\.|this\.|\{)/.test(exprCode)) {
                try {
                    execution.value = eval("(" + exprCode + ")");
                    execution.ok = true;
                    execution.error = "";
                } catch (_) {}
            }
        }
        try {
            if (started) app.endUndoGroup();
        } catch (_) {}
    } finally {
        try { restoreRuntimePatches(); } catch (_) {}
        $.writeln = originalWriteln;
    }

    var afterState = __atom_rt_snapshotProjectState();
    var afterComp = __atom_resolveComp(null);
    var afterExpr = afterComp ? __atom_collectExpressionIssues(afterComp) : [];
    var newExpr = __atom_rt_newExpressionErrors(beforeExpr, afterExpr);
    var diff = __atom_rt_diffProjectState(beforeState, afterState);
    var diffText = __atom_rt_summarizeDiff(diff);
    var expressionText = __atom_rt_formatExpressionErrors(newExpr, afterExpr);
    var expressionScanUnavailable = false;
    var failedMutations = __atom_rt_buildFailedMutationsFromRuntime(execution.error, mutationAttempts, runtimeMutations);
    var mutationText = __atom_rt_formatMutationAttempts(mutationAttempts);
    var touchedLayers = __atom_rt_collectTouchedLayers(runtimeMutations, diff);
    var propTouches = __atom_rt_collectPropTouches(runtimeMutations);
    var layerTouches = __atom_rt_collectLayerTouches(touchedLayers);

    try {
        propertyTreeText = __atom_rt_collectPropertyTreeTextForLayers(afterState.activeCompId || beforeState.activeCompId || null, touchedLayers);
    } catch (_) {
        propertyTreeText = "";
    }

    var lines = [];
    if (execution.ok && !newExpr.length) lines.push("OK");
    else if (execution.ok && newExpr.length) lines.push("ERROR: Expression error detected after script apply");
    else lines.push("ERROR: " + (execution.error || "unknown"));

    if (checkpointResult && checkpointResult.id) {
        lines.push("Pre-run checkpoint: " + checkpointResult.id);
        lines.push('Rollback: call revert_checkpoint with checkpointId="' + checkpointResult.id + '" when reset is cheaper than forward fixes.');
    } else {
        lines.push("Pre-run checkpoint: unavailable");
    }

    if (expressionText) {
        lines.push("Expression errors:");
        lines.push(expressionText);
    } else if (expressionScanUnavailable) {
        lines.push("Expression scan: unavailable");
    }

    lines.push("Diff:");
    lines.push(diffText);

    if (execution.ok && typeof execution.value !== "undefined") {
        lines.push("Return value:");
        lines.push(String(execution.value));
    }

    if (mutationText) {
        lines.push("Mutation attempts:");
        lines.push(mutationText);
    }

    if (runtimeMutations.length) {
        lines.push("Runtime mutations:");
        for (var rm = 0; rm < runtimeMutations.length; rm++) {
            lines.push((runtimeMutations[rm].ok === false ? "!" : ">") + " " + String(runtimeMutations[rm].op || "") + " | " + String(runtimeMutations[rm].target || runtimeMutations[rm].layerName || "") + " | " + String(runtimeMutations[rm].detail || ""));
        }
    }
    if (mutationOverflow.value > 0) {
        lines.push("Mutation overflow: +" + String(mutationOverflow.value));
    }

    if (failedMutations.length) {
        lines.push("Failed mutations:");
        for (var fm = 0; fm < failedMutations.length; fm++) {
            lines.push("L" + String(failedMutations[fm].line || 0) + " | " + failedMutations[fm].op + " | " + failedMutations[fm].error);
        }
    }

    if (touchedLayers.length) {
        lines.push("Touched layers:");
        for (var tl = 0; tl < touchedLayers.length; tl++) {
            lines.push("[" + String(touchedLayers[tl].id || "") + "] " + String(touchedLayers[tl].name || "") + " | " + String(touchedLayers[tl].reason || ""));
        }
    }
    if (propTouches.length) {
        lines.push("Touched paths:");
        for (var pt = 0; pt < propTouches.length; pt++) {
            lines.push("[" + String(propTouches[pt].layerId || "") + "] " + String(propTouches[pt].path || "") + " | " + String(propTouches[pt].op || ""));
        }
    }

    if (diagnostics.length) {
        lines.push("Diagnostics:");
        lines.push(diagnostics.join("\n"));
    }

    if (propertyTreeText) {
        lines.push("Property tree:");
        lines.push(propertyTreeText);
    }

    return JSON.stringify({
        ok: execution.ok,
        success: execution.ok,
        error: execution.error || "",
        returnValue: (typeof execution.value === "undefined") ? "" : String(execution.value),
        preCheckpoint: checkpointResult && checkpointResult.id ? checkpointResult.id : "",
        checkpoint: checkpointResult,
        rollbackHint: checkpointResult && checkpointResult.id ? ('call revert_checkpoint with checkpointId="' + checkpointResult.id + '"') : "",
        diff: diff,
        diffText: diffText,
        mutationAttempts: mutationAttempts,
        runtimeMutations: runtimeMutations,
        mutationOverflow: mutationOverflow.value,
        failedMutations: failedMutations,
        touchedLayers: touchedLayers,
        propTouches: propTouches,
        layerTouches: layerTouches,
        diagnostics: diagnostics.join("\n"),
        propertyTreeText: propertyTreeText,
        expressionErrors: {
            current: afterExpr,
            newErrors: newExpr,
            text: expressionText
        },
        summaryText: lines.join("\n")
    });
}
