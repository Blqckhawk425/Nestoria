import { mkdtempSync } from 'node:fs';
import path from 'node:path';
process.env.DATA_DIR = mkdtempSync(path.join(process.env.TEST_ROOT!, 'data-')); process.env.GEMINI_API_KEY ??= '';
