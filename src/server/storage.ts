import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';

const BUCKET = 'family-media';

/** Recursively removes every object under `prefix` (service-role client required). */
export async function purgePrefix(admin: SupabaseClient, prefix: string, depth = 0): Promise<number> {
  if (depth > 6) return 0;
  let removed = 0;
  for (;;) {
    const { data, error } = await admin.storage.from(BUCKET).list(prefix, { limit: 1000 });
    if (error || !data || data.length === 0) return removed;
    const files = data.filter((e) => e.id !== null).map((e) => `${prefix}/${e.name}`);
    const folders = data.filter((e) => e.id === null).map((e) => `${prefix}/${e.name}`);
    for (const f of folders) removed += await purgePrefix(admin, f, depth + 1);
    if (files.length) {
      await admin.storage.from(BUCKET).remove(files);
      removed += files.length;
    }
    if (files.length === 0) return removed; // only folders remained, already handled
  }
}
