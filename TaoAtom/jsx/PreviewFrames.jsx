// Preview renderer adapted from the original Atom frame pipeline.
// Exposes:
//   atom_previewFrames(optionsJson)

function __atom_previewEnsureFolder(folder) {
    if (folder && !folder.exists) {
        try { folder.create(); } catch (_) {}
    }
    return folder;
}

function __atom_previewClamp(value, minValue, maxValue) {
    var n = Number(value);
    if (!isFinite(n)) n = minValue;
    if (n < minValue) n = minValue;
    if (n > maxValue) n = maxValue;
    return n;
}

function __atom_previewClampTime(comp, time) {
    var t = Number(time);
    if (!isFinite(t) || t < 0) t = 0;
    var frameDuration = (comp && comp.frameRate > 0) ? (1 / comp.frameRate) : 0;
    var maxTime = comp.duration > frameDuration ? (comp.duration - frameDuration) : comp.duration;
    if (t > maxTime) t = maxTime;
    return t;
}

function __atom_previewRoundToFrame(comp, time) {
    var t = __atom_previewClampTime(comp, time);
    var fps = (comp && comp.frameRate > 0) ? Number(comp.frameRate) : 0;
    if (!fps) return t;
    return __atom_previewClampTime(comp, Math.round(t * fps) / fps);
}

function __atom_previewCleanupProxy(prefix) {
    var targetPrefix = String(prefix || "__atom_frame_proxy__");
    try {
        if (!app || !app.project) return;
        for (var i = app.project.numItems; i >= 1; i--) {
            var item = null;
            try { item = app.project.item(i); } catch (_) { item = null; }
            if (!item || !(item instanceof CompItem)) continue;
            var name = "";
            try { name = String(item.name || ""); } catch (_) { name = ""; }
            if (name.indexOf(targetPrefix) === 0) {
                try { item.remove(); } catch (_) {}
            }
        }
    } catch (_) {}
}

function __atom_previewResolveComp(compId) {
    var target = null;
    if (typeof compId === "number" && isFinite(compId)) {
        try { target = app.project.itemByID(compId); } catch (_) { target = null; }
    }
    if (!target) {
        try {
            if (app.project.activeItem && (app.project.activeItem instanceof CompItem)) {
                target = app.project.activeItem;
            }
        } catch (_) {}
    }
    if (!target) {
        for (var i = 1; i <= app.project.numItems; i++) {
            var item = null;
            try { item = app.project.item(i); } catch (_) { item = null; }
            if (item && item instanceof CompItem) {
                var itemName = "";
                try { itemName = String(item.name || ""); } catch (_) { itemName = ""; }
                if (itemName.indexOf("__") !== 0) {
                    target = item;
                    break;
                }
                if (!target) target = item;
            }
        }
    }
    return target;
}

function __atom_previewBuildTimes(comp, opts) {
    var explicitTimes = opts.times;
    var times = [];
    var i;
    var key;
    var seen = {};

    if (explicitTimes && explicitTimes.length) {
        for (i = 0; i < explicitTimes.length; i++) {
            var explicitTime = __atom_previewRoundToFrame(comp, explicitTimes[i]);
            key = explicitTime.toFixed(5);
            if (!seen[key]) {
                seen[key] = true;
                times.push(explicitTime);
            }
        }
        return times;
    }

    if (opts.useCurrentTime) {
        var currentTime = 0;
        try {
            if (app.project.activeItem && (app.project.activeItem instanceof CompItem)) {
                currentTime = Number(app.project.activeItem.time || 0);
            }
        } catch (_) {}
        times.push(__atom_previewRoundToFrame(comp, currentTime));
        return times;
    }

    var count = Number(opts.count || 0);
    if (!isFinite(count) || count <= 0) count = 0;
    if (count > 12) count = 12;

    var start = 0;
    var end = Number(comp.duration || 0);
    if (opts.range && opts.range.length === 2) {
        start = Number(opts.range[0] || 0);
        end = Number(opts.range[1] || comp.duration || 0);
    }
    if (!isFinite(start) || start < 0) start = 0;
    if (!isFinite(end) || end < start) end = Number(comp.duration || 0);

    var activeTime = 0;
    try {
        if (app.project.activeItem && (app.project.activeItem instanceof CompItem) && app.project.activeItem.id === comp.id) {
            activeTime = Number(app.project.activeItem.time || 0);
        }
    } catch (_) {
        activeTime = 0;
    }
    activeTime = __atom_previewRoundToFrame(comp, activeTime);

    if (!count) {
        var duration = Math.max(0, Number(end - start || 0));
        var seeds = [];
        if (opts.range && opts.range.length === 2) {
            count = duration <= 2 ? 4 : duration <= 8 ? 5 : duration <= 20 ? 6 : 7;
            if (count < 2) count = 2;
        } else if (duration <= 1.5) {
            seeds = [0, 0.33, 0.66, 1];
        } else if (duration <= 6) {
            seeds = [0, 0.18, 0.42, 0.68, 0.9, 1];
        } else if (duration <= 20) {
            seeds = [0, 0.1, 0.24, 0.4, 0.58, 0.76, 0.92, 1];
        } else {
            seeds = [0, 0.06, 0.16, 0.32, 0.5, 0.68, 0.84, 0.94, 1];
        }

        for (i = 0; i < seeds.length; i++) {
            var overviewTime = __atom_previewRoundToFrame(comp, start + (end - start) * seeds[i]);
            key = overviewTime.toFixed(5);
            if (!seen[key]) {
                seen[key] = true;
                times.push(overviewTime);
            }
        }

        if (activeTime > start && activeTime < end) {
            key = activeTime.toFixed(5);
            if (!seen[key]) {
                seen[key] = true;
                times.push(activeTime);
            }
            var frameSpan = (comp && comp.frameRate > 0) ? (2 / comp.frameRate) : 0.08;
            var beforeTime = __atom_previewRoundToFrame(comp, activeTime - frameSpan);
            var afterTime = __atom_previewRoundToFrame(comp, activeTime + frameSpan);
            key = beforeTime.toFixed(5);
            if (!seen[key] && beforeTime > start) {
                seen[key] = true;
                times.push(beforeTime);
            }
            key = afterTime.toFixed(5);
            if (!seen[key] && afterTime < end) {
                seen[key] = true;
                times.push(afterTime);
            }
        }

        times.sort(function (a, b) { return a - b; });
        if (times.length > 9) {
            var trimmed = [];
            var indexes = [0, Math.floor(times.length * 0.16), Math.floor(times.length * 0.32), Math.floor(times.length * 0.5), Math.floor(times.length * 0.68), Math.floor(times.length * 0.84), times.length - 1];
            for (i = 0; i < indexes.length; i++) {
                var idx = indexes[i];
                if (idx < 0) idx = 0;
                if (idx >= times.length) idx = times.length - 1;
                key = times[idx].toFixed(5);
                if (!seen["trim_" + key]) {
                    seen["trim_" + key] = true;
                    trimmed.push(times[idx]);
                }
            }
            times = trimmed.sort(function (a, b) { return a - b; });
        }
        return times;
    }

    if (count === 1) {
        times.push(__atom_previewRoundToFrame(comp, start));
        return times;
    }

    var step = (end - start) / (count - 1);
    for (i = 0; i < count; i++) {
        var sampledTime = __atom_previewRoundToFrame(comp, start + step * i);
        key = sampledTime.toFixed(5);
        if (!seen[key]) {
            seen[key] = true;
            times.push(sampledTime);
        }
    }
    return times;
}

function __atom_previewWaitForOutput(file, attempts, delayMs) {
    var tries = attempts || 60;
    var delay = delayMs || 45;
    for (var i = 0; i < tries; i++) {
        try {
            if (file && file.exists) {
                file.open("r");
                file.close();
                if (file.length && file.length > 0) return true;
            }
        } catch (_) {}
        try { $.sleep(delay); } catch (_) {}
    }
    return false;
}

function __atom_previewCandidateWidths(maxWidth) {
    var base = Math.max(64, Math.round(Number(maxWidth) || 900));
    var widths = [base];
    if (base >= 760) widths.push(Math.max(520, Math.round(base * 0.86)));
    if (base >= 940) widths.push(Math.max(520, Math.round(base * 0.72)));

    var out = [];
    var seen = {};
    for (var i = 0; i < widths.length; i++) {
        var key = String(widths[i]);
        if (!seen[key]) {
            seen[key] = true;
            out.push(widths[i]);
        }
    }
    while (out.length < 3) out.push(out[out.length - 1]);
    return out.slice(0, 3);
}

function __atom_previewRenderFrame(comp, time, outPath, maxWidth, allowUpscale, proxyName) {
    var originalBpc = null;
    var bpcAdjusted = false;
    try {
        __atom_previewCleanupProxy("__atom_frame_proxy__");

        var w = Number(comp.width || 1);
        var h = Number(comp.height || 1);
        var scale = Number(maxWidth || 900) / Math.max(w, h);
        if (!allowUpscale && scale > 1) scale = 1;

        var pw = Math.round(w * scale);
        var ph = Math.round(h * scale);
        if (pw % 2 !== 0) pw += 1;
        if (ph % 2 !== 0) ph += 1;
        if (pw < 2) pw = 2;
        if (ph < 2) ph = 2;

        var proxy = app.project.items.addComp(proxyName, pw, ph, comp.pixelAspect || 1, comp.duration, comp.frameRate);
        var layer = proxy.layers.add(comp);
        layer.property("Transform").property("Scale").setValue([scale * 100, scale * 100]);

        var outFile = new File(outPath);
        if (outFile && outFile.parent) __atom_previewEnsureFolder(outFile.parent);
        try {
            if (outFile.exists) outFile.remove();
        } catch (_) {}

        var targetTime = __atom_previewClampTime(comp, time);
        try {
            originalBpc = app.project.bitsPerChannel;
            if (originalBpc && originalBpc > 8) {
                app.project.bitsPerChannel = 8;
                bpcAdjusted = true;
            }
        } catch (_) {}

        proxy.saveFrameToPng(targetTime, outFile);
        var wroteFile = __atom_previewWaitForOutput(outFile, 60, 45);

        try {
            if (bpcAdjusted && originalBpc) app.project.bitsPerChannel = originalBpc;
        } catch (_) {}
        try { proxy.remove(); } catch (_) {}

        if (!wroteFile) {
            return {
                ok: false,
                error: "saveFrameToPng did not create output",
                details: { path: outFile.fsName, targetTime: targetTime }
            };
        }

        return {
            ok: true,
            path: outFile.fsName,
            targetTime: targetTime,
            width: pw,
            height: ph,
            scale: scale,
            bpcAdjusted: !!bpcAdjusted,
            originalBpc: originalBpc
        };
    } catch (e) {
        try {
            if (bpcAdjusted && originalBpc) app.project.bitsPerChannel = originalBpc;
        } catch (_) {}
        __atom_previewCleanupProxy("__atom_frame_proxy__");
        return { ok: false, error: String(e) };
    }
}

function __atom_previewRenderWithRetry(comp, time, maxWidth, allowUpscale, outFolder) {
    var candidateWidths = __atom_previewCandidateWidths(maxWidth);
    var attempts = [];
    var lastError = null;

    for (var i = 0; i < candidateWidths.length; i++) {
        var width = candidateWidths[i];
        var stamp = String(new Date().getTime()) + "_" + i + "_" + Math.floor(Math.random() * 10000);
        var fileStem = "frame_" + comp.id + "_" + Math.round(time * 1000) + "_" + stamp;
        var outPath = outFolder.fsName + "/" + fileStem + ".png";
        var proxyName = "__atom_frame_proxy__" + stamp;
        var rendered = __atom_previewRenderFrame(comp, time, outPath, width, allowUpscale, proxyName);
        attempts.push(width);
        if (rendered.ok) {
            rendered.attempts = i + 1;
            rendered.attemptedWidths = attempts;
            rendered.usedMaxWidth = width;
            rendered.recoveredFromRetry = i > 0;
            return rendered;
        }
        lastError = rendered;
        try { $.sleep(140 * (i + 1)); } catch (_) {}
    }

    return {
        ok: false,
        error: (lastError && lastError.error) ? lastError.error : "Frame render failed",
        details: lastError && lastError.details ? lastError.details : null,
        attempts: attempts.length,
        attemptedWidths: attempts
    };
}

function atom_previewFrames(optionsJson) {
    try {
        var opts = {};
        try { opts = optionsJson ? JSON.parse(optionsJson) : {}; } catch (_) { opts = {}; }
        if (!app || !app.project) return JSON.stringify({ ok: false, error: "No active project" });

        var comp = __atom_previewResolveComp((typeof opts.compId === "number") ? opts.compId : null);
        if (!comp || !(comp instanceof CompItem)) {
            return JSON.stringify({ ok: false, error: "No active composition" });
        }

        var allowUpscale = opts.allowUpscale === true;
        var maxWidth = Number(opts.maxWidth || 900);
        if (!isFinite(maxWidth) || maxWidth < 64) maxWidth = 900;
        if (maxWidth > 2000) maxWidth = 2000;

        var outDir = String(opts.outDir || "");
if (!outDir) outDir = Folder.userData.fsName + "/taoatom/frames";
        var outFolder = new Folder(outDir);
        __atom_previewEnsureFolder(outFolder);

        var times = __atom_previewBuildTimes(comp, opts);
        var frames = [];
        var failures = [];
        var warnings = [];
        var retryStats = {
            totalFrames: times.length,
            totalAttempts: 0,
            retriedFrames: 0,
            recoveredFrames: 0,
            reducedWidthFrames: 0,
            maxAttemptsUsed: 1
        };

        for (var i = 0; i < times.length; i++) {
            var rendered = __atom_previewRenderWithRetry(comp, times[i], maxWidth, allowUpscale, outFolder);
            retryStats.totalAttempts += Number(rendered.attempts || 1);
            retryStats.maxAttemptsUsed = Math.max(retryStats.maxAttemptsUsed, Number(rendered.attempts || 1));
            if (Number(rendered.attempts || 1) > 1) retryStats.retriedFrames += 1;
            if (rendered.recoveredFromRetry) retryStats.recoveredFrames += 1;
            if (rendered.ok && Number(rendered.usedMaxWidth || maxWidth) < maxWidth) retryStats.reducedWidthFrames += 1;

            if (!rendered.ok) {
                failures.push({
                    time: times[i],
                    error: rendered.error || "Frame render failed",
                    details: rendered.details || null,
                    attempts: rendered.attempts || 1,
                    attemptedWidths: rendered.attemptedWidths || [maxWidth]
                });
                continue;
            }

            frames.push(rendered);
            if (i < times.length - 1) {
                try { $.sleep(25); } catch (_) {}
            }
        }

        if (retryStats.recoveredFrames > 0) {
            warnings.push("Recovered " + retryStats.recoveredFrames + " frame(s) via retry.");
        }
        if (retryStats.reducedWidthFrames > 0) {
            warnings.push(retryStats.reducedWidthFrames + " frame(s) required reduced width fallback.");
        }

        if (!frames.length) {
            return JSON.stringify({
                ok: false,
                error: "All frame renders failed",
                compId: comp.id,
                compName: comp.name || "",
                frames: [],
                failures: failures,
                retryStats: retryStats,
                warnings: warnings
            });
        }

        return JSON.stringify({
            ok: true,
            compId: comp.id,
            compName: comp.name || "",
            duration: Number(comp.duration || 0),
            frameRate: Number(comp.frameRate || 0),
            width: Number(comp.width || 0),
            height: Number(comp.height || 0),
            sampleStrategy: (opts.times && opts.times.length) ? "explicit_times" : (opts.useCurrentTime ? "current_time" : ((opts.range && opts.range.length === 2) ? "range_sampled" : (opts.count ? "count_sampled" : "adaptive_overview"))),
            frames: frames,
            failures: failures,
            retryStats: retryStats,
            warnings: warnings,
            requestedMaxWidth: maxWidth,
            allowUpscale: allowUpscale
        });
    } catch (e) {
        return JSON.stringify({ ok: false, error: String(e) });
    }
}
