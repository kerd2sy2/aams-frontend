'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LoginForm } from '@/components/aams/login-form';
import { consumeOpsHandoff, isAuthenticated } from '@/lib/aams/auth';
import { resolveDashboardHref } from '@/config/page-titles';

export default function LoginPage() {
  const router = useRouter();

  useEffect(() => {
    consumeOpsHandoff();
    if (isAuthenticated()) {
      window.location.replace(resolveDashboardHref('/dashboard'));
    }
  }, []);

  return (
    <div className='bg-muted/50 flex min-h-svh flex-col items-center justify-center p-6'>
      <div className='w-full max-w-md'>
        <LoginForm />
      </div>
    </div>
  );
}

