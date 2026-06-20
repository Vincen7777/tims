import { create } from "zustand";
import { api } from "../lib/api";

interface User {
  id: string;
  username: string;
  nama: string;
  role: string;
}

interface AuthState {
  token: string | null;
  user: User | null;
  isLoading: boolean;
  error: string | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const savedToken = localStorage.getItem("tims_token");
const savedUser = JSON.parse(localStorage.getItem("tims_user") || "null");

if (savedToken) {
  api.setToken(savedToken);
}

export const useAuthStore = create<AuthState>((set) => ({
  token: savedToken,
  user: savedUser,
  isLoading: false,
  error: null,

  login: async (username: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post<{ token: string; user: User }>("/auth/login", {
        username,
        password,
      });
      api.setToken(res.token);
      localStorage.setItem("tims_token", res.token);
      localStorage.setItem("tims_user", JSON.stringify(res.user));
      set({ token: res.token, user: res.user, isLoading: false });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  logout: () => {
    api.setToken(null);
    localStorage.removeItem("tims_token");
    localStorage.removeItem("tims_user");
    set({ token: null, user: null });
  },
}));
