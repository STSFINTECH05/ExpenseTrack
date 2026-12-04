export const NEUTRAL_FLOW_TYPES = Object.freeze([
  'self_transfer',
  'refund',
  'investment',
  'cc_bill_payment',
]);

export const NEUTRAL_FLOW_LABELS = Object.freeze({
  self_transfer: 'Self Transfer',
  refund: 'Refund',
  investment: 'Investment',
  cc_bill_payment: 'CC Bill Payment',
});

export function isNeutralFlowRecord(record) {
  if (!record || typeof record !== 'object') return false;
  const flowType = String(record.flow_type || '').toLowerCase();
  const type = String(record.type || '').toLowerCase();
  const flowNature = String(record.flow_nature || '').toLowerCase();
  return (
    NEUTRAL_FLOW_TYPES.includes(flowType) ||
    NEUTRAL_FLOW_TYPES.includes(type) ||
    flowNature === 'neutral'
  );
}

export function isExcludedFromTotals(record) {
  if (!record || typeof record !== 'object') return true;
  return Boolean(record.excluded_from_totals) || isNeutralFlowRecord(record);
}

export function isIncomeRecord(record) {
  if (isExcludedFromTotals(record)) return false;
  const flowType = String(record.flow_type || '').toLowerCase();
  const type = String(record.type || '').toLowerCase();
  return flowType === 'income' || type === 'fixed_income' || type === 'additional_income';
}

export function isFixedIncomeRecord(record) {
  if (!isIncomeRecord(record)) return false;
  const flowNature = String(record.flow_nature || '').toLowerCase();
  const type = String(record.type || '').toLowerCase();
  return flowNature === 'fixed' || type === 'fixed_income';
}

export function isAdditionalIncomeRecord(record) {
  return isIncomeRecord(record) && !isFixedIncomeRecord(record);
}

export function isBillRecord(record) {
  if (isExcludedFromTotals(record)) return false;
  const flowType = String(record.flow_type || '').toLowerCase();
  const type = String(record.type || '').toLowerCase();
  return flowType === 'bill' || type === 'bill';
}

export function isExpenseRecord(record) {
  if (isExcludedFromTotals(record)) return false;
  const flowType = String(record.flow_type || '').toLowerCase();
  const type = String(record.type || '').toLowerCase();
  return (
    flowType === 'expense' ||
    flowType === 'bill' ||
    type === 'fixed_expense' ||
    type === 'additional_expense' ||
    type === 'bill'
  );
}

export function isFixedExpenseRecord(record) {
  if (!isExpenseRecord(record) || isBillRecord(record)) return false;
  const flowNature = String(record.flow_nature || '').toLowerCase();
  const type = String(record.type || '').toLowerCase();
  return flowNature === 'fixed' || type === 'fixed_expense';
}

export function isAdditionalExpenseRecord(record) {
  return isExpenseRecord(record) && !isBillRecord(record) && !isFixedExpenseRecord(record);
}

export function getFlowDisplayLabel(record) {
  if (!record || typeof record !== 'object') return 'Entry';
  const flowKey = String(record.flow_type || record.type || '').toLowerCase();
  if (NEUTRAL_FLOW_LABELS[flowKey]) {
    return NEUTRAL_FLOW_LABELS[flowKey];
  }
  if (flowKey === 'fixed_income') return 'Fixed Income';
  if (flowKey === 'additional_income') return 'Additional Income';
  if (flowKey === 'fixed_expense') return 'Fixed Expense';
  if (flowKey === 'additional_expense') return 'Additional Expense';
  if (flowKey === 'bill') return 'Bill';
  if (flowKey === 'income') return 'Income';
  if (flowKey === 'expense') return 'Expense';
  return String(record.type || 'Entry').replace(/_/g, ' ');
}

export function normalizeCashWithdrawalCategory(typeOrText, category) {
  const rawType = String(typeOrText || '').toLowerCase();
  const rawCat = String(category || '').trim();
  if (
    rawType === 'cash_withdrawal' ||
    /\b(?:atm|cash\s*withdrawal|cash\s*wdl|cash\s*dispense|withdrawn)\b/i.test(rawType)
  ) {
    return !rawCat || rawCat.toLowerCase() === 'general' || rawCat.toLowerCase() === 'miscellaneous'
      ? 'Cash Withdrawal'
      : rawCat;
  }
  return rawCat || 'General';
}

export function groupSegregationRecords(records) {
  const deduped = Array.from(
    new Map((Array.isArray(records) ? records : []).map((item) => [item.id || item.name, item])).values()
  );

  return {
    fixedIncome: deduped.filter((r) => isFixedIncomeRecord(r)),
    additionalIncome: deduped.filter((r) => isAdditionalIncomeRecord(r)),
    fixedExpense: deduped.filter((r) => isFixedExpenseRecord(r)),
    additionalExpense: deduped.filter((r) => isAdditionalExpenseRecord(r)),
    bills: deduped.filter((r) => isBillRecord(r)),
    neutralFlows: deduped.filter((r) => isExcludedFromTotals(r)),
  };
}

export function computeSegregationTotals(records) {
  const grouped = groupSegregationRecords(records);
  const sumAmount = (arr) => arr.reduce((s, r) => s + (Number(r.amount) || 0), 0);

  const totalFixedIncome = sumAmount(grouped.fixedIncome);
  const totalAdditionalIncome = sumAmount(grouped.additionalIncome);
  const totalIncome = totalFixedIncome + totalAdditionalIncome;

  const totalFixedExpense = sumAmount(grouped.fixedExpense);
  const totalAdditionalExpense = sumAmount(grouped.additionalExpense);
  const totalBills = sumAmount(grouped.bills);
  const totalExpenses = totalFixedExpense + totalAdditionalExpense + totalBills;

  const totalNeutralFlows = sumAmount(grouped.neutralFlows);
  const monthlySavings = totalIncome - totalExpenses;

  return {
    totalFixedIncome,
    totalAdditionalIncome,
    totalIncome,
    totalFixedExpense,
    totalAdditionalExpense,
    totalBills,
    totalExpenses,
    monthlySavings,
    totalNeutralFlows,
    netWorth: 0,
  };
}
