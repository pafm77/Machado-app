import { Component, type ReactNode } from 'react';

/** Evita um ecrã em branco se um erro inesperado (ou uma atualização a meio) partir a interface. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="center">
        <div>
          <h1>Algo correu mal</h1>
          <p className="muted">Os dados guardados não foram afetados.</p>
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Recarregar</button>
        </div>
      </main>
    );
  }
}
