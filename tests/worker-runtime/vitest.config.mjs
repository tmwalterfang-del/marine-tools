import { defineConfig } from 'vitest/config';
import { cloudflareTest } from '@cloudflare/vitest-pool-workers';

// Runs the production Worker (worker/wrangler.jsonc) inside workerd. Only test
// bindings are overridden here; never put real secrets in this file.
export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: '../../worker/wrangler.jsonc' },
      miniflare: {
        kvNamespaces: ['SUPPORTER_CONTENT'],
        bindings: {
          SUPPORTER_SIGNING_KEY: 'runtime-test-signing-key-not-a-secret',
          POLAR_ACCESS_TOKEN: 'test-only',
          POLAR_ORG_ID: 'test-only',
          POLAR_BENEFIT_IDS: 'test-only',
          POLAR_SANDBOX: 'true',
        },
      },
    }),
  ],
  test: { include: ['*.spec.mjs'] },
});
