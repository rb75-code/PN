import { useEffect } from "react";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getSession, saveHiddenFolders, saveFolders } from "@/lib/store";
import LoginScreen from "./pages/LoginScreen";
import MainScreen from "./pages/MainScreen";
import DetailScreen from "./pages/DetailScreen";
import ImportScreen from "./pages/ImportScreen";
import RecycleBinScreen from "./pages/RecycleBinScreen";
import HiddenFoldersListScreen, { HiddenFolderContentScreen } from "./pages/HiddenFolderScreen";
import NotFound from "./pages/NotFound";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const session = getSession();
  if (!session) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

// One-time init: clear all default folders and hidden folders
const INIT_KEY = "photonest_init_v3";
if (!localStorage.getItem(INIT_KEY)) {
  saveHiddenFolders([]);
  saveFolders([]);
  localStorage.setItem(INIT_KEY, "1");
}

const App = () => (
  <TooltipProvider>
    <Toaster />
    <Sonner />
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginScreen />} />
        <Route path="/" element={<ProtectedRoute><MainScreen /></ProtectedRoute>} />
        <Route path="/detail/:id" element={<ProtectedRoute><DetailScreen /></ProtectedRoute>} />
        <Route path="/import" element={<ProtectedRoute><ImportScreen /></ProtectedRoute>} />
        <Route path="/recycle-bin" element={<ProtectedRoute><RecycleBinScreen /></ProtectedRoute>} />
        <Route path="/hidden" element={<ProtectedRoute><HiddenFoldersListScreen /></ProtectedRoute>} />
        <Route path="/hidden/:folderId" element={<ProtectedRoute><HiddenFolderContentScreen /></ProtectedRoute>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  </TooltipProvider>
);

export default App;
