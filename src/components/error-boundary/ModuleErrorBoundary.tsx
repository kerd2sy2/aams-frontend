'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { ShieldAlert, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  children: ReactNode;
  moduleName?: string;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ModuleErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error(
      `[ModuleErrorBoundary: ${this.props.moduleName || 'PageModule'}]`,
      error,
      errorInfo
    );
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      try {
        this.props.onReset();
      } catch (e) {
        console.error('Error on reset callback:', e);
      }
    }
  };

  public render() {
    if (this.state.hasError) {
      const label = this.props.moduleName || 'هذه الصفحة';
      return (
        <div className='flex flex-col items-center justify-center p-8 my-6 text-center border rounded-2xl bg-zinc-900/80 border-zinc-800'>
          <div className='p-4 mb-4 rounded-full bg-sky-500/10 text-sky-400'>
            <ShieldAlert className='w-10 h-10' />
          </div>
          <h3 className='text-lg font-bold text-white'>توقف مؤقت في قسم {label}</h3>
          <p className='max-w-md mt-2 text-sm text-zinc-400'>
            حدث استثناء غير متوقع أثناء معالجة بيانات هذا القسم فقط. باقي لوحة التحكم ونظام AAMS
            يعملان بكفاءة 100%.
          </p>
          <Button
            onClick={this.handleRetry}
            className='mt-6 flex items-center gap-2 bg-sky-600 hover:bg-sky-500 text-white font-semibold px-6 py-2.5 rounded-xl shadow-lg shadow-sky-600/20'
          >
            <RefreshCw className='w-4 h-4' />
            <span>إعادة تحميل القسم</span>
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
