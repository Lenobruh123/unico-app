import { Component } from 'react';
import { RotateCcw, Home, AlertTriangle } from 'lucide-react';

export default class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Không thể tải giao diện trang này.'
    };
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, message: '' });
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, message: '' });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-canvas px-4 py-10">
        <div className="w-full max-w-md rounded-2xl bg-surface p-7 sm:p-8 text-center shadow-[var(--shadow-float)] space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <AlertTriangle className="h-6 w-6" strokeWidth={1.75} />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-ink">
              Trang chưa tải xong do kết nối gián đoạn
            </h2>
            <p className="text-xs leading-relaxed text-muted">
              Trình duyệt chưa tải được gói giao diện của mục này (thường do mạng chậm hoặc vừa có bản cập nhật mới). Bạn chỉ cần bấm thử lại.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-4 text-xs font-medium text-canvas hover:opacity-90 transition-opacity"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              Tải lại trang
            </button>
            <button
              type="button"
              onClick={() => {
                this.handleRetry();
                this.props.onGoHome?.();
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-borderSubtle bg-surfaceAlt px-4 text-xs font-medium text-ink hover:bg-accentSoft transition-colors"
            >
              <Home className="h-3.5 w-3.5" strokeWidth={1.75} />
              Về trang chủ
            </button>
          </div>
        </div>
        </div>
      );
    }
    return this.props.children;
  }
}
