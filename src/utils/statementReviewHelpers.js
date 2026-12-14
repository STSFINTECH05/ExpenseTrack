/**
 * Shared statement review constants, filter predicates, and accuracy flag reasons
 * Keeps Dashboard preview & Extracted Statement Ledger 100% consistent.
 */

export const FLOW_TYPE_OPTIONS = [
  { value: 'fixed_income', label: 'Fixed Income' },
  { value: 'additional_income', label: 'Additional Income' },
  { value: 'fixed_expense', label: 'Fixed Expense' },
  { value: 'bill', label: 'Fixed Variable Bill' },
  { value: 'additional_expense', label: 'Additional Expense' },
  { value: 'self_transfer', label: 'Self Transfer (Neutral)' },
  { value: 'refund', label: 'Refund (Neutral)' },
  { value: 'investment', label: 'Investment / SIP (Neutral)' },
  { value: 'cc_bill_payment', label: 'CC Bill Payment (Neutral)' },
];

export const ACCURACY_ERROR_REASONS = {
  INVALID_DIRECTION:
    'Direction missing or conflicts with statement credit/debit indicator.',
  AMBIGUOUS_DIRECTION:
    'Conflicting Credit/Debit markers found in this row.',
  UNRECOGNIZED_DR_CR_MARKER:
    'Unrecognized Dr/Cr indicator in statement row.',
  INVALID_OR_MISSING_DATE:
    'Transaction date is missing or invalid.',
  PRECISION_GT_2_DECIMALS:
    'Amount has more than 2 decimal places; verify exact value.',
  BALANCE_PRECISION_GT_2_DECIMALS:
    'Running balance has more than 2 decimal places.',
  MISSING_AMOUNT: 'Transaction amount is missing.',
  INVALID_OR_ZERO_AMOUNT: 'Transaction amount is invalid or zero.',
  AMOUNT_EXCEEDS_LIMIT: 'Transaction amount exceeds supported precision limit.',
  INVALID_DECIMAL_STRING: 'Transaction amount has an unrecognized format.',
};

export function getFlaggedReasonText(row) {
  if (!row) return '';
  if (row.flagReason && String(row.flagReason).trim()) {
    return String(row.flagReason).trim();
  }
  const errs = Array.isArray(row.accuracyErrors) ? row.accuracyErrors.filter(Boolean) : [];
  if (errs.length === 0) {
    return row.precisionFlagged ? ACCURACY_ERROR_REASONS.PRECISION_GT_2_DECIMALS : '';
  }
  const readable = errs.map(
    (code) => ACCURACY_ERROR_REASONS[String(code).trim()] || String(code).replace(/_/g, ' ')
  );
  return Array.from(new Set(readable)).join(' ');
}

export function isRowUncategorised(row) {
  if (!row || row.isSkipped) return false;
  return String(row.suggestedCategory || 'Uncategorised').trim().toLowerCase() === 'uncategorised';
}

export function isRowFlagged(row) {
  if (!row) return false;
  return (
    row.accuracyStatus === 'failed' ||
    Boolean(row.precisionFlagged) ||
    (Array.isArray(row.accuracyErrors) && row.accuracyErrors.length > 0)
  );
}

export function isRowDuplicate(row) {
  if (!row) return false;
  const dup = String(row.duplicateStatus || '').trim().toLowerCase();
  return Boolean(dup && dup !== 'unique' && dup !== 'none');
}

export function isRowNeedsReview(row) {
  if (!row || row.isSkipped) return false;
  return Boolean(row.needsReview);
}

export function computeStatementFilterCounts(rows = []) {
  const list = Array.isArray(rows) ? rows : [];
  return {
    all: list.length,
    needs_review: list.filter(isRowNeedsReview).length,
    uncategorised: list.filter(isRowUncategorised).length,
    flagged: list.filter(isRowFlagged).length,
    duplicates: list.filter(isRowDuplicate).length,
    skipped: list.filter((r) => Boolean(r.isSkipped)).length,
  };
}

export function matchesStatementStatusFilter(row, statusFilter = 'all') {
  if (statusFilter === 'needs_review') return isRowNeedsReview(row);
  if (statusFilter === 'uncategorised') return isRowUncategorised(row);
  if (statusFilter === 'flagged') return isRowFlagged(row);
  if (statusFilter === 'duplicates') return isRowDuplicate(row);
  if (statusFilter === 'skipped') return Boolean(row?.isSkipped);
  return true;
}
