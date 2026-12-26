import React, { useState, useEffect, useRef } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function Sidebar({ activeTab, setActiveTab, backendHealth, currentUser }) {
  const navScrollRef = useRef(null);

  useEffect(() => {
    if (navScrollRef.current) {
      navScrollRef.current.scrollTop = 0;
    }
  }, []);
  let t = (key, fallback) => fallback || key;
  try {
    const lang = useLanguage();
    if (lang && typeof lang.t === 'function') {
      t = lang.t;
    }
  } catch (err) {
    console.warn('Sidebar LanguageContext fallback:', err);
  }

  const getNormalizedPlan = () => {
    try {
      const userPlan = currentUser?.subscription?.name || currentUser?.subscription?.id || currentUser?.subscription || currentUser?.plan;
      if (typeof userPlan === 'string') {
        const lower = userPlan.toLowerCase();
        if (lower.includes('student') || lower.includes('silver')) return 'student';
        if (lower.includes('family') || lower.includes('elite')) return 'family';
        if (lower.includes('single') || lower.includes('gold')) return 'single';
      }
      const stored = localStorage.getItem('sts_active_subscription');
      if (stored) {
        const parsed = JSON.parse(stored);
        const str = (parsed?.id || parsed?.name || '').toLowerCase();
        if (str.includes('student') || str.includes('silver')) return 'student';
        if (str.includes('family') || str.includes('elite')) return 'family';
        if (str.includes('single') || str.includes('gold')) return 'single';
      }
    } catch (e) {
      console.warn('Sidebar plan check:', e);
    }
    return 'family';
  };

  const getPlanDisplayName = () => {
    try {
      const userPlan = currentUser?.subscription?.name || currentUser?.subscription?.id || currentUser?.subscription || currentUser?.plan;
      if (typeof userPlan === 'string') {
        const lower = userPlan.toLowerCase();
        if (lower.includes('student') || lower.includes('silver')) return 'STUDENT';
        if (lower.includes('family') || lower.includes('elite')) return 'FAMILY';
        if (lower.includes('single') || lower.includes('gold')) return 'SINGLE';
      }
      const stored = localStorage.getItem('sts_active_subscription');
      if (stored) {
        const parsed = JSON.parse(stored);
        const str = (parsed?.id || parsed?.name || '').toLowerCase();
        if (str.includes('student') || str.includes('silver')) return 'STUDENT';
        if (str.includes('family') || str.includes('elite')) return 'FAMILY';
        if (str.includes('single') || str.includes('gold')) return 'SINGLE';
      }
    } catch (e) {
      console.warn('Sidebar plan display check:', e);
    }
    return 'FAMILY';
  };

  const calculateDaysLeft = () => {
    try {
      const stored = localStorage.getItem('sts_active_subscription');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (typeof parsed?.daysLeft === 'number') {
          return Math.max(0, parsed.daysLeft);
        }
        if (parsed?.activatedAt) {
          const activatedTime = new Date(parsed.activatedAt).getTime();
          if (!isNaN(activatedTime)) {
            const diffMs = Date.now() - activatedTime;
            const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
            return Math.max(0, 30 - diffDays);
          }
        }
      }
    } catch (e) {
      console.warn('Error calculating days left in Sidebar:', e);
    }
    return 30;
  };

  const [activePlan, setActivePlan] = useState(getNormalizedPlan);
  const [planDisplayName, setPlanDisplayName] = useState(getPlanDisplayName);
  const [daysLeft, setDaysLeft] = useState(calculateDaysLeft);

  useEffect(() => {
    setActivePlan(getNormalizedPlan());
    setPlanDisplayName(getPlanDisplayName());
    setDaysLeft(calculateDaysLeft());
  }, [currentUser]);

  useEffect(() => {
    const handleSubChange = () => {
      setActivePlan(getNormalizedPlan());
      setPlanDisplayName(getPlanDisplayName());
      setDaysLeft(calculateDaysLeft());
    };
    window.addEventListener('sts_subscription_changed', handleSubChange);
    window.addEventListener('storage', handleSubChange);
    return () => {
      window.removeEventListener('sts_subscription_changed', handleSubChange);
      window.removeEventListener('storage', handleSubChange);
    };
  }, [currentUser]);

  const primaryNavItems = [
    {
      id: 'dashboard',
      label: t('dashboard', 'Dashboard'),
    },
    {
      id: 'financial_intelligence',
      label: t('financial_intelligence', 'Financial Intelligence'),
    },
    {
      id: 'ai_financial_assistant',
      label: t('ai_financial_assistant', 'AI Financial Assistant'),
    },
    {
      id: 'segregation',
      label: t('sidebar_income_expense', 'Income & Expense'),
    },
    {
      id: 'split_collect',
      label: t('split_collect', 'Split & Collect'),
    },
    {
      id: 'goal_target',
      label: t('goal_target', 'Goal Target'),
    },
    {
      id: 'bills_reminders',
      label: t('bills_reminders', 'Bill & Reminder'),
    },
    {
      id: 'income-streams',
      label: t('income_streams', 'Income Streams'),
    },
    {
      id: 'organisation_maintainer',
      label: t('organisation_maintainer', 'Organisation Maintainer'),
    },
    {
      id: 'reward',
      label: t('reward', 'Reward'),
    },
    {
      id: 'business_plan',
      label: t('business_plan', 'Billing & POS'),
    },
    {
      id: 'tourist_travel_budget',
      label: t('tourist_travel_budget', 'Tourist & Travel Budget'),
    },
  ];

  const visibleNavItems = primaryNavItems.filter((item) => {
    // Both Financial Intelligence and Income Streams are hidden for Student and Single, accessible exclusively on Family
    if (activePlan !== 'family') {
      if (item.id === 'financial_intelligence' || item.id === 'income-streams') {
        return false;
      }
    }

    if (activePlan === 'student') {
      return [
        'dashboard',
        'segregation',
        'split_collect',
        'goal_target',
        'bills_reminders',
        'reward',
        'business_plan',
        'tourist_travel_budget',
      ].includes(item.id);
    }
    // Single plan (and non-student/non-family)
    if (activePlan === 'single') {
      return item.id !== 'income-streams' && item.id !== 'financial_intelligence';
    }
    // Family plan: show all
    return true;
  });

  return (
    <aside className="w-full md:w-64 flex-shrink-0 h-full md:h-[calc(100vh-4rem)] flex flex-col justify-between overflow-hidden bg-[#F3F8F4] dark:bg-[#171717] border-r border-[#F3E8C8] dark:border-white/10 transition-colors duration-200">
      {/* Top Independently Scrollable Navigation Links (Dashboard to Tourist & Travel Budget) */}
      <nav
        ref={navScrollRef}
        aria-label="Primary Sidebar Navigation"
        className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-1 bg-[#F3F8F4] dark:bg-[#171717] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#E8D296]/80 dark:[&::-webkit-scrollbar-thumb]:bg-white/15 hover:[&::-webkit-scrollbar-thumb]:bg-[#D4AF37]/80 dark:hover:[&::-webkit-scrollbar-thumb]:bg-[#a66bff]/60"
        style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(212, 175, 55, 0.3) transparent' }}
      >
        {visibleNavItems.map((item) => {
          const normalizedActive = (activeTab || '').toLowerCase();
          const isActive =
            normalizedActive === item.id ||
            (item.id === 'segregation' && (normalizedActive === 'segregation' || normalizedActive === 'expenses')) ||
            (item.id === 'financial_intelligence' && (normalizedActive === 'financial_intelligence' || normalizedActive === 'financial-intelligence')) ||
            (item.id === 'ai_financial_assistant' && (normalizedActive === 'ai_financial_assistant' || normalizedActive === 'ai-financial-assistant' || normalizedActive === 'ai_chatbot' || normalizedActive === 'ai-chatbot')) ||
            (item.id === 'income-streams' && (normalizedActive === 'income-streams' || normalizedActive === 'income_streams')) ||
            (item.id === 'goal_target' && (normalizedActive === 'goal-target' || normalizedActive === 'goal_target')) ||
            (item.id === 'bills_reminders' && (normalizedActive === 'bill-reminder' || normalizedActive === 'bills-reminders' || normalizedActive === 'bills_reminders')) ||
            (item.id === 'split_collect' && (normalizedActive === 'split-collect' || normalizedActive === 'split_collect')) ||
            (item.id === 'organisation_maintainer' && (normalizedActive === 'organisation_maintainer' || normalizedActive === 'organisation-maintainer')) ||
            (item.id === 'reward' && (normalizedActive === 'reward' || normalizedActive === 'rewards')) ||
            (item.id === 'business_plan' && (normalizedActive === 'business_plan' || normalizedActive === 'business-plan')) ||
            (item.id === 'tourist_travel_budget' && (normalizedActive === 'tourist_travel_budget' || normalizedActive === 'tourist-travel-budget'));

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'business_plan') {
                  window.dispatchEvent(new CustomEvent('sts_business_plan_reset'));
                }
                setActiveTab(item.id);
              }}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl transition flex items-center justify-between group cursor-pointer ${
                isActive
                  ? 'bg-[linear-gradient(135deg,#FBF0C9_0%,#F5E1A4_100%)] hover:bg-[linear-gradient(135deg,#F7E7B0_0%,#EED382_100%)] text-[#1E293B] border border-[#E8C973] font-bold shadow-[0_2px_10px_rgba(212,175,55,0.12)] dark:bg-none dark:bg-[#FEF08A] dark:border-[#FDE047]'
                  : 'text-slate-800 dark:text-[#A3A3A3] hover:text-slate-900 dark:hover:text-white hover:bg-white/80 dark:hover:bg-[#242424] border border-transparent hover:border-[#F3E8C8] dark:hover:border-[#a66bff]/50'
              }`}
            >
              <div className="flex items-center min-w-0">
                <span className={`text-xs truncate ${isActive ? 'text-[#1E293B] font-bold' : 'font-semibold text-slate-800 dark:text-white/90 group-hover:text-slate-900 dark:group-hover:text-white'}`}>
                  {item.label}
                </span>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Fixed Clean White Bottom Footer (Dark Charcoal in Dark Mode): Subscription Plan Badge + Contact Us + Settings */}
      <div className="shrink-0 mt-auto bg-white dark:bg-[#171717] border-t border-[#F3E8C8] dark:border-white/10 px-3 pt-3 pb-4 space-y-2.5">
        {/* Dynamic Subscription Plan + Days Pill Badge */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setActiveTab('subscription')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setActiveTab('subscription');
            }
          }}
          className="w-full px-3 py-2.5 rounded-2xl bg-[#FDF9EC] dark:bg-[#1f1f1f] hover:bg-[#FAF3DC] dark:hover:bg-[#242424] border border-[#EAD18A] dark:border-white/10 hover:border-[#E2C675] dark:hover:border-[#a66bff]/60 shadow-sm flex items-center justify-between gap-2 cursor-pointer transition-all select-none group"
          title={`Active Subscription: ${planDisplayName} PLAN (${daysLeft} days left)`}
          aria-label={`Open Subscription Plans (${planDisplayName} PLAN, ${daysLeft} days left)`}
        >
          {/* Left Icon Box */}
          <div className="w-9 h-9 rounded-xl bg-[#FAF0D1] dark:bg-[#a66bff]/15 border border-[#EAD18A] dark:border-[#a66bff]/50 flex items-center justify-center shrink-0 shadow-xs">
            <ShieldCheck className="w-5 h-5 text-[#9A7318] dark:text-[#a66bff] stroke-[2.5]" />
          </div>

          {/* Center Stacked Label */}
          <div className="flex-1 flex flex-col items-center justify-center text-center min-w-0">
            <span className="text-[13px] font-extrabold tracking-wide text-slate-900 dark:text-white leading-none truncate">
              {planDisplayName}
            </span>
            <span className="text-[10px] font-bold tracking-wider text-[#9A7318] dark:text-[#FEF08A] leading-tight mt-0.5">
              {t('plan', 'PLAN')}
            </span>
          </div>

          {/* Right Circular Countdown Badge */}
          <div className="w-9 h-9 rounded-full bg-white dark:bg-[#242424] border-2 border-[#E2C675] dark:border-[#a66bff] flex flex-col items-center justify-center shrink-0 shadow-xs">
            <span className="text-[11px] font-extrabold text-[#9A7318] dark:text-[#FEF08A] leading-none tabular-nums">
              {daysLeft}
            </span>
            <span className="text-[7px] font-bold text-slate-500 dark:text-[#A3A3A3] tracking-tight leading-none mt-0.5">
              {t('days', 'DAYS')}
            </span>
          </div>
        </div>

        {/* Bottom Pinned Links: Contact Us & Settings */}
        <div className="space-y-1 pt-1 border-t border-[#F3E8C8] dark:border-white/10">
          <button
            type="button"
            onClick={() => setActiveTab('contact_us')}
            className={`w-full text-left px-3.5 py-2.5 rounded-xl transition flex items-center justify-between group cursor-pointer ${
              activeTab === 'contact_us' || activeTab === 'contact'
                ? 'bg-[linear-gradient(135deg,#FBF0C9_0%,#F5E1A4_100%)] hover:bg-[linear-gradient(135deg,#F7E7B0_0%,#EED382_100%)] text-[#1E293B] border border-[#E8C973] font-bold shadow-[0_2px_10px_rgba(212,175,55,0.12)] dark:bg-none dark:bg-[#FEF08A] dark:border-[#FDE047]'
                : 'text-slate-800 dark:text-[#A3A3A3] hover:text-slate-900 dark:hover:text-white hover:bg-[#FDF9EC] dark:hover:bg-[#242424] border border-transparent hover:border-[#F3E8C8] dark:hover:border-[#a66bff]/50'
            }`}
          >
            <div className="flex items-center min-w-0">
              <span
                className={`text-xs ${
                  activeTab === 'contact_us' || activeTab === 'contact' ? 'text-[#1E293B] font-bold' : 'font-semibold text-slate-800 dark:text-white/90 group-hover:text-slate-900 dark:group-hover:text-white'
                }`}
              >
                {t('contact_us', 'Contact Us')}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`w-full text-left px-3.5 py-2.5 rounded-xl transition flex items-center justify-between group cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-[linear-gradient(135deg,#FBF0C9_0%,#F5E1A4_100%)] hover:bg-[linear-gradient(135deg,#F7E7B0_0%,#EED382_100%)] text-[#1E293B] border border-[#E8C973] font-bold shadow-[0_2px_10px_rgba(212,175,55,0.12)] dark:bg-none dark:bg-[#FEF08A] dark:border-[#FDE047]'
                : 'text-slate-800 dark:text-[#A3A3A3] hover:text-slate-900 dark:hover:text-white hover:bg-[#FDF9EC] dark:hover:bg-[#242424] border border-transparent hover:border-[#F3E8C8] dark:hover:border-[#a66bff]/50'
            }`}
          >
            <div className="flex items-center min-w-0">
              <span
                className={`text-xs ${
                  activeTab === 'settings' ? 'text-[#1E293B] font-bold' : 'font-semibold text-slate-800 dark:text-white/90 group-hover:text-slate-900 dark:group-hover:text-white'
                }`}
              >
                {t('settings', 'Settings')}
              </span>
            </div>
          </button>
        </div>
      </div>
    </aside>
  );
}
