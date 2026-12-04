import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Ocurrió un error inesperado.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#121824] border border-slate-800 rounded-xl p-6 space-y-4">
            <h1 className="text-lg font-semibold text-white">
              Algo salió mal
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              Se detectó un problema al sincronizar o renderizar los datos. Podés
              recargar la herramienta para continuar.
            </p>
            <pre className="text-xs font-mono text-rose-300 bg-[#0B0F17] border border-slate-800 rounded-lg p-3 overflow-x-auto">
              {this.state.errorMessage}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium bg-orange-600 hover:bg-orange-500 text-white rounded-lg transition-colors cursor-pointer"
            >
              Recargar herramienta
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
