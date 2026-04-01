import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getScreenshots, saveScreenshots, getFolders, saveFolders, getHiddenFolders } from "@/lib/store";
import { Screenshot, Folder, HiddenFolder } from "@/lib/types";
import { ArrowLeft, FolderOpen, Trash2, Pencil, EyeOff } from "lucide-react";

const DetailScreen: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [screenshot, setScreenshot] = useState<Screenshot | null>(null);
  const [showMoveDialog, setShowMoveDialog] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showHideDialog, setShowHideDialog] = useState(false);
  const [showEditDesc, setShowEditDesc] = useState(false);
  const [editDescValue, setEditDescValue] = useState("");
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderDescription, setNewFolderDescription] = useState("");
  const [folders, setFolders] = useState<Folder[]>([]);
  const [hiddenFolders, setHiddenFolders] = useState<HiddenFolder[]>([]);
  const [hiddenPw, setHiddenPw] = useState("");
  const [hiddenPwError, setHiddenPwError] = useState("");
  const [selectedHiddenId, setSelectedHiddenId] = useState<string | null>(null);

  useEffect(() => {
    const all = getScreenshots();
    const found = all.find((s) => s.id === id);
    setScreenshot(found || null);
    setFolders(getFolders());
    setHiddenFolders(getHiddenFolders());
  }, [id]);

  if (!screenshot) {
    return (
      <div className="app-container min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground text-sm">Screenshot not found</p>
      </div>
    );
  }

  const currentFolder = folders.find((f) => f.id === screenshot.folderId);

  const moveToRecycleBin = () => {
    const all = getScreenshots();
    const updated = all.map((s) =>
      s.id === screenshot.id ? { ...s, deletedAt: new Date().toISOString() } : s
    );
    saveScreenshots(updated);
    setShowDeleteConfirm(false);
    navigate("/", { replace: true });
  };

  const moveToHiddenFolder = () => {
    if (!selectedHiddenId) return;
    const hf = hiddenFolders.find((f) => f.id === selectedHiddenId);
    if (!hf) return;
    if (hiddenPw !== hf.password) {
      setHiddenPwError("Incorrect password");
      return;
    }
    const all = getScreenshots();
    const updated = all.map((s) =>
      s.id === screenshot.id ? { ...s, hidden: true, hiddenFolderId: selectedHiddenId } : s
    );
    saveScreenshots(updated);
    setShowHideDialog(false);
    navigate("/", { replace: true });
  };

  const moveToFolder = (folderId: string) => {
    const folder = folders.find((f) => f.id === folderId);
    const all = getScreenshots();
    const updated = all.map((s) =>
      s.id === screenshot.id ? { ...s, folderId, category: folder?.name || s.category } : s
    );
    saveScreenshots(updated);
    setScreenshot({ ...screenshot, folderId, category: folder?.name || screenshot.category });
    setShowMoveDialog(false);
  };

  const createAndMove = () => {
    if (!newFolderName.trim()) return;
    const newFolder: Folder = {
      id: `custom-${Date.now()}`,
      name: newFolderName.trim(),
      isDefault: false,
      description: newFolderDescription.trim() || undefined,
    };
    const updatedFolders = [...folders, newFolder];
    saveFolders(updatedFolders);
    setFolders(updatedFolders);
    moveToFolder(newFolder.id);
    setNewFolderName("");
    setNewFolderDescription("");
  };

  const saveDescription = () => {
    if (!currentFolder) return;
    const updatedFolders = folders.map((f) =>
      f.id === currentFolder.id ? { ...f, description: editDescValue.trim() || undefined } : f
    );
    saveFolders(updatedFolders);
    setFolders(updatedFolders);
    setShowEditDesc(false);
  };

  return (
    <div className="app-container min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-20 flex items-center gap-3 h-14 px-4 bg-card border-b border-border">
        <button onClick={() => navigate(-1)}><ArrowLeft size={20} className="text-foreground" /></button>
        <span className="text-sm font-semibold text-foreground">Detail</span>
      </div>

      {/* Image */}
      <div className="bg-card">
        <img src={screenshot.imageUrl} alt={screenshot.category} className="w-full" loading="lazy" />
      </div>

      {/* Content */}
      <div className="px-4 py-4 space-y-5">
        {/* Category chip + description */}
        <div>
          <div className="flex items-center gap-2">
            <div className="chip">{screenshot.category}</div>
            {currentFolder && (
              <button
                onClick={() => {
                  setEditDescValue(currentFolder.description || "");
                  setShowEditDesc(true);
                }}
                className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-muted transition-colors"
              >
                <Pencil size={12} className="text-muted-foreground" />
              </button>
            )}
          </div>
          {currentFolder?.description && (
            <p className="text-sm text-muted-foreground mt-2">{currentFolder.description}</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2">
          <div className="flex gap-3">
            <button
              onClick={() => setShowMoveDialog(true)}
              className="flex-1 flex items-center justify-center gap-2 h-10 rounded-full border border-border bg-card text-foreground text-sm font-medium hover:bg-muted transition-colors"
            >
              <FolderOpen size={16} />
              Move to Folder
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="flex-1 flex items-center justify-center gap-2 h-10 rounded-full bg-destructive text-destructive-foreground text-sm font-medium hover:bg-destructive/90 transition-colors"
            >
              <Trash2 size={16} />
              Recycle Bin
            </button>
          </div>
          {hiddenFolders.length > 0 && (
            <button
              onClick={() => { setShowHideDialog(true); setSelectedHiddenId(hiddenFolders[0]?.id || null); setHiddenPw(""); setHiddenPwError(""); }}
              className="flex items-center justify-center gap-2 h-10 rounded-full border border-border bg-card text-foreground text-sm font-medium hover:bg-muted transition-colors"
            >
              <EyeOff size={16} />
              Move to Hidden Folder
            </button>
          )}
        </div>

        {/* Information */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Information</h3>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Date Captured</span>
              <span className="text-foreground">{new Date(screenshot.dateCaptured).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Dimensions</span>
              <span className="text-foreground">{screenshot.width} × {screenshot.height}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Screenshot ID</span>
              <span className="text-foreground">#{screenshot.numericId}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setShowDeleteConfirm(false)}>
          <div className="absolute inset-0 bg-foreground/40" />
          <div className="relative bg-card rounded-2xl p-6 mx-8 max-w-sm w-full shadow-lg" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-semibold text-foreground mb-2">Move to Recycle Bin?</h3>
            <p className="text-sm text-muted-foreground mb-5">This screenshot will be moved to the recycle bin and permanently deleted after 30 days.</p>
            <div className="flex gap-3">
              <button onClick={() => setShowDeleteConfirm(false)} className="flex-1 h-10 rounded-full border border-border text-sm font-medium text-foreground">Cancel</button>
              <button onClick={moveToRecycleBin} className="flex-1 h-10 rounded-full bg-destructive text-destructive-foreground text-sm font-medium">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Move Dialog */}
      {showMoveDialog && (
        <div className="fixed inset-0 z-50 flex items-end justify-center" onClick={() => setShowMoveDialog(false)}>
          <div className="absolute inset-0 bg-foreground/30" />
          <div
            className="relative w-full max-w-[428px] bg-card rounded-t-2xl border-t border-border p-4 max-h-[60vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-semibold text-foreground mb-3">Move to Folder</h3>
            <div className="space-y-1 mb-3">
              {folders.map((folder) => (
                <button
                  key={folder.id}
                  onClick={() => moveToFolder(folder.id)}
                  className={`w-full flex items-center gap-2 h-10 px-3 rounded-lg text-sm transition-colors text-left ${
                    screenshot.folderId === folder.id
                      ? "bg-primary/10 text-primary font-medium"
                      : "text-foreground hover:bg-muted"
                  }`}
                >
                  <FolderOpen size={14} className="text-muted-foreground" />
                  {folder.name}
                </button>
              ))}
            </div>
            <div className="border-t border-border pt-3">
              <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wider font-medium">Create new folder</p>
              <div className="space-y-2">
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Folder name"
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <input
                  type="text"
                  value={newFolderDescription}
                  onChange={(e) => setNewFolderDescription(e.target.value)}
                  placeholder="Folder description (optional)"
                  className="w-full h-10 px-3 rounded-lg border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <button onClick={createAndMove} className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium">
                  Create
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hide Dialog */}
      {showHideDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setShowHideDialog(false)}>
          <div className="absolute inset-0 bg-foreground/40" />
          <div className="relative bg-card rounded-2xl p-6 mx-8 max-w-sm w-full shadow-lg" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-semibold text-foreground mb-4">Move to Hidden Folder</h3>
            <div className="space-y-3">
              <select
                value={selectedHiddenId || ""}
                onChange={(e) => { setSelectedHiddenId(e.target.value); setHiddenPwError(""); }}
                className="w-full h-12 px-4 rounded-lg border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring appearance-none cursor-pointer"
              >
                {hiddenFolders.map((hf) => (
                  <option key={hf.id} value={hf.id}>{hf.name}</option>
                ))}
              </select>
              <input
                type="password"
                value={hiddenPw}
                onChange={(e) => { setHiddenPw(e.target.value); setHiddenPwError(""); }}
                placeholder="Enter folder password"
                className="w-full h-12 px-4 rounded-lg border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring"
                onKeyDown={(e) => e.key === "Enter" && moveToHiddenFolder()}
              />
              {hiddenPwError && <p className="text-destructive text-xs">{hiddenPwError}</p>}
              <div className="flex gap-3">
                <button onClick={() => setShowHideDialog(false)} className="flex-1 h-10 rounded-full border border-border text-sm font-medium text-foreground">Cancel</button>
                <button onClick={moveToHiddenFolder} className="flex-1 h-10 rounded-full bg-primary text-primary-foreground text-sm font-medium">Hide</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Description Dialog */}
      {showEditDesc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setShowEditDesc(false)}>
          <div className="absolute inset-0 bg-foreground/40" />
          <div className="relative bg-card rounded-2xl p-6 mx-8 max-w-sm w-full shadow-lg" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-semibold text-foreground mb-4">Edit Folder Description</h3>
            <textarea
              value={editDescValue}
              onChange={(e) => setEditDescValue(e.target.value)}
              placeholder="Enter folder description (leave empty to remove)"
              rows={3}
              className="w-full px-4 py-3 rounded-lg border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring resize-none"
              autoFocus
            />
            <div className="flex gap-3 mt-4">
              <button onClick={() => setShowEditDesc(false)} className="flex-1 h-10 rounded-full border border-border text-sm font-medium text-foreground">Cancel</button>
              <button onClick={saveDescription} className="flex-1 h-10 rounded-full bg-primary text-primary-foreground text-sm font-medium">Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DetailScreen;
