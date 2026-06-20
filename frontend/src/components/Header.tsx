import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, LogOut } from "lucide-react";
import { useAuthStore } from "../store/authStore";
import { api } from "../lib/api";
import { StatusBadge } from "../lib/utils";

export default function Header() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (query.length >= 3) {
        try {
          const res = await api.get<any>(
            `/faktur?search=${encodeURIComponent(query)}&limit=10`,
          );
          setResults(res.data || []);
          setShowDropdown(true);
        } catch {
          setResults([]);
        }
      } else {
        setResults([]);
        setShowDropdown(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node))
        setShowDropdown(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="h-16 fixed top-0 left-0 lg:left-[240px] right-0 bg-white border-b border-neutral-300 flex items-center px-4 md:px-6 gap-3 md:gap-4 z-30">
      <div
        ref={ref}
        className="relative flex-1 max-w-[200px] md:max-w-[400px] ml-8 lg:ml-0"
      >
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-600 hidden sm:block"
        />
        <input
          type="text"
          placeholder="Cari..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full pl-3 sm:pl-10 pr-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
        />
        {showDropdown && results.length > 0 && (
          <div className="absolute top-full mt-1 left-0 right-0 bg-white border border-neutral-300 rounded-lg shadow-lg max-h-[300px] overflow-auto z-50">
            {results.map((r: any) => (
              <button
                key={r.id}
                className="w-full text-left px-4 py-3 hover:bg-neutral-50 border-b border-neutral-100 last:border-0"
                onClick={() => {
                  navigate(`/faktur/${r.noFaktur}`);
                  setShowDropdown(false);
                  setQuery("");
                }}
              >
                <div className="text-sm font-medium text-neutral-900">
                  {r.noFaktur}
                </div>
                <div className="text-xs text-neutral-600 mt-0.5">
                  {r.internal?.namaCustomer || "-"} ·{" "}
                  <StatusBadge status={r.statusRekonsiliasi} />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 md:gap-4 ml-auto">
        <span className="hidden sm:inline text-sm text-neutral-600">
          {user?.nama}
        </span>
        <button
          onClick={logout}
          className="p-2 text-neutral-600 hover:text-danger rounded-lg hover:bg-danger-light transition-colors"
          title="Logout"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
