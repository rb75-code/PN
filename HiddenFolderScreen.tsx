import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getScreenshots, saveScreenshots, getHiddenFolders, saveHiddenFolders, getNextId } from "@/lib/store";
import { HiddenFolder, Screenshot } from "@/lib/types";
import { ArrowLeft, Plus, Lock, RotateCcw, X, Trash2, Upload, Eye, EyeOff, ImageIcon } from "lucide-react";

const HiddenFoldersListScreen: React.FC = () => {
  const navigate = useNavigate();
  const [hiddenFolders, setHiddenFolders] = useState<HiddenFolder[]>(getHiddenFolders());
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPw, setNewPw] = useState("");
  const [pwError, setPwError] = useState("");
  const [unlockingId, setUnlockingId] = useState<string | null>(null);
  const [unlockPw, setUnlockPw] = useState("");
  const [unlockError, setUnlockError] = useState("");
  const [deletingFolder, setDeletingFolder] = useState<HiddenFolder | null>(null);
  const [deletePw, setDeletePw] = useState("");
  const [deleteError, setDeleteError] = useState("");

  const createHiddenFolder = () => {
    if (!newName.trim()) return;
    if (newPw.length < 4 || newPw.length > 10) {
      setPwError("Password must be 4–10 characters");
      return;
    }
    const folder: HiddenFolder = { id: `hf-${Date.now()}`, name: newName.trim(), password: newPw };
    const updated = [...hiddenFolders, folder];
    saveHiddenFolders(updated);
    setHiddenFolders(updated);
    setNewName("");
    setNewPw("");
    setShowCreate(false);
    setPwError("");
  };

  const tryUnlock = (folder: HiddenFolder) => {
    if (unlockPw === folder.password) {
      setUnlockingId(null);
      setUnlockPw("");
      setUnlockError("");
      navigate(`/hidden/${folder.id}`);
    } else {
      setUnlockError("Incorrect password");
    }
  };

  const handleDeleteFolder = () => {
    if (!deletingFolder) return;
    if (deletePw !== deletingFolder.password) {
      setDeleteError("Incorrect password");
      return;
    }
    // Move screenshots from this hidden folder to recycle bin
    const now = new Date().toISOString();
    const allSS = getScreenshots();
    const updatedSS = allSS.map((s) =>
      s.hiddenFolderId === deletingFolder.id
        ? { ...s, hidden: false, hiddenFolderId: undefined, deletedAt: now }
        : s
    );
    saveScreenshots(updatedSS);
    const updated = hiddenFolders.filter((f) => f.id !== deletingFolder.id);
    saveHiddenFolders(updated);
    setHiddenFolders(updated);
    setDeletingFolder(null);
    setDeletePw("");
    setDeleteError("");
  };

  return (
    <div className="app-container min-h-screen bg-background">
      <div className="sticky top-0 z-20 flex items-center justify-between h-14 px-4 bg-card border-b border-border">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/")}><ArrowLeft size={20} className="text-foreground" /></button>
          <span className="text-sm font-semibold text-foreground">Hidden Folders</span>
        </div>
        <button onClick={() => setShowCreate(true)} className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
          <Plus size={18} className="text-primary-foreground" />
        </button>
      </div>

      <div className="p-4">
        {hiddenFolders.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
            <Lock size={40} className="mb-3 opacity-40" />
            <p className="text-sm">No hidden folders yet</p>
            <p className="text-xs mt-1">Tap + to create one</p>
          </div>
        ) : (
          <div className="space-y-2">
            {hiddenFolders.map((hf) => (
              <div key={hf.id}>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => { setUnlockingId(hf.id); setUnlockPw(""); setUnlockError(""); }}
                    className="flex-1 flex items-center gap-3 h-12 px-4 bg-card rounded-xl border border-border text-sm text-foreground hover:bg-muted transition-colors"
                  >
                    <Lock size={16} className="text-muted-foreground" />
                    {hf.name}
                  </button>
                  <button
                    onClick={() => { setDeletingFolder(hf); setDeletePw(""); setDeleteError(""); }}
                    className="w-10 h-10 rounded-lg flex items-center justify-center hover:bg-muted transition-colors"
                  >
                    <Trash2 size={16} className="text-destructive" />
                  </button>
                </div>
                {unlockingId === hf.id && (
                  <div className="px-4 py-2 space-y-2 bg-card rounded-b-xl border-x border-b border-border -mt-1">
                    <input
                      type="password"
                      value={unlockPw}
                      onChange={(e) => setUnlockPw(e.target.value)}
                      placeholder="Enter password"
                      className="w-full h-10 px-3 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                      onKeyDown={(e) => e.key === "Enter" && tryUnlock(hf)}
                      autoFocus
                    />
                    {unlockError && <p className="text-destructive text-xs">{unlockError}</p>}
                    <button onClick={() => tryUnlock(hf)} className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium">Unlock</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create dialog */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setShowCreate(false)}>
          <div className="absolute inset-0 bg-foreground/40" />
          <div className="relative bg-card rounded-2xl p-6 mx-8 max-w-sm w-full shadow-lg" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold text-foreground">Create Hidden Folder</h3>
              <button onClick={() => setShowCreate(false)}><X size={18} className="text-muted-foreground" /></button>
            </div>
            <div className="space-y-3">
              <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Folder name" className="w-full h-12 px-4 rounded-lg border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring" autoFocus />
              <input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="Password (4-10 chars)" className="w-full h-12 px-4 rounded-lg border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring" />
              {pwError && <p className="text-destructive text-xs">{pwError}</p>}
              <button onClick={createHiddenFolder} className="w-full h-12 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors">Create</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Hidden Folder Confirmation */}
      {deletingFolder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setDeletingFolder(null)}>
          <div className="absolute inset-0 bg-foreground/40" />
          <div className="relative bg-card rounded-2xl p-6 mx-8 max-w-sm w-full shadow-lg" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-semibold text-foreground mb-2">Delete "{deletingFolder.name}"?</h3>
            <p className="text-sm text-muted-foreground mb-4">Enter the folder password to confirm. Screenshots will be moved to the recycle bin.</p>
            <div className="space-y-3">
              <input type="password" value={deletePw} onChange={(e) => setDeletePw(e.target.value)} placeholder="Enter password" className="w-full h-12 px-4 rounded-lg border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring" autoFocus onKeyDown={(e) => e.key === "Enter" && handleDeleteFolder()} />
              {deleteError && <p className="text-destructive text-xs">{deleteError}</p>}
              <div className="flex gap-3">
                <button onClick={() => setDeletingFolder(null)} className="flex-1 h-10 rounded-full border border-border text-sm font-medium text-foreground hover:bg-muted transition-colors">Cancel</button>
                <button onClick={handleDeleteFolder} className="flex-1 h-10 rounded-full bg-destructive text-destructive-foreground text-sm font-medium hover:bg-destructive/90 transition-colors">Delete</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const HiddenFolderContentScreen: React.FC = () => {
  const { folderId } = useParams<{ folderId: string }>();
  const navigate = useNavigate();
  const [screenshots, setScreenshots] = useState<Screenshot[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState("");
  const [importProgress, setImportProgress] = useState(0);
  const [showPw, setShowPw] = useState(false);
  const [editNameMode, setEditNameMode] = useState(false);
  const [editNameValue, setEditNameValue] = useState("");
  const [moveOutMode, setMoveOutMode] = useState(false);
  const [moveOutName, setMoveOutName] = useState("");
  const [moveOutPw, setMoveOutPw] = useState("");
  const [moveOutError, setMoveOutError] = useState("");
  const folder = getHiddenFolders().find((f) => f.id === folderId);
  const waitFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(null)));

  useEffect(() => {
    const all = getScreenshots();
    setScreenshots(all.filter((s) => s.hidden && s.hiddenFolderId === folderId && !s.deletedAt));
  }, [folderId]);

  const unhide = (id: string) => {
    const all = getScreenshots();
    const updated = all.map((s) =>
      s.id === id ? { ...s, hidden: false, hiddenFolderId: undefined } : s
    );
    saveScreenshots(updated);
    setScreenshots(updated.filter((s) => s.hidden && s.hiddenFolderId === folderId && !s.deletedAt));
  };

  const renameHidden = () => {
    if (!folder || !editNameValue.trim()) {
      setEditNameMode(false);
      return;
    }
    const renamed = getHiddenFolders().map((hf) =>
      hf.id === folder.id ? { ...hf, name: editNameValue.trim() } : hf
    );
    saveHiddenFolders(renamed);
    const allSS = getScreenshots();
    const updatedSS = allSS.map((s) =>
      s.hiddenFolderId === folder.id ? { ...s, category: editNameValue.trim() } : s
    );
    saveScreenshots(updatedSS);
    setScreenshots(updatedSS.filter((s) => s.hidden && s.hiddenFolderId === folderId && !s.deletedAt));
    setEditNameMode(false);
  };

  const moveFolderOut = () => {
    if (!folder) return;
    if (moveOutPw !== folder.password) {
      setMoveOutError("Incorrect password");
      return;
    }
    const targetName = moveOutName.trim() || folder.name;
    const newFolderId = `custom-${Date.now()}`;
    const allSS = getScreenshots();
    const updatedSS = allSS.map((s) =>
      s.hiddenFolderId === folder.id
        ? { ...s, hidden: false, hiddenFolderId: undefined, folderId: newFolderId, category: targetName }
        : s
    );
    saveScreenshots(updatedSS);
    // remove hidden folder
    const remaining = getHiddenFolders().filter((hf) => hf.id !== folder.id);
    saveHiddenFolders(remaining);
    setMoveOutMode(false);
    setMoveOutPw("");
    setMoveOutError("");
    navigate("/", { replace: true });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;
    selectedFiles.forEach((f) => {
      const reader = new FileReader();
      reader.onload = (ev) => setPreviewUrls((prev) => [...prev, ev.target?.result as string]);
      reader.readAsDataURL(f);
    });
    e.target.value = "";
  };

  const handleImportHidden = async () => {
    if (!folder || previewUrls.length === 0) return;
    setImporting(true);
    setImportProgress(0);
    setImportStatus("Starting import...");

    try {
      const allSS = getScreenshots();
      const newScreens: Screenshot[] = [];
      for (let i = 0; i < previewUrls.length; i++) {
        setImportStatus(`Compressing ${i + 1}/${previewUrls.length}...`);
        await waitFrame();
        const compressed = await compressImage(previewUrls[i], 0.55, 1200);
        const dims = await getImageDimensions(compressed);
        newScreens.push({
          id: `hss-${Date.now()}-${i}`,
          numericId: getNextId(),
          imageUrl: compressed,
          category: folder.name,
          description: "",
          tags: [],
          dateCaptured: new Date().toISOString(),
          width: dims.width,
          height: dims.height,
          folderId: folder.id,
          hidden: true,
          hiddenFolderId: folder.id,
        });
        setImportProgress(Math.round(((i + 1) / previewUrls.length) * 100));
        await waitFrame();
      }
      const merged = [...allSS, ...newScreens];
      saveScreenshots(merged);
      setScreenshots(merged.filter((s) => s.hidden && s.hiddenFolderId === folderId && !s.deletedAt));
      setPreviewUrls([]);
      setImportStatus("Done!");
      setTimeout(() => setImportStatus(""), 800);
    } catch (err: any) {
      setImportStatus(err?.message ? `Import failed: ${err.message}` : "Import failed. Try smaller images.");
    } finally {
      setImporting(false);
      setImportProgress(0);
    }
  };

  return (
    <div className="app-container min-h-screen bg-background">
      <div className="sticky top-0 z-20 flex items-center justify-between h-14 px-4 bg-card border-b border-border">
        <button onClick={() => navigate("/hidden")}><ArrowLeft size={20} className="text-foreground" /></button>
        <span className="text-sm font-semibold text-foreground">{folder?.name || "Hidden"}</span>
        {folder ? (
          <button
            onClick={() => setShowPw((v) => !v)}
            className="text-xs font-semibold text-primary hover:underline"
          >
            {showPw ? "Hide password" : "View password"}
          </button>
        ) : (
          <div className="w-5" />
        )}
      </div>
      <div className="p-4 space-y-4">
        {showPw && folder && (
          <div className="p-3 rounded-xl bg-card border border-border text-sm space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Folder password</span>
              <span className="font-semibold text-foreground">{folder.password}</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <button
                onClick={() => { setEditNameMode(true); setEditNameValue(folder.name); }}
                className="font-semibold text-primary hover:underline"
              >
                Rename
              </button>
              <button
                onClick={() => { setMoveOutMode(true); setMoveOutName(folder.name); setMoveOutPw(""); setMoveOutError(""); }}
                className="font-semibold text-primary hover:underline"
              >
                Move out of hidden
              </button>
            </div>
          </div>
        )}

        {editNameMode && folder && (
          <div className="p-3 rounded-xl bg-card border border-border space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Rename hidden folder</p>
            <input
              type="text"
              value={editNameValue}
              onChange={(e) => setEditNameValue(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-input bg-background text-sm text-foreground"
            />
            <div className="flex gap-2">
              <button onClick={() => setEditNameMode(false)} className="flex-1 h-9 rounded-lg border border-border text-sm">Cancel</button>
              <button onClick={renameHidden} className="flex-1 h-9 rounded-lg bg-primary text-primary-foreground text-sm">Save</button>
            </div>
          </div>
        )}

        {moveOutMode && folder && (
          <div className="p-3 rounded-xl bg-card border border-border space-y-3">
            <p className="text-sm font-semibold text-foreground">Move folder out of hidden</p>
            <input
              type="text"
              value={moveOutName}
              onChange={(e) => setMoveOutName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-input bg-background text-sm text-foreground"
              placeholder="Folder name when visible"
            />
            <input
              type="password"
              value={moveOutPw}
              onChange={(e) => { setMoveOutPw(e.target.value); setMoveOutError(""); }}
              className="w-full h-10 px-3 rounded-lg border border-input bg-background text-sm text-foreground"
              placeholder="Enter hidden folder password"
              onKeyDown={(e) => e.key === "Enter" && moveFolderOut()}
            />
            {moveOutError && <p className="text-destructive text-xs">{moveOutError}</p>}
            <div className="flex gap-2">
              <button onClick={() => { setMoveOutMode(false); setMoveOutError(""); }} className="flex-1 h-10 rounded-lg border border-border text-sm">Cancel</button>
              <button onClick={moveFolderOut} className="flex-1 h-10 rounded-lg bg-primary text-primary-foreground text-sm">Move Out</button>
            </div>
          </div>
        )}

        <label className="flex flex-col items-center justify-center min-h-[10rem] border-2 border-dashed border-border rounded-xl bg-card cursor-pointer hover:bg-muted/50 transition-colors p-3">
          {previewUrls.length > 0 ? (
            <div className="w-full grid grid-cols-3 gap-2">
              {previewUrls.map((url, i) => (
                <div key={i} className="relative aspect-square">
                  <img src={url} alt="Preview" className="w-full h-full object-cover rounded-lg" />
                  <button
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); setPreviewUrls((prev) => prev.filter((_, idx) => idx !== i)); }}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-destructive flex items-center justify-center"
                  >
                    <X size={10} className="text-destructive-foreground" />
                  </button>
                </div>
              ))}
              <div className="aspect-square flex items-center justify-center border-2 border-dashed border-border rounded-lg">
                <Plus size={20} className="text-muted-foreground/50" />
              </div>
            </div>
          ) : (
            <>
              <ImageIcon size={28} className="text-muted-foreground/50 mb-2" />
              <span className="text-sm text-muted-foreground text-center">Tap to select screenshots for this hidden folder</span>
            </>
          )}
          <input type="file" accept="image/*" multiple onChange={handleFileChange} className="hidden" />
        </label>

        <button
          onClick={handleImportHidden}
          disabled={previewUrls.length === 0 || importing}
          className="w-full h-11 rounded-full bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-40 hover:bg-primary/90 transition-colors shadow-sm flex items-center justify-center gap-2"
        >
          <Upload size={16} />
          {importing ? "Importing..." : `Import ${previewUrls.length > 1 ? `${previewUrls.length} Screenshots` : "Screenshot"}`}
        </button>
        {importStatus && (
          <div className="space-y-2">
            <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-primary transition-all"
                style={{ width: `${importProgress}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground text-center">{importStatus}</p>
          </div>
        )}

        {screenshots.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
            <Lock size={40} className="mb-3 opacity-40" />
            <p className="text-sm">No hidden screenshots</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1">
            {screenshots.map((s) => (
              <div key={s.id} className="relative aspect-square">
                <img src={s.imageUrl} alt="" className="w-full h-full object-cover rounded-md" />
                <button onClick={() => unhide(s.id)} className="absolute top-1 right-1 w-6 h-6 rounded-full bg-card flex items-center justify-center" title="Unhide">
                  <RotateCcw size={12} className="text-foreground" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default HiddenFoldersListScreen;
export { HiddenFolderContentScreen };

async function compressImage(dataUrl: string, quality = 0.7, maxSize = 1920): Promise<string> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
      const targetW = Math.floor(img.naturalWidth * scale);
      const targetH = Math.floor(img.naturalHeight * scale);
      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(dataUrl);
      ctx.drawImage(img, 0, 0, targetW, targetH);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function getImageDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = dataUrl;
  });
}
