import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Upload,
  BarChart3,
  PieChart,
  Settings,
  Menu,
  X,
  RotateCcw,
} from "lucide-react";

const navItems = [
  { to: "/", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/upload", icon: Upload, label: "Upload" },
  { to: "/retur", icon: RotateCcw, label: "Retur" },
  { to: "/rekap", icon: PieChart, label: "Rekap" },
  { to: "/statistik", icon: BarChart3, label: "Statistik" },
  { to: "/settings", icon: Settings, label: "Settings" },
];

export default function Sidebar() {
  const [open, setOpen] = useState(false);

  const sidebarContent = (
    <>
      <div className="h-16 flex items-center justify-between px-6 border-b border-neutral-300">
        <div>
          <div className="flex items-center">
            <h1 className="text-lg font-bold text-primary">TIMS</h1>
            <span className="ml-2 text-xs text-neutral-600">v1.0</span>
          </div>
          <p className="text-[10px] text-neutral-500 mt-0.5">
            By Vincent Company
          </p>
        </div>
        <button className="lg:hidden" onClick={() => setOpen(false)}>
          <X size={20} />
        </button>
      </div>
      <nav className="flex-1 py-4">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-6 py-3 text-sm font-medium transition-colors ${
                isActive
                  ? "text-primary bg-blue-50 border-r-2 border-primary"
                  : "text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50"
              }`
            }
          >
            <Icon size={18} /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="p-4 border-t border-neutral-300">
        <p className="text-[10px] text-neutral-500">By Vincent Company</p>
        <p className="text-xs text-neutral-600">© 2026 TIMS</p>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile hamburger */}
      <button
        className="lg:hidden fixed top-3 left-3 z-50 p-2 bg-white rounded-lg shadow border border-neutral-300"
        onClick={() => setOpen(true)}
      >
        <Menu size={20} />
      </button>

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-[240px] h-screen fixed left-0 top-0 bg-white border-r border-neutral-300 flex-col z-40">
        {sidebarContent}
      </aside>

      {/* Mobile overlay */}
      {open && (
        <>
          <div
            className="fixed inset-0 bg-black/30 z-40 lg:hidden"
            onClick={() => setOpen(false)}
          />
          <aside className="fixed left-0 top-0 w-[260px] h-screen bg-white border-r border-neutral-300 flex flex-col z-50 lg:hidden">
            {sidebarContent}
          </aside>
        </>
      )}
    </>
  );
}
