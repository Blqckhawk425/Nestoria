/**
 * Codenza Core - Internationalization & Formatting Utilities
 * Section 12: Always render currency explicitly alongside amounts.
 */

export type SupportedCurrency = 'NGN' | 'USD' | 'EUR' | 'GBP';

const CURRENCY_SYMBOLS: Record<SupportedCurrency, string> = {
  NGN: '₦',
  USD: '$',
  EUR: '€',
  GBP: '£',
};

const CURRENCY_LOCALES: Record<SupportedCurrency, string> = {
  NGN: 'en-NG',
  USD: 'en-US',
  EUR: 'de-DE',
  GBP: 'en-GB',
};

/**
 * Formats a monetary amount with currency symbol and ISO code
 * e.g. "₦1,250,000 NGN" or "$450 USD"
 */
export function formatCurrency(
  amount: number,
  currency: SupportedCurrency = 'NGN',
  options: { includeCode?: boolean; compact?: boolean } = {}
): string {
  const { includeCode = true, compact = false } = options;
  const locale = CURRENCY_LOCALES[currency] || 'en-US';
  const symbol = CURRENCY_SYMBOLS[currency] || currency;

  let formattedNumber = '';
  if (compact && Math.abs(amount) >= 1_000_000) {
    formattedNumber = `${(amount / 1_000_000).toFixed(1)}M`;
  } else if (compact && Math.abs(amount) >= 1_000) {
    formattedNumber = `${(amount / 1_000).toFixed(1)}k`;
  } else {
    formattedNumber = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  }

  const result = `${symbol}${formattedNumber}`;
  return includeCode ? `${result} ${currency}` : result;
}

/**
 * Formats standard date
 */
export function formatDate(
  dateStringOrDate: string | Date,
  options: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }
): string {
  if (!dateStringOrDate) return '—';
  const date = typeof dateStringOrDate === 'string' ? new Date(dateStringOrDate) : dateStringOrDate;
  if (isNaN(date.getTime())) return 'Invalid date';
  return new Intl.DateTimeFormat('en-US', options).format(date);
}

/**
 * Formats date and time
 */
export function formatDateTime(dateStringOrDate: string | Date): string {
  return formatDate(dateStringOrDate, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Relative time ago (e.g. "2 hours ago", "Yesterday")
 */
export function formatRelativeTime(dateStringOrDate: string | Date): string {
  if (!dateStringOrDate) return '';
  const date = typeof dateStringOrDate === 'string' ? new Date(dateStringOrDate) : dateStringOrDate;
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
  return formatDate(date);
}

/**
 * Formats human-readable byte sizes
 */
export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}
