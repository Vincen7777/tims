import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}
interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("ErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <AlertTriangle size={48} className="text-danger mb-4" />
            <h3 className="text-lg font-semibold text-neutral-900 mb-2">
              Terjadi Kesalahan
            </h3>
            <p className="text-sm text-neutral-600 mb-4">
              {this.state.error?.message || "Komponen gagal dimuat"}
            </p>
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm"
            >
              <RefreshCw size={14} /> Coba Lagi
            </button>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
