import React, { useState, useCallback, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getScreenshots, saveScreenshots, getFolders, saveFolders, purgeExpiredRecycleBin, getHiddenFolders } from "@/lib/store";
import { Screenshot, Folder, HiddenFolder } from "@/lib/types";
import { Trash2, Menu, Search, Plus, X, Image, FolderPlus, Pencil, Trash, MoreVertical, EyeOff } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import AppSidebar from "@/components/AppSidebar";

const MainScreen: React.FC = () => {
  const navigate = useNavigate();
  const [screenshots, setScreenshots] = useState<Screenshot[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);
  const [folders, setFolders] = useState<Folder[]>(getFolders());
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderDesc, setNewFolderDesc] = useState("");
  const [editingFolder, setEditingFolder] = useState<Folder | null>(null);
  const [editFolderName, setEditFolderName] = useState("");
  const [editFolderDesc, setEditFolderDesc] = useState("");
  const [deletingFolder, setDeletingFolder] = useState<Folder | null>(null);
  const [folderMenuId, setFolderMenuId] = useState<string | null>(null);
  const [showFolderHideDialog, setShowFolderHideDialog] = useState(false);
  const [hiddenFolders, setHiddenFolders] = useState<HiddenFolder[]>([]);
  const [selectedHiddenId, setSelectedHiddenId] = useState<string | null>(null);
  const [hiddenPw, setHiddenPw] = useState("");
  const [hiddenPwError, setHiddenPwError] = useState("");
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTriggered = useRef(false);
  const isTouching = useRef(false);
  const touchStartY = useRef<number | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchMoved = useRef(false);

  useEffect(() => {
    const refreshData = () => {
      purgeExpiredRecycleBin();
      setScreenshots(getScreenshots());
      setFolders(getFolders());
      setHiddenFolders(getHiddenFolders());
    };
    refreshData();
    // Refresh when navigating back to this screen
    window.addEventListener("focus", refreshData);
    return () => window.removeEventListener("focus", refreshData);
  }, []);

  // Also refresh when component mounts (handles back navigation)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        setScreenshots(getScreenshots());
        setFolders(getFolders());
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  const activeFolders = folders.filter((f) => !f.deletedAt);
  const categories = ["All", ...activeFolders.map((f) => f.name)];

  const activeScreenshots = screenshots.filter((s) => {
    if (s.deletedAt || s.hidden) return false;
    if (activeCategory !== "All") {
      const folder = activeFolders.find((f) => f.name === activeCategory);
      if (folder && s.folderId !== folder.id && s.category !== activeCategory) return false;
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        s.category.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const handleLongPressStart = useCallback((id: string) => {
    longPressTriggered.current = false;
    longPressTimer.current = setTimeout(() => {
      longPressTriggered.current = true;
      setSelectionMode(true);
      setSelectedIds(new Set([id]));
      if (navigator.vibrate) navigator.vibrate(50);
    }, 500);
  }, []);

  const handleLongPressEnd = useCallback(() => {
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
  }, []);

  const handleTap = useCallback(
    (id: string) => {
      if (longPressTriggered.current) return;
      if (selectionMode) {
        setSelectedIds((prev) => {
          const next = new Set(prev);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          if (next.size === 0) setSelectionMode(false);
          return next;
        });
      } else {
        navigate(`/detail/${id}`);
      }
    },
    [selectionMode, navigate]
  );

  const handleDelete = () => {
    const now = new Date().toISOString();
    const updated = screenshots.map((s) =>
      selectedIds.has(s.id) ? { ...s, deletedAt: now } : s
    );
    saveScreenshots(updated);
    setScreenshots(updated);
    setSelectedIds(new Set());
    setSelectionMode(false);
    setShowDeleteConfirm(false);
  };

  const exitSelection = () => {
    setSelectionMode(false);
    setSelectedIds(new Set());
  };

  const handleCreateFolder = () => {
    if (!newFolderName.trim()) return;
    const newFolder: Folder = {
      id: `custom-${Date.now()}`,
      name: newFolderName.trim(),
      isDefault: false,
      description: newFolderDesc.trim() || undefined,
    };
    const updated = [...folders, newFolder];
    saveFolders(updated);
    setFolders(updated);
    setNewFolderName("");
    setNewFolderDesc("");
    setShowCreateFolder(false);
  };

  const handleEditFolder = () => {
    if (!editingFolder || !editFolderName.trim()) return;
    const oldName = editingFolder.name;
    const updated = folders.map((f) =>
      f.id === editingFolder.id
        ? { ...f, name: editFolderName.trim(), description: editFolderDesc.trim() || undefined }
        : f
    );
    saveFolders(updated);
    setFolders(updated);
    const allSS = getScreenshots();
    const updatedSS = allSS.map((s) =>
      s.folderId === editingFolder.id || s.category === oldName
        ? { ...s, category: editFolderName.trim(), folderId: editingFolder.id }
        : s
    );
    saveScreenshots(updatedSS);
    setScreenshots(updatedSS);
    if (activeCategory === oldName) setActiveCategory(editFolderName.trim());
    setEditingFolder(null);
  };

  const handleDeleteFolder = () => {
    if (!deletingFolder) return;
    const now = new Date().toISOString();
    // Mark folder as deleted (move to recycle bin)
    const updatedFolders = folders.map((f) =>
      f.id === deletingFolder.id ? { ...f, deletedAt: now } : f
    );
    saveFolders(updatedFolders);
    setFolders(updatedFolders.filter((f) => !f.deletedAt));
    // Also mark all screenshots in this folder as deleted
    const allSS = getScreenshots();
    const updatedSS = allSS.map((s) =>
      s.folderId === deletingFolder.id && !s.deletedAt ? { ...s, deletedAt: now } : s
    );
    saveScreenshots(updatedSS);
    setScreenshots(updatedSS);
    if (activeCategory === deletingFolder.name) setActiveCategory("All");
    setDeletingFolder(null);
  };

  const moveFolderToHidden = () => {
    if (!editingFolder) return;
    setHiddenPwError("");
    if (!selectedHiddenId) return;
    const targetHidden = hiddenFolders.find((f) => f.id === selectedHiddenId);
    if (!targetHidden) return;
    if (hiddenPw !== targetHidden.password) {
      setHiddenPwError("Incorrect password");
      return;
    }

    const allSS = getScreenshots();
    const updatedSS = allSS.map((s) =>
      s.folderId === editingFolder.id
        ? { ...s, hidden: true, hiddenFolderId: targetHidden!.id }
        : s
    );
    saveScreenshots(updatedSS);
    const updatedFolders = folders.filter((f) => f.id !== editingFolder.id);
    saveFolders(updatedFolders);
    setFolders(updatedFolders);
    setScreenshots(updatedSS);
    setActiveCategory("All");
    setShowFolderHideDialog(false);
    setEditingFolder(null);
    setHiddenPw("");
    setHiddenPwError("");
    setSelectedHiddenId(null);
  };

  return (
    <div className="app-container min-h-screen bg-background flex flex-col">
      {/* Top bar */}
      {selectionMode ? (
        <div className="sticky top-0 z-20 flex items-center justify-between h-14 px-4 bg-card border-b border-border">
          <button onClick={exitSelection}><X size={20} className="text-foreground" /></button>
          <span className="text-sm font-semibold text-foreground">{selectedIds.size} selected</span>
          <button onClick={() => setShowDeleteConfirm(true)} className="w-9 h-9 rounded-full bg-destructive flex items-center justify-center">
            <Trash2 size={18} className="text-destructive-foreground" />
          </button>
        </div>
      ) : (
        <div className="sticky top-0 z-20 flex items-center h-14 px-4 bg-card border-b border-border gap-3">
          <button onClick={() => setSidebarOpen(true)}><Menu size={22} className="text-foreground" /></button>
          <h1 className="text-base font-bold text-foreground">PhotoNest</h1>
          <div className="ml-auto">
            <Popover open={plusMenuOpen} onOpenChange={setPlusMenuOpen}>
              <PopoverTrigger asChild>
                <button className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                  <Plus size={18} className="text-primary-foreground" />
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-48 p-1">
                <button
                  onClick={() => { setPlusMenuOpen(false); navigate("/import"); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-foreground hover:bg-muted rounded-md transition-colors"
                >
                  <Image size={16} className="text-muted-foreground" />
                  Import Screenshot
                </button>
                <button
                  onClick={() => { setPlusMenuOpen(false); setShowCreateFolder(true); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-foreground hover:bg-muted rounded-md transition-colors"
                >
                  <FolderPlus size={16} className="text-muted-foreground" />
                  Create Folder
                </button>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="px-4 py-3">
        <div className="flex items-center h-10 px-3 rounded-lg bg-card border border-border gap-2">
          <Search size={16} className="text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by description or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
          />
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex overflow-x-auto px-4 pb-3 gap-2 scrollbar-none">
        {categories.map((cat) => {
          const folder = activeFolders.find((f) => f.name === cat);
          return (
            <div key={cat} className="relative flex items-center shrink-0">
              <button
                onClick={() => setActiveCategory(cat)}
                className={`whitespace-nowrap px-4 py-1.5 text-xs font-medium rounded-full transition-colors ${
                  activeCategory === cat
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-card border border-border text-foreground"
                }`}
              >
                {cat}
              </button>
              {cat !== "All" && folder && (
                <Popover open={folderMenuId === folder.id} onOpenChange={(open) => setFolderMenuId(open ? folder.id : null)}>
                  <PopoverTrigger asChild>
                    <button className="ml-0.5 p-0.5 rounded-full hover:bg-muted transition-colors">
                      <MoreVertical size={12} className="text-muted-foreground" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-36 p-1">
                    <button
                      onClick={() => {
                        setFolderMenuId(null);
                        setEditingFolder(folder);
                        setEditFolderName(folder.name);
                        setEditFolderDesc(folder.description || "");
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-muted rounded-md"
                    >
                      <Pencil size={14} /> Edit
                    </button>
                    <button
                      onClick={() => { setFolderMenuId(null); setDeletingFolder(folder); }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-destructive hover:bg-muted rounded-md"
                    >
                      <Trash size={14} /> Delete
                    </button>
                    {hiddenFolders.length > 0 && (
                      <button
                        onClick={() => {
                          setFolderMenuId(null);
                          setEditingFolder(folder);
                          setSelectedHiddenId(hiddenFolders[0]?.id || null);
                          setHiddenPw("");
                          setHiddenPwError("");
                          setShowFolderHideDialog(true);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-muted rounded-md"
                      >
                        <EyeOff size={14} /> Move to Hidden
                      </button>
                    )}
                  </PopoverContent>
                </Popover>
              )}
            </div>
          );
        })}
      </div>

      {/* Gallery Grid */}
      <div className="flex-1 px-4 pb-4">
        {activeScreenshots.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-muted-foreground text-sm">
            <p>No screenshots yet</p>
            <button
              onClick={() => navigate("/import")}
              className="mt-3 px-5 py-2.5 text-sm font-medium bg-primary text-primary-foreground rounded-full shadow-sm"
            >
              Import Screenshot
            </button>
          </div>
      ) : (
        <div className="grid grid-cols-3 gap-1">
            {activeScreenshots.map((s) => (
              <div
                key={s.id}
                className="relative aspect-square cursor-pointer"
                onTouchStart={() => {
                  isTouching.current = true;
                  touchMoved.current = false;
                  touchStartY.current = null;
                  touchStartX.current = null;
                  handleLongPressStart(s.id);
                }}
                onTouchMove={(e) => {
                  if (touchStartY.current === null && e.touches[0]) {
                    touchStartY.current = e.touches[0].clientY;
                    touchStartX.current = e.touches[0].clientX;
                  } else if (e.touches[0] && touchStartY.current !== null) {
                    const dy = Math.abs(e.touches[0].clientY - touchStartY.current);
                    const dx = Math.abs(e.touches[0].clientX - touchStartX.current!);
                    if (dy > 24 || dx > 12) {
                      touchMoved.current = true;
                      handleLongPressEnd();
                    }
                  }
                }}
                onTouchEnd={(e) => {
                  handleLongPressEnd();
                  if (!touchMoved.current) {
                    handleTap(s.id);
                  }
                  touchStartY.current = null;
                  touchStartX.current = null;
                  touchMoved.current = false;
                  e.preventDefault(); // Prevent subsequent onClick
                }}
                onMouseDown={() => {
                  if (!isTouching.current) handleLongPressStart(s.id);
                }}
                onMouseUp={() => {
                  if (!isTouching.current) handleLongPressEnd();
                }}
                onMouseLeave={() => {
                  if (!isTouching.current) handleLongPressEnd();
                }}
                onClick={(e) => {
                  if (isTouching.current) {
                    isTouching.current = false;
                    return; // Already handled by touch
                  }
                  handleTap(s.id);
                }}
              >
                <img src={s.imageUrl} alt={s.category} className="w-full h-full object-cover rounded-md" loading="lazy" />
                <div className="absolute bottom-0 left-0 right-0 px-1.5 py-1 bg-foreground/60 rounded-b-md">
                  <span className="text-[10px] font-medium text-primary-foreground truncate block">{s.category}</span>
                </div>
                {selectionMode && selectedIds.has(s.id) && (
                  <div className="absolute inset-0 selection-overlay rounded-md flex items-center justify-center">
                    <div className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-primary flex items-center justify-center shadow">
                      <span className="text-primary-foreground text-xs">✓</span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setShowDeleteConfirm(false)}>
          <div className="absolute inset-0 bg-foreground/40" />
          <div className="relative bg-card rounded-2xl p-6 mx-8 max-w-sm w-full shadow-lg" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-semibold text-foreground mb-2">Move to Recycle Bin?</h3>
            <p className="text-sm text-muted-foreground mb-5">
              {selectedIds.size} screenshot{selectedIds.size > 1 ? "s" : ""} will be moved to the recycle bin.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setShowDeleteConfirm(false)} className="flex-1 h-10 rounded-full border border-border text-sm font-medium text-foreground hover:bg-muted transition-colors">Cancel</button>
              <button onClick={handleDelete} className="flex-1 h-10 rounded-full bg-destructive text-destructive-foreground text-sm font-medium hover:bg-destructive/90 transition-colors">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Create Folder Dialog */}
      {showCreateFolder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setShowCreateFolder(false)}>
          <div className="absolute inset-0 bg-foreground/40" />
          <div className="relative bg-card rounded-2xl p-6 mx-8 max-w-sm w-full shadow-lg" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold text-foreground">Create Folder</h3>
              <button onClick={() => setShowCreateFolder(false)}><X size={18} className="text-muted-foreground" /></button>
            </div>
            <div className="space-y-3">
              <input type="text" value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} placeholder="Folder name" className="w-full h-12 px-4 rounded-lg border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring" autoFocus />
              <input type="text" value={newFolderDesc} onChange={(e) => setNewFolderDesc(e.target.value)} placeholder="Description (optional)" className="w-full h-12 px-4 rounded-lg border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring" />
              <button onClick={handleCreateFolder} className="w-full h-12 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors">Create</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Folder Dialog */}
      {editingFolder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setEditingFolder(null)}>
          <div className="absolute inset-0 bg-foreground/40" />
          <div className="relative bg-card rounded-2xl p-6 mx-8 max-w-sm w-full shadow-lg" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold text-foreground">Edit Folder</h3>
              <button onClick={() => setEditingFolder(null)}><X size={18} className="text-muted-foreground" /></button>
            </div>
            <div className="space-y-3">
              <input type="text" value={editFolderName} onChange={(e) => setEditFolderName(e.target.value)} placeholder="Folder name" className="w-full h-12 px-4 rounded-lg border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring" autoFocus />
              <input type="text" value={editFolderDesc} onChange={(e) => setEditFolderDesc(e.target.value)} placeholder="Description (optional)" className="w-full h-12 px-4 rounded-lg border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring" />
              <button onClick={handleEditFolder} className="w-full h-12 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors">Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Folder Confirmation */}
      {deletingFolder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setDeletingFolder(null)}>
          <div className="absolute inset-0 bg-foreground/40" />
          <div className="relative bg-card rounded-2xl p-6 mx-8 max-w-sm w-full shadow-lg" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-semibold text-foreground mb-2">Delete Folder?</h3>
            <p className="text-sm text-muted-foreground mb-5">
              "{deletingFolder.name}" and all its screenshots will be moved to the recycle bin.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeletingFolder(null)} className="flex-1 h-10 rounded-full border border-border text-sm font-medium text-foreground hover:bg-muted transition-colors">Cancel</button>
              <button onClick={handleDeleteFolder} className="flex-1 h-10 rounded-full bg-destructive text-destructive-foreground text-sm font-medium hover:bg-destructive/90 transition-colors">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Move Folder to Hidden Dialog */}
      {showFolderHideDialog && editingFolder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setShowFolderHideDialog(false)}>
          <div className="absolute inset-0 bg-foreground/40" />
          <div className="relative bg-card rounded-2xl p-6 mx-8 max-w-sm w-full shadow-lg" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-semibold text-foreground mb-4">Move "{editingFolder.name}" to Hidden</h3>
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
                onKeyDown={(e) => e.key === "Enter" && moveFolderToHidden()}
              />
              <div className="text-xs text-muted-foreground">Select an existing hidden folder to move this folder into.</div>
              {hiddenPwError && <p className="text-destructive text-xs">{hiddenPwError}</p>}
              <div className="flex gap-3">
                <button onClick={() => setShowFolderHideDialog(false)} className="flex-1 h-10 rounded-full border border-border text-sm font-medium text-foreground hover:bg-muted transition-colors">Cancel</button>
                <button onClick={moveFolderToHidden} className="flex-1 h-10 rounded-full bg-primary text-primary-foreground text-sm font-medium">Hide</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <AppSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
    </div>
  );
};

export default MainScreen;
