import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, BarChart3, CalendarDays } from 'lucide-react';
import apiClient from '../apiClient';

const formatINR = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format(Number(value) || 0);

export default function MonthlyStatementInsights({ onNavigate }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiClient.get('/api/ai/analytics?period=monthly')
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) throw new Error(json.message || 'Could not load monthly spending.');
        if (active) setHistory(Array.isArray(json.data) ? json.data : []);
      })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const months = useMemo(() => {
    const byMonth = new Map(history.map((row) => [row.month, row]));
    const now = new Date();
    return Array.from({ length: 11 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 10 + index, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      return { key, label: date.toLocaleDateString('en-IN', { month: 'short' }), ...(byMonth.get(key) || {}) };
    });
  }, [history]);

  const monthsWithTransactions = months.filter((month) => Number(month.transactionCount) > 0);
  const maxExpense = Math.max(1, ...months.map((month) => Number(month.expense) || 0));
  const latest = monthsWithTransactions.at(-1);
  const previous = monthsWithTransactions.at(-2);
  const expenseChange = latest && previous && Number(previous.expense) > 0
    ? Math.round(((Number(latest.expense) - Number(previous.expense)) / Number(previous.expense)) * 100)
    : null;

  return (
    <section className="rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600"><BarChart3 className="w-5 h-5" /></div>
          <div>
            <h2 className="font-bold text-slate-900 dark:text-white">Your last 11 months</h2>
            <p className="text-xs text-slate-500">Included income and expense transactions from your ledger</p>
          </div>
        </div>
        <button type="button" onClick={() => onNavigate?.('financial-intelligence')} className="text-xs font-semibold text-emerald-600 hover:underline">
          View full financial insights
        </button>
      </div>

      {loading ? <p className="text-sm text-slate-500">Loading monthly insights…</p> : error ? (
        <p className="text-sm text-rose-500">{error}</p>
      ) : (
        <>
          <div className="grid grid-cols-11 gap-2 items-end h-36" aria-label="Monthly expense totals">
            {months.map((month) => {
              const expense = Number(month.expense) || 0;
              const hasData = Number(month.transactionCount) > 0;
              return (
                <div key={month.key} className="h-full flex flex-col items-center justify-end gap-1" title={`${month.key}: ${hasData ? formatINR(expense) : 'No records'}`}>
                  <div className={`w-full max-w-8 rounded-t-md ${hasData ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700'}`} style={{ height: hasData ? `${Math.max(5, expense / maxExpense * 100)}%` : '4px' }} />
                  <span className="text-[10px] text-slate-500">{month.label}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-5 grid sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-3">
              <div className="text-[11px] text-slate-500 flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5" /> Months with transactions</div>
              <div className="mt-1 font-bold text-slate-900 dark:text-white">{monthsWithTransactions.length} of 11</div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-3">
              <div className="text-[11px] text-slate-500">Latest month spending change</div>
              <div className="mt-1 font-bold text-slate-900 dark:text-white">
                {expenseChange === null ? 'Need two months of data' : (
                  <span className={`inline-flex items-center ${expenseChange > 0 ? 'text-rose-500' : 'text-emerald-600'}`}>
                    {expenseChange > 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                    {Math.abs(expenseChange)}% vs previous month
                  </span>
                )}
              </div>
            </div>
          </div>
          {monthsWithTransactions.length === 0 && <p className="mt-3 text-xs text-slate-500">No included transactions found yet. Import and approve a statement, or add ledger entries.</p>}
          {expenseChange !== null && expenseChange > 0 && (
            <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">Spending rose from {formatINR(previous.expense)} to {formatINR(latest.expense)}. Check your category breakdown to see what changed.</p>
          )}
        </>
      )}
    </section>
  );
}
