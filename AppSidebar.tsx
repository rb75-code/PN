import React from "react";
import { useNavigate } from "react-router-dom";
import { getSession, clearSession } from "@/lib/store";
import { X, Trash2, Lock, LogOut } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
}

const AppSidebar: React.FC<Props> = ({ open, onClose }) => {
  const navigate = useNavigate();
  const session = getSession();

  const handleLogout = () => {
    clearSession();
    onClose();
    navigate("/login", { replace: true });
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-foreground/30" onClick={onClose} />
      <div className="relative w-72 max-w-[80vw] bg-card h-full flex flex-col">
        {/* User header */}
        <div className="flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
              <span className="text-primary-foreground text-sm font-bold">
                {session?.username?.charAt(0) || "U"}
              </span>
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{session?.username}</p>
              <p className="text-xs text-muted-foreground">PhotoNest User</p>
            </div>
          </div>
          <button onClick={onClose}><X size={20} className="text-muted-foreground" /></button>
        </div>

        {/* Menu items */}
        <div className="flex-1 pt-2">
          <button
            onClick={() => { onClose(); navigate("/recycle-bin"); }}
            className="w-full flex items-center gap-3 h-12 px-4 text-sm text-foreground hover:bg-muted transition-colors"
          >
            <Trash2 size={18} className="text-muted-foreground" />
            Recycle Bin
          </button>
          <button
            onClick={() => { onClose(); navigate("/hidden"); }}
            className="w-full flex items-center gap-3 h-12 px-4 text-sm text-foreground hover:bg-muted transition-colors"
          >
            <Lock size={18} className="text-muted-foreground" />
            Hidden Folders
          </button>
        </div>

        {/* Logout */}
        <div className="border-t border-border">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 h-12 px-4 text-sm text-primary hover:bg-muted transition-colors"
          >
            <LogOut size={18} className="text-primary" />
            Logout
          </button>
        </div>
      </div>
    </div>
  );
};

export default AppSidebar;
