import { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: "",
  };

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message || "An unexpected error occurred.";
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) {
        readable = `${parsed.error}${parsed.path ? ` (${parsed.operationType} on ${parsed.path})` : ""}`;
      }
    } catch {
      // keep original message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("EriTrail ErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F5] text-[#121815] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E3E0D6] rounded-xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#B42318] shrink-0 mt-0.5" />
              <div>
                <h1 className="font-display text-lg font-bold text-[#121815]">
                  Unable to complete operation
                </h1>
                <p className="mt-1.5 text-sm text-[#525E58] leading-relaxed">
                  {this.state.message}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0E3B2C] hover:bg-[#092A1F] rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload EriTrail</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
