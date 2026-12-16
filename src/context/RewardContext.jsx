import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { Sparkles, CheckCircle2, X } from 'lucide-react';
import apiClient, { getAuthToken } from '../apiClient';

export const REWARDS_STORAGE_KEY = 'sts_rewards_v1';
export const REWARDS_SESSION_KEY = 'sts_rewards_session_v1';
export const ADMIN_GIFT_CARDS_STORAGE_KEY = 'sts_admin_gift_cards_v1';
export const ADMIN_GIFT_CARDS_VERSION_KEY = 'sts_admin_gift_cards_version';
export const ADMIN_GIFT_CARDS_VERSION = 'v2_margin_tiers';
export const TRIP_REWARD_WALLET_KEY = 'sts_trip_reward_wallet';
export const TRIP_REWARD_PENDING_KEY = 'sts_trip_reward_pending';
export const TRIP_REWARD_META_KEY = 'sts_trip_reward_meta';
export const TRIP_REWARD_MONTHLY_CAPS = {
  free: 100,
  silver: 250,
  gold: 500,
  elite: 1000,
};

export function getActiveTripPlanTier() {
  try {
    let planStr = '';
    const storedSub = localStorage.getItem('sts_active_subscription');
    if (storedSub) {
      const parsed = JSON.parse(storedSub);
      planStr = parsed?.id || parsed?.name || parsed?.tier || '';
    }
    if (!planStr) {
      const storedUser = localStorage.getItem('sts_user');
      if (storedUser) {
        const u = JSON.parse(storedUser);
        planStr = u?.planTier || u?.plan || u?.subscriptionPlan || u?.subscription_tier || '';
      }
    }
    const lower = String(planStr || '').toLowerCase();
    if (lower.includes('elite')) return 'elite';
    if (lower.includes('gold')) return 'gold';
    if (lower.includes('silver')) return 'silver';
  } catch {}
  return 'free';
}
export const POINTS_PER_SEARCH = 3;
export const MAX_SEARCHES_PER_DAY = 20;
export const MAX_POINTS_PER_DAY = POINTS_PER_SEARCH * MAX_SEARCHES_PER_DAY; // 60
export const POINTS_PER_MODULE_VISIT = 5;
export const CLAIM_THRESHOLD_POINTS = 7000;
export const MIN_REDEEM_THRESHOLD_POINTS = 3500;
export const TIER_1_COUPON_POINTS = 3500;
export const TIER_2_LIFESTYLE_POINTS = 7000;
export const TIER_3_PREMIUM_POINTS = 10000;
export const WEEKLY_STREAK_DAYS = 7;
export const WEEKLY_STREAK_BONUS_POINTS = 100;
export const TWELVE_WEEK_MILESTONE = 12;
export const TWELVE_WEEK_STREAK_DAYS = WEEKLY_STREAK_DAYS * TWELVE_WEEK_MILESTONE; // 84
export const TWELVE_WEEK_MEGA_BONUS_POINTS = 1000;

export const DAILY_MODULE_QUESTS = [
  {
    id: 'dashboard',
    aliases: ['dashboard'],
    name: 'Dashboard',
    nameKey: 'dashboard',
    title: 'Go to Dashboard',
    points: POINTS_PER_MODULE_VISIT,
  },
  {
    id: 'financial_intelligence',
    aliases: ['financial_intelligence', 'financial-intelligence'],
    name: 'Financial Intelligence',
    nameKey: 'financial_intelligence',
    title: 'Go to Financial Intelligence',
    points: POINTS_PER_MODULE_VISIT,
  },
  {
    id: 'ai_financial_assistant',
    aliases: ['ai_financial_assistant', 'ai-financial-assistant', 'ai_chatbot', 'ai-chatbot'],
    name: 'AI Financial Assistant',
    nameKey: 'ai_financial_assistant',
    title: 'Go to AI Financial Assistant',
    points: POINTS_PER_MODULE_VISIT,
  },
  {
    id: 'segregation',
    aliases: ['segregation', 'expenses'],
    name: 'Income & Expense',
    nameKey: 'sidebar_income_expense',
    title: 'Go to Income & Expense',
    points: POINTS_PER_MODULE_VISIT,
  },
  {
    id: 'split_collect',
    aliases: ['split_collect', 'split-collect'],
    name: 'Split & Collect',
    nameKey: 'split_collect',
    title: 'Go to Split & Collect',
    points: POINTS_PER_MODULE_VISIT,
  },
  {
    id: 'goal_target',
    aliases: ['goal_target', 'goal-target'],
    name: 'Goal Target',
    nameKey: 'goal_target',
    title: 'Go to Goal Target',
    points: POINTS_PER_MODULE_VISIT,
  },
  {
    id: 'bills_reminders',
    aliases: ['bills_reminders', 'bill-reminder', 'bills-reminders'],
    name: 'Bill & Reminder',
    nameKey: 'bills_reminders',
    title: 'Go to Bill & Reminder',
    points: POINTS_PER_MODULE_VISIT,
  },
  {
    id: 'income-streams',
    aliases: ['income-streams', 'income_streams'],
    name: 'Income Streams',
    nameKey: 'income_streams',
    title: 'Go to Income Streams',
    points: POINTS_PER_MODULE_VISIT,
  },
  {
    id: 'organisation_maintainer',
    aliases: ['organisation_maintainer', 'organisation-maintainer'],
    name: 'Organisation Maintainer',
    nameKey: 'organisation_maintainer',
    title: 'Go to Organisation Maintainer',
    points: POINTS_PER_MODULE_VISIT,
  },
  {
    id: 'business_plan',
    aliases: ['business_plan', 'business-plan'],
    name: 'Billing & POS',
    nameKey: 'business_plan',
    title: 'Go to Billing & POS',
    points: POINTS_PER_MODULE_VISIT,
  },
  {
    id: 'tourist_travel_budget',
    aliases: ['tourist_travel_budget', 'tourist-travel-budget'],
    name: 'Tourist & Travel Budget',
    nameKey: 'tourist_travel_budget',
    title: 'Go to Tourist & Travel Budget',
    points: POINTS_PER_MODULE_VISIT,
  },
  {
    id: 'contact_us',
    aliases: ['contact_us', 'contact'],
    name: 'Contact Us',
    nameKey: 'contact_us',
    title: 'Go to Contact Us',
    points: POINTS_PER_MODULE_VISIT,
  },
  {
    id: 'settings',
    aliases: ['settings'],
    name: 'Settings',
    nameKey: 'settings',
    title: 'Go to Settings',
    points: POINTS_PER_MODULE_VISIT,
  },
];

export function getVisibleDailyQuests(planOverride) {
  let activePlan = 'gold';
  try {
    let planStr = planOverride;
    if (!planStr) {
      const storedSub = localStorage.getItem('sts_active_subscription');
      if (storedSub) {
        const parsed = JSON.parse(storedSub);
        planStr = parsed?.id || parsed?.name || '';
      }
    }
    const lower = String(planStr || '').toLowerCase();
    if (lower.includes('silver')) activePlan = 'silver';
    else if (lower.includes('elite')) activePlan = 'elite';
    else activePlan = 'gold';
  } catch {}

  return DAILY_MODULE_QUESTS.filter((quest) => {
    if (activePlan !== 'elite' && (quest.id === 'financial_intelligence' || quest.id === 'income-streams')) {
      return false;
    }
    if (activePlan === 'silver') {
      return [
        'dashboard',
        'segregation',
        'split_collect',
        'goal_target',
        'bills_reminders',
        'business_plan',
        'tourist_travel_budget',
        'contact_us',
        'settings',
      ].includes(quest.id);
    }
    return true;
  });
}

export const MAX_MODULE_POINTS_PER_DAY =
  DAILY_MODULE_QUESTS.length * POINTS_PER_MODULE_VISIT;

export function resolveModuleQuest(tabId) {
  if (!tabId || typeof tabId !== 'string') return null;
  const normalized = tabId.trim().toLowerCase();
  return (
    DAILY_MODULE_QUESTS.find(
      (q) => q.id.toLowerCase() === normalized || q.aliases.includes(normalized)
    ) || null
  );
}

export const DEFAULT_ADMIN_GIFT_CARDS = [
  // Tier 1: 3,500 pts — Co-Pay Coupons (₹150 off ₹500)
  {
    id: 'gc-copay-dining-150',
    name: 'Dining Co-Pay Coupon',
    brand: 'Swiggy / Zomato',
    badgeText: 'CPY',
    category: 'Co-Pay Coupons',
    tier: 'tier_1_3500',
    tierLabel: 'Tier 1 • Co-Pay Coupon',
    valueLabel: '₹150 off ₹500',
    pointsRequired: 3500,
    redemptionLimit: 'none',
    redemptionLimitLabel: 'No cooldown limit',
    accentClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    description: 'Instant ₹150 co-pay discount on partner dining orders of ₹500 or more.',
  },
  {
    id: 'gc-copay-leisure-150',
    name: 'Turf & Gaming Co-Pay Coupon',
    brand: 'Playo / Arcade',
    badgeText: 'TRG',
    category: 'Co-Pay Coupons',
    tier: 'tier_1_3500',
    tierLabel: 'Tier 1 • Co-Pay Coupon',
    valueLabel: '₹150 off ₹500',
    pointsRequired: 3500,
    redemptionLimit: 'none',
    redemptionLimitLabel: 'No cooldown limit',
    accentClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    description: 'Save ₹150 on group turf bookings, bowling, and gaming sessions above ₹500.',
  },
  // Tier 2: 7,000 pts — Dining, Gaming, Turf & Lifestyle ₹500 vouchers (1/month limit)
  {
    id: 'gc-swiggy-500',
    name: 'Swiggy Money Voucher',
    brand: 'Swiggy',
    badgeText: 'SWG',
    category: 'Dining',
    tier: 'tier_2_7000',
    tierLabel: 'Tier 2 • Dining, Gaming, Turf & Lifestyle',
    valueLabel: '₹500 Voucher',
    pointsRequired: 7000,
    redemptionLimit: 'monthly',
    redemptionLimitLabel: '1/month limit',
    accentClass: 'bg-[#FEF08A]/15 text-[#FEF08A] border-[#FDE047]/30',
    description: 'Instant wallet credit for Swiggy dining and Instamart orders (max 1 Tier 2 voucher/month).',
  },
  {
    id: 'gc-zomato-500',
    name: 'Zomato Gift Voucher',
    brand: 'Zomato',
    badgeText: 'ZMT',
    category: 'Dining',
    tier: 'tier_2_7000',
    tierLabel: 'Tier 2 • Dining, Gaming, Turf & Lifestyle',
    valueLabel: '₹500 Voucher',
    pointsRequired: 7000,
    redemptionLimit: 'monthly',
    redemptionLimitLabel: '1/month limit',
    accentClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    description: 'Valid for online ordering and dining out payments across Zomato (max 1 Tier 2 voucher/month).',
  },
  {
    id: 'gc-gaming-500',
    name: 'Gaming & Arcade ₹500 Pass',
    brand: 'Steam / PlayStation',
    badgeText: 'GAM',
    category: 'Gaming',
    tier: 'tier_2_7000',
    tierLabel: 'Tier 2 • Dining, Gaming, Turf & Lifestyle',
    valueLabel: '₹500 Voucher',
    pointsRequired: 7000,
    redemptionLimit: 'monthly',
    redemptionLimitLabel: '1/month limit',
    accentClass: 'bg-[#a66bff]/15 text-[#a66bff] border-[#a66bff]/30',
    description: 'Redeemable for PC/console store top-ups and partner gaming lounges (max 1 Tier 2 voucher/month).',
  },
  {
    id: 'gc-turf-500',
    name: 'Turf & Sports Arena Voucher',
    brand: 'Playo / Turf',
    badgeText: 'TRF',
    category: 'Turf',
    tier: 'tier_2_7000',
    tierLabel: 'Tier 2 • Dining, Gaming, Turf & Lifestyle',
    valueLabel: '₹500 Voucher',
    pointsRequired: 7000,
    redemptionLimit: 'monthly',
    redemptionLimitLabel: '1/month limit',
    accentClass: 'bg-[#a66bff]/15 text-[#a66bff] border-[#a66bff]/30',
    description: 'Book box cricket, football turf, or badminton courts with your crew (max 1 Tier 2 voucher/month).',
  },
  {
    id: 'gc-myntra-500',
    name: 'Myntra Lifestyle Voucher',
    brand: 'Myntra',
    badgeText: 'MYN',
    category: 'Lifestyle',
    tier: 'tier_2_7000',
    tierLabel: 'Tier 2 • Dining, Gaming, Turf & Lifestyle',
    valueLabel: '₹500 Voucher',
    pointsRequired: 7000,
    redemptionLimit: 'monthly',
    redemptionLimitLabel: '1/month limit',
    accentClass: 'bg-[#FEF08A]/15 text-[#FEF08A] border-[#FDE047]/30',
    description: 'Shop apparel, footwear, and lifestyle accessories (max 1 Tier 2 voucher/month).',
  },
  {
    id: 'gc-bookmyshow-500',
    name: 'BookMyShow Lifestyle Voucher',
    brand: 'BookMyShow',
    badgeText: 'BMS',
    category: 'Lifestyle',
    tier: 'tier_2_7000',
    tierLabel: 'Tier 2 • Dining, Gaming, Turf & Lifestyle',
    valueLabel: '₹500 Voucher',
    pointsRequired: 7000,
    redemptionLimit: 'monthly',
    redemptionLimitLabel: '1/month limit',
    accentClass: 'bg-[#a66bff]/15 text-[#a66bff] border-[#a66bff]/30',
    description: 'Book movie tickets, concerts, and live events nationwide (max 1 Tier 2 voucher/month).',
  },
  // Tier 3: 10,000 pts — Amazon Pay / Flipkart ₹500 vouchers (1/quarter limit)
  {
    id: 'gc-amazon-500',
    name: 'Amazon Pay Gift Card',
    brand: 'Amazon',
    badgeText: 'AMZ',
    category: 'Shopping & Pay',
    tier: 'tier_3_10000',
    tierLabel: 'Tier 3 • Amazon Pay / Flipkart',
    valueLabel: '₹500 Voucher',
    pointsRequired: 10000,
    redemptionLimit: 'quarterly',
    redemptionLimitLabel: '1/quarter limit',
    accentClass: 'bg-[#FEF08A]/15 text-[#FEF08A] border-[#FDE047]/30',
    description: 'Redeemable across Amazon.in purchases, utility bills, and Amazon Pay (max 1 Tier 3 voucher/quarter).',
  },
  {
    id: 'gc-flipkart-500',
    name: 'Flipkart Gift Card',
    brand: 'Flipkart',
    badgeText: 'FK',
    category: 'Shopping & Pay',
    tier: 'tier_3_10000',
    tierLabel: 'Tier 3 • Amazon Pay / Flipkart',
    valueLabel: '₹500 Voucher',
    pointsRequired: 10000,
    redemptionLimit: 'quarterly',
    redemptionLimitLabel: '1/quarter limit',
    accentClass: 'bg-[#a66bff]/15 text-[#a66bff] border-[#a66bff]/30',
    description: 'Applicable on electronics, groceries, fashion, and lifestyle on Flipkart (max 1 Tier 3 voucher/quarter).',
  },
];

function getCalendarMonthKey(dateInput = new Date()) {
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function getCalendarQuarterKey(dateInput = new Date()) {
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '';
  const q = Math.floor(d.getMonth() / 3) + 1;
  return `${d.getFullYear()}-Q${q}`;
}

export function normalizeGiftCardMetadata(card, idx = 0) {
  const pointsRequired = Number(card?.pointsRequired) || CLAIM_THRESHOLD_POINTS;
  const inferredTier =
    card?.tier ||
    (pointsRequired <= 3500
      ? 'tier_1_3500'
      : pointsRequired >= 10000
        ? 'tier_3_10000'
        : 'tier_2_7000');
  const inferredLimit =
    card?.redemptionLimit ||
    (inferredTier === 'tier_3_10000'
      ? 'quarterly'
      : inferredTier === 'tier_2_7000'
        ? 'monthly'
        : 'none');
  const inferredLimitLabel =
    card?.redemptionLimitLabel ||
    (inferredLimit === 'quarterly'
      ? '1/quarter limit'
      : inferredLimit === 'monthly'
        ? '1/month limit'
        : 'No cooldown limit');
  return {
    ...card,
    id: card?.id || `gc-admin-${idx}`,
    pointsRequired,
    tier: inferredTier,
    redemptionLimit: inferredLimit,
    redemptionLimitLabel: inferredLimitLabel,
  };
}

export function getCardRedemptionEligibility(card, claimHistory = [], totalPoints = 0) {
  if (!card) {
    return { canClaim: false, reason: 'invalid', message: 'Invalid voucher selected.' };
  }
  const normalized = normalizeGiftCardMetadata(card);
  const required = normalized.pointsRequired;
  const history = Array.isArray(claimHistory) ? claimHistory : [];
  const now = new Date();
  const currentMonth = getCalendarMonthKey(now);
  const currentQuarter = getCalendarQuarterKey(now);

  if (normalized.redemptionLimit === 'monthly') {
    const usedThisMonth = history.some((entry) => {
      if (!entry?.date) return false;
      const entryMonth = getCalendarMonthKey(entry.date);
      if (entryMonth !== currentMonth) return false;
      const entryTier =
        entry.tier ||
        (Number(entry.pointsUsed) === 7000 ? 'tier_2_7000' : '');
      return entryTier === 'tier_2_7000' || entry.redemptionLimit === 'monthly' || entry.cardId === normalized.id;
    });
    if (usedThisMonth) {
      return {
        canClaim: false,
        reason: 'monthly_limit',
        message: '1/month limit reached for Dining, Gaming, Turf & Lifestyle ₹500 vouchers.',
      };
    }
  }

  if (normalized.redemptionLimit === 'quarterly') {
    const usedThisQuarter = history.some((entry) => {
      if (!entry?.date) return false;
      const entryQuarter = getCalendarQuarterKey(entry.date);
      if (entryQuarter !== currentQuarter) return false;
      const entryTier =
        entry.tier ||
        (Number(entry.pointsUsed) >= 10000 ? 'tier_3_10000' : '');
      return entryTier === 'tier_3_10000' || entry.redemptionLimit === 'quarterly' || entry.cardId === normalized.id;
    });
    if (usedThisQuarter) {
      return {
        canClaim: false,
        reason: 'quarterly_limit',
        message: '1/quarter limit reached for Amazon Pay / Flipkart ₹500 vouchers.',
      };
    }
  }

  if (totalPoints < required) {
    return {
      canClaim: false,
      reason: 'insufficient_points',
      message: `Need ${required.toLocaleString()} pts`,
    };
  }

  return { canClaim: true, reason: 'eligible', message: 'Ready to claim' };
}

export function getTodayDateKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateKeyToUtcMs(dateKey) {
  if (!dateKey || typeof dateKey !== 'string') return null;
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => isNaN(n))) return null;
  return Date.UTC(parts[0], parts[1] - 1, parts[2]);
}

function getDayDifference(fromKey, toKey) {
  const fromMs = parseDateKeyToUtcMs(fromKey);
  const toMs = parseDateKeyToUtcMs(toKey);
  if (fromMs === null || toMs === null) return null;
  return Math.round((toMs - fromMs) / 86400000);
}

function loadSessionClaimedModules(todayKey = getTodayDateKey()) {
  try {
    const raw = sessionStorage.getItem(REWARDS_SESSION_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (parsed && parsed.dateKey === todayKey && Array.isArray(parsed.claimedModules)) {
      return parsed.claimedModules;
    }
    sessionStorage.setItem(
      REWARDS_SESSION_KEY,
      JSON.stringify({ dateKey: todayKey, claimedModules: [] })
    );
  } catch (err) {
    console.warn('Unable to read sessionStorage reward guard:', err);
  }
  return [];
}

function saveSessionClaimedModules(dateKey, claimedModules) {
  try {
    sessionStorage.setItem(
      REWARDS_SESSION_KEY,
      JSON.stringify({ dateKey, claimedModules })
    );
  } catch (err) {
    console.warn('Unable to write sessionStorage reward guard:', err);
  }
}

function createInitialRewardState(dateKey = getTodayDateKey()) {
  return {
    totalPoints: 0,
    dateKey,
    searchesToday: 0,
    pointsToday: 0,
    searchedQueriesToday: [],
    recentSearchesToday: [],
    claimedModulesToday: [],
    modulePointsToday: 0,
    claimHistory: [],
    currentStreakDays: 0,
    bestStreakDays: 0,
    awardedWeeks: [],
    lastStreakCompletedDate: null,
    streakBonusLog: [],
  };
}

function normalizeStreakFields(raw, todayKey) {
  const lastStreakCompletedDate =
    typeof raw.lastStreakCompletedDate === 'string' && raw.lastStreakCompletedDate.trim()
      ? raw.lastStreakCompletedDate.trim()
      : null;
  const bestStreakDays = Math.max(0, Number(raw.bestStreakDays) || 0);
  const streakBonusLog = Array.isArray(raw.streakBonusLog) ? raw.streakBonusLog : [];

  let currentStreakDays = Math.max(0, Number(raw.currentStreakDays) || 0);
  let awardedWeeks = Array.isArray(raw.awardedWeeks)
    ? Array.from(
        new Set(
          raw.awardedWeeks
            .map((w) => Number(w))
            .filter((w) => Number.isInteger(w) && w > 0)
        )
      )
    : [];

  if (!lastStreakCompletedDate) {
    currentStreakDays = 0;
    awardedWeeks = [];
  } else {
    const gap = getDayDifference(lastStreakCompletedDate, todayKey);
    // If more than 1 calendar day has passed since the last qualified day, the streak was broken
    if (gap === null || gap > 1 || gap < 0) {
      currentStreakDays = 0;
      awardedWeeks = [];
    }
  }

  return {
    currentStreakDays,
    bestStreakDays: Math.max(bestStreakDays, currentStreakDays),
    awardedWeeks,
    lastStreakCompletedDate,
    streakBonusLog,
  };
}

function evaluateDailyStreakProgress(state) {
  const todayKey = state.dateKey || getTodayDateKey();
  const searchCountToday = Math.max(0, Number(state.searchesToday) || 0);
  const moduleVisitCountToday = Array.isArray(state.claimedModulesToday)
    ? state.claimedModulesToday.length
    : 0;

  const isDualConditionMet = searchCountToday >= 1 && moduleVisitCountToday >= 1;
  if (!isDualConditionMet || state.lastStreakCompletedDate === todayKey) {
    return { nextState: state, streakToast: null, bonusPointsAwarded: 0 };
  }

  const gap = state.lastStreakCompletedDate
    ? getDayDifference(state.lastStreakCompletedDate, todayKey)
    : null;

  const isConsecutiveDay = gap === 1;
  const nextStreakDays = isConsecutiveDay
    ? (Math.max(0, Number(state.currentStreakDays) || 0) + 1)
    : 1;
  const nextBestStreakDays = Math.max(
    Number(state.bestStreakDays) || 0,
    nextStreakDays
  );

  let nextAwardedWeeks = isConsecutiveDay
    ? [...(Array.isArray(state.awardedWeeks) ? state.awardedWeeks : [])]
    : [];
  let nextStreakBonusLog = Array.isArray(state.streakBonusLog)
    ? [...state.streakBonusLog]
    : [];
  let bonusPointsAwarded = 0;
  let streakToast = null;

  if (nextStreakDays > 0 && nextStreakDays % WEEKLY_STREAK_DAYS === 0) {
    const completedWeek = nextStreakDays / WEEKLY_STREAK_DAYS;
    if (!nextAwardedWeeks.includes(completedWeek)) {
      nextAwardedWeeks.push(completedWeek);
      if (completedWeek === TWELVE_WEEK_MILESTONE) {
        bonusPointsAwarded = TWELVE_WEEK_MEGA_BONUS_POINTS;
        const logLabel =
          '12-Week Continuous Streak (84 Days) Mega Bonus (+1,000 pts)';
        streakToast =
          '🏆 12-Week Continuous Streak (84 Days)! +1,000 Mega Bonus Points earned!';
        nextStreakBonusLog = [
          {
            id: `sb-${Date.now()}-w${completedWeek}`,
            week: completedWeek,
            streakDays: nextStreakDays,
            points: TWELVE_WEEK_MEGA_BONUS_POINTS,
            label: logLabel,
            timestamp: new Date().toISOString(),
          },
          ...nextStreakBonusLog,
        ].slice(0, 30);
      } else {
        bonusPointsAwarded = WEEKLY_STREAK_BONUS_POINTS;
        const logLabel = `Week ${completedWeek} Continuous Streak (${nextStreakDays} Days) Bonus (+100 pts)`;
        streakToast = `🔥 Week ${completedWeek} Streak (${nextStreakDays} Days)! +100 Bonus Points earned!`;
        nextStreakBonusLog = [
          {
            id: `sb-${Date.now()}-w${completedWeek}`,
            week: completedWeek,
            streakDays: nextStreakDays,
            points: WEEKLY_STREAK_BONUS_POINTS,
            label: logLabel,
            timestamp: new Date().toISOString(),
          },
          ...nextStreakBonusLog,
        ].slice(0, 30);
      }
    }
  }

  return {
    nextState: {
      ...state,
      totalPoints: Math.max(0, Number(state.totalPoints) || 0) + bonusPointsAwarded,
      currentStreakDays: nextStreakDays,
      bestStreakDays: nextBestStreakDays,
      awardedWeeks: nextAwardedWeeks,
      lastStreakCompletedDate: todayKey,
      streakBonusLog: nextStreakBonusLog,
    },
    streakToast,
    bonusPointsAwarded,
  };
}

function normalizeRewardState(raw) {
  const todayKey = getTodayDateKey();
  if (!raw || typeof raw !== 'object') {
    saveSessionClaimedModules(todayKey, []);
    return createInitialRewardState(todayKey);
  }

  const totalPoints = Math.max(0, Number(raw.totalPoints) || 0);
  const claimHistory = Array.isArray(raw.claimHistory) ? raw.claimHistory : [];
  const streakFields = normalizeStreakFields(raw, todayKey);

  if (raw.dateKey !== todayKey) {
    saveSessionClaimedModules(todayKey, []);
    return {
      totalPoints,
      dateKey: todayKey,
      searchesToday: 0,
      pointsToday: 0,
      searchedQueriesToday: [],
      recentSearchesToday: [],
      claimedModulesToday: [],
      modulePointsToday: 0,
      claimHistory,
      ...streakFields,
    };
  }

  const searchedQueriesToday = Array.isArray(raw.searchedQueriesToday)
    ? raw.searchedQueriesToday
    : [];
  const recentSearchesToday = Array.isArray(raw.recentSearchesToday)
    ? raw.recentSearchesToday
    : [];
  const searchesToday = Math.min(
    MAX_SEARCHES_PER_DAY,
    Math.max(0, Number(raw.searchesToday) || 0)
  );
  const pointsToday = Math.min(
    MAX_POINTS_PER_DAY,
    Math.max(0, Number(raw.pointsToday) || searchesToday * POINTS_PER_SEARCH)
  );

  const validQuestIds = new Set(DAILY_MODULE_QUESTS.map((q) => q.id));
  const rawClaimedModules = Array.isArray(raw.claimedModulesToday)
    ? raw.claimedModulesToday.filter((id) => validQuestIds.has(id))
    : [];
  const sessionClaimed = loadSessionClaimedModules(todayKey).filter((id) =>
    validQuestIds.has(id)
  );
  const claimedModulesToday = Array.from(
    new Set([...rawClaimedModules, ...sessionClaimed])
  );
  const modulePointsToday = Math.min(
    MAX_MODULE_POINTS_PER_DAY,
    claimedModulesToday.length * POINTS_PER_MODULE_VISIT
  );

  saveSessionClaimedModules(todayKey, claimedModulesToday);

  return {
    totalPoints,
    dateKey: todayKey,
    searchesToday,
    pointsToday,
    searchedQueriesToday,
    recentSearchesToday,
    claimedModulesToday,
    modulePointsToday,
    claimHistory,
    ...streakFields,
  };
}

function loadRewardState() {
  try {
    const stored = localStorage.getItem(REWARDS_STORAGE_KEY);
    if (stored) {
      return normalizeRewardState(JSON.parse(stored));
    }
  } catch (err) {
    console.warn('Unable to read sts_rewards_v1:', err);
  }
  return createInitialRewardState();
}

function loadAdminGiftCards() {
  try {
    const version = localStorage.getItem(ADMIN_GIFT_CARDS_VERSION_KEY);
    const stored = localStorage.getItem(ADMIN_GIFT_CARDS_STORAGE_KEY);
    if (stored && version === ADMIN_GIFT_CARDS_VERSION) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((card, idx) => normalizeGiftCardMetadata(card, idx));
      }
    }
    const defaultIds = new Set(DEFAULT_ADMIN_GIFT_CARDS.map((c) => c.id));
    let customCards = [];
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        customCards = parsed
          .filter((c) => c && c.id && !defaultIds.has(c.id))
          .map((card, idx) => normalizeGiftCardMetadata(card, idx));
      }
    }
    const upgraded = [...DEFAULT_ADMIN_GIFT_CARDS, ...customCards];
    localStorage.setItem(ADMIN_GIFT_CARDS_STORAGE_KEY, JSON.stringify(upgraded));
    localStorage.setItem(ADMIN_GIFT_CARDS_VERSION_KEY, ADMIN_GIFT_CARDS_VERSION);
    return upgraded;
  } catch (err) {
    console.warn('Unable to read sts_admin_gift_cards_v1:', err);
  }
  return DEFAULT_ADMIN_GIFT_CARDS;
}

function loadTripRewardWalletBalance() {
  try {
    const val = Number(localStorage.getItem(TRIP_REWARD_WALLET_KEY) || '0');
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch (err) {
    console.warn('Unable to read sts_trip_reward_wallet:', err);
    return 0;
  }
}

function loadTripRewardPendingPoints() {
  try {
    const val = Number(localStorage.getItem(TRIP_REWARD_PENDING_KEY) || '0');
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

function createDefaultTripRewardMeta() {
  const planTier = getActiveTripPlanTier();
  const monthlyCap = TRIP_REWARD_MONTHLY_CAPS[planTier] || TRIP_REWARD_MONTHLY_CAPS.free;
  return {
    planTier,
    monthlyCap,
    monthlyUsedPoints: 0,
    monthlyRemaining: monthlyCap,
    totalClaimedPoints: 0,
    claimMonth: getTodayDateKey().slice(0, 7),
    claims: [],
  };
}

function loadTripRewardMeta() {
  const defaults = createDefaultTripRewardMeta();
  try {
    const raw = localStorage.getItem(TRIP_REWARD_META_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const planTier = getActiveTripPlanTier();
        const monthlyCap = TRIP_REWARD_MONTHLY_CAPS[planTier] || TRIP_REWARD_MONTHLY_CAPS.free;
        const monthlyUsedPoints = Math.max(0, Number(parsed.monthlyUsedPoints) || 0);
        return {
          ...defaults,
          ...parsed,
          planTier,
          monthlyCap,
          monthlyUsedPoints,
          monthlyRemaining: Math.max(0, monthlyCap - monthlyUsedPoints),
          claims: Array.isArray(parsed.claims) ? parsed.claims : [],
        };
      }
    }
  } catch {}
  return defaults;
}

const RewardContext = createContext({
  totalPoints: 0,
  baseRewardPoints: 0,
  tripRewardWalletBalance: 0,
  tripRewardPendingPoints: 0,
  tripRewardMeta: createDefaultTripRewardMeta(),
  searchesToday: 0,
  pointsToday: 0,
  searchPointsToday: 0,
  searchedQueriesToday: [],
  recentSearchesToday: [],
  claimedModulesToday: [],
  modulePointsToday: 0,
  claimHistory: [],
  currentStreakDays: 0,
  bestStreakDays: 0,
  awardedWeeks: [],
  lastStreakCompletedDate: null,
  streakBonusLog: [],
  giftCards: DEFAULT_ADMIN_GIFT_CARDS,
  recordSearch: () => ({ awarded: false }),
  recordModuleVisit: () => ({ awarded: false }),
  claimGiftCard: () => ({ success: false }),
  refreshRewards: () => {},
});

export function RewardProvider({ children }) {
  const [rewardState, setRewardState] = useState(loadRewardState);
  const [tripRewardWalletBalance, setTripRewardWalletBalance] = useState(loadTripRewardWalletBalance);
  const [tripRewardPendingPoints, setTripRewardPendingPoints] = useState(loadTripRewardPendingPoints);
  const [tripRewardMeta, setTripRewardMeta] = useState(loadTripRewardMeta);
  const [giftCards, setGiftCards] = useState(loadAdminGiftCards);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = 'points') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, type });
    const duration = type === 'streak' ? 4800 : 3200;
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, duration);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const persistState = useCallback((nextState) => {
    try {
      localStorage.setItem(REWARDS_STORAGE_KEY, JSON.stringify(nextState));
      saveSessionClaimedModules(
        nextState.dateKey || getTodayDateKey(),
        nextState.claimedModulesToday || []
      );
      window.dispatchEvent(new Event('sts_rewards_updated'));
    } catch (err) {
      console.warn('Unable to save sts_rewards_v1:', err);
    }
  }, []);

  // Reconcile streak on initial load if today's dual-condition was already satisfied prior to update
  useEffect(() => {
    const current = loadRewardState();
    const { nextState, streakToast } = evaluateDailyStreakProgress(current);
    if (nextState !== current) {
      setRewardState(nextState);
      persistState(nextState);
      if (streakToast) {
        showToast(streakToast, 'streak');
      }
    }
  }, [persistState, showToast]);

  const syncTripRewardSummaryFromBackend = useCallback(async () => {
    try {
      const token = getAuthToken();
      const hasUser = Boolean(localStorage.getItem('sts_user'));
      if (!token && !hasUser) return;
      const planTier = getActiveTripPlanTier();
      const res = await apiClient.get(`/api/splits/rewards/summary?plan=${encodeURIComponent(planTier)}`);
      if (!res.ok) return;
      const json = await res.json();
      if (!json?.success || !json.data) return;

      const summary = json.data;
      const available = Math.max(0, Number(summary.availablePoints) || 0);
      const pending = Math.max(0, Number(summary.pendingPoints) || 0);
      const totalClaimed = Math.max(0, Number(summary.totalClaimedPoints) || 0);
      const monthlyCap = Number(summary.monthlyCap) || TRIP_REWARD_MONTHLY_CAPS[planTier] || 100;
      const monthlyUsedPoints = Math.max(0, Number(summary.monthlyUsedPoints) || 0);
      const monthlyRemaining = Math.max(0, monthlyCap - monthlyUsedPoints);

      const nextMeta = {
        planTier,
        monthlyCap,
        monthlyUsedPoints,
        monthlyRemaining,
        totalClaimedPoints: totalClaimed,
        claimMonth: summary.claimMonth || getTodayDateKey().slice(0, 7),
        claims: Array.isArray(summary.claims) ? summary.claims : [],
      };

      setTripRewardMeta(nextMeta);
      localStorage.setItem(TRIP_REWARD_META_KEY, JSON.stringify(nextMeta));

      if (totalClaimed > 0 || available > 0 || pending > 0) {
        setTripRewardWalletBalance(available);
        setTripRewardPendingPoints(pending);
        localStorage.setItem(TRIP_REWARD_WALLET_KEY, String(available));
        localStorage.setItem(TRIP_REWARD_PENDING_KEY, String(pending));
      }
    } catch {
      // Silent fallback to local cached wallet state
    }
  }, []);

  const refreshRewards = useCallback(() => {
    setRewardState(loadRewardState());
    setGiftCards(loadAdminGiftCards());
    setTripRewardWalletBalance(loadTripRewardWalletBalance());
    setTripRewardPendingPoints(loadTripRewardPendingPoints());
    setTripRewardMeta(loadTripRewardMeta());
    syncTripRewardSummaryFromBackend();
  }, [syncTripRewardSummaryFromBackend]);

  // Sync across tabs or external admin/storage updates
  useEffect(() => {
    const handleStorage = (e) => {
      if (!e.key || e.key === REWARDS_STORAGE_KEY) {
        setRewardState(loadRewardState());
      }
      if (!e.key || e.key === ADMIN_GIFT_CARDS_STORAGE_KEY) {
        setGiftCards(loadAdminGiftCards());
      }
      if (!e.key || e.key === TRIP_REWARD_WALLET_KEY) {
        setTripRewardWalletBalance(loadTripRewardWalletBalance());
      }
      if (!e.key || e.key === TRIP_REWARD_PENDING_KEY) {
        setTripRewardPendingPoints(loadTripRewardPendingPoints());
      }
      if (!e.key || e.key === TRIP_REWARD_META_KEY || e.key === 'sts_active_subscription') {
        setTripRewardMeta(loadTripRewardMeta());
      }
    };
    const handleCustomSync = () => {
      setRewardState(loadRewardState());
      setGiftCards(loadAdminGiftCards());
      setTripRewardWalletBalance(loadTripRewardWalletBalance());
      setTripRewardPendingPoints(loadTripRewardPendingPoints());
      setTripRewardMeta(loadTripRewardMeta());
    };
    const handleTripRewardSync = () => {
      setTripRewardWalletBalance(loadTripRewardWalletBalance());
      setTripRewardPendingPoints(loadTripRewardPendingPoints());
      setTripRewardMeta(loadTripRewardMeta());
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('sts_rewards_updated', handleCustomSync);
    window.addEventListener('sts_admin_gift_cards_updated', handleCustomSync);
    window.addEventListener('sts_trip_reward_updated', handleTripRewardSync);
    window.addEventListener('sts_subscription_changed', handleTripRewardSync);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('sts_rewards_updated', handleCustomSync);
      window.removeEventListener('sts_admin_gift_cards_updated', handleCustomSync);
      window.removeEventListener('sts_trip_reward_updated', handleTripRewardSync);
      window.removeEventListener('sts_subscription_changed', handleTripRewardSync);
    };
  }, []);

  // Ensure daily rollover even if user keeps page open past midnight
  useEffect(() => {
    const interval = setInterval(() => {
      const todayKey = getTodayDateKey();
      setRewardState((prev) => {
        if (prev.dateKey !== todayKey) {
          const rolled = normalizeRewardState(prev);
          persistState(rolled);
          return rolled;
        }
        return prev;
      });
    }, 30000);
    return () => clearInterval(interval);
  }, [persistState]);

  const recordSearch = useCallback(
    (rawQuery) => {
      const trimmed = typeof rawQuery === 'string' ? rawQuery.trim() : '';
      const validCharCount = (
        trimmed.match(/[a-zA-Z0-9\u0B80-\u0BFF\u0900-\u097F\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F]/g) || []
      ).length;
      if (trimmed.length < 2 || validCharCount < 2) {
        return { awarded: false, reason: 'too_short' };
      }

      const normalizedQuery = trimmed.toLowerCase().replace(/\s+/g, ' ');
      const current = loadRewardState();

      if (current.searchesToday >= MAX_SEARCHES_PER_DAY) {
        if (current.dateKey !== rewardState.dateKey) {
          setRewardState(current);
        }
        return { awarded: false, reason: 'daily_cap' };
      }

      if (current.searchedQueriesToday.includes(normalizedQuery)) {
        return { awarded: false, reason: 'duplicate' };
      }

      const nextSearchesToday = current.searchesToday + 1;
      const nextPointsToday = current.pointsToday + POINTS_PER_SEARCH;
      const nextTotalPoints = current.totalPoints + POINTS_PER_SEARCH;

      const entry = {
        id: `sr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        query: trimmed,
        points: POINTS_PER_SEARCH,
        timestamp: new Date().toISOString(),
      };

      const draftState = {
        ...current,
        totalPoints: nextTotalPoints,
        searchesToday: nextSearchesToday,
        pointsToday: nextPointsToday,
        searchedQueriesToday: [normalizedQuery, ...current.searchedQueriesToday],
        recentSearchesToday: [entry, ...current.recentSearchesToday].slice(0, 30),
      };

      const {
        nextState,
        streakToast,
        bonusPointsAwarded,
      } = evaluateDailyStreakProgress(draftState);

      setRewardState(nextState);
      persistState(nextState);

      if (streakToast) {
        showToast(streakToast, 'streak');
      } else {
        showToast(
          `+${POINTS_PER_SEARCH} Reward Points! (${nextSearchesToday}/${MAX_SEARCHES_PER_DAY} searches today)`,
          'points'
        );
      }

      return {
        awarded: true,
        pointsAdded: POINTS_PER_SEARCH + bonusPointsAwarded,
        searchesToday: nextSearchesToday,
        totalPoints: nextState.totalPoints,
        currentStreakDays: nextState.currentStreakDays,
      };
    },
    [persistState, rewardState.dateKey, showToast]
  );

  const recordModuleVisit = useCallback(
    (tabId) => {
      const quest = resolveModuleQuest(tabId);
      if (!quest) {
        return { awarded: false, reason: 'unknown_module' };
      }

      const todayKey = getTodayDateKey();
      const current = loadRewardState();
      const sessionClaimed = loadSessionClaimedModules(todayKey);

      if (
        current.claimedModulesToday.includes(quest.id) ||
        sessionClaimed.includes(quest.id)
      ) {
        const { nextState, streakToast } = evaluateDailyStreakProgress(current);
        if (nextState !== current) {
          setRewardState(nextState);
          persistState(nextState);
          if (streakToast) {
            showToast(streakToast, 'streak');
          }
        } else if (current.dateKey !== rewardState.dateKey) {
          setRewardState(current);
        }
        return { awarded: false, reason: 'already_claimed_today', quest };
      }

      const nextClaimedModules = [...current.claimedModulesToday, quest.id];
      const nextModulePoints = Math.min(
        MAX_MODULE_POINTS_PER_DAY,
        nextClaimedModules.length * POINTS_PER_MODULE_VISIT
      );
      const nextTotalPoints = current.totalPoints + POINTS_PER_MODULE_VISIT;

      const draftState = {
        ...current,
        dateKey: todayKey,
        totalPoints: nextTotalPoints,
        claimedModulesToday: nextClaimedModules,
        modulePointsToday: nextModulePoints,
      };

      const {
        nextState,
        streakToast,
        bonusPointsAwarded,
      } = evaluateDailyStreakProgress(draftState);

      setRewardState(nextState);
      persistState(nextState);

      if (streakToast) {
        showToast(streakToast, 'streak');
      } else {
        showToast(
          `+${POINTS_PER_MODULE_VISIT} Reward Points! ${quest.name} daily check-in bonus earned.`,
          'module'
        );
      }

      return {
        awarded: true,
        pointsAdded: POINTS_PER_MODULE_VISIT + bonusPointsAwarded,
        quest,
        claimedModulesToday: nextClaimedModules,
        modulePointsToday: nextModulePoints,
        totalPoints: nextState.totalPoints,
        currentStreakDays: nextState.currentStreakDays,
      };
    },
    [persistState, rewardState.dateKey, showToast]
  );

  // Allow any search submission handler across the app to dispatch 'sts_search_submitted'
  useEffect(() => {
    const handleSearchEvent = (e) => {
      const query = e?.detail?.query;
      if (typeof query === 'string') {
        recordSearch(query);
      }
    };
    window.addEventListener('sts_search_submitted', handleSearchEvent);
    return () => window.removeEventListener('sts_search_submitted', handleSearchEvent);
  }, [recordSearch]);

  const claimGiftCard = useCallback(
    (card) => {
      if (!card) return { success: false, message: 'Invalid gift card selected.' };
      const normalizedCard = normalizeGiftCardMetadata(card);
      const requiredPoints = normalizedCard.pointsRequired;
      const current = loadRewardState();
      const currentWallet = loadTripRewardWalletBalance();
      const combinedTotalPoints = current.totalPoints + currentWallet;

      const eligibility = getCardRedemptionEligibility(
        normalizedCard,
        current.claimHistory,
        combinedTotalPoints
      );
      if (!eligibility.canClaim) {
        return {
          success: false,
          message: eligibility.message,
        };
      }

      const claimEntry = {
        id: `claim-${Date.now()}`,
        date: new Date().toISOString(),
        cardId: normalizedCard.id,
        cardName: normalizedCard.name,
        brand: normalizedCard.brand || normalizedCard.name,
        valueLabel: normalizedCard.valueLabel || 'Gift Voucher',
        tier: normalizedCard.tier,
        redemptionLimit: normalizedCard.redemptionLimit,
        pointsUsed: requiredPoints,
        status: normalizedCard.preIssuedCode ? 'Issued' : 'Pending Admin Approval',
        voucherCode: normalizedCard.preIssuedCode || null,
      };

      const pointsFromRewards = Math.min(current.totalPoints, requiredPoints);
      const remainingToDeduct = requiredPoints - pointsFromRewards;
      const nextWallet = Math.max(0, currentWallet - remainingToDeduct);

      const nextState = {
        ...current,
        totalPoints: Math.max(0, current.totalPoints - pointsFromRewards),
        claimHistory: [claimEntry, ...current.claimHistory],
      };

      if (remainingToDeduct > 0) {
        try {
          localStorage.setItem(TRIP_REWARD_WALLET_KEY, String(nextWallet));
          setTripRewardWalletBalance(nextWallet);
          window.dispatchEvent(new Event('sts_trip_reward_updated'));
        } catch (err) {
          console.warn('Unable to update sts_trip_reward_wallet:', err);
        }
      }

      setRewardState(nextState);
      persistState(nextState);
      showToast(
        `Claim submitted for ${card.name} (${requiredPoints.toLocaleString()} pts deducted).`,
        'claim'
      );

      return { success: true, claim: claimEntry };
    },
    [persistState, showToast]
  );

  const combinedTotalPoints = rewardState.totalPoints + tripRewardWalletBalance;

  return (
      <RewardContext.Provider
      value={{
        totalPoints: combinedTotalPoints,
        baseRewardPoints: rewardState.totalPoints,
        tripRewardWalletBalance,
        tripRewardPendingPoints,
        tripRewardMeta,
        searchesToday: rewardState.searchesToday,
        pointsToday: rewardState.pointsToday,
        searchPointsToday: rewardState.pointsToday,
        searchedQueriesToday: rewardState.searchedQueriesToday,
        recentSearchesToday: rewardState.recentSearchesToday,
        claimedModulesToday: rewardState.claimedModulesToday,
        modulePointsToday: rewardState.modulePointsToday,
        claimHistory: rewardState.claimHistory,
        currentStreakDays: rewardState.currentStreakDays,
        bestStreakDays: rewardState.bestStreakDays,
        awardedWeeks: rewardState.awardedWeeks,
        lastStreakCompletedDate: rewardState.lastStreakCompletedDate,
        streakBonusLog: rewardState.streakBonusLog,
        giftCards,
        recordSearch,
        recordModuleVisit,
        claimGiftCard,
        refreshRewards,
      }}
    >
      {children}

      {/* Non-intrusive Reward Points Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[60] max-w-sm pointer-events-auto animate-fadeIn"
        >
          <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#1f1f1f] border border-[#FDE047]/30 shadow-lg text-white">
            <div className="w-7 h-7 rounded-lg bg-[#FEF08A]/15 text-[#FEF08A] flex items-center justify-center shrink-0">
              {toast.type === 'claim' ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
            </div>
            <span className="text-xs font-semibold text-white">
              {toast.message}
            </span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-1 p-0.5 rounded-md text-[#A3A3A3] hover:text-white transition cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </RewardContext.Provider>
  );
}

export function useRewards() {
  return useContext(RewardContext);
}

export default RewardContext;
