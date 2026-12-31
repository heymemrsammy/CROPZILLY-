import React from 'react';

interface UiErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  label?: string;
}

interface UiErrorBoundaryState {
  hasError: boolean;
}

export class UiErrorBoundary extends React.Component<UiErrorBoundaryProps, UiErrorBoundaryState> {
  constructor(props: UiErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): UiErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.warn(`[Cropzilly UI] Widget "${this.props.label || 'overlay'}" failed gracefully:`, error.message);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return this.props.fallback ?? null;
    }
    return this.props.children;
  }
}

export default UiErrorBoundary;
