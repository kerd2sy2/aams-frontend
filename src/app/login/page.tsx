'use client';

import { useEffect } from 'react';
import { LoginForm } from '@/components/aams/login-form';
import { consumeOpsHandoff, isAuthenticated } from '@/lib/aams/auth';
import { resolveDashboardHref } from '@/config/page-titles';

export default function LoginPage() {
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await consumeOpsHandoff();
      if (!cancelled && isAuthenticated()) {
        window.location.replace(resolveDashboardHref('/dashboard'));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className='bg-muted/50 flex min-h-svh flex-col items-center justify-center p-6'>
      <div className='w-full max-w-md'>
        <LoginForm />
      </div>
    </div>
  );
}

