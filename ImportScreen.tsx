import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getScreenshots, saveScreenshots, getNextId, getFolders, saveFolders } from "@/lib/store";
import { Folder } from "@/lib/types";
import { ArrowLeft, ImageIcon, Upload, Plus, X } from "lucide-react";
import { Progress } from "@/components/ui/progress";

const ImportScreen: React.FC = () => {
  const navigate = useNavigate();
  const [folders, setFolders] = useState<Folder[]>(getFolders());
  const [selectedFolderId, setSelectedFolderId] = useState(folders[0]?.id || "");
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderDescription, setNewFolderDescription] = useState("");
  const [importing, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState("");
  const [importProgress, setImportProgress] = useState(0);
  const waitFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(null)));

  const selectedFolder = folders.find((f) => f.id === selectedFolderId);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    const newFiles = [...files, ...selectedFiles];
    setFiles(newFiles);

    selectedFiles.forEach((f) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setPreviewUrls((prev) => [...prev, ev.target?.result as string]);
      };
      reader.readAsDataURL(f);
    });

    // Reset input so the same file can be re-selected
    e.target.value = "";
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviewUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCreateFolder = () => {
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
    setSelectedFolderId(newFolder.id);
    setNewFolderName("");
    setNewFolderDescription("");
    setShowCreateFolder(false);
  };

  const handleImport = async () => {
    if (previewUrls.length === 0) return;
    setImporting(true);
    setImportProgress(0);
    setImportStatus("Starting import...");

    try {
      const category = selectedFolder?.name || "Uncategorized";
      const allScreenshots = getScreenshots();
      const newScreenshots: any[] = [];

      // Process each image
      for (let i = 0; i < previewUrls.length; i++) {
        setImportStatus(`Compressing ${i + 1}/${previewUrls.length}...`);
        await waitFrame(); // allow UI to paint status/progress
        const url = previewUrls[i];
        const compressed = await compressImage(url, 0.55, 1200);
        const dimensions = await getImageDimensions(compressed);
        const numericId = getNextId();
        newScreenshots.push({
          id: `ss-${Date.now()}-${i}`,
          numericId,
          imageUrl: compressed,
          category,
          description: "",
          tags: [],
          dateCaptured: new Date().toISOString(),
          width: dimensions.width,
          height: dimensions.height,
          folderId: selectedFolderId || undefined,
        });
        setImportProgress(Math.round(((i + 1) / previewUrls.length) * 100));
        await waitFrame();
      }

      saveScreenshots([...allScreenshots, ...newScreenshots]);
      setImportStatus("Done!");
      setTimeout(() => setImportStatus(""), 800);
      navigate("/", { replace: true });
    } catch (err: any) {
      setImportStatus(err?.message ? `Import failed: ${err.message}` : "Import failed. Please try again or use smaller images.");
    } finally {
      setImporting(false);
      setImportProgress(0);
    }
  };

  return (
    <div className="app-container min-h-screen bg-background">
      <div className="sticky top-0 z-20 flex items-center gap-3 h-14 px-4 bg-card border-b border-border">
        <button onClick={() => navigate(-1)}><ArrowLeft size={20} className="text-foreground" /></button>
        <span className="text-sm font-semibold text-foreground">Import Screenshot</span>
      </div>

      <div className="px-4 py-6 space-y-6">
        {/* File picker */}
        <label className="flex flex-col items-center justify-center min-h-[12rem] border-2 border-dashed border-border rounded-xl bg-card cursor-pointer hover:bg-muted/50 transition-colors p-4">
          {previewUrls.length > 0 ? (
            <div className="w-full grid grid-cols-3 gap-2">
              {previewUrls.map((url, i) => (
                <div key={i} className="relative aspect-square">
                  <img src={url} alt="Preview" className="w-full h-full object-cover rounded-lg" />
                  <button
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); removeFile(i); }}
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
              <ImageIcon size={32} className="text-muted-foreground/50 mb-2" />
              <span className="text-sm text-muted-foreground">Tap to select screenshots</span>
            </>
          )}
          <input type="file" accept="image/*" multiple onChange={handleFileChange} className="hidden" />
        </label>

        {/* Folder select */}
        {folders.length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">Import to Folder</label>
            <select
              value={selectedFolderId}
              onChange={(e) => setSelectedFolderId(e.target.value)}
              className="w-full h-12 px-4 rounded-lg border border-input bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring appearance-none cursor-pointer"
            >
              {folders.map((folder) => (
                <option key={folder.id} value={folder.id}>{folder.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* Create new folder */}
        {!showCreateFolder ? (
          <button
            onClick={() => setShowCreateFolder(true)}
            className="flex items-center gap-2 text-sm font-medium text-primary"
          >
            <Plus size={16} />
            Create New Folder
          </button>
        ) : (
          <div className="bg-card border border-border rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">New Folder</p>
              <button onClick={() => { setShowCreateFolder(false); setNewFolderName(""); setNewFolderDescription(""); }}>
                <X size={16} className="text-muted-foreground" />
              </button>
            </div>
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Folder name"
              className="w-full h-12 px-4 rounded-lg border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring"
              autoFocus
            />
            <input
              type="text"
              value={newFolderDescription}
              onChange={(e) => setNewFolderDescription(e.target.value)}
              placeholder="Folder description (optional)"
              className="w-full h-12 px-4 rounded-lg border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <div className="flex gap-2">
              <button onClick={handleCreateFolder} className="h-10 px-6 rounded-lg bg-primary text-primary-foreground text-sm font-medium">
                Create
              </button>
              <button onClick={() => { setShowCreateFolder(false); setNewFolderName(""); setNewFolderDescription(""); }} className="h-10 px-4 rounded-lg border border-border text-sm text-foreground">
                Cancel
              </button>
            </div>
          </div>
        )}

        <button
          onClick={handleImport}
          disabled={previewUrls.length === 0 || importing}
          className="w-full h-12 rounded-full bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-40 hover:bg-primary/90 transition-colors shadow-sm flex items-center justify-center gap-2"
        >
          <Upload size={16} />
          {importing ? "Importing..." : `Import ${previewUrls.length > 1 ? `${previewUrls.length} Screenshots` : "Screenshot"}`}
        </button>
        {importStatus && (
          <div className="space-y-2">
            <Progress value={importProgress} />
            <p className="text-xs text-muted-foreground text-center">{importStatus}</p>
          </div>
        )}
      </div>
    </div>
  );
};

function getImageDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = dataUrl;
  });
}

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
      const out = canvas.toDataURL("image/jpeg", quality);
      resolve(out);
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export default ImportScreen;
