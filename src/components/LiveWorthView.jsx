import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Activity,
  TrendingUp,
  Zap,
  Clock,
  Calendar,
  Sparkles,
  CheckCircle2,
  ArrowUpRight,
  SlidersHorizontal,
  RefreshCw,
  User,
  ShieldCheck,
  Crown,
  Award,
  DollarSign,
  X,
  ChevronRight,
  Info,
} from 'lucide-react';
import apiClient from '../apiClient';
import { useLanguage } from '../context/LanguageContext';
import { formatINR } from '../utils/formatters';
import {
  readUnifiedFinancialTotals,
  saveCachedGoalWallets,
  saveCachedRecords,
  LIVE_WORTH_BASE_KEY,
  LIVE_WORTH_MANUAL_KEY,
} from '../utils/financialTotals';

// Seconds in a normal calendar year (365 days * 24 hrs * 3600 sec)
const SECONDS_PER_YEAR = 365 * 24 * 3600; // 31,536,000 seconds

// Preset Wealth Profiles
const WEALTH_TIERS = [
  { min: 0, max: 500000, name: 'Pioneer Tier', color: 'emerald', badge: 'Tier I' },
  { min: 500000, max: 2500000, name: 'Silver Velocity', color: 'teal', badge: 'Tier II' },
  { min: 2500000, max: 10000000, name: 'Gold Capitalist', color: 'amber', badge: 'Tier III' },
  { min: 10000000, max: 50000000, name: 'Platinum Sovereign', color: 'indigo', badge: 'Tier IV' },
  { min: 50000000, max: Infinity, name: 'Diamond Vanguard', color: 'rose', badge: 'Tier V' },
];

export default function LiveWorthView({ currentUser }) {
  let t = (key, fallback) => fallback || key;
  try {
    const lang = useLanguage();
    if (lang && typeof lang.t === 'function') {
      t = lang.t;
    }
  } catch (err) {
    console.warn('LiveWorthView LanguageContext fallback:', err);
  }

  const [isManualOverride, setIsManualOverride] = useState(() => {
    try {
      return localStorage.getItem(LIVE_WORTH_MANUAL_KEY) === 'true';
    } catch {
      return false;
    }
  });

  // 1. Base Worth / Principal (synced with Ledger & Goals unless manually overridden)
  const [baseWorth, setBaseWorth] = useState(() => {
    try {
      const manual = localStorage.getItem(LIVE_WORTH_MANUAL_KEY) === 'true';
      if (manual) {
        const saved = localStorage.getItem(LIVE_WORTH_BASE_KEY);
        const val = parseFloat(saved);
        if (!isNaN(val) && val >= 0) return val;
      }
      return readUnifiedFinancialTotals().liveWorthBase;
    } catch {
      return 0;
    }
  });

  // 2. Annual Inflow / Rate parameters
  const [annualRate, setAnnualRate] = useState(() => {
    try {
      const saved = localStorage.getItem('sts_live_worth_rate');
      const val = parseFloat(saved);
      return !isNaN(val) && val > 0 ? val : 1200000; // default ₹12,00,000 / year
    } catch {
      return 1200000;
    }
  });

  // Mode: 'income' (flat ₹/year) or 'percent' (% annual yield on base worth)
  const [rateMode, setRateMode] = useState(() => {
    try {
      return localStorage.getItem('sts_live_worth_mode') || 'income';
    } catch {
      return 'income';
    }
  });

  const [yieldPercent, setYieldPercent] = useState(() => {
    try {
      const saved = localStorage.getItem('sts_live_worth_yield_pct');
      const val = parseFloat(saved);
      return !isNaN(val) && val > 0 ? val : 12.5; // default 12.5%
    } catch {
      return 12.5;
    }
  });

  // Top-Right Input field state for "Enter the worth"
  const [inputWorth, setInputWorth] = useState('');
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Profile data
  const [profileName, setProfileName] = useState(() => {
    try {
      return localStorage.getItem('sts_live_worth_name') || currentUser?.name || 'STS Private Client';
    } catch {
      return currentUser?.name || 'STS Private Client';
    }
  });

  // Subscription plan sync for profile pill
  const [subVersion, setSubVersion] = useState(0);
  const activePlanName = useMemo(() => {
    try {
      const userPlan = currentUser?.subscription?.name || currentUser?.subscription?.id || currentUser?.subscription || currentUser?.plan;
      if (typeof userPlan === 'string') {
        const lower = userPlan.toLowerCase();
        if (lower.includes('silver')) return 'Silver Plan';
        if (lower.includes('elite')) return 'Elite Plan';
        if (lower.includes('gold')) return 'Gold Plan';
      }
      const stored = localStorage.getItem('sts_active_subscription');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.name) return parsed.name;
      }
    } catch {}
    return 'Gold Plan';
  }, [currentUser, subVersion]);

  // Animation & calculation refs
  const startTimestampRef = useRef(Date.now());
  const baseWorthRef = useRef(baseWorth);

  // Dynamic growth calculations honoring configured rateMode ('income' vs 'percent')
  const annualGrowthAmount = useMemo(() => {
    if (rateMode === 'percent') {
      return (baseWorth * (Number(yieldPercent) || 0)) / 100;
    }
    return Number(annualRate) || 0;
  }, [rateMode, baseWorth, yieldPercent, annualRate]);

  const perSecondIncrement = annualGrowthAmount / SECONDS_PER_YEAR;
  const perHourIncrement = perSecondIncrement * 3600;
  const perDayIncrement = perSecondIncrement * 86400;

  // Live display worth value (high precision)
  const [currentWorth, setCurrentWorth] = useState(baseWorth);

  // Refresh ledger & goal wallets from backend on mount so baseWorth is accurate
  useEffect(() => {
    let active = true;
    const hydrateFromApi = async () => {
      try {
        const [walletsRes, segRes] = await Promise.all([
          apiClient.get('/api/wallets').catch(() => null),
          apiClient.get('/api/segregation').catch(() => null),
        ]);
        if (!active) return;

        if (walletsRes && walletsRes.ok) {
          const wJson = await walletsRes.json().catch(() => null);
          const wData = Array.isArray(wJson?.data) ? wJson.data : Array.isArray(wJson) ? wJson : null;
          if (wData) saveCachedGoalWallets(wData);
        }
        if (segRes && segRes.ok) {
          const sJson = await segRes.json().catch(() => null);
          const sData = Array.isArray(sJson?.data) ? sJson.data : Array.isArray(sJson) ? sJson : null;
          if (sData) saveCachedRecords(sData);
        }

        if (!isManualOverride) {
          setBaseWorth(readUnifiedFinancialTotals().liveWorthBase);
        }
      } catch (err) {
        console.warn('LiveWorthView background sync error:', err);
      }
    };
    hydrateFromApi();
    return () => {
      active = false;
    };
  }, [isManualOverride]);

  // Sync ref when baseWorth changes
  useEffect(() => {
    baseWorthRef.current = baseWorth;
    startTimestampRef.current = Date.now();
    setCurrentWorth(baseWorth);
  }, [baseWorth]);

  // Real-time dynamic counter ticking loop (bound directly to [perSecondIncrement])
  useEffect(() => {
    baseWorthRef.current = baseWorth;
    startTimestampRef.current = Date.now();
    const interval = setInterval(() => {
      const elapsedMs = Date.now() - startTimestampRef.current;
      const elapsedSec = elapsedMs / 1000;
      const computed = baseWorthRef.current + (elapsedSec * perSecondIncrement);
      setCurrentWorth(computed);
    }, 50);

    return () => clearInterval(interval);
  }, [perSecondIncrement, baseWorth]);

  // Keep synced with Ledger, Goal Target & Subscription updates
  useEffect(() => {
    const syncLedgerWorth = () => {
      if (isManualOverride) return;
      const unified = readUnifiedFinancialTotals();
      setBaseWorth(unified.liveWorthBase);
    };
    const handleSubChange = () => setSubVersion((v) => v + 1);
    window.addEventListener('sts_data_updated', syncLedgerWorth);
    window.addEventListener('storage', syncLedgerWorth);
    window.addEventListener('sts_subscription_changed', handleSubChange);
    return () => {
      window.removeEventListener('sts_data_updated', syncLedgerWorth);
      window.removeEventListener('storage', syncLedgerWorth);
      window.removeEventListener('sts_subscription_changed', handleSubChange);
    };
  }, [isManualOverride]);

  // Handle setting new base worth from top-right input form
  const handleSetWorth = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const val = parseFloat(inputWorth);
    if (isNaN(val) || val < 0) {
      setToastMessage('Please enter a valid net worth amount (₹)');
      setTimeout(() => setToastMessage(null), 3000);
      return;
    }

    setBaseWorth(val);
    setIsManualOverride(true);
    try {
      localStorage.setItem(LIVE_WORTH_BASE_KEY, String(val));
      localStorage.setItem(LIVE_WORTH_MANUAL_KEY, 'true');
    } catch (err) {
      console.warn(err);
    }

    setInputWorth('');
    setToastMessage(`Base worth updated to ${formatINR(val)}`);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSyncFromLedger = () => {
    try {
      localStorage.removeItem(LIVE_WORTH_MANUAL_KEY);
    } catch {
      // ignore
    }
    setIsManualOverride(false);
    const ledgerBase = readUnifiedFinancialTotals().liveWorthBase;
    setBaseWorth(ledgerBase);
    try {
      localStorage.setItem(LIVE_WORTH_BASE_KEY, String(ledgerBase));
    } catch {
      // ignore
    }
    setToastMessage(`Synced base worth from ledger (${formatINR(ledgerBase)})`);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Derive current tier based on base worth
  const currentTier = useMemo(() => {
    return (
      WEALTH_TIERS.find((t) => currentWorth >= t.min && currentWorth < t.max) ||
      WEALTH_TIERS[0]
    );
  }, [currentWorth]);

  // Split current worth into Integer & Fractional precision string (4 decimals for dynamic ticking)
  const { integerPart, fractionPart, integerFontSize, symbolFontSize, fractionFontSize } = useMemo(() => {
    const fixedStr = currentWorth.toFixed(4);
    const parts = fixedStr.split('.');
    const intNum = parseInt(parts[0], 10) || 0;
    const formattedInt = new Intl.NumberFormat('en-IN').format(intNum);
    const charLen = formattedInt.length;

    let intSize = 'text-3xl sm:text-4xl md:text-5xl';
    let symSize = 'text-2xl sm:text-3xl md:text-4xl';
    let fracSize = 'text-base sm:text-xl md:text-2xl';

    if (charLen >= 14) {
      intSize = 'text-xl sm:text-2xl md:text-[26px]';
      symSize = 'text-lg sm:text-xl md:text-2xl';
      fracSize = 'text-xs sm:text-sm md:text-base';
    } else if (charLen >= 11) {
      intSize = 'text-2xl sm:text-3xl md:text-4xl';
      symSize = 'text-xl sm:text-2xl md:text-3xl';
      fracSize = 'text-sm sm:text-base md:text-lg';
    }

    return {
      integerPart: formattedInt,
      fractionPart: parts[1] || '0000',
      integerFontSize: intSize,
      symbolFontSize: symSize,
      fractionFontSize: fracSize,
    };
  }, [currentWorth]);

  // User initials
  const userInitials = useMemo(() => {
    if (profileName) {
      const parts = profileName.trim().split(/\s+/);
      if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      return profileName.slice(0, 2).toUpperCase();
    }
    return 'STS';
  }, [profileName]);

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* ========================================================= */}
      {/* 1. TOP HEADER & TOP RIGHT INPUT AREA                      */}
      {/* ========================================================= */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex items-center space-x-2.5">
            <h2 className="text-xl sm:text-2xl font-black tracking-wider uppercase text-slate-900 dark:text-white">
              {t('live_worth', 'LIVE WORTH')}
            </h2>
            <span className="flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-[#a66bff]/15 border border-[#a66bff]/40 text-[10px] font-bold text-[#a66bff]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FEF08A] animate-ping mr-0.5" />
              LIVE
            </span>
          </div>
          <p className="text-xs text-[#A3A3A3] mt-1 font-medium">
            Dynamic real-time wealth velocity and continuous per-second accumulation engine.
          </p>
        </div>

        {/* Top-Right: Input field + button for "Enter the worth" */}
        <div className="flex flex-wrap items-center gap-2.5">
          <form onSubmit={handleSetWorth} className="flex items-center space-x-2">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A3A3A3] font-bold text-xs select-none">
                ₹
              </span>
              <input
                type="number"
                min="0"
                step="any"
                value={inputWorth}
                onChange={(e) => setInputWorth(e.target.value)}
                placeholder="Enter base worth..."
                className="w-40 sm:w-48 pl-7 pr-3 py-2 rounded-xl bg-[#242424] border border-white/10 text-xs font-semibold text-white placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#a66bff] focus:border-[#a66bff] shadow-2xs transition"
              />
            </div>
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] font-bold text-xs shadow-sm transition active:scale-95 cursor-pointer flex items-center space-x-1.5 flex-shrink-0"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Enter the worth</span>
            </button>
          </form>

          {/* Sync from Ledger Trigger */}
          <button
            type="button"
            onClick={handleSyncFromLedger}
            className="px-3 py-2 rounded-xl bg-[#1f1f1f] border border-white/10 text-[#A3A3A3] hover:text-[#FEF08A] hover:border-[#a66bff]/60 transition cursor-pointer shadow-2xs text-xs font-semibold flex items-center space-x-1.5"
            title="Sync Base Worth from Income, Expenses & Goal Savings"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isManualOverride ? 'Reset to Ledger' : 'Sync Ledger'}</span>
          </button>

          {/* Quick Velocity Configuration Trigger */}
          <button
            type="button"
            onClick={() => setShowConfigModal(true)}
            className="px-3 py-2 rounded-xl bg-[#1f1f1f] border border-white/10 text-[#A3A3A3] hover:text-[#FEF08A] hover:border-[#a66bff]/60 transition cursor-pointer shadow-2xs text-xs font-semibold flex items-center space-x-1.5"
            title="Configure Inflow & Yield Rates"
            aria-label="Configure Inflow & Yield Settings"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Settings</span>
          </button>
        </div>
      </div>

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="p-3 rounded-xl bg-[#1f1f1f] border border-[#a66bff]/40 text-white text-xs font-semibold flex items-center justify-between shadow-sm animate-fadeIn">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-[#FEF08A] flex-shrink-0" />
            <span>{toastMessage}</span>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="text-[#A3A3A3] hover:text-white p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. CENTER / HERO AREA: LARGE CIRCULAR DISPLAY CONTAINER   */}
      {/* ========================================================= */}
      <div className="flex flex-col items-center justify-center pt-2 sm:pt-4">
        {/* Circular Card Outer Glow & Border */}
        <div className="relative group">
          {/* Animated Ambient Glow Ring */}
          <div className="absolute -inset-1 rounded-full bg-gradient-to-tr from-[#FEF08A]/25 via-[#a66bff]/20 to-[#FEF08A]/25 blur-xl opacity-75 group-hover:opacity-100 transition duration-700 animate-pulse" />

          {/* Main Circular Container */}
          <div className="relative w-72 h-72 sm:w-88 sm:h-88 md:w-[420px] md:h-[420px] rounded-full bg-[#1f1f1f] border-4 border-[#a66bff]/40 shadow-2xl flex flex-col items-center justify-center p-6 text-center select-none overflow-hidden transition-transform duration-300">
            {/* High-tech radial background decoration */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(166,107,255,0.10)_0%,transparent_70%)] pointer-events-none" />

            {/* A. Header/Title: "Update Your Profile" with Avatar & Active Subscription Plan */}
            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              className="relative z-10 flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-[#242424] border border-white/10 hover:border-[#a66bff] transition-all cursor-pointer group/btn shadow-xs mb-3"
              title="Click to update profile & view plan"
            >
              <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-[#a66bff] to-[#FEF08A] text-[#1E293B] flex items-center justify-center text-[10px] font-black shadow-xs">
                {userInitials}
              </div>
              <span className="text-[11px] font-bold text-white group-hover/btn:text-[#FEF08A] tracking-wide">
                Update Your Profile • {activePlanName}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-[#A3A3A3] group-hover/btn:text-[#FEF08A] transition-transform group-hover/btn:translate-x-0.5" />
            </button>

            {/* B. Main Dynamic Real-Time Counter */}
            <div className="relative z-10 my-1 sm:my-2 w-full px-4 sm:px-6 max-w-full">
              <span className="block text-[11px] font-bold uppercase tracking-widest text-[#A3A3A3] mb-1">
                Total Live Net Worth
              </span>
              <div className="font-mono font-black tracking-tight flex items-baseline justify-center max-w-full whitespace-nowrap overflow-visible">
                <span className={`${symbolFontSize} text-[#FEF08A] mr-1 font-bold flex-shrink-0`}>
                  ₹
                </span>
                <span className={`${integerFontSize} font-black text-white tabular-nums`}>
                  {integerPart}
                </span>
                <span className={`${fractionFontSize} text-[#a66bff] font-bold ml-1 tabular-nums flex-shrink-0`}>
                  .{fractionPart}
                </span>
              </div>
            </div>

            {/* C. Subtext: "Real-Time Portfolio Snapshot" with Live Pulsing Indicator */}
            <div className="relative z-10 mt-3 flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-[#242424] border border-[#a66bff]/40 text-[#FEF08A] shadow-2xs">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FEF08A] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#FEF08A]"></span>
              </span>
              <span className="text-[11px] sm:text-xs font-bold tracking-tight">
                Real-Time Portfolio Snapshot
              </span>
            </div>

            {/* Continuous velocity tag */}
            <div className="relative z-10 mt-2 text-[10px] text-[#A3A3A3] font-semibold font-mono">
              +₹{perSecondIncrement.toFixed(4)} / sec ({rateMode === 'percent' ? `${yieldPercent}% yield` : `${formatINR(annualRate)}/yr`})
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. STATS GRID BELOW THE CIRCLE                             */}
      {/* ========================================================= */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
        {/* Card 1: Worth / Second */}
        <div className="bg-[#1f1f1f] border border-white/10 rounded-2xl p-4 sm:p-5 shadow-xs hover:border-[#a66bff]/50 transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-[#A3A3A3] uppercase tracking-wider">
              Worth / Second
            </span>
            <div className="p-2 rounded-xl bg-[#a66bff]/15 border border-[#a66bff]/30 text-[#a66bff]">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black font-mono text-[#FEF08A]">
            +₹{perSecondIncrement.toFixed(4)}
          </p>
          <div className="mt-2 flex items-center space-x-1.5 text-xs text-[#A3A3A3] font-medium">
            <span className="w-2 h-2 rounded-full bg-[#FEF08A] animate-pulse" />
            <span>Clock-tick micro accretion</span>
          </div>
        </div>

        {/* Card 2: Worth / Hour */}
        <div className="bg-[#1f1f1f] border border-white/10 rounded-2xl p-4 sm:p-5 shadow-xs hover:border-[#a66bff]/50 transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-[#A3A3A3] uppercase tracking-wider">
              Worth / Hour
            </span>
            <div className="p-2 rounded-xl bg-[#a66bff]/15 border border-[#a66bff]/30 text-[#a66bff]">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black font-mono text-white">
            +₹{(Math.round(perHourIncrement * 100) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}
          </p>
          <div className="mt-2 text-xs text-[#A3A3A3] font-medium">
            Accumulated every 60 minutes
          </div>
        </div>

        {/* Card 3: Worth / Day */}
        <div className="bg-[#1f1f1f] border border-white/10 rounded-2xl p-4 sm:p-5 shadow-xs hover:border-[#a66bff]/50 transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-[#A3A3A3] uppercase tracking-wider">
              Worth / Day
            </span>
            <div className="p-2 rounded-xl bg-[#a66bff]/15 border border-[#a66bff]/30 text-[#a66bff]">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black font-mono text-white">
            +₹{(Math.round(perDayIncrement * 100) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}
          </p>
          <div className="mt-2 text-xs text-[#A3A3A3] font-medium">
            24-hour continuous yield rate
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 4. WEALTH VELOCITY CONFIGURATION DRAWER / MODAL           */}
      {/* ========================================================= */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#1f1f1f] rounded-2xl border border-white/10 shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto relative animate-scaleIn">
            <div className="flex items-center justify-between p-5 border-b border-white/10">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-[#a66bff]/15 text-[#a66bff]">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-white">
                  Configure Wealth Growth Parameters
                </h3>
              </div>
              <button
                onClick={() => setShowConfigModal(false)}
                className="p-1 rounded-lg text-[#A3A3A3] hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Mode Selector */}
              <div>
                <label className="block text-[11px] font-bold text-[#A3A3A3] uppercase tracking-wider mb-2">
                  Velocity Inflow Calculation Model
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRateMode('income');
                      localStorage.setItem('sts_live_worth_mode', 'income');
                    }}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                      rateMode === 'income'
                        ? 'bg-[#FEF08A] text-[#1E293B] border-[#FDE047]'
                        : 'bg-[#242424] text-[#A3A3A3] border-white/10'
                    }`}
                  >
                    Annual Inflow (₹/yr)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRateMode('percent');
                      localStorage.setItem('sts_live_worth_mode', 'percent');
                    }}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                      rateMode === 'percent'
                        ? 'bg-[#FEF08A] text-[#1E293B] border-[#FDE047]'
                        : 'bg-[#242424] text-[#A3A3A3] border-white/10'
                    }`}
                  >
                    Annual Yield (%)
                  </button>
                </div>
              </div>

              {rateMode === 'income' ? (
                <div>
                  <label className="block text-[11px] font-bold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
                    Annual Inflow / Income (₹ / Year)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A3A3A3] font-bold text-xs">
                      ₹
                    </span>
                    <input
                      type="number"
                      min="1"
                      step="1000"
                      value={annualRate}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 0;
                        setAnnualRate(val);
                        localStorage.setItem('sts_live_worth_rate', String(val));
                      }}
                      className="w-full bg-[#242424] border border-white/10 rounded-xl pl-8 pr-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:ring-2 focus:ring-[#a66bff]"
                    />
                  </div>
                  <p className="text-[11px] text-[#A3A3A3] mt-1">
                    Divided across 31,536,000 seconds per year (+₹{(annualRate / SECONDS_PER_YEAR).toFixed(4)}/sec).
                  </p>
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-bold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
                    Annual Compound Yield (% / Year)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0.1"
                      step="0.1"
                      value={yieldPercent}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 0;
                        setYieldPercent(val);
                        localStorage.setItem('sts_live_worth_yield_pct', String(val));
                      }}
                      className="w-full bg-[#242424] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:ring-2 focus:ring-[#a66bff]"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#A3A3A3] font-bold text-xs">
                      %
                    </span>
                  </div>
                  <p className="text-[11px] text-[#A3A3A3] mt-1">
                    Compounding on your base worth ({formatINR(baseWorth * (yieldPercent / 100))} / year).
                  </p>
                </div>
              )}

              {/* Quick Presets */}
              <div>
                <label className="block text-[11px] font-bold text-[#A3A3A3] uppercase tracking-wider mb-2">
                  Quick Velocity Inflow Presets
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: '₹6L / yr', rate: 600000, desc: '+₹0.019/s' },
                    { label: '₹12L / yr', rate: 1200000, desc: '+₹0.038/s' },
                    { label: '₹24L / yr', rate: 2400000, desc: '+₹0.076/s' },
                    { label: '₹60L / yr', rate: 6000000, desc: '+₹0.190/s' },
                  ].map((p) => (
                    <button
                      key={p.rate}
                      type="button"
                      onClick={() => {
                        setRateMode('income');
                        setAnnualRate(p.rate);
                        localStorage.setItem('sts_live_worth_mode', 'income');
                        localStorage.setItem('sts_live_worth_rate', String(p.rate));
                      }}
                      className="p-2.5 rounded-xl border border-white/10 bg-[#242424] hover:border-[#a66bff] text-left transition"
                    >
                      <p className="text-xs font-bold text-white">{p.label}</p>
                      <p className="text-[10px] text-[#FEF08A] font-mono">{p.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowConfigModal(false)}
                className="w-full py-2.5 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] font-bold text-xs uppercase tracking-wider transition cursor-pointer"
              >
                Save & Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. "UPDATE YOUR PROFILE" MODAL                            */}
      {/* ========================================================= */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#1f1f1f] rounded-2xl border border-white/10 shadow-2xl w-full max-w-md mx-4 p-5 animate-scaleIn">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-full bg-[#a66bff]/15 text-[#a66bff] flex items-center justify-center font-bold text-xs">
                  <User className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-white">
                  Update Your Profile
                </h3>
              </div>
              <button
                onClick={() => setShowProfileModal(false)}
                className="p-1 rounded-lg text-[#A3A3A3] hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
                  Display / Investor Name
                </label>
                <input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder="e.g. STS Lead Investor"
                  className="w-full bg-[#242424] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#a66bff]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
                  Active Subscription &amp; Wealth Tier
                </label>
                <div className="p-3 rounded-xl bg-[#242424] border border-white/10 flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <Award className="w-5 h-5 text-[#FEF08A]" />
                    <div>
                      <p className="text-xs font-bold text-white">
                        {activePlanName}
                      </p>
                      <p className="text-[10px] text-[#A3A3A3]">
                        {currentTier.name} • ₹{currentTier.min.toLocaleString('en-IN')} – {currentTier.max === Infinity ? 'Uncapped' : `₹${currentTier.max.toLocaleString('en-IN')}`}
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30 text-[10px] font-extrabold uppercase">
                    {currentTier.badge}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.setItem('sts_live_worth_name', profileName);
                  } catch (e) {
                    console.warn(e);
                  }
                  setShowProfileModal(false);
                  setToastMessage('Profile details updated successfully');
                  setTimeout(() => setToastMessage(null), 3000);
                }}
                className="w-full py-2.5 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] font-bold text-xs uppercase tracking-wider transition cursor-pointer"
              >
                Apply Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
