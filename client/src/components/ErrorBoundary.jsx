import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from './ui/Button.jsx';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Something went wrong while loading this screen.',
    };
  }

  componentDidCatch() {
    // Error captured and rendered gracefully in fallback UI
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh bg-background flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-card shadow-elevated p-6 max-w-md w-full text-center space-y-4">
            <div className="w-12 h-12 rounded-lg bg-danger-soft text-danger flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h1 className="font-display text-xl font-extrabold text-text-primary">
                Unable to display this page
              </h1>
              <p className="text-sm text-text-secondary">{this.state.message}</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              <Button onClick={this.handleReload}>
                <RotateCcw className="w-4 h-4" />
                <span>Reload App</span>
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  window.location.href = '/';
                }}
              >
                Go Home
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
