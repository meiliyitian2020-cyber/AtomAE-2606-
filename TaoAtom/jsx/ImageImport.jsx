// Generated image import helpers.
// Exposes:
//   atom_importGeneratedImages(optionsJson)
//   atom_importLocalAssets(optionsJson)

function __taoatom_imageImportStringify(value) {
    try { return JSON.stringify(value); } catch (_) {}
    return '{"ok":false,"error":"Failed to serialize image import result."}';
}

function __taoatom_findOrCreateFolder(folderName) {
    var targetName = String(folderName || "TaoAtom");
    var rootFolder = null;
    try { rootFolder = app.project.rootFolder; } catch (_) { rootFolder = null; }
    if (!rootFolder) return null;
    for (var i = 1; i <= app.project.numItems; i++) {
        var item = null;
        try { item = app.project.item(i); } catch (_) { item = null; }
        if (!item) continue;
        try {
            if (item instanceof FolderItem && item.parentFolder === rootFolder && item.name === targetName) {
                return item;
            }
        } catch (_) {}
    }
    try {
        var created = app.project.items.addFolder(targetName);
        if (created) created.parentFolder = rootFolder;
        return created;
    } catch (_) {}
    return null;
}

function __taoatom_importSingleImage(filePath, targetFolder) {
    var file = new File(filePath);
    if (!file.exists) {
        throw new Error("Missing generated image: " + filePath);
    }
    var importOptions = new ImportOptions(file);
    var imported = app.project.importFile(importOptions);
    if (!imported) {
        throw new Error("After Effects import failed: " + filePath);
    }
    if (targetFolder) {
        try { imported.parentFolder = targetFolder; } catch (_) {}
    }
    return imported;
}

function __taoatom_importSingleAsset(filePath, targetFolder) {
    var file = new File(filePath);
    if (!file.exists) {
        throw new Error("Missing asset: " + filePath);
    }
    var importOptions = new ImportOptions(file);
    var imported = app.project.importFile(importOptions);
    if (!imported) {
        throw new Error("After Effects import failed: " + filePath);
    }
    if (targetFolder) {
        try { imported.parentFolder = targetFolder; } catch (_) {}
    }
    return imported;
}

function atom_importGeneratedImages(optionsJson) {
    try {
        var options = {};
        if (typeof optionsJson === "string" && optionsJson) options = JSON.parse(optionsJson);
        else if (optionsJson && typeof optionsJson === "object") options = optionsJson;
        if (!app || !app.project) {
            return __taoatom_imageImportStringify({ ok: false, error: "No active After Effects project." });
        }
        var files = options && options.files instanceof Array ? options.files : [];
        if (!files.length) {
            return __taoatom_imageImportStringify({ ok: false, error: "No generated image files were provided." });
        }
        var folderName = String((options && options.folderName) || "TaoAtom");
        var targetFolder = __taoatom_findOrCreateFolder(folderName);
        var imported = [];
        var failed = [];
        for (var i = 0; i < files.length; i++) {
            var row = files[i] || {};
            var filePath = String(row.path || "");
            if (!filePath) continue;
            try {
                var item = __taoatom_importSingleImage(filePath, targetFolder);
                imported.push({
                    path: filePath,
                    itemId: item && item.id ? item.id : 0,
                    name: item && item.name ? item.name : filePath,
                    folderId: targetFolder && targetFolder.id ? targetFolder.id : 0,
                    folderName: folderName,
                    shotIndex: Number(row.shotIndex || 0) || 0,
                    variationIndex: Number(row.variationIndex || 0) || 0,
                    prompt: String(row.prompt || ""),
                    aspectRatio: String(row.aspectRatio || "")
                });
            } catch (importErr) {
                failed.push({
                    path: filePath,
                    error: importErr && importErr.toString ? importErr.toString() : String(importErr || "Import failed")
                });
            }
        }
        return __taoatom_imageImportStringify({
            ok: failed.length === 0,
            folderName: folderName,
            folderId: targetFolder && targetFolder.id ? targetFolder.id : 0,
            imported: imported,
            failed: failed
        });
    } catch (err) {
        return __taoatom_imageImportStringify({
            ok: false,
            error: err && err.toString ? err.toString() : String(err || "Generated image import failed")
        });
    }
}

function atom_importLocalAssets(optionsJson) {
    try {
        var options = {};
        if (typeof optionsJson === "string" && optionsJson) options = JSON.parse(optionsJson);
        else if (optionsJson && typeof optionsJson === "object") options = optionsJson;
        if (!app || !app.project) {
            return __taoatom_imageImportStringify({ ok: false, error: "No active After Effects project." });
        }
        var files = options && options.files instanceof Array ? options.files : [];
        if (!files.length && options && options.path) files = [{ path: options.path }];
        if (!files.length) {
            return __taoatom_imageImportStringify({ ok: false, error: "No local asset files were provided." });
        }
        var folderName = String((options && options.folderName) || "TaoAtom");
        var targetFolder = __taoatom_findOrCreateFolder(folderName);
        var imported = [];
        var failed = [];
        for (var i = 0; i < files.length; i++) {
            var row = files[i] || {};
            var filePath = String(row.path || row || "");
            if (!filePath) continue;
            try {
                var item = __taoatom_importSingleAsset(filePath, targetFolder);
                imported.push({
                    path: filePath,
                    itemId: item && item.id ? item.id : 0,
                    name: item && item.name ? item.name : filePath,
                    folderId: targetFolder && targetFolder.id ? targetFolder.id : 0,
                    folderName: folderName,
                    kind: String(row.kind || row.type || "")
                });
            } catch (importErr) {
                failed.push({
                    path: filePath,
                    error: importErr && importErr.toString ? importErr.toString() : String(importErr || "Import failed")
                });
            }
        }
        return __taoatom_imageImportStringify({
            ok: failed.length === 0,
            folderName: folderName,
            folderId: targetFolder && targetFolder.id ? targetFolder.id : 0,
            imported: imported,
            failed: failed
        });
    } catch (err) {
        return __taoatom_imageImportStringify({
            ok: false,
            error: err && err.toString ? err.toString() : String(err || "Local asset import failed")
        });
    }
}
