import React, { Component, ErrorInfo, ReactNode } from 'react';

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
      errorMessage: error.message || 'Đã xảy ra lỗi không mong muốn.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('VOCABY ErrorBoundary:', error, errorInfo);
  }

  private handleReload = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFFDF8] dark:bg-[#171411] text-[#2B2520] dark:text-[#F6F1E7] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-[#E8DFCE] dark:border-[#342C24] bg-white dark:bg-[#211C17] p-8 text-center">
            <h2 className="text-xl font-semibold mb-2">Đã xảy ra gián đoạn nhỏ</h2>
            <p className="text-sm text-[#6E655B] dark:text-[#A69B8E] mb-6 leading-relaxed">
              {this.state.errorMessage.startsWith('{')
                ? 'Không thể đồng bộ dữ liệu đám mây lúc này. Vui lòng kiểm tra kết nối hoặc tải lại trang.'
                : this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="px-5 py-2.5 rounded-xl bg-[#F6D878] text-[#2B2520] font-medium text-sm hover:brightness-95 transition-all cursor-pointer"
            >
              Tải lại ứng dụng
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
