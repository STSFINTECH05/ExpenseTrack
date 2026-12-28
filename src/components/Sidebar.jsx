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
      id: 'tourist_travel_budget',
      label: t('tourist_travel_budget', 'Tourist & Travel Budget'),
    },
    {
      id: 'reward',
      label: t('reward', 'Reward'),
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
    <aside className="w-full md:w-64 flex-shrink-0 h-full md:h-[calc(100vh-4rem)] flex flex-col justify-between overflow-hidden bg-[#EDE7FA] border-r border-[#DCD3EE] transition-colors duration-200">
      {/* Top Independently Scrollable Navigation Links (Dashboard to Tourist & Travel Budget) */}
      <nav
        ref={navScrollRef}
        aria-label="Primary Sidebar Navigation"
        className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-1 bg-[#EDE7FA] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#C8BCE3] hover:[&::-webkit-scrollbar-thumb]:bg-[#D97706]/60"
        style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(180, 163, 217, 0.7) transparent' }}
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
                  ? 'bg-[#D97706] hover:bg-[#C26405] text-white border border-[#D97706] font-bold shadow-[0_4px_12px_rgba(217,119,6,0.18)]'
                  : 'text-[#2E1B5B] hover:text-[#1E103E] hover:bg-[#FFF9E6]/70 border border-transparent hover:border-[#D97706]/30'
              }`}
            >
              <div className="flex items-center min-w-0">
                <span className={`text-xs truncate ${isActive ? 'text-white font-bold' : 'font-semibold text-[#2E1B5B] group-hover:text-[#1E103E]'}`}>
                  {item.label}
                </span>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Fixed Bottom Footer: Subscription Plan Badge + Contact Us + Settings */}
      <div className="shrink-0 mt-auto bg-[#EDE7FA] border-t border-[#DCD3EE] px-3 pt-3 pb-4 space-y-2.5">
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
          className="w-full px-3 py-2.5 rounded-2xl bg-[#FFF9E6] hover:bg-[#FFFDF0] border border-[#D97706] shadow-[0_4px_12px_rgba(217,119,6,0.12)] flex items-center justify-between gap-2 cursor-pointer transition-all select-none group"
          title={`Active Subscription: ${planDisplayName} PLAN (${daysLeft} days left)`}
          aria-label={`Open Subscription Plans (${planDisplayName} PLAN, ${daysLeft} days left)`}
        >
          {/* Left Icon Box */}
          <div className="w-9 h-9 rounded-xl bg-[#D97706] border border-[#B45309] flex items-center justify-center shrink-0 shadow-[0_2px_6px_rgba(217,119,6,0.2)]">
            <ShieldCheck className="w-5 h-5 text-white stroke-[2.5]" />
          </div>

          {/* Center Stacked Label */}
          <div className="flex-1 flex flex-col items-center justify-center text-center min-w-0">
            <span className="text-[13px] font-extrabold tracking-wide text-[#1E103E] leading-none truncate">
              {planDisplayName}
            </span>
            <span className="text-[10px] font-bold tracking-wider text-[#D97706] leading-tight mt-0.5">
              {t('plan', 'PLAN')}
            </span>
          </div>

          {/* Right Circular Countdown Badge */}
          <div className="w-9 h-9 rounded-full bg-[#FFFDF0] border-2 border-[#D97706] flex flex-col items-center justify-center shrink-0">
            <span className="text-[11px] font-extrabold text-[#B45309] leading-none tabular-nums">
              {daysLeft}
            </span>
            <span className="text-[7px] font-bold text-[#2E1B5B] tracking-tight leading-none mt-0.5">
              {t('days', 'DAYS')}
            </span>
          </div>
        </div>

        {/* Bottom Pinned Links: Contact Us & Settings */}
        <div className="space-y-1 pt-1 border-t border-[#DCD3EE]">
          <button
            type="button"
            onClick={() => setActiveTab('contact_us')}
            className={`w-full text-left px-3.5 py-2.5 rounded-xl transition flex items-center justify-between group cursor-pointer ${
              activeTab === 'contact_us' || activeTab === 'contact'
                ? 'bg-[#D97706] hover:bg-[#C26405] text-white border border-[#D97706] font-bold shadow-[0_4px_12px_rgba(217,119,6,0.18)]'
                : 'text-[#2E1B5B] hover:text-[#1E103E] hover:bg-[#FFF9E6]/70 border border-transparent hover:border-[#D97706]/30'
            }`}
          >
            <div className="flex items-center min-w-0">
              <span
                className={`text-xs ${
                  activeTab === 'contact_us' || activeTab === 'contact' ? 'text-white font-bold' : 'font-semibold text-[#2E1B5B] group-hover:text-[#1E103E]'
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
                ? 'bg-[#D97706] hover:bg-[#C26405] text-white border border-[#D97706] font-bold shadow-[0_4px_12px_rgba(217,119,6,0.18)]'
                : 'text-[#2E1B5B] hover:text-[#1E103E] hover:bg-[#FFF9E6]/70 border border-transparent hover:border-[#D97706]/30'
            }`}
          >
            <div className="flex items-center min-w-0">
              <span
                className={`text-xs ${
                  activeTab === 'settings' ? 'text-white font-bold' : 'font-semibold text-[#2E1B5B] group-hover:text-[#1E103E]'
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
