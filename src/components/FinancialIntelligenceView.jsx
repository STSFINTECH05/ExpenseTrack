import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Sparkles,
  TrendingUp,
  RefreshCw,
  AlertCircle,
  ShieldCheck,
  BrainCircuit,
  Calendar,
  Layers,
  Activity,
  ArrowRight,
} from 'lucide-react';
import apiClient from '../apiClient';
import FinancialPeriodFilter from './FinancialPeriodFilter';
import FinancialSummaryCards, { formatINR } from './FinancialSummaryCards';
import SpendingCategoryBreakdown from './SpendingCategoryBreakdown';
import FinancialTrendSection from './FinancialTrendSection';
import FinancialComparison from './FinancialComparison';
import FinancialInsights from './FinancialInsights';
import { useLanguage } from '../context/LanguageContext';

export default function FinancialIntelligenceView() {
  const { t } = useLanguage();
  const [selectedPeriod, setSelectedPeriod] = useState('30d');
  const [customDates, setCustomDates] = useState(() => {
    const today = new Date();
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(today.getDate() - 29);
    return {
      startDate: thirtyDaysAgo.toISOString().split('T')[0],
      endDate: today.toISOString().split('T')[0],
    };
  });

  const [analyticsData, setAnalyticsData] = useState(null);
  const [monthlyHistory, setMonthlyHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Request counter ref to prevent race conditions and outdated responses from overwriting newer ones
  const activeRequestIdRef = useRef(0);
  const pendingRetryParamsRef = useRef(null);
  const wakeUpRecoveryAbortRef = useRef(null);

  const stopWakeUpRecovery = useCallback(() => {
    if (wakeUpRecoveryAbortRef.current) {
      wakeUpRecoveryAbortRef.current.abort();
      wakeUpRecoveryAbortRef.current = null;
    }
  }, []);

  const fetchAnalytics = useCallback(async (period, customRange = null) => {
    const currentReqId = ++activeRequestIdRef.current;
    setIsLoading(true);
    setErrorMessage('');
    pendingRetryParamsRef.current = null;
    stopWakeUpRecovery();

    try {
      let endpoint = `/api/ai/analytics?period=${encodeURIComponent(period)}`;
      if (period === 'custom' && customRange) {
        endpoint += `&start_date=${encodeURIComponent(customRange.startDate)}&end_date=${encodeURIComponent(customRange.endDate)}`;
      }

      // If viewing comparisons, fetch both analytics baseline and comparison
      const isComparisonPeriod = period === 'comparison_monthly' || period === 'comparison_yearly';
      const analyticsEndpoint = isComparisonPeriod
        ? `/api/ai/analytics?period=currentMonth`
        : endpoint;

      // Parallel fetch: analytics overview + monthly history for multi-month trend
      const [analyticsRes, monthlyRes] = await Promise.all([
        apiClient.get(analyticsEndpoint),
        apiClient.get('/api/ai/analytics?period=monthly').catch(() => null),
      ]);

      // Guard against race conditions
      if (currentReqId !== activeRequestIdRef.current) {
        return;
      }

      if (!analyticsRes.ok) {
        const errJson = await analyticsRes.json().catch(() => ({}));
        const statusErr = new Error(
          errJson.message || `Analytics request failed with status ${analyticsRes.status}`
        );
        statusErr.status = analyticsRes.status;
        throw statusErr;
      }

      const analyticsJson = await analyticsRes.json();
      if (!analyticsJson.success) {
        throw new Error(analyticsJson.message || 'Failed to retrieve financial analytics');
      }

      setAnalyticsData(analyticsJson);

      if (monthlyRes && monthlyRes.ok) {
        const monthlyJson = await monthlyRes.json().catch(() => null);
        if (monthlyJson && monthlyJson.success && Array.isArray(monthlyJson.data)) {
          setMonthlyHistory(monthlyJson.data);
        }
      }
    } catch (err) {
      if (currentReqId === activeRequestIdRef.current) {
        console.warn('[FinancialIntelligenceView] Fetch error:', err.message);
        const msg = err.message || 'Error communicating with Financial Intelligence Engine.';
        const isWakeUpError =
          err.status === 502 ||
          err.status === 503 ||
          err.status === 504 ||
          /waking up|failed to fetch|networkerror|502|503|504/i.test(msg);

        setErrorMessage(msg);

        if (isWakeUpError) {
          pendingRetryParamsRef.current = { period, customRange };
          const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
          wakeUpRecoveryAbortRef.current = controller;

          apiClient
            .checkHealthWithRetry({
              maxAttempts: 6,
              signal: controller ? controller.signal : undefined,
            })
            .then((healthRes) => {
              if (healthRes?.ok && pendingRetryParamsRef.current) {
                const pending = pendingRetryParamsRef.current;
                pendingRetryParamsRef.current = null;
                setErrorMessage('');
                fetchAnalytics(pending.period, pending.customRange);
              }
            })
            .catch(() => {});
        }
      }
    } finally {
      if (currentReqId === activeRequestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [stopWakeUpRecovery]);

  // Automatically clear wake-up error and re-run pending fetch when backend becomes ready
  useEffect(() => {
    const handleBackendReady = () => {
      const pending = pendingRetryParamsRef.current;
      if (pending) {
        pendingRetryParamsRef.current = null;
        setErrorMessage('');
        fetchAnalytics(pending.period, pending.customRange);
      }
    };

    window.addEventListener('sts_backend_ready', handleBackendReady);
    return () => {
      window.removeEventListener('sts_backend_ready', handleBackendReady);
      stopWakeUpRecovery();
    };
  }, [fetchAnalytics, stopWakeUpRecovery]);

  // Fetch when period changes
  useEffect(() => {
    if (selectedPeriod !== 'custom') {
      fetchAnalytics(selectedPeriod);
    }
  }, [selectedPeriod, fetchAnalytics]);

  const handleApplyCustomDates = () => {
    fetchAnalytics('custom', customDates);
  };

  const handleRefresh = () => {
    if (selectedPeriod === 'custom') {
      fetchAnalytics('custom', customDates);
    } else {
      fetchAnalytics(selectedPeriod);
    }
  };

  const isComparisonMode =
    selectedPeriod === 'comparison_monthly' || selectedPeriod === 'comparison_yearly';

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fadeIn">
      {/* Top Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 rounded-2xl bg-[#a66bff]/15 text-[#a66bff] shadow-md border border-[#a66bff]/40 flex-shrink-0">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {t('financial_intelligence', 'Financial Intelligence')}
            </h1>
            <p className="text-xs sm:text-sm text-[#A3A3A3] mt-0.5">
              Deterministic mathematical analytics, expenditure segregation, and cashflow intelligence
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 self-start md:self-auto">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[#1f1f1f] border border-white/10 text-xs font-semibold text-[#A3A3A3]">
            <ShieldCheck className="w-4 h-4 text-[#a66bff]" />
            <span>Strict User Isolated Engine</span>
          </div>
        </div>
      </div>

      {/* Error Alert Banner with Retry Button */}
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 dark:bg-red-950/60 dark:border-red-500/40 dark:text-red-200 flex items-center justify-between gap-3 text-xs font-semibold">
          <div className="flex items-center space-x-2 min-w-0">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-600 dark:text-red-400" />
            <span className="truncate">{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            className="px-3 py-1.5 rounded-lg bg-[#FEF08A] border border-[#FDE047] text-[#1E293B] font-semibold hover:bg-[#FDE047] transition flex-shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Reporting Period Filter Bar */}
      <FinancialPeriodFilter
        selectedPeriod={selectedPeriod}
        onSelectPeriod={setSelectedPeriod}
        customDates={customDates}
        onCustomDatesChange={setCustomDates}
        onApplyCustom={handleApplyCustomDates}
        isLoading={isLoading}
        onRefresh={handleRefresh}
        dateRange={analyticsData?.dateRange}
      />

      {/* Financial Summary Cards */}
      <FinancialSummaryCards
        summary={analyticsData?.summary}
        dateRange={analyticsData?.dateRange}
        comparisons={analyticsData?.comparisons}
        isLoading={isLoading}
      />

      {/* Period-Over-Period Comparison Section (Shown on top if comparison period selected) */}
      {isComparisonMode && (
        <FinancialComparison
          activeComparison={selectedPeriod === 'comparison_yearly' ? 'yearly' : 'monthly'}
        />
      )}

      {/* Deterministic Rule-Based Statistical Insights */}
      <FinancialInsights
        insights={analyticsData?.insights}
        isLoading={isLoading}
      />

      {/* Spending Category Breakdown */}
      <SpendingCategoryBreakdown
        categories={analyticsData?.categories}
        highestSpendingCategory={analyticsData?.highestSpendingCategory}
        topCategories={analyticsData?.topCategories}
        totalExpenses={analyticsData?.summary?.totalExpenses || 0}
      />

      {/* Financial Visualizations: Trends, Daily Progression & Cashflow Meter */}
      <FinancialTrendSection
        dailyBreakdown={analyticsData?.dailyBreakdown}
        highestSpendingDay={analyticsData?.highestSpendingDay}
        monthlyHistory={monthlyHistory}
        summary={analyticsData?.summary}
        period={selectedPeriod}
      />

      {/* Period Comparison Section (When not already displayed on top) */}
      {!isComparisonMode && (
        <FinancialComparison activeComparison="monthly" />
      )}
    </div>
  );
}
