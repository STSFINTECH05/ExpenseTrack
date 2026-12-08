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

function round2(val) {
  return Math.round((Number(val) || 0) * 100) / 100;
}

export function computeLinkedRefundAdjustments(records) {
  const deduped = Array.from(
    new Map((Array.isArray(records) ? records : []).map((item) => [item.id || item.name, item])).values()
  );
  const byId = new Map();
  for (const r of deduped) {
    if (r && r.id !== undefined && r.id !== null) {
      byId.set(r.id, r);
    }
  }

  const linkedRefunds = deduped
    .filter((r) => {
      if (!r || typeof r !== 'object') return false;
      const ft = String(r.flow_type || r.type || '').toLowerCase();
      return ft === 'refund' && r.refund_of_segregation_id !== null && r.refund_of_segregation_id !== undefined;
    })
    .sort((a, b) => {
      const da = String(a.date || '');
      const db = String(b.date || '');
      if (da !== db) return da < db ? -1 : 1;
      return Number(a.id || 0) - Number(b.id || 0);
    });

  const claimedByOrigId = new Map();
  const adjustments = [];

  for (const r of linkedRefunds) {
    const origId = r.refund_of_segregation_id;
    const orig = byId.get(origId) || null;
    if (orig && isExcludedFromTotals(orig)) continue;

    const origAmount = orig
      ? Number(orig.amount) || 0
      : r.refund_target_amount !== null && r.refund_target_amount !== undefined
      ? Number(r.refund_target_amount) || 0
      : null;

    if (origAmount === null || origAmount <= 0) continue;

    const alreadyClaimed = claimedByOrigId.get(origId) || 0;
    const remainingCap = Math.max(0, round2(origAmount - alreadyClaimed));
    const refundAmt = Math.max(0, Number(r.amount) || 0);
    const effectiveAmount = Math.min(refundAmt, remainingCap);
    if (effectiveAmount <= 0) continue;

    claimedByOrigId.set(origId, round2(alreadyClaimed + effectiveAmount));

    const targetCategory =
      (orig && orig.category) || r.refund_target_category || r.category || 'General';
    const targetIsBill = orig ? isBillRecord(orig) : false;
    const targetNature = orig
      ? isFixedExpenseRecord(orig)
        ? 'fixed'
        : 'additional'
      : String(r.refund_target_flow_nature || '').toLowerCase() === 'fixed'
      ? 'fixed'
      : 'additional';

    adjustments.push({
      refundId: r.id,
      refundOfSegregationId: origId,
      refundDate: r.date || null,
      targetCategory: String(targetCategory || 'General').trim() || 'General',
      targetIsBill,
      targetNature,
      effectiveAmount: round2(effectiveAmount),
    });
  }

  return adjustments;
}

export function computeSegregationTotals(records) {
  const grouped = groupSegregationRecords(records);
  const sumAmount = (arr) => arr.reduce((s, r) => s + (Number(r.amount) || 0), 0);

  const totalFixedIncome = round2(sumAmount(grouped.fixedIncome));
  const totalAdditionalIncome = round2(sumAmount(grouped.additionalIncome));
  const totalIncome = round2(totalFixedIncome + totalAdditionalIncome);

  const grossFixedExpense = round2(sumAmount(grouped.fixedExpense));
  const grossAdditionalExpense = round2(sumAmount(grouped.additionalExpense));
  const grossBills = round2(sumAmount(grouped.bills));
  const grossExpenses = round2(grossFixedExpense + grossAdditionalExpense + grossBills);

  const refundAdjustments = computeLinkedRefundAdjustments(records);
  let fixedRefunds = 0;
  let billRefunds = 0;
  let additionalRefunds = 0;
  for (const adj of refundAdjustments) {
    if (adj.targetIsBill) billRefunds += adj.effectiveAmount;
    else if (adj.targetNature === 'fixed') fixedRefunds += adj.effectiveAmount;
    else additionalRefunds += adj.effectiveAmount;
  }

  const totalFixedExpense = round2(grossFixedExpense - fixedRefunds);
  const totalAdditionalExpense = round2(grossAdditionalExpense - additionalRefunds);
  const totalBills = round2(grossBills - billRefunds);
  const totalRefundsNetted = round2(fixedRefunds + additionalRefunds + billRefunds);
  const totalExpenses = round2(totalFixedExpense + totalAdditionalExpense + totalBills);

  const totalNeutralFlows = round2(sumAmount(grouped.neutralFlows));
  const monthlySavings = round2(totalIncome - totalExpenses);

  return {
    totalFixedIncome,
    totalAdditionalIncome,
    totalIncome,
    totalFixedExpense,
    totalAdditionalExpense,
    totalBills,
    totalExpenses,
    grossExpenses,
    totalRefundsNetted,
    monthlySavings,
    totalNeutralFlows,
    netWorth: 0,
  };
}

export function computeNetExpenseCategoryTotals(records) {
  const deduped = Array.from(
    new Map((Array.isArray(records) ? records : []).map((item) => [item.id || item.name, item])).values()
  );
  const categoryMap = new Map();

  for (const r of deduped) {
    if (!isExpenseRecord(r)) continue;
    const cat = String(r.category || 'General').trim() || 'General';
    categoryMap.set(cat, round2((categoryMap.get(cat) || 0) + (Number(r.amount) || 0)));
  }

  for (const adj of computeLinkedRefundAdjustments(deduped)) {
    const cat = adj.targetCategory;
    categoryMap.set(cat, round2((categoryMap.get(cat) || 0) - adj.effectiveAmount));
  }

  return Array.from(categoryMap.entries())
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);
}
