import { Component, Suspense, type ReactNode } from "react";

type Props = { children: ReactNode; fallback: ReactNode };

export class LoadBoundary extends Component<Props> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <main>
          <p role="alert">This view couldn’t load. Reload to try again.</p>
          <button className="primary" onClick={() => window.location.reload()}>
            Reload
          </button>
        </main>
      );
    return (
      <Suspense fallback={this.props.fallback}>{this.props.children}</Suspense>
    );
  }
}
