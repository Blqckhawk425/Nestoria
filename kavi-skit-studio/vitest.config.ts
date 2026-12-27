import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: ['tests/**/*.test.ts'], testTimeout: 60_000, hookTimeout: 60_000, setupFiles: ['tests/setup.ts'], env: { TEST_ROOT: mkdtempSync(path.join(os.tmpdir(), 'kavi-test-')) } } });
