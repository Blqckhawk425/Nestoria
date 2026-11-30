/**
 * Bible translation registry.
 *
 * Licensing is a hard gate: a translation is only `enabled` when Our Eden
 * holds the rights to display it through a configured provider. Modern
 * translations (NKJV, NIV, NLT, AMP, MSG, TPT, Mirror) are copyrighted and
 * require a licence/API agreement with their publishers or an authorised
 * provider (e.g. API.Bible). They are listed so the architecture is ready,
 * and remain disabled until `BIBLE_LICENSED_TRANSLATIONS` names them.
 * Never scrape or bundle copyrighted text.
 */
export type LicenseStatus = 'public_domain' | 'requires_license';

export interface Translation {
  id: string;
  abbreviation: string;
  name: string;
  publisher: string;
  license: LicenseStatus;
  attribution?: string;
  /** Limits imposed by typical licences: quoting caps, no offline caching, etc. */
  restrictions?: string[];
}

export const TRANSLATIONS: Translation[] = [
  { id: 'kjv', abbreviation: 'KJV', name: 'King James Version', publisher: 'Public domain (outside the UK)', license: 'public_domain',
    restrictions: ['Crown copyright applies in the United Kingdom; use a licensed edition for UK distribution.'] },
  { id: 'web', abbreviation: 'WEB', name: 'World English Bible', publisher: 'eBible.org', license: 'public_domain' },
  { id: 'nkjv', abbreviation: 'NKJV', name: 'New King James Version', publisher: 'Thomas Nelson', license: 'requires_license',
    attribution: 'Scripture taken from the New King James Version®. Copyright © 1982 by Thomas Nelson. Used by permission.' },
  { id: 'niv', abbreviation: 'NIV', name: 'New International Version', publisher: 'Biblica', license: 'requires_license' },
  { id: 'nlt', abbreviation: 'NLT', name: 'New Living Translation', publisher: 'Tyndale House', license: 'requires_license' },
  { id: 'amp', abbreviation: 'AMP', name: 'Amplified Bible', publisher: 'The Lockman Foundation', license: 'requires_license' },
  { id: 'msg', abbreviation: 'MSG', name: 'The Message', publisher: 'NavPress', license: 'requires_license' },
  { id: 'tpt', abbreviation: 'TPT', name: 'The Passion Translation', publisher: 'BroadStreet Publishing', license: 'requires_license' },
  { id: 'mirror', abbreviation: 'Mirror', name: 'The Mirror Bible', publisher: 'Mirror Word Publishing', license: 'requires_license' },
];

/** Translations that may be shown, given the deployment's licence configuration. */
export function enabledTranslations(licensed: string | undefined = process.env.BIBLE_LICENSED_TRANSLATIONS): Translation[] {
  const granted = new Set((licensed ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));
  return TRANSLATIONS.filter((t) => t.license === 'public_domain' || granted.has(t.id));
}

export function isTranslationEnabled(id: string, licensed?: string) {
  return enabledTranslations(licensed).some((t) => t.id === id);
}

/** Provider contract for Phase 2 (local public-domain text, API.Bible, publisher APIs). */
export interface BibleProvider {
  readonly id: string;
  supports(translationId: string): boolean;
  getChapter(translationId: string, bookId: string, chapter: number): Promise<{ verses: { n: number; text: string }[]; attribution?: string }>;
  search?(translationId: string, query: string, limit: number): Promise<{ ref: string; text: string }[]>;
}
