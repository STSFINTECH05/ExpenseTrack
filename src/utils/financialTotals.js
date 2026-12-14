/**
 * Shared financial totals selector & cache helper
 * Keeps Total Income, Total Expenses, Monthly Savings, Goal Saved Funds, and Net Worth
 * synchronized across SegregationView, GoalTargetView, LiveWorthView, and FinancialSummaryCards.
 */

export const SEGREGATION_CACHE_KEY = 'sts_segregation_records';
export const GOAL_WALLETS_CACHE_KEY = 'sts_goal_wallets';
export const LIVE_WORTH_BASE_KEY = 'sts_live_worth_base';
export const LIVE_WORTH_MANUAL_KEY = 'sts_live_worth_manual';

export function readCachedRecords() {
  try {
    const raw = localStorage.getItem(SEGREGATION_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCachedRecords(records) {
  if (!Array.isArray(records)) return;
  try {
    localStorage.setItem(SEGREGATION_CACHE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota issues
  }
}

export function readCachedGoalWallets() {
  try {
    const raw = localStorage.getItem(GOAL_WALLETS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCachedGoalWallets(wallets) {
  if (!Array.isArray(wallets)) return;
  try {
    localStorage.setItem(GOAL_WALLETS_CACHE_KEY, JSON.stringify(wallets));
  } catch {
    // Ignore storage quota issues
  }
}

export function computeUnifiedFinancialTotals({ records = [], wallets = [] } = {}) {
  const safeRecords = Array.isArray(records) ? records : [];
  const safeWallets = Array.isArray(wallets) ? wallets : [];

  let totalFixedIncome = 0;
  let totalAdditionalIncome = 0;
  let totalFixedExpense = 0;
  let totalAdditionalExpense = 0;
  let totalBills = 0;

  for (const r of safeRecords) {
    const amt = Number(r?.amount) || 0;
    if (r?.type === 'fixed_income') totalFixedIncome += amt;
    else if (r?.type === 'additional_income') totalAdditionalIncome += amt;
    else if (r?.type === 'fixed_expense') totalFixedExpense += amt;
    else if (r?.type === 'additional_expense') totalAdditionalExpense += amt;
    else if (r?.type === 'bill') totalBills += amt;
  }

  const totalIncome = totalFixedIncome + totalAdditionalIncome;
  const totalExpenses = totalFixedExpense + totalAdditionalExpense + totalBills;
  const monthlySavings = totalIncome - totalExpenses;

  const goalSavedFunds = safeWallets.reduce((sum, w) => sum + (Number(w?.saved_amount) || 0), 0);
  const goalTargetTotal = safeWallets.reduce((sum, w) => sum + (Number(w?.target_amount) || 0), 0);

  // Unified Net Worth: retained monthly surplus + secured goal target savings
  const netWorth = monthlySavings + goalSavedFunds;

  return {
    totalFixedIncome,
    totalAdditionalIncome,
    totalIncome,
    totalFixedExpense,
    totalAdditionalExpense,
    totalBills,
    totalExpenses,
    monthlySavings,
    goalSavedFunds,
    goalTargetTotal,
    netWorth,
    liveWorthBase: Math.max(0, netWorth),
  };
}

export function readUnifiedFinancialTotals() {
  return computeUnifiedFinancialTotals({
    records: readCachedRecords(),
    wallets: readCachedGoalWallets(),
  });
}
