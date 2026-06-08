import {defineVitestConfig} from '@nuxt/test-utils/config';
import {resolve } from 'node:path'

export default defineVitestConfig({
  assetsInclude: ['**/*.svg'],   // ← let Vite serve SVGs as static assets
  plugins: [
    {
      name: 'mock-public-svg',
      enforce: 'pre',
      resolveId(id) {
        // Intercept SVG imports (incl. public-dir ones like /icons/.../foo.svg
        // referenced via <img src>) before Nuxt's post-order PublicDirsPlugin
        // rewrites them to a `virtual:public?...` id, which would otherwise trip
        // Vite's isServerAccessDeniedForTransform deny check in the test runner.
        if (id.endsWith('.svg')) {
          return '\0mock-svg:' + id
        }
      },
      load(id) {
        if (id.startsWith('\0mock-svg:')) {
          const originalPath = id.slice('\0mock-svg:'.length)
          return `export default ${JSON.stringify(originalPath)}`
        }
      },
    },
  ],
  test: {
    css: true,
    watch: false,
    environment: 'nuxt',
    globals: true,
    setupFiles: 'tests/setup.ts',
    // Nuxt's `setupNuxt` beforeAll hook cold-starts a full Nuxt env; under
    // parallel-worker CPU contention it can exceed the default 10s and time out,
    // causing flaky file-level failures. Give the hook (and tests) more headroom.
    hookTimeout: 60000,
    testTimeout: 30000,
    deps: {
      optimizer: {
        ssr: {
          include: ['vuedraggable']
        }
      }
    },
    onConsoleLog(log: string, type: 'stdout' | 'stderr'): false | undefined {
      if (log === 'message from third party library' && type === 'stdout') {
        return false;
      }
    },
    reporters: [
      'default',
      'verbose',
      'junit',
      'html'
    ],
    outputFile: {
      junit: './test-results/junit/junit-report.xml',
      html: './test-results/junit/html/html-report.html',
    },
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '/api/**',
      '**/shared/**',
      '**/tests/app.test.ts',
      '**/tests/imports.test.ts',
      // '**/tests/pages/**', // exclude specific directories
      '**/*.config.ts',   // exclude files with specific patterns
      '**/*.test.skip.ts',   // exclude files with specific patterns
      '**/public/**',

    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      reportsDirectory: './coverage',
      exclude: [
        '**/node_modules/**',
        '**/dist/**',
        '**/api/**',
        '**/shared/**',
        '**/presets/**',
        '**/tests/**',
        '**/i18n/**',
        '**/*.config.ts',
        '**/public/**',
        '**/utils/**',
        '**/assets/**',
        '**/test-results/**',
        '**/plugins/**',
        '**/middleware/**',
        '**/directives/**',
        '**/composables/**',
        '**/.test_reports/**',
        '**/.nuxt/**',
        '**/.coverage/**',
        '**/tailwind.config.js',
        '**/**nuxt**',
      ]
    },
  },
  resolve: {
    alias: {
      'bun:test': resolve('./vitest.config.ts'),
    },
  }
})
