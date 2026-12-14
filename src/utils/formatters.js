/**
 * Shared formatting utilities for STS FINTECH
 * - Currency: strict Indian Rupee formatting ₹X,XXX.XX (2 decimal places)
 * - Dates: strict DD MMM YYYY (e.g., 08 Dec 2026)
 * - Usernames: clean full name formatting with CSS truncation support
 */

export function formatINR(value) {
  const num = Number(value);
  const safeNum = Number.isFinite(num) ? num : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeNum);
}

export function formatDateDDMMMYYYY(input, fallback = '—') {
  if (!input) return fallback;
  try {
    let dateObj;
    if (input instanceof Date) {
      dateObj = input;
    } else if (typeof input === 'string') {
      const trimmed = input.trim();
      const ymdMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
      if (ymdMatch) {
        dateObj = new Date(Number(ymdMatch[1]), Number(ymdMatch[2]) - 1, Number(ymdMatch[3]));
      } else {
        dateObj = new Date(trimmed);
      }
    } else {
      dateObj = new Date(input);
    }
    if (!dateObj || isNaN(dateObj.getTime())) {
      return typeof input === 'string' ? input : fallback;
    }
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(dateObj);
  } catch {
    return typeof input === 'string' ? input : fallback;
  }
}

export function formatDateTimeDDMMMYYYY(input, fallback = '—') {
  if (!input) return fallback;
  try {
    const dateObj = input instanceof Date ? input : new Date(input);
    if (isNaN(dateObj.getTime())) {
      return typeof input === 'string' ? input : fallback;
    }
    const datePart = formatDateDDMMMYYYY(dateObj, fallback);
    const timePart = new Intl.DateTimeFormat('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(dateObj);
    return `${datePart}, ${timePart}`;
  } catch {
    return typeof input === 'string' ? input : fallback;
  }
}

function toTitleCaseWords(text) {
  return String(text || '')
    .trim()
    .split(/[\s._-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function formatDisplayUserName(user) {
  const rawName = String(user?.name || '').trim();
  if (rawName) {
    // Preserve multi-word capitalization nicely if all-lowercase or mixed
    const hasUpper = /[A-Z]/.test(rawName);
    const hasLower = /[a-z]/.test(rawName);
    if (!hasUpper && hasLower) {
      return toTitleCaseWords(rawName);
    }
    return rawName.charAt(0).toUpperCase() + rawName.slice(1);
  }

  const email = String(user?.email || '').trim();
  if (email && email.includes('@')) {
    const localPart = email.split('@')[0];
    const formatted = toTitleCaseWords(localPart.replace(/\d+$/, '') || localPart);
    if (formatted) return formatted;
  }

  return 'Account Member';
}
