import React from 'react';

type Props = { children: React.ReactNode };

type State = { hasError: boolean; error?: any };

export class AppErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }
  componentDidCatch(error: any, info: any) {
    console.error('[ErrorBoundary] Caught error', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 text-center text-foreground">
          <h1 className="text-xl font-semibold mb-2">Something went wrong</h1>
          <pre className="text-xs text-muted-foreground whitespace-pre-wrap text-left max-w-xl mx-auto overflow-auto">
            {String(this.state.error)}
          </pre>
          <a href="/" className="text-primary underline block mt-4">Return Home</a>
        </div>
      );
    }
    return this.props.children;
  }
}
