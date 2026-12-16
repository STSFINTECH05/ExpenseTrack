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
  Building2,
  PhoneCall,
  Settings as SettingsIcon,
  Compass,
  Flame,
  Trophy,
  Plane,
} from 'lucide-react';
import {
  useRewards,
  CLAIM_THRESHOLD_POINTS,
  MIN_REDEEM_THRESHOLD_POINTS,
  TIER_1_COUPON_POINTS,
  TIER_2_LIFESTYLE_POINTS,
  TIER_3_PREMIUM_POINTS,
  MAX_POINTS_PER_DAY,
  MAX_SEARCHES_PER_DAY,
  POINTS_PER_MODULE_VISIT,
  getVisibleDailyQuests,
  getCardRedemptionEligibility,
  normalizeGiftCardMetadata,
  WEEKLY_STREAK_DAYS,
  WEEKLY_STREAK_BONUS_POINTS,
  TWELVE_WEEK_MILESTONE,
  TWELVE_WEEK_STREAK_DAYS,
  TWELVE_WEEK_MEGA_BONUS_POINTS,
} from '../context/RewardContext';
import { useLanguage } from '../context/LanguageContext';
import { formatDateTimeDDMMMYYYY } from '../utils/formatters';

const MODULE_ICONS = {
  dashboard: LayoutDashboard,
  financial_intelligence: BarChart3,
  ai_financial_assistant: Bot,
  segregation: Receipt,
  split_collect: Users,
  goal_target: Target,
  bills_reminders: Bell,
  'income-streams': TrendingUp,
  organisation_maintainer: Building2,
  business_plan: Receipt,
  tourist_travel_budget: Plane,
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
  return formatDateTimeDDMMMYYYY(isoString, '—');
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
    tripRewardWalletBalance,
    tripRewardPendingPoints,
    tripRewardMeta,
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
    refreshRewards,
  } = useRewards();

  const [selectedCard, setSelectedCard] = useState(null);
  const [claimFeedback, setClaimFeedback] = useState(null);
  const [resetCountdown, setResetCountdown] = useState(getTimeUntilMidnight);
  const [copiedClaimId, setCopiedClaimId] = useState(null);
  const [visibleQuests, setVisibleQuests] = useState(getVisibleDailyQuests);

  useEffect(() => {
    refreshRewards();
  }, [refreshRewards]);

  useEffect(() => {
    const syncQuests = () => setVisibleQuests(getVisibleDailyQuests());
    window.addEventListener('sts_subscription_changed', syncQuests);
    window.addEventListener('storage', syncQuests);
    return () => {
      window.removeEventListener('sts_subscription_changed', syncQuests);
      window.removeEventListener('storage', syncQuests);
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setResetCountdown(getTimeUntilMidnight());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const visibleQuestIds = new Set(visibleQuests.map((q) => q.id));
  const claimedVisibleCount = claimedModulesToday.filter((id) => visibleQuestIds.has(id)).length;
  const visibleMaxModulePoints = visibleQuests.length * POINTS_PER_MODULE_VISIT;
  const visibleModulePointsToday = claimedVisibleCount * POINTS_PER_MODULE_VISIT;

  const nextTierTarget =
    totalPoints < TIER_1_COUPON_POINTS
      ? TIER_1_COUPON_POINTS
      : totalPoints < TIER_2_LIFESTYLE_POINTS
        ? TIER_2_LIFESTYLE_POINTS
        : TIER_3_PREMIUM_POINTS;
  const progressPct = Math.min(100, (totalPoints / nextTierTarget) * 100).toFixed(1);
  const isUnlocked = totalPoints >= MIN_REDEEM_THRESHOLD_POINTS;
  const pointsRemaining = Math.max(0, nextTierTarget - totalPoints);
  const totalEarnedToday = (searchPointsToday || 0) + visibleModulePointsToday;
  const maxDailyTotal = MAX_POINTS_PER_DAY + visibleMaxModulePoints;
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
    const requiredPts = Number(selectedCard.pointsRequired) || CLAIM_THRESHOLD_POINTS;
    const result = claimGiftCard(selectedCard);
    if (result.success) {
      setClaimFeedback({
        type: 'success',
        message: `${selectedCard.name} claimed! ${requiredPts.toLocaleString()} points deducted and added to Claim History.`,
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
    <div className="space-y-6 animate-fadeIn pb-10 text-white">
      {/* Feedback Banner */}
      {claimFeedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between shadow-sm animate-fadeIn ${
            claimFeedback.type === 'success'
              ? 'bg-[#FEF08A]/10 border-[#FDE047]/30 text-[#FEF08A]'
              : 'bg-red-50 border-red-200 text-red-700 dark:bg-red-950/60 dark:border-red-500/40 dark:text-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#FEF08A] shrink-0" />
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
      <section className="bg-[#1f1f1f] border border-white/10 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-white/10">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="p-3 rounded-xl bg-[#a66bff]/15 border border-[#a66bff]/30 text-[#a66bff] shrink-0">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  {t('reward', 'Reward')}
                </h1>
                <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30 tracking-wider">
                  {t('search_to_earn', 'SEARCH-TO-EARN')}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#A3A3A3] mt-1">
                {t(
                  'reward_subtitle',
                  'Earn 3 points per search (up to 60 points / 20 searches daily) and redeem across 3,500 / 7,000 / 10,000 pt tiers'
                )}
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#242424] border border-white/10 text-xs font-semibold text-white self-start sm:self-auto">
            <Clock className="w-3.5 h-3.5 text-[#a66bff]" />
            <span>{t('daily_reset', 'Daily reset')}:</span>
            <span className="font-mono tabular-nums font-bold text-[#FEF08A]">{resetCountdown}</span>
          </div>
        </div>

        {/* 3 KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-6">
          {/* KPI 1: Total Reward Points */}
          <div className="rounded-2xl bg-[#242424] border border-white/10 p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3]">
                {t('total_reward_points', 'Total Reward Points')}
              </span>
              <Sparkles className="w-4 h-4 text-[#FEF08A]" />
            </div>
            <div className="mt-2.5">
              <div className="text-2xl sm:text-3xl font-black text-white tabular-nums tracking-tight">
                {totalPoints.toLocaleString()} <span className="text-sm font-bold text-[#FEF08A]">pts</span>
              </div>
              {tripRewardWalletBalance > 0 && (
                <p className="text-[10px] text-[#FEF08A]/90 mt-0.5 tabular-nums font-semibold">
                  Includes +{tripRewardWalletBalance.toLocaleString()} available Trip Wallet pts
                </p>
              )}
              <div className="mt-3">
                <div className="flex items-center justify-between text-[11px] text-[#A3A3A3] mb-1.5">
                  <span>{nextTierTarget.toLocaleString()} pts next tier</span>
                  <span className="font-bold text-[#FEF08A] tabular-nums">
                    {progressPct}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#171717] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#FEF08A] transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* KPI 2: Today's Earned Points (Search + Module Visits) */}
          <div className="rounded-2xl bg-[#242424] border border-white/10 p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3]">
                {t('todays_earned_points', "Today's Earned Points")}
              </span>
              <span className="text-xs font-extrabold text-[#FEF08A] tabular-nums">
                {totalEarnedToday} / {maxDailyTotal} pts
              </span>
            </div>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#171717] border border-white/10">
                <div className="min-w-0">
                  <p className="font-semibold text-white truncate">
                    {t('search_points_label', 'Search points')}
                  </p>
                  <p className="text-[10px] text-[#A3A3A3] tabular-nums">
                    3 pts × {MAX_SEARCHES_PER_DAY} searches ({searchesToday}/{MAX_SEARCHES_PER_DAY})
                  </p>
                </div>
                <span className="font-bold text-white tabular-nums shrink-0">
                  {searchPointsToday} / {MAX_POINTS_PER_DAY} pts
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#171717] border border-white/10">
                <div className="min-w-0">
                  <p className="font-semibold text-white truncate">
                    {t('module_visit_points_label', 'Module Visit points')}
                  </p>
                  <p className="text-[10px] text-[#A3A3A3] tabular-nums">
                    5 pts × {visibleQuests.length} modules ({claimedVisibleCount}/{visibleQuests.length})
                  </p>
                </div>
                <span className="font-bold text-[#FEF08A] tabular-nums shrink-0">
                  {visibleModulePointsToday} / {visibleMaxModulePoints} pts
                </span>
              </div>
            </div>
          </div>

          {/* KPI 3: Claim Status */}
          <div className="rounded-2xl bg-[#242424] border border-white/10 p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3]">
                {t('claim_status', 'Claim Status')}
              </span>
              {isUnlocked ? (
                <ShieldCheck className="w-4 h-4 text-[#FEF08A]" />
              ) : (
                <Lock className="w-4 h-4 text-[#a66bff]" />
              )}
            </div>
            <div className="mt-2.5">
              <div
                className={`text-lg sm:text-xl font-black leading-snug ${
                  isUnlocked
                    ? 'text-[#FEF08A]'
                    : 'text-white'
                }`}
              >
                {isUnlocked
                  ? totalPoints >= TIER_3_PREMIUM_POINTS
                    ? 'All 3 Tiers Unlocked'
                    : totalPoints >= TIER_2_LIFESTYLE_POINTS
                      ? 'Tier 1 & 2 Unlocked'
                      : 'Tier 1 Co-Pay Unlocked'
                  : `${pointsRemaining.toLocaleString()} pts to Tier 1`}
              </div>
              <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-xs">
                <span className="text-[#A3A3A3]">
                  {isUnlocked
                    ? totalPoints >= TIER_3_PREMIUM_POINTS
                      ? 'All vouchers ready to claim'
                      : `${pointsRemaining.toLocaleString()} pts to ${nextTierTarget.toLocaleString()} pt tier`
                    : '3,500 Co-Pay • 7,000 Lifestyle • 10,000 Amazon'}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    isUnlocked
                      ? 'bg-[#FEF08A]/15 text-[#FEF08A] border border-[#FDE047]/30'
                      : 'bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30'
                  }`}
                >
                  {isUnlocked ? 'Unlocked' : 'Locked'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Trip Reward Pool: Available vs Pending (7-Day Settlement Hold) & Monthly Plan Cap */}
        <div className="mt-4 pt-4 border-t border-white/10 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="rounded-xl bg-[#242424] border border-white/10 px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#A3A3A3]">
                Available Trip Points
              </p>
              <p className="text-[11px] text-[#A3A3A3] mt-0.5">
                Released &amp; counted in Total Reward Points
              </p>
            </div>
            <span className="text-base font-black text-emerald-400 tabular-nums shrink-0">
              {tripRewardWalletBalance.toLocaleString()} pts
            </span>
          </div>

          <div className="rounded-xl bg-[#242424] border border-amber-500/25 px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Pending (7-Day Settlement Hold)
              </p>
              <p className="text-[11px] text-[#A3A3A3] mt-0.5">
                Unlocks 7 days after trip end &amp; settled balances
              </p>
            </div>
            <span className="text-base font-black text-amber-300 tabular-nums shrink-0">
              {tripRewardPendingPoints.toLocaleString()} pts
            </span>
          </div>

          <div className="rounded-xl bg-[#242424] border border-[#a66bff]/30 px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#a66bff]">
                Monthly Trip Reward Cap ({String(tripRewardMeta?.planTier || 'free').toUpperCase()})
              </p>
              <p className="text-[10px] text-[#A3A3A3] mt-0.5">
                Free 100 • Silver 250 • Gold 500 • Elite 1,000 pts/mo
              </p>
            </div>
            <span className="text-sm font-black text-white tabular-nums shrink-0">
              {Number(tripRewardMeta?.monthlyUsedPoints || 0).toLocaleString()} /{' '}
              {Number(tripRewardMeta?.monthlyCap || 100).toLocaleString()} pts
            </span>
          </div>
        </div>
      </section>

      {/* Continuous Streak & Weekly Milestones Card */}
      <section className="bg-[#1f1f1f] border border-white/10 rounded-2xl p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-white/10">
          <div className="flex items-start sm:items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#a66bff]/15 border border-[#a66bff]/30 text-[#a66bff] shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                {t('continuous_streak_title', 'Continuous Streak & Weekly Milestones')}
              </h2>
              <p className="text-xs text-[#A3A3A3] mt-0.5">
                Complete both a search &amp; a site visit daily—missing a day resets streak to 0
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FEF08A]/15 border border-[#FDE047]/30 text-xs font-black text-[#FEF08A] tabular-nums">
              <Flame className="w-3.5 h-3.5 text-[#FEF08A]" />
              <span>
                {currentStreakDays} {currentStreakDays === 1 ? 'Day' : 'Days'} Streak
              </span>
            </span>
            <span className="text-[11px] font-semibold px-2.5 py-1.5 rounded-xl bg-[#242424] border border-white/10 text-[#A3A3A3] tabular-nums">
              Best: {bestStreakDays}d
            </span>
          </div>
        </div>

        {/* Dual Daily Check-In Status Indicators */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 p-3.5 rounded-xl bg-[#242424] border border-white/10">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                isSearchDoneToday
                  ? 'bg-[#FEF08A]/15 text-[#FEF08A] border-[#FDE047]/30'
                  : 'bg-[#171717] text-[#A3A3A3] border-white/10'
              }`}
            >
              <span>{isSearchDoneToday ? '✓ Search Done' : '○ Search Pending'}</span>
            </span>

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                isVisitDoneToday
                  ? 'bg-[#FEF08A]/15 text-[#FEF08A] border-[#FDE047]/30'
                  : 'bg-[#171717] text-[#A3A3A3] border-white/10'
              }`}
            >
              <span>{isVisitDoneToday ? '✓ Site Visit Done' : '○ Visit Pending'}</span>
            </span>
          </div>

          <span
            className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
              isDualConditionDoneToday
                ? 'bg-[#FEF08A] text-[#1E293B] border border-[#FDE047]'
                : 'bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30'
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
          <div className="rounded-2xl bg-[#242424] border border-white/10 p-5 flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#a66bff]">
                  Recurring Milestone
                </span>
                <h3 className="text-sm font-bold text-white mt-0.5">
                  Every 7 Days (Weekly Streak)
                </h3>
              </div>
              <span className="shrink-0 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black bg-[#FEF08A]/15 text-[#FEF08A] border border-[#FDE047]/30 tabular-nums">
                +{WEEKLY_STREAK_BONUS_POINTS} pts
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-[#A3A3A3] tabular-nums">
                  {daysIntoCurrentWeek} / {WEEKLY_STREAK_DAYS} days to next +100 pts
                </span>
                <span className="font-bold text-[#FEF08A] tabular-nums">
                  {completedWeeksCount} / {TWELVE_WEEK_MILESTONE} Weeks
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#171717] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#FEF08A] transition-all duration-500"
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
                          ? 'bg-[#FEF08A] text-[#1E293B] border-[#FDE047]'
                          : 'bg-[#171717] text-[#A3A3A3] border-white/10'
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
          <div className="rounded-2xl bg-[#242424] border border-white/10 p-5 flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className="p-2 rounded-xl bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30 shrink-0">
                  <Trophy className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#a66bff]">
                    Mega Bonus Milestone
                  </span>
                  <h3 className="text-sm font-bold text-white mt-0.5">
                    12 Weeks (84 Continuous Days)
                  </h3>
                </div>
              </div>
              <span className="shrink-0 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30 tabular-nums">
                +{TWELVE_WEEK_MEGA_BONUS_POINTS.toLocaleString()} pts
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-[#A3A3A3] tabular-nums">
                  {eightyFourDayProgress} / {TWELVE_WEEK_STREAK_DAYS} days
                </span>
                <span className="font-bold text-[#a66bff] tabular-nums">
                  {awardedWeeks.includes(TWELVE_WEEK_MILESTONE)
                    ? '🏆 Mega Bonus Awarded'
                    : `${Math.round(eightyFourDayPct)}% complete`}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#171717] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#a66bff] transition-all duration-500"
                  style={{ width: `${eightyFourDayPct}%` }}
                />
              </div>
              <p className="text-[11px] text-[#A3A3A3] mt-3">
                Earn +100 pts on Weeks 1–11 and a massive +1,000 pts Mega Bonus on Week 12 (Day 84).
              </p>
            </div>
          </div>
        </div>

        {/* Recent Streak Milestone Payout Log */}
        {streakBonusLog.length > 0 && (
          <div className="pt-2 border-t border-white/10">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-2">
              Recent Streak Milestone Payouts
            </p>
            <div className="flex flex-wrap gap-2">
              {streakBonusLog.slice(0, 4).map((entry) => (
                <span
                  key={entry.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#a66bff]/15 border border-[#a66bff]/30 text-xs font-semibold text-[#a66bff]"
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>{entry.label}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Daily Module Check-In Quests (+5 Points Each Per Day) - Vertical "Down by Down" Stack */}
      <section className="bg-[#1f1f1f] border border-white/10 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#a66bff]/15 border border-[#a66bff]/30 text-[#a66bff] shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                {t(
                  'daily_module_quests_title',
                  'Daily Module Check-In Quests (+5 Points Each Per Day)'
                )}
              </h2>
              <p className="text-xs text-[#A3A3A3] mt-0.5">
                {t(
                  'daily_module_quests_subtitle',
                  `Visit any of the ${visibleQuests.length} core modules once per calendar day to earn +5 reward points`
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-[#a66bff]/15 border border-[#a66bff]/30 text-[#a66bff] tabular-nums">
              {claimedVisibleCount} / {visibleQuests.length}{' '}
              {t('modules_claimed_today', 'modules claimed today')}
            </span>
          </div>
        </div>

        {/* Vertical Down-by-Down List of Core Modules */}
        <div className="flex flex-col space-y-2.5 pt-5">
          {visibleQuests.map((quest, index) => {
            const IconComponent = MODULE_ICONS[quest.id] || Compass;
            const isClaimed = claimedModulesToday.includes(quest.id);
            const localizedName = t(quest.nameKey, quest.name);
            const rowTitle = `${t('go_to_prefix', 'Go to')} ${localizedName}`;

            return (
              <div
                key={quest.id}
                className={`w-full rounded-xl border px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                  isClaimed
                    ? 'bg-[#FEF08A]/10 border-[#FDE047]/30'
                    : 'bg-[#242424] border-white/10 hover:border-[#a66bff]/50'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                      isClaimed
                        ? 'bg-[#FEF08A]/15 border-[#FDE047]/30 text-[#FEF08A]'
                        : 'bg-[#171717] border-white/10 text-[#a66bff]'
                    }`}
                  >
                    <IconComponent className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-bold text-[#A3A3A3] tabular-nums">
                        {String(index + 1).padStart(2, '0')}.
                      </span>
                      <h3 className="text-sm font-bold text-white truncate">
                        {rowTitle}
                      </h3>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30 tabular-nums">
                        +5 pts
                      </span>
                    </div>
                    <p className="text-xs text-[#A3A3A3] mt-0.5">
                      {t('earn_per_session_daily', 'Earn +5 points once per calendar day')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end shrink-0">
                  {isClaimed ? (
                    <span className="inline-flex items-center gap-1.5 bg-[#FEF08A]/15 text-[#FEF08A] border border-[#FDE047]/30 text-xs font-semibold px-3.5 py-2 rounded-lg cursor-default select-none">
                      {t('claimed_plus_5', '✓ Claimed (+5 pts)')}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleQuestAction(quest)}
                      className="inline-flex items-center gap-1.5 bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] text-xs font-bold px-3.5 py-2 rounded-lg shadow-xs transition cursor-pointer active:scale-[0.99]"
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

      {/* Margin-Tiered Voucher Redemption Catalog */}
      <section className="bg-[#1f1f1f] border border-white/10 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#a66bff]/15 border border-[#a66bff]/30 text-[#a66bff]">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                {t('admin_gift_cards', 'Margin-Tiered Voucher Catalog')}
              </h2>
              <p className="text-xs text-[#A3A3A3]">
                Redeem across 3 tiers: Co-Pay Coupons (3,500 pts), Dining/Gaming/Turf/Lifestyle (7,000 pts • 1/mo), &amp; Amazon/Flipkart (10,000 pts • 1/quarter)
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-[#242424] border border-white/10 text-[#FEF08A] self-start sm:self-auto tabular-nums">
            3,500 • 7,000 • 10,000 pts
          </span>
        </div>

        {[
          {
            tierKey: 'tier_1_3500',
            title: 'Tier 1 • 3,500 pts — Co-Pay Coupons (₹150 off ₹500)',
            badge: '3,500 pts',
            subtitle: 'High-value co-pay discounts with no monthly cooldown',
          },
          {
            tierKey: 'tier_2_7000',
            title: 'Tier 2 • 7,000 pts — Dining, Gaming, Turf & Lifestyle (₹500)',
            badge: '1 / Month Limit',
            subtitle: 'Max 1 Tier 2 ₹500 voucher redemption per calendar month',
          },
          {
            tierKey: 'tier_3_10000',
            title: 'Tier 3 • 10,000 pts — Amazon Pay / Flipkart (₹500)',
            badge: '1 / Quarter Limit',
            subtitle: 'Max 1 Tier 3 ₹500 shopping voucher redemption per quarter',
          },
        ].map((tierGroup) => {
          const tierCards = giftCards
            .map((c, idx) => normalizeGiftCardMetadata(c, idx))
            .filter((c) => c.tier === tierGroup.tierKey);
          if (tierCards.length === 0) return null;

          return (
            <div key={tierGroup.tierKey} className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-white">{tierGroup.title}</h3>
                  <p className="text-[11px] text-[#A3A3A3]">{tierGroup.subtitle}</p>
                </div>
                <span className="self-start sm:self-auto px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#242424] border border-white/10 text-[#FEF08A]">
                  {tierGroup.badge}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {tierCards.map((card) => {
                  const required = card.pointsRequired;
                  const eligibility = getCardRedemptionEligibility(
                    card,
                    claimHistory,
                    totalPoints
                  );
                  const canClaim = eligibility.canClaim;

                  return (
                    <div
                      key={card.id}
                      className="rounded-2xl bg-[#242424] border border-white/10 p-5 flex flex-col justify-between gap-4 hover:border-[#a66bff]/50 transition"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-11 rounded-xl border flex items-center justify-center font-black text-xs shrink-0 bg-[#a66bff]/15 text-[#a66bff] border-[#a66bff]/30">
                              {card.badgeText ||
                                (card.brand || card.name || 'GC').slice(0, 3).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#A3A3A3]">
                                {card.category || 'Gift Voucher'}
                              </span>
                              <h3 className="text-sm font-bold text-white truncate">
                                {card.name}
                              </h3>
                            </div>
                          </div>
                          <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FEF08A]/10 text-[#FEF08A] border border-[#FDE047]/25 tabular-nums">
                            {card.redemptionLimitLabel}
                          </span>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#171717] border border-white/10">
                          <div>
                            <p className="text-[10px] uppercase tracking-wider font-semibold text-[#A3A3A3]">
                              Voucher Value
                            </p>
                            <p className="text-sm font-black text-white">
                              {card.valueLabel || '₹500 Voucher'}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] uppercase tracking-wider font-semibold text-[#A3A3A3]">
                              Requirement
                            </p>
                            <p className="text-xs font-bold text-[#FEF08A] tabular-nums">
                              {required.toLocaleString()} pts
                            </p>
                          </div>
                        </div>

                        {card.description && (
                          <p className="text-xs text-[#A3A3A3] mt-3 leading-relaxed">
                            {card.description}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={!canClaim}
                        onClick={() => setSelectedCard(card)}
                        title={eligibility.message}
                        className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                          canClaim
                            ? 'bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] shadow-sm cursor-pointer active:scale-[0.99]'
                            : 'bg-[#171717] border border-white/10 text-[#A3A3A3] cursor-not-allowed'
                        }`}
                      >
                        {canClaim ? (
                          <>
                            <span>Claim Now</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </>
                        ) : eligibility.reason === 'monthly_limit' ? (
                          <>
                            <Clock className="w-3.5 h-3.5 text-amber-400" />
                            <span>Monthly Limit Used (1/mo)</span>
                          </>
                        ) : eligibility.reason === 'quarterly_limit' ? (
                          <>
                            <Clock className="w-3.5 h-3.5 text-amber-400" />
                            <span>Quarterly Limit Used (1/qtr)</span>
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
            </div>
          );
        })}
      </section>

      {/* Bottom Grid: Claim History Table & Recent Search Activity Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Claim History Table */}
        <section className="lg:col-span-7 bg-[#1f1f1f] border border-white/10 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30">
                <Ticket className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">
                  {t('claim_history', 'Claim History')}
                </h2>
                <p className="text-xs text-[#A3A3A3]">
                  Track your redeemed vouchers and admin-issued gift card codes
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-[#A3A3A3] tabular-nums">
              {claimHistory.length} claims
            </span>
          </div>

          {claimHistory.length === 0 ? (
            <div className="py-10 text-center">
              <Gift className="w-8 h-8 text-[#A3A3A3]/40 mx-auto mb-2" />
              <p className="text-xs font-semibold text-white">
                No gift card claims yet
              </p>
              <p className="text-[11px] text-[#A3A3A3] mt-1">
                Reach 3,500 pts for Co-Pay Coupons, 7,000 pts for Lifestyle, or 10,000 pts for Amazon/Flipkart vouchers.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto mt-3">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[#A3A3A3] font-semibold">
                    <th className="py-3 pr-3">Date</th>
                    <th className="py-3 pr-3">Gift Card</th>
                    <th className="py-3 pr-3">Points Used</th>
                    <th className="py-3 pr-3">Status</th>
                    <th className="py-3 text-right">Voucher Code</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {claimHistory.map((claim) => {
                    const isIssued =
                      (claim.status || '').toLowerCase() === 'issued' &&
                      Boolean(claim.voucherCode);

                    return (
                      <tr key={claim.id} className="hover:bg-[#242424]">
                        <td className="py-3 pr-3 text-[#A3A3A3] whitespace-nowrap">
                          {formatShortDateTime(claim.date)}
                        </td>
                        <td className="py-3 pr-3">
                          <div className="font-semibold text-white">
                            {claim.cardName}
                          </div>
                          {claim.valueLabel && (
                            <div className="text-[10px] text-[#A3A3A3]">{claim.valueLabel}</div>
                          )}
                        </td>
                        <td className="py-3 pr-3 font-bold text-white tabular-nums whitespace-nowrap">
                          {(Number(claim.pointsUsed) || CLAIM_THRESHOLD_POINTS).toLocaleString()}
                        </td>
                        <td className="py-3 pr-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isIssued
                                ? 'bg-[#FEF08A]/15 text-[#FEF08A] border border-[#FDE047]/30'
                                : 'bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30'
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
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#242424] border border-[#FDE047]/30 text-[#FEF08A] font-mono text-[11px] font-bold cursor-pointer hover:bg-[#FEF08A]/15 transition"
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
                            <span className="text-[11px] text-[#A3A3A3] italic">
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
        <section className="lg:col-span-5 bg-[#1f1f1f] border border-white/10 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30">
                <Search className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">
                  {t('recent_search_activity', 'Recent Search Activity')}
                </h2>
                <p className="text-xs text-[#A3A3A3]">
                  Today&apos;s unique rewarded queries
                </p>
              </div>
            </div>
            <span className="text-[11px] font-bold text-[#FEF08A] bg-[#FEF08A]/15 px-2.5 py-1 rounded-lg border border-[#FDE047]/30 tabular-nums">
              {searchesToday}/{MAX_SEARCHES_PER_DAY}
            </span>
          </div>

          <div className="mt-3 p-3 rounded-xl bg-[#242424] border border-white/10 flex items-center justify-between text-xs">
            <span className="text-[#A3A3A3] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#a66bff]" />
              Daily quota resets in
            </span>
            <span className="font-mono font-bold text-[#FEF08A] tabular-nums">
              {resetCountdown}
            </span>
          </div>

          {recentSearchesToday.length === 0 ? (
            <div className="py-10 text-center">
              <Search className="w-7 h-7 text-[#A3A3A3]/40 mx-auto mb-2" />
              <p className="text-xs font-semibold text-white">
                No rewarded searches yet today
              </p>
              <p className="text-[11px] text-[#A3A3A3] mt-1">
                Use the top search bar (2+ characters) to earn +3 pts per unique query.
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-2 max-h-72 overflow-y-auto pr-1">
              {recentSearchesToday.map((item) => (
                <div
                  key={item.id}
                  className="px-3.5 py-2.5 rounded-xl bg-[#242424] border border-white/10 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">
                      &ldquo;{item.query}&rdquo;
                    </p>
                    <p className="text-[10px] text-[#A3A3A3] mt-0.5">
                      {formatTimeOnly(item.timestamp)}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] font-bold text-[#FEF08A] bg-[#FEF08A]/15 px-2 py-0.5 rounded-lg border border-[#FDE047]/30 tabular-nums">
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 animate-fadeIn"
          onClick={() => setSelectedCard(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#1f1f1f] border border-white/10 p-6 shadow-2xl space-y-5 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30">
                  <Gift className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Confirm Gift Card Claim
                  </h3>
                  <p className="text-xs text-[#A3A3A3]">
                    Review your points deduction before submitting
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCard(null)}
                className="p-1 rounded-lg text-[#A3A3A3] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-[#242424] border border-white/10 p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#A3A3A3]">Selected Gift Card</span>
                <span className="font-bold text-white">{selectedCard.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#A3A3A3]">Voucher Value</span>
                <span className="font-bold text-[#FEF08A]">
                  {selectedCard.valueLabel || '₹500 Voucher'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#A3A3A3]">Current Balance</span>
                <span className="font-semibold text-white tabular-nums">
                  {totalPoints.toLocaleString()} pts
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#A3A3A3]">Points Deducted</span>
                <span className="font-bold text-rose-400 tabular-nums">
                  -{(Number(selectedCard.pointsRequired) || CLAIM_THRESHOLD_POINTS).toLocaleString()} pts
                </span>
              </div>
              <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                <span className="font-semibold text-[#A3A3A3]">Remaining Balance</span>
                <span className="font-black text-white tabular-nums">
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
                className="px-4 py-2 rounded-xl bg-[#242424] border border-white/10 hover:border-[#a66bff]/50 text-[#A3A3A3] hover:text-white text-xs font-semibold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClaim}
                className="px-4 py-2 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] text-xs font-bold shadow-sm transition cursor-pointer inline-flex items-center gap-1.5"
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
