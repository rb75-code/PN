import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getScreenshots, saveScreenshots, getFolders, saveFolders, purgeExpiredRecycleBin, recycleId } from "@/lib/store";
import { Screenshot, Folder } from "@/lib/types";
import { ArrowLeft, RotateCcw, Trash2, FolderOpen } from "lucide-react";

const RecycleBinScreen: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"screenshots" | "folders">("screenshots");
  const [deletedScreenshots, setDeletedScreenshots] = useState<Screenshot[]>([]);
  const [deletedFolders, setDeletedFolders] = useState<Folder[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteFolderId, setConfirmDeleteFolderId] = useState<string | null>(null);
  const [viewingFolderId, setViewingFolderId] = useState<string | null>(null);

  const refresh = () => {
    purgeExpiredRecycleBin();
    const allSS = getScreenshots();
    setDeletedScreenshots(allSS.filter((s) => s.deletedAt));
    const allFolders = getFolders();
    setDeletedFolders(allFolders.filter((f) => f.deletedAt));
  };

  useEffect(() => { refresh(); }, []);

  const restoreScreenshot = (id: string) => {
    const all = getScreenshots();
    const updated = all.map((s) => (s.id === id ? { ...s, deletedAt: undefined } : s));
    saveScreenshots(updated);
    refresh();
  };

  const permanentDeleteScreenshot = (id: string) => {
    const all = getScreenshots();
    const target = all.find((s) => s.id === id);
    if (target) recycleId(target.numericId);
    const updated = all.filter((s) => s.id !== id);
    saveScreenshots(updated);
    setConfirmDeleteId(null);
    refresh();
  };

  const restoreFolder = (folderId: string) => {
    const allFolders = getFolders();
    const updated = allFolders.map((f) => (f.id === folderId ? { ...f, deletedAt: undefined } : f));
    saveFolders(updated);
    // Also restore the folder's screenshots
    const allSS = getScreenshots();
    const updatedSS = allSS.map((s) =>
      s.folderId === folderId && s.deletedAt ? { ...s, deletedAt: undefined } : s
    );
    saveScreenshots(updatedSS);
    refresh();
  };

  const permanentDeleteFolder = (folderId: string) => {
    // Delete folder and all its screenshots permanently
    const allFolders = getFolders();
    const updatedFolders = allFolders.filter((f) => f.id !== folderId);
    saveFolders(updatedFolders);

    const allSS = getScreenshots();
    const toDelete = allSS.filter((s) => s.folderId === folderId && s.deletedAt);
    toDelete.forEach((s) => recycleId(s.numericId));
    const updatedSS = allSS.filter((s) => !(s.folderId === folderId && s.deletedAt));
    saveScreenshots(updatedSS);
    setConfirmDeleteFolderId(null);
    setViewingFolderId(null);
    refresh();
  };

  const daysRemaining = (deletedAt: string) => {
    const diff = 30 - Math.floor((Date.now() - new Date(deletedAt).getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(0, diff);
  };

  // Screenshots belonging to a deleted folder being viewed
  const folderScreenshots = viewingFolderId
    ? deletedScreenshots.filter((s) => s.folderId === viewingFolderId)
    : [];

  // Standalone deleted screenshots (not part of a deleted folder)
  const standaloneDeletedScreenshots = deletedScreenshots.filter((s) => {
    const isInDeletedFolder = deletedFolders.some((f) => f.id === s.folderId);
    return !isInDeletedFolder;
  });

  if (viewingFolderId) {
    const folder = deletedFolders.find((f) => f.id === viewingFolderId);
    return (
      <div className="app-container min-h-screen bg-background">
        <div className="sticky top-0 z-20 flex items-center justify-between h-14 px-4 bg-card border-b border-border">
          <div className="flex items-center gap-3">
            <button onClick={() => setViewingFolderId(null)}><ArrowLeft size={20} className="text-foreground" /></button>
            <span className="text-sm font-semibold text-foreground">{folder?.name || "Folder"}</span>
          </div>
          <span className="text-xs text-muted-foreground">{folderScreenshots.length} items</span>
        </div>
        <div className="p-4">
          <div className="bg-card border border-border rounded-xl p-4 mb-4">
            <p className="text-sm text-muted-foreground">This folder is in the recycle bin. Restore it to view details or manage its screenshots.</p>
            <div className="flex gap-2 mt-3">
              <button onClick={() => restoreFolder(viewingFolderId)} className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-primary text-primary text-xs font-medium">
                <RotateCcw size={12} /> Restore Folder
              </button>
              <button onClick={() => setConfirmDeleteFolderId(viewingFolderId)} className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-destructive text-destructive text-xs font-medium">
                <Trash2 size={12} /> Delete Permanently
              </button>
            </div>
          </div>
          {folderScreenshots.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">No screenshots in this folder</div>
          ) : (
            <div className="grid grid-cols-3 gap-1">
              {folderScreenshots.map((s) => (
                <div key={s.id} className="relative aspect-square">
                  <img src={s.imageUrl} alt="" className="w-full h-full object-cover rounded-md" />
                  <div className="absolute bottom-0 left-0 right-0 px-1.5 py-1 bg-foreground/60 rounded-b-md">
                    <span className="text-[10px] font-medium text-primary-foreground truncate block">#{s.numericId}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {confirmDeleteFolderId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setConfirmDeleteFolderId(null)}>
            <div className="absolute inset-0 bg-foreground/40" />
            <div className="relative bg-card rounded-2xl p-6 mx-8 max-w-sm w-full shadow-lg" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-base font-semibold text-foreground mb-2">Permanently Delete Folder?</h3>
              <p className="text-sm text-muted-foreground mb-5">This folder and all its screenshots will be permanently deleted.</p>
              <div className="flex gap-3">
                <button onClick={() => setConfirmDeleteFolderId(null)} className="flex-1 h-10 rounded-full border border-border text-sm font-medium text-foreground">Cancel</button>
                <button onClick={() => permanentDeleteFolder(confirmDeleteFolderId)} className="flex-1 h-10 rounded-full bg-destructive text-destructive-foreground text-sm font-medium">Delete</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="app-container min-h-screen bg-background">
      <div className="sticky top-0 z-20 flex items-center justify-between h-14 px-4 bg-card border-b border-border">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)}><ArrowLeft size={20} className="text-foreground" /></button>
          <span className="text-sm font-semibold text-foreground">Recycle Bin</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border">
        <button
          onClick={() => setActiveTab("screenshots")}
          className={`flex-1 py-3 text-sm font-medium text-center transition-colors ${
            activeTab === "screenshots"
              ? "text-primary border-b-2 border-primary"
              : "text-muted-foreground"
          }`}
        >
          Screenshots ({standaloneDeletedScreenshots.length})
        </button>
        <button
          onClick={() => setActiveTab("folders")}
          className={`flex-1 py-3 text-sm font-medium text-center transition-colors ${
            activeTab === "folders"
              ? "text-primary border-b-2 border-primary"
              : "text-muted-foreground"
          }`}
        >
          Folders ({deletedFolders.length})
        </button>
      </div>

      <div className="p-4 space-y-3">
        {activeTab === "screenshots" ? (
          standaloneDeletedScreenshots.length === 0 ? (
            <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">No deleted screenshots</div>
          ) : (
            standaloneDeletedScreenshots.map((s) => (
              <div key={s.id} className="flex items-start gap-3 p-3 bg-card rounded-xl border border-border">
                <img src={s.imageUrl} alt="" className="w-16 h-16 object-cover rounded-lg flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">#{s.numericId} — {s.category}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{daysRemaining(s.deletedAt!)} days remaining</p>
                  <div className="flex gap-2 mt-2">
                    <button onClick={() => restoreScreenshot(s.id)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-primary text-primary text-xs font-medium hover:bg-primary/5 transition-colors">
                      <RotateCcw size={12} /> Restore
                    </button>
                    <button onClick={() => setConfirmDeleteId(s.id)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-destructive text-destructive text-xs font-medium hover:bg-destructive/5 transition-colors">
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                </div>
              </div>
            ))
          )
        ) : (
          deletedFolders.length === 0 ? (
            <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">No deleted folders</div>
          ) : (
            deletedFolders.map((f) => {
              const folderSSCount = deletedScreenshots.filter((s) => s.folderId === f.id).length;
              return (
                <div key={f.id} className="flex items-start gap-3 p-3 bg-card rounded-xl border border-border">
                  <div className="w-16 h-16 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                    <FolderOpen size={24} className="text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <button onClick={() => setViewingFolderId(f.id)} className="text-sm font-semibold text-foreground hover:underline text-left">
                      {f.name}
                    </button>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {folderSSCount} screenshot{folderSSCount !== 1 ? "s" : ""} · {daysRemaining(f.deletedAt!)} days remaining
                    </p>
                    <div className="flex gap-2 mt-2">
                      <button onClick={() => restoreFolder(f.id)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-primary text-primary text-xs font-medium hover:bg-primary/5 transition-colors">
                        <RotateCcw size={12} /> Restore
                      </button>
                      <button onClick={() => setConfirmDeleteFolderId(f.id)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-destructive text-destructive text-xs font-medium hover:bg-destructive/5 transition-colors">
                        <Trash2 size={12} /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )
        )}
      </div>

      {/* Delete screenshot confirmation */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setConfirmDeleteId(null)}>
          <div className="absolute inset-0 bg-foreground/40" />
          <div className="relative bg-card rounded-2xl p-6 mx-8 max-w-sm w-full shadow-lg" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-semibold text-foreground mb-2">Permanently Delete?</h3>
            <p className="text-sm text-muted-foreground mb-5">This screenshot will be permanently deleted and cannot be recovered.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDeleteId(null)} className="flex-1 h-10 rounded-full border border-border text-sm font-medium text-foreground">Cancel</button>
              <button onClick={() => permanentDeleteScreenshot(confirmDeleteId)} className="flex-1 h-10 rounded-full bg-destructive text-destructive-foreground text-sm font-medium">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete folder confirmation */}
      {confirmDeleteFolderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setConfirmDeleteFolderId(null)}>
          <div className="absolute inset-0 bg-foreground/40" />
          <div className="relative bg-card rounded-2xl p-6 mx-8 max-w-sm w-full shadow-lg" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-semibold text-foreground mb-2">Permanently Delete Folder?</h3>
            <p className="text-sm text-muted-foreground mb-5">This folder and all its screenshots will be permanently deleted.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDeleteFolderId(null)} className="flex-1 h-10 rounded-full border border-border text-sm font-medium text-foreground">Cancel</button>
              <button onClick={() => permanentDeleteFolder(confirmDeleteFolderId)} className="flex-1 h-10 rounded-full bg-destructive text-destructive-foreground text-sm font-medium">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecycleBinScreen;
