import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  fallback: ReactNode;
  children: ReactNode;
  /** Label for the console warning. */
  name?: string;
}

/** Renders `fallback` if a child throws (e.g. a model that fails to load). */
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.warn(
        `[${this.props.name ?? 'ErrorBoundary'}] using fallback:`,
        error.message,
        info.componentStack,
      );
    }
  }

  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
