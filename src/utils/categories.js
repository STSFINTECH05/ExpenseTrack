/**
 * STS FINTECH PRIVATE LIMITED
 * Unified Canonical Category List across UI & Classification
 */

export const SHARED_CATEGORIES = Object.freeze([
  'Consulting',
  'Retainer',
  'Software Subscription',
  'Investment & Yield',
  'Infrastructure & Cloud',
  'Office Rent',
  'House Rent',
  'Payroll & Salaries',
  'Utilities & Bills',
  'Loans & EMI',
  'Insurance',
  'Credit Card Bill',
  'Food & Dining',
  'Shopping',
  'Operations & Travel',
  'Legal & Compliance',
  'Cash Withdrawal',
  'General',
]);

export const REVIEW_CATEGORIES = Object.freeze([
  ...SHARED_CATEGORIES,
  'Uncategorised',
]);

const LEGACY_CATEGORY_MAP = {
  '🍔 food & dining': 'Food & Dining',
  'food & dining': 'Food & Dining',
  groceries: 'Food & Dining',
  '🚗 travel': 'Operations & Travel',
  travel: 'Operations & Travel',
  transportation: 'Operations & Travel',
  '🛍️ shopping': 'Shopping',
  shopping: 'Shopping',
  '💵 cash withdrawal': 'Cash Withdrawal',
  'cash withdrawal': 'Cash Withdrawal',
  miscellaneous: 'General',
  'other expenses': 'General',
  'other income': 'General',
  'credit card': 'Credit Card Bill',
  'card settlement': 'Credit Card Bill',
  'credit card bill': 'Credit Card Bill',
  housing: 'House Rent',
  subscriptions: 'Software Subscription',
  utilities: 'Utilities & Bills',
  'financial services': 'Legal & Compliance',
  'freelance & consulting': 'Consulting',
  'investment returns': 'Investment & Yield',
  'business income': 'Retainer',
  'rental income': 'Retainer',
  salary: 'Payroll & Salaries',
};

export function normalizeCategoryValue(val, fallback = 'General') {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  if (!trimmed) return fallback;
  const lower = trimmed.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(LEGACY_CATEGORY_MAP, lower)) {
    return LEGACY_CATEGORY_MAP[lower];
  }
  const exact = SHARED_CATEGORIES.find((c) => c.toLowerCase() === lower);
  if (exact) return exact;
  const strippedEmoji = trimmed.replace(/^[^\w\s]+\s*/, '').trim();
  if (!strippedEmoji) return fallback;
  const strippedLower = strippedEmoji.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(LEGACY_CATEGORY_MAP, strippedLower)) {
    return LEGACY_CATEGORY_MAP[strippedLower];
  }
  const exactStripped = SHARED_CATEGORIES.find((c) => c.toLowerCase() === strippedLower);
  return exactStripped || strippedEmoji;
}
