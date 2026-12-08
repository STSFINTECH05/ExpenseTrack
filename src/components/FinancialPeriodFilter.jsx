import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  RefreshCw,
  SlidersHorizontal,
  ChevronDown,
  ArrowRight,
  CalendarRange,
  GitCompare,
} from 'lucide-react';

export const PERIOD_OPTIONS = [
  { id: '10d', label: 'Last 10 Days', shortLabel: '10 Days' },
  { id: '30d', label: 'Last 30 Days', shortLabel: '30 Days' },
  { id: 'currentMonth', label: 'Current Month', shortLabel: 'This Month' },
  { id: 'monthly', label: 'Monthly History', shortLabel: 'Monthly (12M)' },
  { id: 'yearly', label: 'Current Year', shortLabel: 'This Year' },
  { id: 'comparison_monthly', label: 'Month vs Month', shortLabel: 'MoM Compare' },
  { id: 'comparison_yearly', label: 'Year vs Year', shortLabel: 'YoY Compare' },
  { id: 'custom', label: 'Custom Range', shortLabel: 'Custom' },
];

export default function FinancialPeriodFilter({
  selectedPeriod,
  onSelectPeriod,
  customDates,
  onCustomDatesChange,
  onApplyCustom,
  isLoading,
  onRefresh,
  dateRange,
}) {
  const [showCustomInputs, setShowCustomInputs] = useState(selectedPeriod === 'custom');
  const [validationError, setValidationError] = useState('');

  const handlePeriodChange = (periodId) => {
    setValidationError('');
    if (periodId === 'custom') {
      setShowCustomInputs(true);
      onSelectPeriod('custom');
    } else {
      setShowCustomInputs(false);
      onSelectPeriod(periodId);
    }
  };

  const handleApplyCustomDates = (e) => {
    e.preventDefault();
    if (!customDates.startDate || !customDates.endDate) {
      setValidationError('Please select both start and end dates.');
      return;
    }
    if (new Date(customDates.startDate) > new Date(customDates.endDate)) {
      setValidationError('Start date cannot be after end date.');
      return;
    }
    setValidationError('');
    onApplyCustom();
  };

  const formatDateDisplay = (dateStr) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="bg-[#1f1f1f] border border-white/10 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">
        {/* Left: Active Period Info & Range */}
        <div className="flex items-center space-x-3 min-w-0">
          <div className="p-2 rounded-xl bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30 flex-shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#A3A3A3]">
                Reporting Window
              </span>
              {dateRange?.totalDays ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30">
                  {dateRange.totalDays} Days
                </span>
              ) : null}
            </div>
            <div className="text-sm font-semibold text-white flex items-center space-x-1.5 mt-0.5">
              {dateRange?.startDate && dateRange?.endDate ? (
                <>
                  <span>{formatDateDisplay(dateRange.startDate)}</span>
                  <span className="text-[#A3A3A3]">→</span>
                  <span>{formatDateDisplay(dateRange.endDate)}</span>
                </>
              ) : (
                <span>
                  {PERIOD_OPTIONS.find((p) => p.id === selectedPeriod)?.label || 'Financial Analytics'}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Refresh Button */}
        <div className="flex items-center space-x-2 self-end lg:self-auto">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-[#242424] hover:border-[#a66bff]/60 text-white text-xs font-semibold transition border border-white/10 cursor-pointer disabled:opacity-60"
            title="Reload analytics data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-[#FEF08A]' : 'text-[#a66bff]'}`} />
            <span className="hidden sm:inline">Sync Engine</span>
          </button>
        </div>
      </div>

      {/* Period Selector Pills Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
        {PERIOD_OPTIONS.map((period) => {
          const isActive = selectedPeriod === period.id;
          return (
            <button
              key={period.id}
              type="button"
              onClick={() => handlePeriodChange(period.id)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-150 flex items-center space-x-1.5 cursor-pointer ${
                isActive
                  ? 'bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] shadow-xs ring-1 ring-[#FDE047]'
                  : 'bg-[#242424] hover:border-[#a66bff]/60 text-[#A3A3A3] hover:text-white border border-white/10'
              }`}
            >
              {period.id.startsWith('comparison') ? (
                <GitCompare className="w-3.5 h-3.5 flex-shrink-0" />
              ) : period.id === 'custom' ? (
                <CalendarRange className="w-3.5 h-3.5 flex-shrink-0" />
              ) : null}
              <span>{period.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Custom Date Range Picker Container */}
      {(showCustomInputs || selectedPeriod === 'custom') && (
        <form
          onSubmit={handleApplyCustomDates}
          className="pt-3 border-t border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 text-xs"
        >
          <div className="flex items-center space-x-2">
            <span className="font-semibold text-[#A3A3A3] whitespace-nowrap">From:</span>
            <input
              type="date"
              value={customDates.startDate}
              onChange={(e) =>
                onCustomDatesChange({ ...customDates, startDate: e.target.value })
              }
              max={customDates.endDate || undefined}
              className="px-3 py-1.5 rounded-lg border border-white/10 bg-[#242424] text-white focus:outline-none focus:ring-1 focus:ring-[#a66bff]"
              required
            />
          </div>

          <div className="flex items-center space-x-2">
            <span className="font-semibold text-[#A3A3A3] whitespace-nowrap">To:</span>
            <input
              type="date"
              value={customDates.endDate}
              onChange={(e) =>
                onCustomDatesChange({ ...customDates, endDate: e.target.value })
              }
              min={customDates.startDate || undefined}
              className="px-3 py-1.5 rounded-lg border border-white/10 bg-[#242424] text-white focus:outline-none focus:ring-1 focus:ring-[#a66bff]"
              required
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="px-4 py-1.5 rounded-lg bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] font-semibold transition cursor-pointer flex items-center justify-center space-x-1.5 shadow-xs disabled:opacity-60"
          >
            <span>Apply Custom Window</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          {validationError && (
            <span className="text-rose-400 font-semibold">{validationError}</span>
          )}
        </form>
      )}
    </div>
  );
}
