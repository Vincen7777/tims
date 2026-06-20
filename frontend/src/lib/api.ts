// Gunakan hostname yang sama dengan alamat yang diakses browser
// Misal: akses via http://192.168.1.100:3000 → API panggil http://192.168.1.100:3001
const API_HOST = window.location.hostname;
const API_PORT = "3001";
const API_BASE = `http://${API_HOST}:${API_PORT}/api/v1`;

class ApiClient {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
  }

  private async request<T>(
    path: string,
    options: RequestInit = {},
  ): Promise<T> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...((options.headers as Record<string, string>) || {}),
    };

    if (this.token) {
      headers["Authorization"] = `Bearer ${this.token}`;
    }

    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    if (res.status === 401) {
      // Token expired/invalid — auto logout
      this.token = null;
      localStorage.removeItem("tims_token");
      localStorage.removeItem("tims_user");
      window.location.href = "/login";
      throw new Error("Sesi berakhir, silakan login ulang");
    }
    if (!res.ok) {
      const error = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(error.error || "Request failed");
    }
    return res.json();
  }

  get<T>(path: string) {
    return this.request<T>(path);
  }
  post<T>(path: string, body?: any) {
    return this.request<T>(path, {
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
    });
  }
  patch<T>(path: string, body?: any) {
    return this.request<T>(path, {
      method: "PATCH",
      body: body ? JSON.stringify(body) : undefined,
    });
  }
  delete<T>(path: string) {
    return this.request<T>(path, { method: "DELETE" });
  }
}

export const api = new ApiClient();
