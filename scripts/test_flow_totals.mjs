import assert from 'node:assert/strict';
import {
  NEUTRAL_FLOW_TYPES,
  isNeutralFlowRecord,
  isExcludedFromTotals,
  isIncomeRecord,
  isFixedIncomeRecord,
  isAdditionalIncomeRecord,
  isExpenseRecord,
  isFixedExpenseRecord,
  isAdditionalExpenseRecord,
  isBillRecord,
  getFlowDisplayLabel,
  normalizeCashWithdrawalCategory,
  groupSegregationRecords,
  computeSegregationTotals,
} from '../src/utils/flowTotals.js';

const sampleRecords = [
  { id: 1, type: 'fixed_income', flow_type: 'income', flow_nature: 'fixed', excluded_from_totals: false, name: 'Salary', amount: 100000, category: 'Payroll & Salaries' },
  { id: 2, type: 'additional_income', flow_type: 'income', flow_nature: 'additional', excluded_from_totals: false, name: 'Bonus', amount: 15000, category: 'Consulting' },
  { id: 3, type: 'fixed_expense', flow_type: 'expense', flow_nature: 'fixed', excluded_from_totals: false, name: 'Rent', amount: 25000, category: 'Office Rent' },
  { id: 4, type: 'additional_expense', flow_type: 'expense', flow_nature: 'additional', excluded_from_totals: false, name: 'ATM Cash', amount: 4000, category: 'Cash Withdrawal' },
  { id: 5, type: 'bill', flow_type: 'bill', flow_nature: 'fixed', excluded_from_totals: false, name: 'Fiber Net', amount: 1200, category: 'Utilities & Bills' },
  // Neutral flows that MUST NEVER inflate totals
  { id: 6, type: 'self_transfer', flow_type: 'self_transfer', flow_nature: 'neutral', excluded_from_totals: true, name: 'Own Transfer', amount: 500000, category: 'General' },
  { id: 7, type: 'refund', flow_type: 'refund', flow_nature: 'neutral', excluded_from_totals: true, name: 'Order Refund', amount: 8000, category: 'General' },
  { id: 8, type: 'investment', flow_type: 'investment', flow_nature: 'neutral', excluded_from_totals: true, name: 'Mutual Fund SIP', amount: 60000, category: 'Investment & Yield' },
  { id: 9, type: 'cc_bill_payment', flow_type: 'cc_bill_payment', flow_nature: 'neutral', excluded_from_totals: true, name: 'CC Bill Pay', amount: 42000, category: 'Utilities & Bills' },
  // Even if excluded_from_totals is missing on a legacy neutral object, type/flow_type still excludes it
  { id: 10, type: 'self_transfer', name: 'Legacy Self Transfer', amount: 20000, category: 'General' },
  // Even if type looks like income, excluded_from_totals: true excludes it
  { id: 11, type: 'fixed_income', excluded_from_totals: true, name: 'Flagged Excluded', amount: 99999, category: 'Payroll & Salaries' },
];

// 1. Neutral type coverage
assert.deepStrictEqual(NEUTRAL_FLOW_TYPES, ['self_transfer', 'refund', 'investment', 'cc_bill_payment']);
assert.strictEqual(isNeutralFlowRecord(sampleRecords[5]), true);
assert.strictEqual(isExcludedFromTotals(sampleRecords[9]), true);
assert.strictEqual(isExcludedFromTotals(sampleRecords[10]), true);

// 2. Predicates
assert.strictEqual(isFixedIncomeRecord(sampleRecords[0]), true);
assert.strictEqual(isAdditionalIncomeRecord(sampleRecords[1]), true);
assert.strictEqual(isFixedExpenseRecord(sampleRecords[2]), true);
assert.strictEqual(isAdditionalExpenseRecord(sampleRecords[3]), true);
assert.strictEqual(isBillRecord(sampleRecords[4]), true);
assert.strictEqual(isExpenseRecord(sampleRecords[4]), true);

for (const idx of [5, 6, 7, 8, 9, 10]) {
  assert.strictEqual(isIncomeRecord(sampleRecords[idx]), false);
  assert.strictEqual(isExpenseRecord(sampleRecords[idx]), false);
  assert.strictEqual(isBillRecord(sampleRecords[idx]), false);
}

// 3. Labels
assert.strictEqual(getFlowDisplayLabel(sampleRecords[5]), 'Self Transfer');
assert.strictEqual(getFlowDisplayLabel(sampleRecords[6]), 'Refund');
assert.strictEqual(getFlowDisplayLabel(sampleRecords[7]), 'Investment');
assert.strictEqual(getFlowDisplayLabel(sampleRecords[8]), 'CC Bill Payment');

// 4. Cash withdrawal normalization
assert.strictEqual(normalizeCashWithdrawalCategory('cash_withdrawal', 'General'), 'Cash Withdrawal');
assert.strictEqual(normalizeCashWithdrawalCategory('ATM cash withdrawal at HDFC', ''), 'Cash Withdrawal');
assert.strictEqual(normalizeCashWithdrawalCategory('additional_expense', 'Food & Dining'), 'Food & Dining');

// 5. Grouping & Totals
const grouped = groupSegregationRecords(sampleRecords);
assert.strictEqual(grouped.fixedIncome.length, 1);
assert.strictEqual(grouped.additionalIncome.length, 1);
assert.strictEqual(grouped.fixedExpense.length, 1);
assert.strictEqual(grouped.additionalExpense.length, 1);
assert.strictEqual(grouped.bills.length, 1);
assert.strictEqual(grouped.neutralFlows.length, 6);

const totals = computeSegregationTotals(sampleRecords);
assert.strictEqual(totals.totalFixedIncome, 100000);
assert.strictEqual(totals.totalAdditionalIncome, 15000);
assert.strictEqual(totals.totalIncome, 115000);
assert.strictEqual(totals.totalFixedExpense, 25000);
assert.strictEqual(totals.totalAdditionalExpense, 4000);
assert.strictEqual(totals.totalBills, 1200);
assert.strictEqual(totals.totalExpenses, 30200);
assert.strictEqual(totals.monthlySavings, 84800);
assert.strictEqual(totals.totalNeutralFlows, 729999);

console.log('ALL FRONTEND FLOW TOTALS TESTS PASSED');
