import { Component, type ErrorInfo, type ReactNode } from "react";
import { reportError } from "@/lib/observability";


interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    reportError(error, { componentStack: errorInfo.componentStack?.slice(0, 1000) });
  }


  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div style={{
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          height: "100vh", padding: 24, textAlign: "center",
          background: "hsl(var(--background))", color: "hsl(var(--foreground))",
        }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>⚠️</div>
          <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Une erreur est survenue</h2>
          <p style={{ fontSize: 14, opacity: 0.7, marginBottom: 16, maxWidth: 400 }}>
            {this.state.error?.message || "Erreur inattendue"}
          </p>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: "10px 24px", borderRadius: 10, border: "none",
              background: "#E8B95A", color: "#06080F", fontWeight: 700,
              cursor: "pointer", fontSize: 14,
            }}
          >
            Recharger l'application
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
