// Client instrumentation — only loads Sentry dynamically when explicitly enabled with a DSN.
const sentryEnabled =
  process.env.NEXT_PUBLIC_SENTRY_DISABLED !== 'true' && Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN);

if (sentryEnabled) {
  void import('@sentry/nextjs').then((Sentry) => {
    Sentry.init({
      dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
      sendDefaultPii: false,
      tracesSampleRate: 0.15,
      debug: false
    });
  });
}

export function onRouterTransitionStart() {
  // No-op when Sentry is disabled; avoids loading @sentry/nextjs chunks into <head>.
}
