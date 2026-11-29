'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  children: ReactNode;
  widgetName?: string;
  onRetry?: () => void;
  compact?: boolean;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class WidgetErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.warn(`[WidgetErrorBoundary: ${this.props.widgetName || 'Widget'}]`, error, errorInfo);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onRetry) {
      try {
        this.props.onRetry();
      } catch (e) {
        console.error('Error on retry callback:', e);
      }
    }
  };

  public render() {
    if (this.state.hasError) {
      const label = this.props.widgetName ? ` (${this.props.widgetName})` : '';
      return (
        <div className='flex items-center justify-between p-3.5 my-2 border rounded-xl bg-amber-500/10 border-amber-500/30 text-amber-200'>
          <div className='flex items-center gap-3'>
            <div className='p-2 rounded-lg bg-amber-500/20 text-amber-400'>
              <AlertCircle className='w-5 h-5' />
            </div>
            <div>
              <p className='text-sm font-semibold text-zinc-100'>
                تعذر تحميل هذا الجزء مؤقتاً{label}
              </p>
              {!this.props.compact && (
                <p className='text-xs text-zinc-400 mt-0.5'>
                  باقي أقسام اللوحة تعمل بنجاح وبشكل طبيعي
                </p>
              )}
            </div>
          </div>
          <Button
            size='sm'
            variant='outline'
            onClick={this.handleRetry}
            className='flex items-center gap-1.5 border-amber-500/40 hover:bg-amber-500/20 text-xs font-medium text-amber-200'
          >
            <RefreshCw className='w-3.5 h-3.5' />
            <span>إعادة المحاولة</span>
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
