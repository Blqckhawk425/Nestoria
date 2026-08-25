/**
 * Nestora — Cloudinary Helper (Phase 5+)
 * Server: uses CLOUDINARY_URL (cloudinary://api_key:api_secret@cloud_name)
 * Client: use cloudinary url building via fetch/CLOUDINARY_CLOUD_NAME if needed.
 * Storage pattern: maintenance evidences -> `nestora/<orgId>/maintenance/<id>/<evidenceId>`
 */

export function isCloudinaryConfigured() {
  return !!process.env.CLOUDINARY_URL || !!process.env.CLOUDINARY_CLOUD_NAME;
}

export function cldTransformUrl(publicId: string, opts?: { w?: number; h?: number; q?: string | number }) {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_URL?.split('@').pop() || 'demo';
  const w = opts?.w ?? 800;
  const transforms = [`w_${w}`, `f_auto`, `q_${opts?.q ?? 'auto'}`];
  if (opts?.h) transforms.push(`h_${opts.h}`, `c_fill`);
  return `https://res.cloudinary.com/${cloud}/image/fetch/${transforms.join(',')}/${encodeURIComponent(publicId)}`;
}

// Landing hero options — A-D — switch via HERO_VARIANT env or prop
export const HERO_VARIANTS = {
  // A: Eko Atlantic Lagos — trust, local
  A: {
    label: 'A — Eko Atlantic (recommended for pilot)',
    image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1600&q=80&auto=format&fit=crop',
    gradient: 'from-brand-charcoal-950/90 via-brand-charcoal-950/60 to-brand-blue-600/25',
    direction: 'bg-gradient-to-br',
  },
  // B: Commercial tower lobby — operations
  B: {
    label: 'B — Commercial Tower',
    image: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=1600&q=80&auto=format&fit=crop',
    gradient: 'from-brand-charcoal-900/90 via-transparent to-brand-blue-600/20',
    direction: 'bg-gradient-to-tl',
  },
  // C: Residential estate aerial — portfolio
  C: {
    label: 'C — Estate Aerial',
    image: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1600&q=80&auto=format&fit=crop',
    gradient: 'from-brand-charcoal-950/80 via-brand-emerald-950/40 to-brand-blue-600/25',
    direction: 'bg-gradient-to-br',
  },
  // D: Pure gradient, no photo — fastest, no image load
  D: {
    label: 'D — Pure Gradient (no image)',
    image: null as string | null,
    gradient: 'from-brand-charcoal-950 via-brand-blue-950 to-brand-emerald-950',
    direction: 'bg-gradient-to-br',
  },
} as const;

export type HeroVariant = keyof typeof HERO_VARIANTS;
