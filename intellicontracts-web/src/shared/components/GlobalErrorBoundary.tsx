"use client";

import React, { Component, type ReactNode } from "react";
import { ShieldAlert } from "lucide-react";

interface Props {
  readonly children: ReactNode;
}

interface State {
  readonly hasError: boolean;
  readonly errorMessage: string;
}

export class GlobalErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message };
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-xl p-8 max-w-md w-full text-center space-y-4">
            <div className="mx-auto w-12 h-12 bg-surface-elevated border border-border rounded-xl flex items-center justify-center">
              <ShieldAlert className="w-6 h-6 text-rose-400" />
            </div>
            <h2 className="text-xl font-bold text-ink">
              Error Inesperado en la Vista
            </h2>
            <p className="text-sm text-ink-muted">
              {this.state.errorMessage ||
                "La aplicación encontró un problema de renderizado crítico debido a una falta de datos."}
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, errorMessage: "" });
                window.location.reload();
              }}
              className="px-4 py-2 bg-surface-elevated hover:bg-slate-700 text-white text-sm font-semibold rounded-lg transition-colors"
            >
              Recargar Aplicación
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
