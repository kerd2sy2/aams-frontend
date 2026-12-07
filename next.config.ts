import type { NextConfig } from 'next';

// Define the base Next.js configuration
const baseConfig: NextConfig = {
  output: process.env.BUILD_STANDALONE === 'true' ? 'standalone' : undefined,
  allowedDevOrigins: [
    'aams.kerd2sy.com',
    'ops.kerd2sy.com',
    'api.kerd2sy.com',
    '*.kerd2sy.com'
  ],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'aams.kerd2sy.com',
        port: ''
      },
      {
        protocol: 'https',
        hostname: 'ops.kerd2sy.com',
        port: ''
      },
      {
        protocol: 'https',
        hostname: 'api.kerd2sy.com',
        port: ''
      }
    ]
  },
  transpilePackages: ['geist'],
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production'
  },
  async rewrites() {
    // Server-to-server: /api/v1/* is handled by src/app/api/v1/[...path]/route.ts
    const apiHost = process.env.API_HOST || 'http://localhost:8081';
    return [
      {
        source: '/uploads/:path*',
        destination: `${apiHost}/uploads/:path*`
      }
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' }
        ]
      }
    ];
  }
};

let configWithPlugins = baseConfig;

// Conditionally enable Sentry configuration only when credentials are provided
if (
  !process.env.NEXT_PUBLIC_SENTRY_DISABLED &&
  Boolean(process.env.SENTRY_AUTH_TOKEN) &&
  Boolean(process.env.NEXT_PUBLIC_SENTRY_ORG)
) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { withSentryConfig } = require('@sentry/nextjs');
    configWithPlugins = withSentryConfig(configWithPlugins, {
      org: process.env.NEXT_PUBLIC_SENTRY_ORG,
      project: process.env.NEXT_PUBLIC_SENTRY_PROJECT,
      authToken: process.env.SENTRY_AUTH_TOKEN,
      silent: true,

    // Upload a larger set of source maps for prettier stack traces (increases build time)
    widenClientFileUpload: true,

    // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
    tunnelRoute: '/monitoring',

    // Disable Sentry telemetry
    telemetry: false,

    // Sentry v10: moved under webpack namespace
    webpack: {
      reactComponentAnnotation: {
        enabled: true
      },
      treeshake: {
        removeDebugLogging: true
      }
    },

    sourcemaps: {
      disable: false
    }
  });
  } catch (err) {
    console.warn('Failed to load Sentry plugin:', err);
  }
}

const nextConfig = configWithPlugins;
export default nextConfig;
