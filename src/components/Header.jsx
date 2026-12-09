import React, { useState, useRef, useEffect, useMemo } from 'react';
import stsLogo from '../assets/Gemini_Generated_Image_uvgvrruvgvrruvgv.png';
import {
  Search,
  Bell,
  MoreVertical,
  User,
  Menu,
  X,
  CheckCircle2,
  SlidersHorizontal,
  ExternalLink,
  Shield,
  HelpCircle,
  Sparkles,
  Settings as SettingsIcon,
  LogOut,
  ChevronDown,
  Calculator as CalculatorIcon,
  Calendar as CalendarIcon,
  Crown,
  StickyNote,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Compass,
} from 'lucide-react';
import apiClient from '../apiClient';
import CalculatorModal from './CalculatorModal';
import CalendarModal from './CalendarModal';
import NotesModal from './NotesModal';
import LanguageDropdown from './LanguageDropdown';
import { useLanguage } from '../context/LanguageContext';
import { useRewards } from '../context/RewardContext';

export default function Header({
  isMobileMenuOpen,
  setIsMobileMenuOpen,
  activeMainTab = 'Expense',
  setActiveMainTab,
  activeTab,
  setActiveTab,
  searchQuery = '',
  setSearchQuery,
  backendHealth,
  onToggleSidebar,
  currentUser,
  onOpenSettings,
  onOpenSubscription,
  onSignOut,
  onOpenUtility,
  onToggleUtilityDock,
  isUtilityDockOpen = false,
}) {
  let t = (key, fallback) => fallback || key;
  try {
    const lang = useLanguage();
    if (lang && typeof lang.t === 'function') {
      t = lang.t;
    }
  } catch (err) {
    console.warn('Header LanguageContext fallback:', err);
  }
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showCalculator, setShowCalculator] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isDropdownDismissed, setIsDropdownDismissed] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const moreMenuRef = useRef(null);
  const notificationRef = useRef(null);
  const profileMenuRef = useRef(null);
  const searchContainerRef = useRef(null);
  const searchInputRef = useRef(null);
  const searchDebounceRef = useRef(null);
  const { recordSearch } = useRewards();

  // Auto-focus search input when expanded
  useEffect(() => {
    if (isSearchOpen) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isSearchOpen]);

  // Active subscription remaining days calculation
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
      console.warn('Error calculating days left in Header:', e);
    }
    return 30;
  };

  const [daysLeft, setDaysLeft] = useState(calculateDaysLeft);

  useEffect(() => {
    const handleSubChange = () => {
      setDaysLeft(calculateDaysLeft());
    };
    window.addEventListener('sts_subscription_changed', handleSubChange);
    window.addEventListener('storage', handleSubChange);
    return () => {
      window.removeEventListener('sts_subscription_changed', handleSubChange);
      window.removeEventListener('storage', handleSubChange);
    };
  }, []);

  // Fetch segregation records and payments to populate global transaction search
  useEffect(() => {
    let isMounted = true;
    const loadSearchData = async () => {
      try {
        const [segRes, payRes] = await Promise.all([
          apiClient.get('/api/segregation').catch(() => null),
          apiClient.get('/api/payments').catch(() => null),
        ]);

        const items = [];
        if (segRes && segRes.ok) {
          const segJson = await segRes.json().catch(() => null);
          if (segJson && segJson.success && Array.isArray(segJson.data)) {
            segJson.data.forEach((r) => {
              items.push({
                id: `seg-${r.id || r.name}`,
                title: r.name || 'Untitled Entry',
                amount: Number(r.amount) || 0,
                category: (r.type || 'entry').replace('_', ' '),
                date: r.date || '',
                type: r.type?.includes('income') ? 'income' : 'expense',
                targetTab: 'segregation',
              });
            });
          }
        }

        if (payRes && payRes.ok) {
          const payJson = await payRes.json().catch(() => null);
          const payList = payJson?.success && Array.isArray(payJson?.data)
            ? payJson.data
            : Array.isArray(payJson)
            ? payJson
            : [];
          payList.forEach((p) => {
            items.push({
              id: `pay-${p.id || p.title}`,
              title: p.title || 'Payment',
              amount: Number(p.amount) || 0,
              category: p.category || 'Direct Payment',
              date: p.created_at ? p.created_at.split('T')[0] : '',
              type: 'expense',
              targetTab: 'dashboard',
            });
          });
        }

        if (isMounted && items.length > 0) {
          setTransactions(items);
        }
      } catch (err) {
        console.warn('Failed to load search data:', err);
      }
    };

    loadSearchData();
    const handleUpdate = () => loadSearchData();
    window.addEventListener('sts_data_updated', handleUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener('sts_data_updated', handleUpdate);
    };
  }, []);

  // Active subscription plan helper
  const getNormalizedPlan = () => {
    try {
      const userPlan = currentUser?.subscription?.name || currentUser?.subscription?.id || currentUser?.subscription || currentUser?.plan;
      if (typeof userPlan === 'string') {
        const lower = userPlan.toLowerCase();
        if (lower.includes('silver')) return 'silver';
        if (lower.includes('elite')) return 'elite';
        if (lower.includes('gold')) return 'gold';
      }
      const stored = localStorage.getItem('sts_active_subscription');
      if (stored) {
        const parsed = JSON.parse(stored);
        const str = (parsed?.id || parsed?.name || '').toLowerCase();
        if (str.includes('silver')) return 'silver';
        if (str.includes('elite')) return 'elite';
        if (str.includes('gold')) return 'gold';
      }
    } catch (e) {
      console.warn('Header plan check:', e);
    }
    return 'gold';
  };

  const [activePlan, setActivePlan] = useState(getNormalizedPlan);

  useEffect(() => {
    setActivePlan(getNormalizedPlan());
  }, [currentUser]);

  useEffect(() => {
    const handleSubChange = () => {
      setActivePlan(getNormalizedPlan());
    };
    window.addEventListener('sts_subscription_changed', handleSubChange);
    window.addEventListener('storage', handleSubChange);
    return () => {
      window.removeEventListener('sts_subscription_changed', handleSubChange);
      window.removeEventListener('storage', handleSubChange);
    };
  }, [currentUser]);

  // Defined quick navigation modules
  const navigationModules = useMemo(
    () => {
      const allModules = [
        { id: 'dashboard', label: 'Dashboard', keywords: ['dashboard', 'home', 'overview', 'summary', 'metrics'] },
        { id: 'financial_intelligence', label: 'Financial Intelligence', keywords: ['intelligence', 'analytics', 'savings rate', 'kpi', 'reports'] },
        { id: 'ai_financial_assistant', label: 'AI Financial Assistant', keywords: ['ai', 'assistant', 'chatbot', 'bot', 'advisor'] },
        { id: 'segregation', label: 'Expenses', keywords: ['expenses', 'segregation', 'fixed income', 'fixed expense', 'additional', 'ledger'] },
        { id: 'split_collect', label: 'Split & Collect', keywords: ['split', 'collect', 'shared', 'group', 'tickets'] },
        { id: 'goal_target', label: 'Goal Target', keywords: ['goal', 'target', 'savings', 'milestone', 'vault'] },
        { id: 'bills_reminders', label: 'Bill & Reminder', keywords: ['bill', 'bills', 'reminder', 'reminders', 'due', 'utility'] },
        { id: 'income-streams', label: 'Income Streams', keywords: ['income', 'streams', 'revenue', 'freelance', 'salary'] },
        { id: 'live_worth', label: 'Live Worth', keywords: ['live worth', 'net worth', 'assets', 'investments', 'stocks', 'gold'] },
        { id: 'organisation_maintainer', label: 'Organisation Maintainer', keywords: ['organisation', 'organization', 'staff', 'maintainer', 'payroll', 'employee'] },
        { id: 'reward', label: t('reward', 'Reward'), keywords: ['reward', 'rewards', 'points', 'gift', 'gift card', 'voucher', 'redeem'] },
        { id: 'business_plan', label: t('business_plan', 'Business Plan'), keywords: ['business', 'business plan', 'inventory', 'pos', 'billing', 'products', 'stock', 'invoice'] },
        { id: 'tourist_travel_budget', label: t('tourist_travel_budget', 'Tourist & Travel Budget'), keywords: ['tourist', 'travel', 'budget', 'trip', 'itinerary', 'vacation', 'pdf'] },
        { id: 'contact_us', label: 'Contact Us', keywords: ['contact', 'help', 'support', 'email', 'phone'] },
        { id: 'settings', label: 'Settings', keywords: ['settings', 'preferences', 'profile', 'security', 'account'] },
      ];

      return allModules.filter((m) => {
        if (activePlan !== 'elite') {
          if (m.id === 'financial_intelligence' || m.id === 'income-streams') {
            return false;
          }
        }
        if (activePlan === 'silver') {
          return ['dashboard', 'segregation', 'split_collect', 'goal_target', 'bills_reminders', 'reward', 'business_plan', 'tourist_travel_budget', 'contact_us', 'settings'].includes(m.id);
        }
        return true;
      });
    },
    [activePlan, t]
  );

  // Filter matching navigation sections and transactions
  const searchResults = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();
    if (!q) return { modules: [], transactions: [] };

    const matchingModules = navigationModules.filter((m) =>
      m.label.toLowerCase().includes(q) || m.keywords.some((kw) => kw.includes(q))
    );

    const matchingTransactions = transactions.filter((t) =>
      t.title.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q) ||
      (t.date && t.date.toLowerCase().includes(q)) ||
      String(t.amount).includes(q)
    );

    return {
      modules: matchingModules.slice(0, 4),
      transactions: matchingTransactions.slice(0, 6),
    };
  }, [searchQuery, navigationModules, transactions]);

  // Compute initials and identity dynamically based on currentUser
  const userEmail = currentUser?.email || 'admin@stsfintech.com';
  const displayEmail = userEmail && userEmail.length > 8 
    ? `${userEmail.slice(0, 8)}......` 
    : userEmail;
  const userName = currentUser?.name || 'Admin STS';
  const userRole = currentUser?.role || 'Finance Lead';
  const userInitials = useMemo(() => {
    if (currentUser?.name) {
      const parts = currentUser.name.trim().split(/\s+/);
      if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      return currentUser.name.slice(0, 2).toUpperCase();
    }
    if (currentUser?.email) {
      const namePart = currentUser.email.split('@')[0];
      return namePart.slice(0, 2).toUpperCase();
    }
    return 'SA';
  }, [currentUser]);

  // Sync avatar from localStorage or currentUser
  const [userAvatar, setUserAvatar] = useState(() => {
    try {
      return localStorage.getItem('sts_user_avatar') || currentUser?.avatar || null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const handleAvatarSync = () => {
      try {
        const stored = localStorage.getItem('sts_user_avatar') || currentUser?.avatar || null;
        setUserAvatar(stored);
      } catch (e) {
        console.warn(e);
      }
    };
    handleAvatarSync();
    window.addEventListener('sts_avatar_changed', handleAvatarSync);
    window.addEventListener('storage', handleAvatarSync);
    return () => {
      window.removeEventListener('sts_avatar_changed', handleAvatarSync);
      window.removeEventListener('storage', handleAvatarSync);
    };
  }, [currentUser]);

  // Close dropdowns on outside click or Escape key
  useEffect(() => {
    function handleClickOutside(event) {
      if (moreMenuRef.current && !moreMenuRef.current.contains(event.target)) {
        setShowMoreMenu(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setShowProfileMenu(false);
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        if (!searchQuery || !searchQuery.trim()) {
          setIsSearchOpen(false);
        }
        setIsDropdownDismissed(true);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsSearchOpen(false);
        setIsDropdownDismissed(false);
        setShowMoreMenu(false);
        setShowNotifications(false);
        setShowProfileMenu(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [searchQuery]);

  // Debounced search-to-earn tracking for top header search input
  useEffect(() => {
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
      searchDebounceRef.current = null;
    }

    const trimmed = (searchQuery || '').trim();
    if (!isSearchOpen || trimmed.length < 2) return;

    searchDebounceRef.current = setTimeout(() => {
      recordSearch(trimmed);
      searchDebounceRef.current = null;
    }, 900);

    return () => {
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
        searchDebounceRef.current = null;
      }
    };
  }, [searchQuery, isSearchOpen, recordSearch]);

  const flushSearchReward = () => {
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
      searchDebounceRef.current = null;
    }
    const trimmed = (searchQuery || '').trim();
    if (trimmed.length >= 2) {
      recordSearch(trimmed);
    }
  };

  const handleNavigateToModule = (moduleId) => {
    flushSearchReward();
    if (setActiveMainTab) setActiveMainTab('Expense');
    if (activePlan !== 'elite' && (moduleId === 'financial_intelligence' || moduleId === 'income-streams')) {
      if (setActiveTab) setActiveTab('subscription');
    } else {
      if (setActiveTab) setActiveTab(moduleId);
    }
    setIsSearchOpen(false);
    setIsDropdownDismissed(false);
  };

  const handleSelectTransaction = (item) => {
    flushSearchReward();
    if (setActiveMainTab) setActiveMainTab('Expense');
    if (setActiveTab) setActiveTab(item.targetTab || 'segregation');
    setIsSearchOpen(false);
    setIsDropdownDismissed(false);
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      flushSearchReward();
      if (searchResults.modules.length > 0) {
        handleNavigateToModule(searchResults.modules[0].id);
      } else if (searchResults.transactions.length > 0) {
        handleSelectTransaction(searchResults.transactions[0]);
      } else {
        // Default to Expenses / Segregation
        if (setActiveMainTab) setActiveMainTab('Expense');
        if (setActiveTab) setActiveTab('segregation');
        setIsSearchOpen(false);
      }
    }
  };

  return (
    <header
      className="sticky top-0 z-40 bg-white dark:bg-[#171717] backdrop-blur-xl border-b border-[#F3E8C8] dark:border-white/10 shadow-[0_2px_12px_rgba(212,175,55,0.05)] w-full max-w-full transition-colors duration-200"
      style={{
        width: '100%',
        maxWidth: '100%',
      }}
    >
      {/* Full width horizontal flex container matching layout requirements */}
      <div
        className="px-2.5 sm:px-4 h-16 w-full flex items-center justify-between relative"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          width: '100%',
          maxWidth: '100%',
        }}
      >
        {/* ========================================================= */}
        {/* LEFT SECTION: Mobile Menu Toggle & Company Logo           */}
        {/* ========================================================= */}
        <div className="flex items-center space-x-1.5 sm:space-x-3 min-w-0 flex-shrink-0 md:flex-shrink md:w-[180px] lg:w-[210px]">
          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-1.5 sm:p-2 rounded-xl text-slate-700 dark:text-[#A3A3A3] hover:text-slate-900 dark:hover:text-white bg-white dark:bg-[#1f1f1f] hover:bg-[#FDF9EC] dark:hover:bg-[#242424] border border-[#F3E8C8] dark:border-white/10 hover:border-[#E8C973] dark:hover:border-[#a66bff]/60 transition cursor-pointer flex-shrink-0"
            aria-label="Toggle Navigation Menu"
            title="Open Menu"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5 text-[#9A7318] dark:text-[#FEF08A]" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Clickable Logo that toggles the sidebar */}
          <button
            type="button"
            onClick={onToggleSidebar}
            className="flex items-center text-left focus:outline-none group cursor-pointer select-none py-1"
            title="Toggle Sidebar"
          >
            <div className="h-9 w-9 sm:h-11 sm:w-11 md:h-12 md:w-12 rounded-full overflow-hidden border border-[#E8C973] dark:border-[#FEF08A]/40 bg-white shadow-xs group-hover:scale-105 transition-transform flex-shrink-0">
              <img
                src={stsLogo}
                alt="STS FINTECH PVT LTD"
                className="h-full w-full object-cover scale-110"
              />
            </div>
          </button>
        </div>

        {/* ========================================================= */}
        {/* CENTER SECTION: Navigation Links ("Expense" & "Social")   */}
        {/* ========================================================= */}
        <div className="flex items-center justify-center mx-1 sm:mx-2 md:mx-4">
          <nav
            className="flex items-center space-x-0.5 sm:space-x-1 bg-[#FAF9F5] dark:bg-[#1f1f1f] p-0.5 sm:p-1 rounded-xl border border-[#F3E8C8] dark:border-white/10 shadow-xs"
            aria-label="Primary Navigation"
          >
            {/* Expense Tab */}
            <button
              type="button"
              onClick={() => setActiveMainTab && setActiveMainTab('Expense')}
              className={`px-2 sm:px-3 md:px-4 py-1 sm:py-1.5 rounded-lg text-xs transition-all duration-200 cursor-pointer ${
                activeMainTab === 'Expense'
                  ? 'bg-[linear-gradient(135deg,#FBF0C9_0%,#F5E1A4_100%)] hover:bg-[linear-gradient(135deg,#F7E7B0_0%,#EED382_100%)] text-[#1E293B] shadow-xs font-bold border border-[#E8C973] dark:bg-none dark:bg-[#FEF08A] dark:border-[#FDE047]'
                  : 'font-semibold text-slate-700 dark:text-[#A3A3A3] hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-[#242424]'
              }`}
            >
              {t('expense_tab', 'Expense')}
            </button>

            {/* Wallet Tab */}
            <button
              type="button"
              onClick={() => setActiveMainTab && setActiveMainTab('Wallet')}
              className={`px-2 sm:px-3 md:px-4 py-1 sm:py-1.5 rounded-lg text-xs transition-all duration-200 cursor-pointer ${
                activeMainTab === 'Wallet'
                  ? 'bg-[linear-gradient(135deg,#FBF0C9_0%,#F5E1A4_100%)] hover:bg-[linear-gradient(135deg,#F7E7B0_0%,#EED382_100%)] text-[#1E293B] shadow-xs font-bold border border-[#E8C973] dark:bg-none dark:bg-[#FEF08A] dark:border-[#FDE047]'
                  : 'font-semibold text-slate-700 dark:text-[#A3A3A3] hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-[#242424]'
              }`}
            >
              {t('wallet_tab', 'Wallet')}
            </button>

            {/* Social Tab */}
            <button
              type="button"
              onClick={() => setActiveMainTab && setActiveMainTab('Social')}
              className={`px-2 sm:px-3 md:px-4 py-1 sm:py-1.5 rounded-lg text-xs transition-all duration-200 cursor-pointer ${
                activeMainTab === 'Social'
                  ? 'bg-[linear-gradient(135deg,#FBF0C9_0%,#F5E1A4_100%)] hover:bg-[linear-gradient(135deg,#F7E7B0_0%,#EED382_100%)] text-[#1E293B] shadow-xs font-bold border border-[#E8C973] dark:bg-none dark:bg-[#FEF08A] dark:border-[#FDE047]'
                  : 'font-semibold text-slate-700 dark:text-[#A3A3A3] hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-[#242424]'
              }`}
            >
              {t('social_tab', 'Social')}
            </button>
          </nav>
        </div>

        {/* ========================================================= */}
        {/* RIGHT SECTION: Search Bar, Notifications, Profile, More   */}
        {/* ========================================================= */}
        <div className="flex items-center space-x-1.5 sm:space-x-2 md:space-x-3 flex-shrink-0">
          {/* 1. Search Bar */}
          <div className="relative" ref={searchContainerRef}>
            {!isSearchOpen ? (
              <button
                type="button"
                onClick={() => {
                  setIsSearchOpen(true);
                  setIsDropdownDismissed(false);
                }}
                className="w-8 h-8 rounded-full bg-white dark:bg-[#1f1f1f] hover:bg-[#FDF9EC] dark:hover:bg-[#242424] border border-[#F3E8C8] dark:border-white/10 hover:border-[#E8C973] dark:hover:border-[#a66bff]/60 flex items-center justify-center text-slate-700 dark:text-[#A3A3A3] hover:text-slate-900 dark:hover:text-white transition shadow-xs cursor-pointer group"
                title="Search transactions"
                aria-label="Open search"
              >
                <Search className="w-4 h-4 text-slate-700 dark:text-[#A3A3A3] group-hover:text-[#9A7318] dark:group-hover:text-[#FEF08A] transition-colors" />
              </button>
            ) : (
              /* Desktop inline search or Mobile full-width overlay bar */
              <div className="fixed md:relative inset-x-2 top-2 md:inset-auto md:top-auto z-50 md:z-auto flex items-center animate-fadeIn bg-white dark:bg-[#1f1f1f] md:bg-transparent md:dark:bg-transparent p-1.5 md:p-0 rounded-2xl md:rounded-none border border-[#F3E8C8] dark:border-white/10 md:border-transparent shadow-2xl md:shadow-none">
                <Search className="w-3.5 h-3.5 text-[#9A7318] dark:text-[#a66bff] absolute left-4 md:left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    if (setSearchQuery) setSearchQuery(e.target.value);
                    setIsDropdownDismissed(false);
                  }}
                  onFocus={() => {
                    setIsDropdownDismissed(false);
                  }}
                  onKeyDown={handleSearchKeyDown}
                  placeholder={t('search_placeholder', 'Search transactions...')}
                  className="w-full md:w-44 md:sm:w-56 md:lg:w-64 bg-white dark:bg-[#242424] border border-[#F3E8C8] dark:border-white/10 rounded-xl pl-9 md:pl-8 pr-8 py-2 md:py-1.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#E8C973]/60 dark:focus:ring-[#a66bff]/50 focus:border-[#E8C973] dark:focus:border-[#a66bff] transition-all shadow-xs"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (setSearchQuery) setSearchQuery('');
                    setIsSearchOpen(false);
                    setIsDropdownDismissed(false);
                  }}
                  className="absolute right-3.5 md:right-2 top-1/2 -translate-y-1/2 text-slate-500 dark:text-[#A3A3A3] hover:text-slate-900 dark:hover:text-white p-1 md:p-0.5 rounded-md hover:bg-slate-100 dark:hover:bg-[#1f1f1f] transition cursor-pointer flex items-center justify-center"
                  title="Close search"
                  aria-label="Close search"
                >
                  <X className="w-4 h-4 md:w-3.5 md:h-3.5" />
                </button>
              </div>
            )}

            {/* Search Results Dropdown Popover */}
            {isSearchOpen && !isDropdownDismissed && searchQuery && searchQuery.trim() && (
              <div className="fixed md:absolute inset-x-2 md:inset-x-auto right-0 sm:left-0 sm:right-auto top-16 md:top-auto md:mt-2 w-auto md:w-80 max-w-[95vw] md:max-w-[90vw] rounded-2xl bg-white dark:bg-[#1f1f1f] border border-slate-200 dark:border-white/10 shadow-2xl py-3 px-3 z-50 animate-fadeIn divide-y divide-slate-200 dark:divide-white/10">
                {/* Navigation Modules Section */}
                {searchResults.modules.length > 0 && (
                  <div className="pb-2.5">
                    <div className="flex items-center space-x-1.5 px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A3A3A3]">
                      <Compass className="w-3 h-3 text-emerald-600 dark:text-[#a66bff]" />
                      <span>Navigation Modules</span>
                    </div>
                    <div className="space-y-1">
                      {searchResults.modules.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleNavigateToModule(m.id)}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-emerald-50 dark:hover:bg-[#242424] text-slate-800 dark:text-white transition flex items-center justify-between group cursor-pointer"
                        >
                          <span className="text-xs font-semibold group-hover:text-emerald-700 dark:group-hover:text-[#FEF08A] transition-colors">
                            {m.label}
                          </span>
                          <ArrowRight className="w-3 h-3 text-slate-400 dark:text-[#A3A3A3] group-hover:text-emerald-700 dark:group-hover:text-[#FEF08A] transition-colors" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Transactions Section */}
                {searchResults.transactions.length > 0 && (
                  <div className={searchResults.modules.length > 0 ? 'pt-2.5 pb-1' : 'pb-1'}>
                    <div className="flex items-center justify-between px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A3A3A3]">
                      <span>Matching Transactions</span>
                      <span className="text-[9px] text-slate-500 dark:text-[#A3A3A3] font-normal">
                        {searchResults.transactions.length} found
                      </span>
                    </div>
                    <div className="space-y-1 max-h-56 overflow-y-auto">
                      {searchResults.transactions.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectTransaction(item)}
                          className="w-full text-left p-2 rounded-lg hover:bg-emerald-50 dark:hover:bg-[#242424] transition flex items-center justify-between group cursor-pointer border border-transparent hover:border-emerald-200 dark:hover:border-[#a66bff]/40"
                        >
                          <div className="min-w-0 pr-2">
                            <p className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-[#FEF08A] transition-colors truncate">
                              {item.title}
                            </p>
                            <div className="flex items-center space-x-2 text-[10px] text-slate-500 dark:text-[#A3A3A3] mt-0.5">
                              <span className="capitalize">{item.category}</span>
                              {item.date && <span>• {item.date}</span>}
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <span
                              className={`text-xs font-mono font-bold ${
                                item.type === 'income' ? 'text-emerald-700 dark:text-[#FEF08A]' : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              ₹{Number(item.amount).toLocaleString('en-IN', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Empty State */}
                {searchResults.modules.length === 0 && searchResults.transactions.length === 0 && (
                  <div className="py-4 text-center text-xs text-slate-500 dark:text-[#A3A3A3]">
                    <p className="font-semibold text-slate-800 dark:text-white">No matching transactions found</p>
                    <p className="text-[11px] text-slate-500 dark:text-[#A3A3A3] mt-1">
                      Try searching with a title, category, or module name
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Global Language Selector Dropdown [ 🌐 English ▾ ] (hidden on mobile < sm to guarantee space for core actions) */}
          <div className="hidden sm:block">
            <LanguageDropdown variant="header" />
          </div>

          {/* 2. Notification Icon Button (compact on mobile) */}
          <div className="relative hidden xs:block" ref={notificationRef}>
            <button
              type="button"
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-1.5 sm:p-2 rounded-xl text-slate-700 dark:text-[#A3A3A3] hover:text-slate-900 dark:hover:text-white bg-white dark:bg-[#1f1f1f] hover:bg-[#FDF9EC] dark:hover:bg-[#242424] border border-[#F3E8C8] dark:border-white/10 hover:border-[#E8C973] dark:hover:border-[#a66bff]/60 transition shadow-xs cursor-pointer"
              title="Notifications"
              aria-label="View notifications"
            >
              <Bell className="w-4 h-4 text-slate-800 dark:text-white" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#C89D28] dark:bg-[#FEF08A] shadow-xs animate-pulse" />
            </button>

            {/* Notification Popover */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-[#1f1f1f] border border-[#F3E8C8] dark:border-white/10 shadow-2xl py-3 px-4 z-50 animate-fadeIn">
                <div className="flex items-center justify-between pb-2 border-b border-[#F3E8C8] dark:border-white/10">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">Notifications</span>
                  <span className="text-[10px] text-[#6B4F12] dark:text-[#a66bff] font-semibold bg-[#FAF3DC] dark:bg-[#a66bff]/15 border border-[#E8D296] dark:border-[#a66bff]/30 px-1.5 py-0.5 rounded">
                    Alert
                  </span>
                </div>
                <div className="mt-2.5 space-y-2">
                  <div className="p-2 rounded-lg bg-[#FAF9F5] dark:bg-[#242424] border border-[#F3E8C8] dark:border-white/10 text-[11px]">
                    <p className="font-semibold text-slate-900 dark:text-white">System Ledger Online</p>
                    <p className="text-[10px] text-slate-600 dark:text-[#A3A3A3] mt-0.5">
                      STS FINTECH database sync connected successfully.
                    </p>
                  </div>
                  <div className="p-2 rounded-lg bg-[#FAF9F5] dark:bg-[#242424] border border-[#F3E8C8] dark:border-white/10 text-[11px]">
                    <p className="font-semibold text-slate-900 dark:text-white">Payment Audit</p>
                    <p className="text-[10px] text-slate-600 dark:text-[#A3A3A3] mt-0.5">
                      Segregation ledger auto-balanced for current cycle.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>


          {/* 3. Login Details / User Profile with Floating Dropdown Menu */}
          <div className="relative pl-1 sm:pl-2 border-l border-[#F3E8C8] dark:border-white/10" ref={profileMenuRef}>
            <button
              type="button"
              onClick={() => setShowProfileMenu((prev) => !prev)}
              className="flex items-center space-x-2.5 p-1 rounded-xl hover:bg-[#FDF9EC] dark:hover:bg-[#242424] transition group cursor-pointer text-left"
              aria-label="User account menu"
            >
              {userAvatar ? (
                <img
                  src={userAvatar}
                  alt={userName}
                  className="w-8 h-8 rounded-full object-cover border border-[#E8C973] dark:border-[#a66bff]/60 shadow-sm flex-shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#E8C973] via-[#FBF0C9] to-[#C89D28] p-[1.5px] shadow-sm flex-shrink-0">
                  <div className="w-full h-full rounded-full bg-white dark:bg-[#1f1f1f] flex items-center justify-center font-bold text-[11px] text-[#6B4F12] dark:text-[#FEF08A]">
                    {userInitials}
                  </div>
                </div>
              )}
              <div className="hidden xl:block text-left">
                <p className="text-xs font-semibold text-slate-800 dark:text-white leading-tight" title={userEmail}>
                  {displayEmail}
                </p>
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-600 dark:text-[#A3A3A3] transition-transform hidden sm:block ${
                  showProfileMenu ? 'rotate-180 text-[#9A7318] dark:text-[#FEF08A]' : 'group-hover:text-slate-900 dark:group-hover:text-white'
                }`}
              />
            </button>

            {/* Floating Profile Dropdown Menu Popup */}
            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#1f1f1f] border border-[#F3E8C8] dark:border-white/10 shadow-2xl p-2 z-50 animate-fadeIn divide-y divide-[#F3E8C8] dark:divide-white/10">
                {/* Account Details Header */}
                <div className="p-3">
                  <div className="flex items-center space-x-3">
                    {userAvatar ? (
                      <img
                        src={userAvatar}
                        alt={userName}
                        className="w-12 h-12 rounded-full object-cover border-2 border-[#E8C973] dark:border-[#a66bff]/60 shadow-md flex-shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#E8C973] to-[#C89D28] p-[1.5px] shadow-md flex-shrink-0">
                        <div className="w-full h-full rounded-full bg-[#FDF9EC] dark:bg-[#171717] flex items-center justify-center font-bold text-sm text-[#6B4F12] dark:text-[#FEF08A]">
                          {userInitials}
                        </div>
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{userName}</p>
                      <p className="text-[11px] text-slate-600 dark:text-[#A3A3A3] truncate" title={userEmail}>
                        {userEmail}
                      </p>
                      <div className="mt-1 flex items-center space-x-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#C89D28] dark:bg-[#FEF08A] animate-pulse" />
                        <span className="text-[9px] font-semibold uppercase tracking-wider text-[#9A7318] dark:text-[#a66bff]">
                          Active Session
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Manage Account Link (Navigates directly to Settings view) */}
                <div className="py-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileMenu(false);
                      if (onOpenSettings) onOpenSettings();
                    }}
                    className="w-full px-3 py-2.5 rounded-xl text-left text-xs text-slate-800 dark:text-white hover:bg-[#FDF9EC] dark:hover:bg-[#242424] flex items-center space-x-2.5 transition group cursor-pointer"
                  >
                    <div className="p-1.5 rounded-lg bg-[#FAF0D1] border border-[#EAD18A] dark:border-transparent dark:bg-[#a66bff]/15 text-[#9A7318] dark:text-[#a66bff] group-hover:bg-[#F5E1A4] dark:group-hover:bg-[#a66bff]/25 transition">
                      <SettingsIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {t('manage_account', 'Manage Account')}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-[#A3A3A3]">Profile, password & theme</p>
                    </div>
                  </button>
                </div>

                {/* Sign Out Link (Clears active session & redirects to /login) */}
                <div className="pt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileMenu(false);
                      if (onSignOut) onSignOut();
                    }}
                    className="w-full px-3 py-2.5 rounded-xl text-left text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center space-x-2.5 transition group cursor-pointer"
                  >
                    <div className="p-1.5 rounded-lg bg-rose-100 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 group-hover:bg-rose-200/70 dark:group-hover:bg-rose-500/25 transition">
                      <LogOut className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-rose-600 dark:text-rose-400 group-hover:text-rose-700 dark:group-hover:text-rose-300">
                        {t('sign_out', 'Sign Out')}
                      </p>
                      <p className="text-[10px] text-rose-500/80 dark:text-rose-400/70">Clear session & log out</p>
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 4. More Options / Right Utility Dock Toggle Button (⋮) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                if (onToggleUtilityDock) {
                  onToggleUtilityDock();
                } else {
                  setShowMoreMenu(!showMoreMenu);
                }
              }}
              className={`p-2 rounded-xl transition shadow-xs cursor-pointer ${
                isUtilityDockOpen
                  ? 'bg-[linear-gradient(135deg,#FBF0C9_0%,#F5E1A4_100%)] hover:bg-[linear-gradient(135deg,#F7E7B0_0%,#EED382_100%)] text-[#1E293B] border border-[#E8C973] dark:bg-none dark:bg-[#FEF08A] dark:border-[#FDE047]'
                  : 'text-slate-700 dark:text-[#A3A3A3] hover:text-slate-900 dark:hover:text-white bg-white dark:bg-[#1f1f1f] hover:bg-[#FDF9EC] dark:hover:bg-[#242424] border border-[#F3E8C8] dark:border-white/10 hover:border-[#E8C973] dark:hover:border-[#a66bff]/60'
              }`}
              title="Toggle Utility Sidebar (⋮)"
              aria-label="Toggle Utility Sidebar"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Quick Calculator Modal */}
      <CalculatorModal
        isOpen={showCalculator}
        onClose={() => setShowCalculator(false)}
      />

      {/* Financial Calendar Modal Integrated with Bill & Reminder */}
      <CalendarModal
        isOpen={showCalendar}
        onClose={() => setShowCalendar(false)}
      />

      {/* Quick Notes & Records Modal */}
      <NotesModal
        isOpen={showNotes}
        onClose={() => setShowNotes(false)}
      />
    </header>
  );
}
