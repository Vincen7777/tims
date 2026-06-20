import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import UploadPage from "./pages/UploadPage";
import ReturPage from "./pages/ReturPage";
import RekapPage from "./pages/RekapPage";
import StatistikPage from "./pages/StatistikPage";
import DetailFakturPage from "./pages/DetailFakturPage";

function SettingsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-neutral-900">Settings</h1>
      <div className="bg-white rounded-xl border border-neutral-300 p-5 shadow-sm">
        <p className="text-neutral-600">Pengaturan sistem tersedia di sini.</p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<Layout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/retur" element={<ReturPage />} />
          <Route path="/rekap" element={<RekapPage />} />
          <Route path="/statistik" element={<StatistikPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/faktur/:noFaktur" element={<DetailFakturPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
