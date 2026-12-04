import React, { useState, useEffect } from 'react';
import {
  Gift,
  Search,
  Sparkles,
  CheckCircle2,
  Clock,
  Award,
  ArrowRight,
  Lock,
  Copy,
  Check,
  X,
  Ticket,
  ShieldCheck,
  LayoutDashboard,
  BarChart3,
  Bot,
  Receipt,
  Users,
  Target,
  Bell,
  TrendingUp,
  LineChart,
  Building2,
  PhoneCall,
  Settings as SettingsIcon,
  Compass,
  Flame,
  Trophy,
} from 'lucide-react';
import {
  useRewards,
  CLAIM_THRESHOLD_POINTS,
  MAX_POINTS_PER_DAY,
  MAX_SEARCHES_PER_DAY,
  DAILY_MODULE_QUESTS,
  MAX_MODULE_POINTS_PER_DAY,
  WEEKLY_STREAK_DAYS,
  WEEKLY_STREAK_BONUS_POINTS,
  TWELVE_WEEK_MILESTONE,
  TWELVE_WEEK_STREAK_DAYS,
  TWELVE_WEEK_MEGA_BONUS_POINTS,
} from '../context/RewardContext';
import { useLanguage } from '../context/LanguageContext';

const MODULE_ICONS = {
  dashboard: LayoutDashboard,
  financial_intelligence: BarChart3,
  ai_financial_assistant: Bot,
  segregation: Receipt,
  split_collect: Users,
  goal_target: Target,
  bills_reminders: Bell,
  'income-streams': TrendingUp,
  live_worth: LineChart,
  organisation_maintainer: Building2,
  contact_us: PhoneCall,
  settings: SettingsIcon,
};

function getTimeUntilMidnight() {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const diffMs = Math.max(0, midnight.getTime() - now.getTime());
  const hours = String(Math.floor(diffMs / (1000 * 60 * 60))).padStart(2, '0');
  const minutes = String(Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))).padStart(2, '0');
  const seconds = String(Math.floor((diffMs % (1000 * 60)) / 1000)).padStart(2, '0');
  return `${hours}h ${minutes}m ${seconds}s`;
}

function formatShortDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

function formatTimeOnly(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export default function Rewards({ onNavigateModule }) {
  const { t } = useLanguage();
  const {
    totalPoints,
    searchesToday,
    searchPointsToday,
    recentSearchesToday,
    claimedModulesToday,
    modulePointsToday,
    claimHistory,
    currentStreakDays,
    bestStreakDays,
    awardedWeeks,
    streakBonusLog,
    giftCards,
    recordModuleVisit,
    claimGiftCard,
  } = useRewards();

  const [selectedCard, setSelectedCard] = useState(null);
  const [claimFeedback, setClaimFeedback] = useState(null);
  const [resetCountdown, setResetCountdown] = useState(getTimeUntilMidnight);
  const [copiedClaimId, setCopiedClaimId] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setResetCountdown(getTimeUntilMidnight());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const progressPct = Math.min(100, (totalPoints / CLAIM_THRESHOLD_POINTS) * 100).toFixed(1);
  const isUnlocked = totalPoints >= CLAIM_THRESHOLD_POINTS;
  const pointsRemaining = Math.max(0, CLAIM_THRESHOLD_POINTS - totalPoints);
  const totalEarnedToday = (searchPointsToday || 0) + (modulePointsToday || 0);
  const maxDailyTotal = MAX_POINTS_PER_DAY + MAX_MODULE_POINTS_PER_DAY;
  const isSearchDoneToday = searchesToday >= 1;
  const isVisitDoneToday = claimedModulesToday.length >= 1;
  const isDualConditionDoneToday = isSearchDoneToday && isVisitDoneToday;
  const daysIntoCurrentWeek =
    currentStreakDays % WEEKLY_STREAK_DAYS === 0 && currentStreakDays > 0
      ? WEEKLY_STREAK_DAYS
      : currentStreakDays % WEEKLY_STREAK_DAYS;
  const completedWeeksCount = Math.floor(currentStreakDays / WEEKLY_STREAK_DAYS);
  const weeklyProgressPct = Math.min(
    100,
    (daysIntoCurrentWeek / WEEKLY_STREAK_DAYS) * 100
  );
  const eightyFourDayProgress = Math.min(currentStreakDays, TWELVE_WEEK_STREAK_DAYS);
  const eightyFourDayPct = Math.min(
    100,
    (eightyFourDayProgress / TWELVE_WEEK_STREAK_DAYS) * 100
  );

  const handleConfirmClaim = () => {
    if (!selectedCard) return;
    const result = claimGiftCard(selectedCard);
    if (result.success) {
      setClaimFeedback({
        type: 'success',
        message: `${selectedCard.name} claimed! 7,000 points deducted and added to Claim History.`,
      });
    } else {
      setClaimFeedback({
        type: 'error',
        message: result.message || 'Unable to process claim.',
      });
    }
    setSelectedCard(null);
    setTimeout(() => setClaimFeedback(null), 5000);
  };

  const handleCopyCode = (claimId, code) => {
    if (!code) return;
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedClaimId(claimId);
    setTimeout(() => setCopiedClaimId(null), 2000);
  };

  const handleQuestAction = (quest) => {
    if (typeof onNavigateModule === 'function') {
      onNavigateModule(quest.id);
    } else {
      recordModuleVisit(quest.id);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-10">
      {/* Feedback Banner */}
      {claimFeedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between shadow-sm animate-fadeIn ${
            claimFeedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="font-medium">{claimFeedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setClaimFeedback(null)}
            className="text-current opacity-70 hover:opacity-100 font-bold ml-2 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header & Live Points Summary KPI Container */}
      <section className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="p-3 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-400 shrink-0">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {t('reward', 'Reward')}
                </h1>
                <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-[#F2FBF7] dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 tracking-wider">
                  {t('search_to_earn', 'SEARCH-TO-EARN')}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                {t(
                  'reward_subtitle',
                  'Earn 3 points per search (up to 60 points / 20 searches daily) and redeem at 7,000 points'
                )}
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F2FBF7] dark:bg-zinc-800/80 border border-emerald-200/80 dark:border-zinc-700 text-xs font-semibold text-emerald-900 dark:text-emerald-300 self-start sm:self-auto">
            <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{t('daily_reset', 'Daily reset')}:</span>
            <span className="font-mono tabular-nums font-bold">{resetCountdown}</span>
          </div>
        </div>

        {/* 3 KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-6">
          {/* KPI 1: Total Reward Points */}
          <div className="rounded-2xl bg-[#F2FBF7]/70 dark:bg-zinc-950/60 border border-emerald-200/70 dark:border-zinc-800 p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('total_reward_points', 'Total Reward Points')}
              </span>
              <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="mt-2.5">
              <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight">
                {totalPoints.toLocaleString()} <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">pts</span>
              </div>
              <div className="mt-3">
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1.5">
                  <span>{CLAIM_THRESHOLD_POINTS.toLocaleString()} pts threshold</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {progressPct}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* KPI 2: Today's Earned Points (Search + Module Visits) */}
          <div className="rounded-2xl bg-slate-50/70 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-zinc-800 p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('todays_earned_points', "Today's Earned Points")}
              </span>
              <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {totalEarnedToday} / {maxDailyTotal} pts
              </span>
            </div>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200/70 dark:border-zinc-800">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {t('search_points_label', 'Search points')}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                    3 pts × {MAX_SEARCHES_PER_DAY} searches ({searchesToday}/{MAX_SEARCHES_PER_DAY})
                  </p>
                </div>
                <span className="font-bold text-slate-900 dark:text-white tabular-nums shrink-0">
                  {searchPointsToday} / {MAX_POINTS_PER_DAY} pts
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200/70 dark:border-zinc-800">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {t('module_visit_points_label', 'Module Visit points')}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                    5 pts × {DAILY_MODULE_QUESTS.length} modules ({claimedModulesToday.length}/{DAILY_MODULE_QUESTS.length})
                  </p>
                </div>
                <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                  {modulePointsToday} / {MAX_MODULE_POINTS_PER_DAY} pts
                </span>
              </div>
            </div>
          </div>

          {/* KPI 3: Claim Status */}
          <div className="rounded-2xl bg-slate-50/70 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-zinc-800 p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('claim_status', 'Claim Status')}
              </span>
              {isUnlocked ? (
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Lock className="w-4 h-4 text-amber-500" />
              )}
            </div>
            <div className="mt-2.5">
              <div
                className={`text-lg sm:text-xl font-black leading-snug ${
                  isUnlocked
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {isUnlocked
                  ? 'Unlocked — Ready to Claim'
                  : `${pointsRemaining.toLocaleString()} pts needed to unlock`}
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-200/70 dark:border-zinc-800 flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">
                  {isUnlocked
                    ? 'Select any admin gift card below'
                    : 'Keep searching & visiting modules daily'}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    isUnlocked
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                  }`}
                >
                  {isUnlocked ? 'Unlocked' : 'Locked'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Continuous Streak & Weekly Milestones Card */}
      <section className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-start sm:items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-400 shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {t('continuous_streak_title', 'Continuous Streak & Weekly Milestones')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Complete both a search &amp; a site visit daily—missing a day resets streak to 0
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800 text-xs font-black text-emerald-800 dark:text-emerald-300 tabular-nums">
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              <span>
                {currentStreakDays} {currentStreakDays === 1 ? 'Day' : 'Days'} Streak
              </span>
            </span>
            <span className="text-[11px] font-semibold px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-slate-300 tabular-nums">
              Best: {bestStreakDays}d
            </span>
          </div>
        </div>

        {/* Dual Daily Check-In Status Indicators */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 p-3.5 rounded-xl bg-[#F2FBF7]/80 dark:bg-zinc-950/70 border border-emerald-200/70 dark:border-zinc-800">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                isSearchDoneToday
                  ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                  : 'bg-white dark:bg-zinc-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-zinc-700'
              }`}
            >
              <span>{isSearchDoneToday ? '✓ Search Done' : '○ Search Pending'}</span>
            </span>

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                isVisitDoneToday
                  ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                  : 'bg-white dark:bg-zinc-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-zinc-700'
              }`}
            >
              <span>{isVisitDoneToday ? '✓ Site Visit Done' : '○ Visit Pending'}</span>
            </span>
          </div>

          <span
            className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
              isDualConditionDoneToday
                ? 'bg-emerald-600 text-white'
                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
            }`}
          >
            {isDualConditionDoneToday
              ? "Today's Streak Secured ✓"
              : 'Do both today to advance streak'}
          </span>
        </div>

        {/* Recurring Every-7-Days (+100 pts) & 12-Week (+1,000 pts) Milestone Badges */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Milestone 1: Every 7 Days (+100 pts) */}
          <div className="rounded-2xl bg-slate-50/80 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-zinc-800 p-5 flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Recurring Milestone
                </span>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                  Every 7 Days (Weekly Streak)
                </h3>
              </div>
              <span className="shrink-0 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 tabular-nums">
                +{WEEKLY_STREAK_BONUS_POINTS} pts
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                  {daysIntoCurrentWeek} / {WEEKLY_STREAK_DAYS} days to next +100 pts
                </span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {completedWeeksCount} / {TWELVE_WEEK_MILESTONE} Weeks
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-500"
                  style={{ width: `${weeklyProgressPct}%` }}
                />
              </div>

              {/* 7-day cycle indicators */}
              <div className="grid grid-cols-7 gap-1.5 mt-3">
                {Array.from({ length: WEEKLY_STREAK_DAYS }, (_, idx) => {
                  const dayNum = idx + 1;
                  const reached = daysIntoCurrentWeek >= dayNum;
                  return (
                    <div
                      key={dayNum}
                      className={`py-1 rounded-lg text-center text-[10px] font-bold border tabular-nums ${
                        reached
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white dark:bg-zinc-900 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-zinc-800'
                      }`}
                    >
                      D{dayNum}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Milestone 2: 12 Weeks / 84 Continuous Days (+1,000 pts) */}
          <div className="rounded-2xl bg-[#F2FBF7]/70 dark:bg-zinc-950/60 border border-emerald-200/80 dark:border-zinc-800 p-5 flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70 shrink-0">
                  <Trophy className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    Mega Bonus Milestone
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                    12 Weeks (84 Continuous Days)
                  </h3>
                </div>
              </div>
              <span className="shrink-0 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 tabular-nums">
                +{TWELVE_WEEK_MEGA_BONUS_POINTS.toLocaleString()} pts
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                  {eightyFourDayProgress} / {TWELVE_WEEK_STREAK_DAYS} days
                </span>
                <span className="font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                  {awardedWeeks.includes(TWELVE_WEEK_MILESTONE)
                    ? '🏆 Mega Bonus Awarded'
                    : `${Math.round(eightyFourDayPct)}% complete`}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-500 dark:bg-amber-400 transition-all duration-500"
                  style={{ width: `${eightyFourDayPct}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3">
                Earn +100 pts on Weeks 1–11 and a massive +1,000 pts Mega Bonus on Week 12 (Day 84).
              </p>
            </div>
          </div>
        </div>

        {/* Recent Streak Milestone Payout Log */}
        {streakBonusLog.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-zinc-800">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Recent Streak Milestone Payouts
            </p>
            <div className="flex flex-wrap gap-2">
              {streakBonusLog.slice(0, 4).map((entry) => (
                <span
                  key={entry.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-xs font-semibold text-emerald-800 dark:text-emerald-300"
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>{entry.label}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Daily Module Check-In Quests (+5 Points Each Per Session) - Vertical "Down by Down" Stack */}
      <section className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-400 shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {t(
                  'daily_module_quests_title',
                  'Daily Module Check-In Quests (+5 Points Each Per Session)'
                )}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t(
                  'daily_module_quests_subtitle',
                  'Visit any of the 12 core modules once per session every day to earn +5 reward points'
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 tabular-nums">
              {claimedModulesToday.length} / {DAILY_MODULE_QUESTS.length}{' '}
              {t('modules_claimed_today', 'modules claimed today')}
            </span>
          </div>
        </div>

        {/* Vertical Down-by-Down List of All 12 Core Modules */}
        <div className="flex flex-col space-y-2.5 pt-5">
          {DAILY_MODULE_QUESTS.map((quest, index) => {
            const IconComponent = MODULE_ICONS[quest.id] || Compass;
            const isClaimed = claimedModulesToday.includes(quest.id);
            const localizedName = t(quest.nameKey, quest.name);
            const rowTitle = `${t('go_to_prefix', 'Go to')} ${localizedName}`;

            return (
              <div
                key={quest.id}
                className={`w-full rounded-xl border px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                  isClaimed
                    ? 'bg-[#F2FBF7]/60 dark:bg-emerald-950/20 border-emerald-200/70 dark:border-emerald-900/50'
                    : 'bg-slate-50/70 dark:bg-zinc-950/60 border-slate-200/80 dark:border-zinc-800 hover:border-emerald-300 dark:hover:border-emerald-700/70'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                      isClaimed
                        ? 'bg-emerald-100 dark:bg-emerald-950/70 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-400'
                        : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    <IconComponent className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 tabular-nums">
                        {String(index + 1).padStart(2, '0')}.
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {rowTitle}
                      </h3>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70 tabular-nums">
                        +5 pts
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {t('earn_per_session_daily', 'Earn +5 points per session every day')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end shrink-0">
                  {isClaimed ? (
                    <span className="inline-flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70 text-xs font-semibold px-3.5 py-2 rounded-lg cursor-default select-none">
                      {t('claimed_plus_5', '✓ Claimed (+5 pts)')}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleQuestAction(quest)}
                      className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg shadow-xs transition cursor-pointer active:scale-[0.99]"
                    >
                      <span>
                        {rowTitle} {t('earn_plus_5_suffix', '(Earn +5)')} →
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Admin Gift Card Catalog */}
      <section className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-400">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {t('admin_gift_cards', 'Admin-Provided Gift Cards')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Redeem 7,000 points for an official voucher issued by your administrator
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-slate-300 self-start sm:self-auto tabular-nums">
            7,000 pts / voucher
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-5">
          {giftCards.map((card) => {
            const required = Number(card.pointsRequired) || CLAIM_THRESHOLD_POINTS;
            const canClaim = totalPoints >= required;

            return (
              <div
                key={card.id}
                className="rounded-2xl bg-slate-50/70 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-zinc-800 p-5 flex flex-col justify-between gap-4 hover:border-emerald-300 dark:hover:border-emerald-700/70 transition"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-xl border flex items-center justify-center font-black text-xs shrink-0 ${
                          card.accentClass ||
                          'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                        }`}
                      >
                        {card.badgeText || (card.brand || card.name || 'GC').slice(0, 3).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                          {card.category || 'Gift Voucher'}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {card.name}
                        </h3>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                        Voucher Value
                      </p>
                      <p className="text-sm font-black text-slate-900 dark:text-white">
                        {card.valueLabel || '₹500 Voucher'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                        Requirement
                      </p>
                      <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {required.toLocaleString()} Points Required
                      </p>
                    </div>
                  </div>

                  {card.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 leading-relaxed">
                      {card.description}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!canClaim}
                  onClick={() => setSelectedCard(card)}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    canClaim
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm cursor-pointer active:scale-[0.99]'
                      : 'bg-slate-200/80 dark:bg-zinc-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {canClaim ? (
                    <>
                      <span>Claim Now</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Need {required.toLocaleString()} pts</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Grid: Claim History Table & Recent Search Activity Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Claim History Table */}
        <section className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-zinc-800">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
                <Ticket className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {t('claim_history', 'Claim History')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Track your redeemed vouchers and admin-issued gift card codes
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              {claimHistory.length} claims
            </span>
          </div>

          {claimHistory.length === 0 ? (
            <div className="py-10 text-center">
              <Gift className="w-8 h-8 text-slate-300 dark:text-zinc-700 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                No gift card claims yet
              </p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                Reach 7,000 points from daily searches & module check-ins to claim your first voucher.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto mt-3">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-slate-400 font-semibold">
                    <th className="py-3 pr-3">Date</th>
                    <th className="py-3 pr-3">Gift Card</th>
                    <th className="py-3 pr-3">Points Used</th>
                    <th className="py-3 pr-3">Status</th>
                    <th className="py-3 text-right">Voucher Code</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                  {claimHistory.map((claim) => {
                    const isIssued =
                      (claim.status || '').toLowerCase() === 'issued' &&
                      Boolean(claim.voucherCode);

                    return (
                      <tr key={claim.id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40">
                        <td className="py-3 pr-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {formatShortDateTime(claim.date)}
                        </td>
                        <td className="py-3 pr-3">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {claim.cardName}
                          </div>
                          {claim.valueLabel && (
                            <div className="text-[10px] text-slate-400">{claim.valueLabel}</div>
                          )}
                        </td>
                        <td className="py-3 pr-3 font-bold text-slate-800 dark:text-slate-200 tabular-nums whitespace-nowrap">
                          {(Number(claim.pointsUsed) || CLAIM_THRESHOLD_POINTS).toLocaleString()}
                        </td>
                        <td className="py-3 pr-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isIssued
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            }`}
                          >
                            {isIssued ? 'Issued' : claim.status || 'Pending Admin Approval'}
                          </span>
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          {isIssued ? (
                            <button
                              type="button"
                              onClick={() => handleCopyCode(claim.id, claim.voucherCode)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F2FBF7] dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-mono text-[11px] font-bold cursor-pointer hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition"
                              title="Copy gift card code"
                            >
                              <span>{claim.voucherCode}</span>
                              {copiedClaimId === claim.id ? (
                                <Check className="w-3 h-3" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400 dark:text-slate-500 italic">
                              Awaiting admin code
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recent Search Activity Log */}
        <section className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-zinc-800">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
                <Search className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {t('recent_search_activity', 'Recent Search Activity')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Today&apos;s unique rewarded queries
                </p>
              </div>
            </div>
            <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-[#F2FBF7] dark:bg-emerald-950/60 px-2.5 py-1 rounded-lg border border-emerald-200/80 dark:border-emerald-800 tabular-nums">
              {searchesToday}/{MAX_SEARCHES_PER_DAY}
            </span>
          </div>

          <div className="mt-3 p-3 rounded-xl bg-[#F2FBF7] dark:bg-zinc-950/70 border border-emerald-200/70 dark:border-zinc-800 flex items-center justify-between text-xs">
            <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Daily quota resets in
            </span>
            <span className="font-mono font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
              {resetCountdown}
            </span>
          </div>

          {recentSearchesToday.length === 0 ? (
            <div className="py-10 text-center">
              <Search className="w-7 h-7 text-slate-300 dark:text-zinc-700 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                No rewarded searches yet today
              </p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                Use the top search bar (2+ characters) to earn +3 pts per unique query.
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-2 max-h-72 overflow-y-auto pr-1">
              {recentSearchesToday.map((item) => (
                <div
                  key={item.id}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950/60 border border-slate-200/70 dark:border-zinc-800 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                      &ldquo;{item.query}&rdquo;
                    </p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                      {formatTimeOnly(item.timestamp)}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100/80 dark:bg-emerald-950/70 px-2 py-0.5 rounded-lg tabular-nums">
                    +{item.points} pts
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Confirmation Modal */}
      {selectedCard && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn"
          onClick={() => setSelectedCard(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400">
                  <Gift className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Confirm Gift Card Claim
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Review your points deduction before submitting
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCard(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-zinc-950/70 border border-slate-200 dark:border-zinc-800 p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Selected Gift Card</span>
                <span className="font-bold text-slate-900 dark:text-white">{selectedCard.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Voucher Value</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  {selectedCard.valueLabel || '₹500 Voucher'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Current Balance</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                  {totalPoints.toLocaleString()} pts
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Points Deducted</span>
                <span className="font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                  -{(Number(selectedCard.pointsRequired) || CLAIM_THRESHOLD_POINTS).toLocaleString()} pts
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-zinc-800 flex items-center justify-between">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Remaining Balance</span>
                <span className="font-black text-slate-900 dark:text-white tabular-nums">
                  {Math.max(
                    0,
                    totalPoints - (Number(selectedCard.pointsRequired) || CLAIM_THRESHOLD_POINTS)
                  ).toLocaleString()}{' '}
                  pts
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedCard(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClaim}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition cursor-pointer inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Confirm Claim</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
