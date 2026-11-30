import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { hasError: boolean; message: string }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message ?? 'Unknown rendering error' }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    this.setState({
      message: error?.message ?? info.componentStack ?? 'Unknown rendering error',
    })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="app-bg flex min-h-screen items-center justify-center px-6 text-white" role="alert">
          <div className="glass-card w-full max-w-lg rounded-3xl p-8">
            <div className="section-eyebrow">Recoverable error</div>
            <h1 className="mt-3 text-2xl font-semibold">The view could not be rendered</h1>
            <p className="mt-4 break-words text-sm text-slate-300">{this.state.message}</p>
            <button
              type="button"
              className="mt-7 rounded-full border border-cyan-300/40 bg-cyan-400/15 px-5 py-2 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-400/25"
              onClick={() => window.location.reload()}
            >
              Reload app
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
