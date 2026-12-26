import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Building2,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  PlusCircle,
  RefreshCw,
  Search,
  Filter,
  IndianRupee,
  ShieldCheck,
  Server,
  Calendar,
  Layers,
  ArrowUpRight,
  Sparkles,
  Menu,
  X,
} from 'lucide-react';
import Sidebar from './components/Sidebar';
import DashboardView from './components/DashboardView';
import SegregationView from './components/SegregationView';
import SplitAndCollectPlaceholder from './components/SplitAndCollectPlaceholder';
import GoalTargetView from './components/GoalTargetView';
import BillsAndRemindersView from './components/BillsAndRemindersView';
import WalletsView from './components/WalletsView';
import ContactUsView from './components/ContactUsView';
import SubscriptionPlansView from './components/SubscriptionPlansView';
import WealthAcademyView from './components/WealthAcademyView';
import Header from './components/Header';
import LandingPage from './components/LandingPage';
import Auth from './components/Auth';
import Settings from './components/Settings';
import IncomeStreamsView from './components/IncomeStreamsView';
import FinancialIntelligenceView from './components/FinancialIntelligenceView';
import AIFinancialChatbot from './components/AIFinancialChatbot';
import { useLanguage } from './context/LanguageContext';
import { useRewards } from './context/RewardContext';
import OrganisationMaintainer from './components/OrganisationMaintainer';
import Rewards from './components/Rewards';
import BusinessPlan from './components/BusinessPlan';
import TouristTravelBudget from './components/TouristTravelBudget';
import RightUtilityDock from './components/RightUtilityDock';
import SlideOverUtilityDrawer from './components/SlideOverUtilityDrawer';
import ErrorBoundary from './components/ErrorBoundary';
import apiClient, { API_BASE_URL } from './apiClient';
import { formatINR, formatDateTimeDDMMMYYYY as formatDate } from './utils/formatters';

// Plan normalizer helper
const getNormalizedPlan = (user) => {
  try {
    const userPlan = user?.subscription?.name || user?.subscription?.id || user?.subscription || user?.plan;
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
    console.warn('Error reading sts_active_subscription in App:', e);
  }
  return 'family';
};

// Plan-based tab permissions checker
const isTabAllowedForPlan = (tab, plan) => {
  const p = (plan || 'family').toLowerCase();
  const t = (tab || '').toLowerCase().replace(/_/g, '-');

  // Common tabs allowed across all plans
  if (
    t === 'dashboard' ||
    t === 'contact-us' ||
    t === 'contact' ||
    t === 'settings' ||
    t === 'subscription' ||
    t === 'wallets' ||
    t === 'payments' ||
    t === 'reward' ||
    t === 'rewards' ||
    t === 'business-plan' ||
    t === 'tourist-travel-budget'
  ) {
    return true;
  }

  // Financial Intelligence and Income Streams are restricted exclusively to Family Plan
  if (t === 'financial-intelligence' || t === 'income-streams') {
    return p.includes('family') || p.includes('elite');
  }

  // Live Worth module has been removed; disallow to ensure clean redirect to dashboard
  if (t === 'live-worth') {
    return false;
  }

  // Student plan allows only: Dashboard, Expenses (segregation), Split & Collect, Goal Target, Bill & Reminder (+ Contact Us & Settings)
  // Hides: Financial Intelligence, AI Financial Assistant, Income Streams, Organisation Maintainer
  if (p.includes('student') || p.includes('silver')) {
    return (
      t === 'segregation' ||
      t === 'expenses' ||
      t === 'split-collect' ||
      t === 'goal-target' ||
      t === 'bills-reminders' ||
      t === 'bill-reminder'
    );
  }

  // Single plan shows all modules EXCEPT Income Streams & Financial Intelligence
  if (p.includes('single') || p.includes('gold')) {
    return t !== 'income-streams' && t !== 'financial-intelligence';
  }

  // Family plan shows all modules without restriction
  return true;
};

export default function App() {
  // Primary Route State: 'landing' (/) | 'auth' (/login) | 'dashboard' (/dashboard) | '/settings' | '/income-streams'
  const getInitialRoute = () => {
    const path = window.location.pathname;
    if (path === '/login' || path === '/auth' || path === '/signin' || path === '/signup') return 'auth';
    if (
      path === '/dashboard' ||
      path === '/settings' ||
      path === '/income-streams' ||
      path === '/live-worth' ||
      path === '/live_worth' ||
      path === '/organisation-maintainer' ||
      path === '/organisation_maintainer' ||
      path === '/financial-intelligence' ||
      path === '/financial_intelligence' ||
      path === '/ai-financial-assistant' ||
      path === '/ai_financial_assistant' ||
      path === '/ai-chatbot' ||
      path === '/reward' ||
      path === '/rewards' ||
      path === '/business-plan' ||
      path === '/business_plan' ||
      path === '/tourist-travel-budget' ||
      path === '/tourist_travel_budget'
    ) return 'dashboard';
    return 'landing';
  };

  const [currentRoute, setCurrentRoute] = useState(getInitialRoute);
  const [authMode, setAuthMode] = useState(() => {
    const path = window.location.pathname;
    return path === '/signup' ? 'signup' : 'signin';
  });
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const stored = localStorage.getItem('sts_user');
      const avatar = localStorage.getItem('sts_user_avatar');
      const user = stored ? JSON.parse(stored) : null;
      if (user && avatar) {
        user.avatar = avatar;
      }
      return user;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const handleAvatarUpdate = () => {
      try {
        const avatar = localStorage.getItem('sts_user_avatar');
        setCurrentUser((prev) => {
          if (!prev) return prev;
          const copy = { ...prev };
          if (avatar) copy.avatar = avatar;
          else delete copy.avatar;
          return copy;
        });
      } catch (e) {
        console.warn(e);
      }
    };
    window.addEventListener('sts_avatar_changed', handleAvatarUpdate);
    return () => window.removeEventListener('sts_avatar_changed', handleAvatarUpdate);
  }, []);

  const navigateTo = (route, mode = 'signin') => {
    setCurrentRoute(route);
    if (mode) setAuthMode(mode);
    let targetPath = '/';
    if (route === 'auth') targetPath = mode === 'signup' ? '/signup' : '/login';
    else if (route === 'dashboard') targetPath = '/dashboard';
    else targetPath = '/';

    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      if (path === '/login' || path === '/auth' || path === '/signin') {
        setCurrentRoute('auth');
        setAuthMode('signin');
      } else if (path === '/signup') {
        setCurrentRoute('auth');
        setAuthMode('signup');
      } else if (path === '/dashboard' || path === '/settings' || path === '/income-streams' || path === '/live-worth' || path === '/live_worth' || path === '/organisation-maintainer' || path === '/organisation_maintainer' || path === '/financial-intelligence' || path === '/financial_intelligence' || path === '/reward' || path === '/rewards' || path === '/business-plan' || path === '/business_plan') {
        setCurrentRoute('dashboard');
        const currentPlan = getNormalizedPlan(currentUser);
        if (path === '/settings') {
          setActiveTab('settings');
          setMainNavTab('Expense');
        } else if (path === '/financial-intelligence' || path === '/financial_intelligence') {
          const allowed = isTabAllowedForPlan('financial_intelligence', currentPlan);
          setActiveTab(allowed ? 'financial_intelligence' : 'subscription');
          setMainNavTab('Expense');
        } else if (path === '/income-streams') {
          const allowed = isTabAllowedForPlan('income-streams', currentPlan);
          setActiveTab(allowed ? 'income-streams' : 'subscription');
          setMainNavTab('Expense');
        } else if (path === '/live-worth' || path === '/live_worth') {
          setActiveTab('dashboard');
          setMainNavTab('Expense');
          window.history.replaceState(null, '', '/dashboard');
        } else if (path === '/organisation-maintainer' || path === '/organisation_maintainer') {
          setActiveTab(isTabAllowedForPlan('organisation_maintainer', currentPlan) ? 'organisation_maintainer' : 'dashboard');
          setMainNavTab('Expense');
        } else if (path === '/reward' || path === '/rewards') {
          setActiveTab('reward');
          setMainNavTab('Expense');
        } else if (path === '/business-plan' || path === '/business_plan') {
          setActiveTab('business_plan');
          setMainNavTab('Expense');
        } else if (path === '/tourist-travel-budget' || path === '/tourist_travel_budget') {
          setActiveTab('tourist_travel_budget');
          setMainNavTab('Expense');
        }
      } else {
        setCurrentRoute('landing');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const [isSessionChecking, setIsSessionChecking] = useState(true);

  const clearUserStorage = () => {
    try {
      apiClient.clearAuthToken();
      localStorage.removeItem('sts_demo_mode');
      localStorage.removeItem('sts_user');
      localStorage.removeItem('sts_user_avatar');
      localStorage.removeItem('sts_bills');
      localStorage.removeItem('sts_goals');
      localStorage.removeItem('sts_splits');
      localStorage.removeItem('sts_bank_accounts');
      localStorage.removeItem('sts_user_notes');
      localStorage.removeItem('sts_live_worth_base');
      localStorage.removeItem('sts_live_worth_rate');
      localStorage.removeItem('sts_live_worth_mode');
      localStorage.removeItem('sts_live_worth_yield_pct');
      localStorage.removeItem('sts_live_worth_name');
    } catch (e) {
      console.warn(e);
    }
  };

  // Verify backend session on startup
  useEffect(() => {
    let isMounted = true;
    apiClient.warmUpBackend();

    const verifySession = async () => {
      try {
        const storedDemoMode = localStorage.getItem('sts_demo_mode') === 'true';
        const storedUserRaw = localStorage.getItem('sts_user');
        const storedUser = storedUserRaw ? JSON.parse(storedUserRaw) : null;
        if (storedDemoMode && storedUser?.isDemo) {
          if (isMounted) {
            setCurrentUser(storedUser);
          }
          return;
        }
      } catch (e) {
        console.warn(e);
      }

      try {
        const res = await apiClient.get('/api/auth/me', { timeout: 120000, retryOnColdStart: false });
        if (res.ok) {
          const data = await res.json();
          if (data?.success && data?.user) {
            if (isMounted) {
              const avatar = localStorage.getItem('sts_user_avatar');
              const userObj = { ...data.user };
              if (avatar) userObj.avatar = avatar;
              setCurrentUser(userObj);
              try {
                localStorage.setItem('sts_user', JSON.stringify(userObj));
              } catch (e) {}
              apiClient.fetchCsrfToken();
            }
            return;
          }
        }
      } catch (err) {
        console.warn('Session check failed:', err.message);
      }

      if (isMounted) {
        clearUserStorage();
        setCurrentUser(null);
        const path = window.location.pathname;
        if (
          path === '/dashboard' ||
          path === '/settings' ||
          path === '/income-streams' ||
          path === '/live-worth' ||
          path === '/organisation-maintainer' ||
          path === '/organisation_maintainer' ||
          path === '/financial-intelligence' ||
          path === '/financial_intelligence' ||
          path === '/reward' ||
          path === '/rewards' ||
          path === '/business-plan' ||
          path === '/business_plan' ||
          path === '/tourist-travel-budget' ||
          path === '/tourist_travel_budget'
        ) {
          setCurrentRoute('auth');
          setAuthMode('signin');
          window.history.pushState(null, '', '/login');
        }
      }
    };

    verifySession().finally(() => {
      if (isMounted) setIsSessionChecking(false);
    });

    const handleUnauthorized = () => {
      try {
        if (localStorage.getItem('sts_demo_mode') === 'true') return;
      } catch (e) {
        console.warn(e);
      }
      clearUserStorage();
      setCurrentUser(null);
      setPayments([]);
      setCurrentRoute('auth');
      setAuthMode('signin');
      window.history.pushState(null, '', '/login');
    };

    window.addEventListener('sts_unauthorized', handleUnauthorized);
    apiClient.setUnauthorizedHandler(handleUnauthorized);

    return () => {
      isMounted = false;
      window.removeEventListener('sts_unauthorized', handleUnauthorized);
    };
  }, []);

  const handleAuthSuccess = (userData, token = null) => {
    clearUserStorage();
    const authToken = token || userData?.token || null;
    if (authToken) {
      apiClient.setAuthToken(authToken);
    }
    if (userData?.isDemo) {
      try {
        localStorage.setItem('sts_demo_mode', 'true');
      } catch (e) {
        console.warn(e);
      }
    }
    setCurrentUser(userData);
    try {
      localStorage.setItem('sts_user', JSON.stringify(userData));
    } catch (e) {
      console.warn(e);
    }
    setMainNavTab('Expense');
    setActiveTab('dashboard');
    navigateTo('dashboard');
    window.dispatchEvent(new Event('sts_data_updated'));
    if (!userData?.isDemo) {
      fetchPayments(true);
    } else {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await apiClient.post('/api/auth/logout');
    } catch (e) {
      console.warn(e);
    }
    clearUserStorage();
    setCurrentUser(null);
    setPayments([]);
    apiClient.setCsrfToken(null);
    window.dispatchEvent(new Event('sts_avatar_changed'));
    window.dispatchEvent(new Event('sts_data_updated'));
    navigateTo('auth', 'signin');
  };

  let t = (key, fallback) => fallback || key;
  try {
    const lang = useLanguage();
    if (lang && typeof lang.t === 'function') {
      t = lang.t;
    }
  } catch (err) {
    console.warn('App LanguageContext fallback:', err);
  }

  // Sync theme with document element on mount and external theme changes
  useEffect(() => {
    const applySavedTheme = () => {
      try {
        const savedTheme =
          localStorage.getItem('sts_theme_mode') ||
          localStorage.getItem('theme') ||
          localStorage.getItem('sts_theme') ||
          'light';
        if (savedTheme === 'dark') {
          document.documentElement.classList.add('dark');
          document.body.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
          document.body.classList.remove('dark');
        }
      } catch (e) {
        console.warn(e);
      }
    };
    applySavedTheme();
    window.addEventListener('sts_theme_changed', applySavedTheme);
    window.addEventListener('storage', applySavedTheme);
    return () => {
      window.removeEventListener('sts_theme_changed', applySavedTheme);
      window.removeEventListener('storage', applySavedTheme);
    };
  }, []);

  // Navigation State: 'dashboard' is active by default (or 'settings' if navigating to /settings, 'income-streams' if /income-streams)
  const [activeTab, setActiveTab] = useState(() => {
    let initialTab = 'dashboard';
    if (typeof window !== 'undefined') {
      if (window.location.pathname === '/settings') initialTab = 'settings';
      else if (window.location.pathname === '/income-streams') initialTab = 'income-streams';
      else if (window.location.pathname === '/live-worth' || window.location.pathname === '/live_worth') {
        initialTab = 'dashboard';
        window.history.replaceState(null, '', '/dashboard');
      }
      else if (window.location.pathname === '/financial-intelligence' || window.location.pathname === '/financial_intelligence') initialTab = 'financial_intelligence';
      else if (window.location.pathname === '/ai-financial-assistant' || window.location.pathname === '/ai_financial_assistant' || window.location.pathname === '/ai-chatbot') initialTab = 'ai_financial_assistant';
      else if (window.location.pathname === '/organisation-maintainer' || window.location.pathname === '/organisation_maintainer') initialTab = 'organisation_maintainer';
      else if (window.location.pathname === '/reward' || window.location.pathname === '/rewards') initialTab = 'reward';
      else if (window.location.pathname === '/business-plan' || window.location.pathname === '/business_plan') initialTab = 'business_plan';
      else if (window.location.pathname === '/tourist-travel-budget' || window.location.pathname === '/tourist_travel_budget') initialTab = 'tourist_travel_budget';
    }
    const currentPlan = getNormalizedPlan();
    if (!isTabAllowedForPlan(initialTab, currentPlan)) {
      return (initialTab === 'financial_intelligence' || initialTab === 'income-streams') ? 'subscription' : 'dashboard';
    }
    return initialTab;
  });

  // Auto-redirect to subscription view or dashboard if subscription plan does not permit current tab
  useEffect(() => {
    const checkPlanAndTab = () => {
      const currentPlan = getNormalizedPlan(currentUser);
      if (!isTabAllowedForPlan(activeTab, currentPlan)) {
        const fallbackTab = (activeTab === 'financial_intelligence' || activeTab === 'income-streams' || activeTab === 'financial-intelligence') ? 'subscription' : 'dashboard';
        setActiveTab(fallbackTab);
        if (typeof window !== 'undefined' && window.location.pathname !== '/dashboard' && window.location.pathname !== '/') {
          window.history.replaceState(null, '', '/dashboard');
        }
      }
    };

    checkPlanAndTab();

    const handleSubChange = () => {
      checkPlanAndTab();
    };

    window.addEventListener('sts_subscription_changed', handleSubChange);
    window.addEventListener('storage', handleSubChange);
    return () => {
      window.removeEventListener('sts_subscription_changed', handleSubChange);
      window.removeEventListener('storage', handleSubChange);
    };
  }, [activeTab, currentUser]);
  const [mainNavTab, setMainNavTab] = useState('Expense');
  const [segregationSource, setSegregationSource] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Right-Edge Utility Dock & Drawer State ('calc' | 'calendar' | 'notes')
  // By default on page load, keep the slim right-edge utility sidebar hidden/closed
  const [isUtilityDockOpen, setIsUtilityDockOpen] = useState(false);
  const [activeUtilityTab, setActiveUtilityTab] = useState(null); // 'calc' | 'calendar' | 'notes' | null

  // Toggle utility dock via three-dot button strictly
  const handleToggleUtilityDock = () => {
    const next = !isUtilityDockOpen;
    setIsUtilityDockOpen(next);
    if (!next) {
      setActiveUtilityTab(null);
    }
  };

  const handleOpenUtility = (tab = 'calc') => {
    setIsUtilityDockOpen(true);
    setActiveUtilityTab(tab);
  };

  const handleCloseUtilityDrawer = () => {
    setActiveUtilityTab(null);
  };

  const handleCloseAllUtility = () => {
    setIsUtilityDockOpen(false);
    setActiveUtilityTab(null);
  };

  const handleToggleSidebar = () => {
    setIsSidebarOpen((prev) => !prev);
    setIsMobileMenuOpen((prev) => !prev);
  };

  const { recordModuleVisit } = useRewards();

  // Award +5 daily session bonus when visiting any of the 12 core modules
  useEffect(() => {
    if (currentRoute !== 'dashboard' || !currentUser || mainNavTab !== 'Expense') return;
    const currentPlan = getNormalizedPlan(currentUser);
    if (isTabAllowedForPlan(activeTab, currentPlan)) {
      recordModuleVisit(activeTab);
    }
  }, [currentRoute, currentUser, mainNavTab, activeTab, recordModuleVisit]);

  // Allow Split & Collect Destination Guide to switch seamlessly to Tourist & Travel Budget
  useEffect(() => {
    const handleNavigateTouristBudget = () => {
      setMainNavTab('Expense');
      setActiveTab('tourist_travel_budget');
    };
    window.addEventListener('sts_navigate_to_tourist_budget', handleNavigateTouristBudget);
    return () => window.removeEventListener('sts_navigate_to_tourist_budget', handleNavigateTouristBudget);
  }, []);

  const handleNavigateFromReward = useCallback(
    (tabId) => {
      setMainNavTab('Expense');
      const currentPlan = getNormalizedPlan(currentUser);
      if (isTabAllowedForPlan(tabId, currentPlan)) {
        setActiveTab(tabId);
        recordModuleVisit(tabId);
      } else {
        const fallbackTab =
          tabId === 'financial_intelligence' ||
          tabId === 'income-streams' ||
          tabId === 'financial-intelligence'
            ? 'subscription'
            : 'dashboard';
        setActiveTab(fallbackTab);
      }
    },
    [currentUser, recordModuleVisit]
  );

  // Payments State (for Direct Payments view)
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [backendHealth, setBackendHealth] = useState(null);

  // Form State
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState('completed');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  const [formSuccess, setFormSuccess] = useState(null);

  // Filter & Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Check Backend Health (single request, no aggressive retry loop)
  const checkHealth = useCallback(async () => {
    const result = await apiClient.checkHealthWithRetry({ maxAttempts: 1 });
    if (result.ok) {
      setBackendHealth(result.data);
    } else {
      setBackendHealth({ status: 'offline', error: result.error || 'HTTP error' });
    }
  }, []);

  // Fetch Payments from Backend
  const fetchPayments = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);
    setError(null);

    try {
      const res = await apiClient.get('/api/payments', { retryOnColdStart: false });
      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}: ${res.statusText}`);
      }
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setPayments(json.data);
      } else if (Array.isArray(json)) {
        setPayments(json);
      } else {
        setPayments([]);
      }
    } catch (err) {
      console.error('Fetch payments error:', err);
      setError(err.message || 'Unable to connect to payment server');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser && !currentUser?.isDemo) {
      fetchPayments();
    } else if (currentUser?.isDemo) {
      setLoading(false);
    }
  }, [currentUser, fetchPayments]);

  // Call /api/health once on mount; only poll when authenticated and outside Extracted Statement Ledger
  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  useEffect(() => {
    if (!currentUser || activeTab === 'segregation') return undefined;
    const interval = setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) {
        checkHealth();
      }
    }, 120000);
    return () => clearInterval(interval);
  }, [currentUser, activeTab, checkHealth]);

  // Handle Submit Form
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError('Payment title cannot be empty.');
      return;
    }

    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      setFormError('Please enter a valid amount greater than ₹0.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: cleanTitle,
        amount: numericAmount,
        status,
      };

      const res = await apiClient.post('/api/payments', payload);

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || (data.errors && data.errors.join(', ')) || 'Failed to submit payment');
      }

      setFormSuccess(`Payment of ${formatINR(numericAmount)} successfully recorded!`);
      setTitle('');
      setAmount('');
      setStatus('completed');

      await fetchPayments(true);

      setTimeout(() => {
        setFormSuccess(null);
      }, 5000);
    } catch (err) {
      console.error('Submit payment error:', err);
      setFormError(err.message || 'Error occurred while saving transaction');
    } finally {
      setSubmitting(false);
    }
  };

  const stats = useMemo(() => {
    const totalCount = payments.length;
    const totalAmount = payments.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
    const completedList = payments.filter((p) => (p.status || '').toLowerCase() === 'completed');
    const completedAmount = completedList.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
    const pendingList = payments.filter((p) => (p.status || '').toLowerCase() === 'pending');
    const pendingAmount = pendingList.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);

    return {
      totalCount,
      totalAmount,
      completedCount: completedList.length,
      completedAmount,
      pendingCount: pendingList.length,
      pendingAmount,
    };
  }, [payments]);

  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      const matchesSearch =
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(p.id).includes(searchQuery);
      const matchesStatus =
        statusFilter === 'all' ||
        (p.status || '').toLowerCase() === statusFilter.toLowerCase();
      return matchesSearch && matchesStatus;
    });
  }, [payments, searchQuery, statusFilter]);

  const presetTitles = [
    'Cloud Infrastructure',
    'Payment Gateway Fees',
    'Security & Audit Compliance',
    'Savings & Tax Reserve',
  ];

  // 1. Landing Page Route
  if (currentRoute === 'landing') {
    return (
      <LandingPage
        onNavigateToAuth={(mode) => navigateTo('auth', mode)}
        onLaunchDashboard={() => navigateTo('dashboard')}
      />
    );
  }

  // 2. Auth Portal Route (Sign-In & Sign-Up)
  if (currentRoute === 'auth') {
    return (
      <Auth
        initialMode={authMode}
        onAuthSuccess={handleAuthSuccess}
        onBackToLanding={() => navigateTo('landing')}
      />
    );
  }

  // 3. Authenticated Dashboard Route (Unchanged Original Dashboard)
  if (!currentUser) {
    if (isSessionChecking) {
      return (
        <div className="h-screen w-full flex items-center justify-center bg-white dark:bg-[#171717] text-slate-600 dark:text-[#A3A3A3]">
          <div className="flex flex-col items-center space-y-3">
            <RefreshCw className="w-6 h-6 animate-spin text-emerald-600 dark:text-[#FEF08A]" />
            <span className="text-xs font-semibold text-slate-900 dark:text-white">Verifying secure session...</span>
          </div>
        </div>
      );
    }
    return (
      <Auth
        initialMode="signin"
        onAuthSuccess={handleAuthSuccess}
        onBackToLanding={() => navigateTo('landing')}
      />
    );
  }

  return (
    <div
      className="h-screen overflow-hidden overflow-x-hidden max-w-full w-full bg-[#FCFBF7] dark:bg-[#171717] text-slate-900 dark:text-white flex flex-col font-sans selection:bg-[#F5E1A4] selection:text-[#1E293B] relative transition-colors duration-200"
      style={{ height: '100vh', overflow: 'hidden' }}
    >
      {/* Top Navbar Header Component */}
      <Header
        isMobileMenuOpen={isMobileMenuOpen}
        setIsMobileMenuOpen={setIsMobileMenuOpen}
        activeMainTab={mainNavTab}
        setActiveMainTab={setMainNavTab}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        backendHealth={backendHealth}
        onToggleSidebar={handleToggleSidebar}
        currentUser={currentUser}
        onOpenSettings={() => {
          setMainNavTab('Expense');
          setActiveTab('settings');
        }}
        onOpenSubscription={() => {
          setMainNavTab('Expense');
          setActiveTab('subscription');
        }}
        onSignOut={handleSignOut}
        onOpenUtility={handleOpenUtility}
        onToggleUtilityDock={handleToggleUtilityDock}
        isUtilityDockOpen={isUtilityDockOpen}
      />

      {/* Main Layout: Sidebar + Content */}
      <div
        className="flex flex-1 relative overflow-hidden overflow-x-hidden max-w-full w-full"
        style={{ height: 'calc(100vh - 64px)' }}
      >
        {/* Desktop Sidebar (Toggled with isSidebarOpen) */}
        {isSidebarOpen && (
          <div
            className="hidden md:block h-full flex-shrink-0"
            style={{ height: 'calc(100vh - 64px)' }}
          >
            <Sidebar
              activeTab={
                mainNavTab === 'Expense'
                  ? activeTab === 'segregation' && segregationSource === 'dashboard'
                    ? 'dashboard'
                    : activeTab
                  : mainNavTab === 'Subscription'
                  ? 'subscription'
                  : ''
              }
              setActiveTab={(tab) => {
                setMainNavTab('Expense');
                setSegregationSource(null);
                const currentPlan = getNormalizedPlan(currentUser);
                if (isTabAllowedForPlan(tab, currentPlan)) {
                  setActiveTab(tab);
                } else {
                  const fallbackTab = (tab === 'financial_intelligence' || tab === 'income-streams' || tab === 'financial-intelligence') ? 'subscription' : 'dashboard';
                  setActiveTab(fallbackTab);
                }
              }}
              backendHealth={backendHealth}
              currentUser={currentUser}
            />
          </div>
        )}

        {/* Mobile Sidebar Overlay */}
        {isMobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex animate-fadeIn">
            <div
              className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <div className="relative z-10 w-64 max-w-[80vw] bg-[#F3F8F4] dark:bg-[#171717] h-full shadow-2xl overflow-y-auto transform transition-transform duration-300 ease-in-out">
              <Sidebar
                activeTab={
                  mainNavTab === 'Expense'
                    ? activeTab === 'segregation' && segregationSource === 'dashboard'
                      ? 'dashboard'
                      : activeTab
                    : mainNavTab === 'Subscription'
                    ? 'subscription'
                    : ''
                }
                setActiveTab={(tab) => {
                  setMainNavTab('Expense');
                  setSegregationSource(null);
                  const currentPlan = getNormalizedPlan(currentUser);
                  if (isTabAllowedForPlan(tab, currentPlan)) {
                    setActiveTab(tab);
                  } else {
                    const fallbackTab = (tab === 'financial_intelligence' || tab === 'income-streams' || tab === 'financial-intelligence') ? 'subscription' : 'dashboard';
                    setActiveTab(fallbackTab);
                  }
                  setIsMobileMenuOpen(false);
                }}
                backendHealth={backendHealth}
                currentUser={currentUser}
              />
            </div>
          </div>
        )}

        {/* Primary Main View Container with dynamic right margin / reflow when dock/drawer opens */}
        <main
          className={`flex-1 overflow-y-auto h-full w-full min-w-0 overflow-x-hidden max-w-full px-3 sm:px-4 md:px-6 py-4 md:py-6 ${
            isSidebarOpen ? 'max-w-7xl' : 'w-full max-w-full'
          } mx-auto bg-[#FCFBF7] dark:bg-[#171717] text-slate-900 dark:text-white transition-all duration-300 ${
            activeUtilityTab
              ? 'md:mr-[416px]'
              : isUtilityDockOpen
              ? 'md:mr-14'
              : 'mr-0'
          }`}
          style={{
            flex: 1,
            overflowY: 'auto',
            height: 'calc(100vh - 64px)',
          }}
        >
          <ErrorBoundary resetKey={`${mainNavTab}-${activeTab}`}>
          {mainNavTab === 'Social' ? (
            <WealthAcademyView onReturnToExpense={() => setMainNavTab('Expense')} />
          ) : mainNavTab === 'Wallet' ? (
            <WalletsView currentUser={currentUser} />
          ) : (mainNavTab === 'Subscription' || mainNavTab === 'subscription') ? (
            <SubscriptionPlansView currentUser={currentUser} />
          ) : (
            <>
              {/* TAB 0: DASHBOARD (Active Default) */}
              {activeTab === 'dashboard' && (
                <DashboardView
                  setActiveTab={(tab) => {
                    setSegregationSource(tab === 'segregation' ? 'dashboard' : null);
                    setActiveTab(tab);
                  }}
                  onNavigateToSegregation={() => {
                    setSegregationSource('dashboard');
                    setActiveTab('segregation');
                  }}
                />
              )}

              {/* TAB: FINANCIAL INTELLIGENCE */}
              {(activeTab === 'financial_intelligence' || activeTab === 'financial-intelligence') && isTabAllowedForPlan('financial_intelligence', getNormalizedPlan(currentUser)) && (
                <FinancialIntelligenceView />
              )}

              {/* TAB: AI FINANCIAL ASSISTANT */}
              {(activeTab === 'ai_financial_assistant' || activeTab === 'ai-financial-assistant' || activeTab === 'ai_chatbot' || activeTab === 'ai-chatbot') && isTabAllowedForPlan('ai_financial_assistant', getNormalizedPlan(currentUser)) && (
                <AIFinancialChatbot />
              )}

              {/* TAB 1: SEGREGATION */}
              {activeTab === 'segregation' && (
                <SegregationView
                  fromDashboard={segregationSource === 'dashboard'}
                  onBackToDashboard={() => {
                    setSegregationSource(null);
                    setActiveTab('dashboard');
                  }}
                />
              )}

              {/* TAB 2: SPLIT & COLLECT */}
              {(activeTab === 'split_collect' || activeTab === 'split-collect') && (
                <SplitAndCollectPlaceholder
                  onOpenTouristBudget={() => {
                    setMainNavTab('Expense');
                    setActiveTab('tourist_travel_budget');
                  }}
                />
              )}

              {/* TAB 3: GOAL TARGET */}
              {(activeTab === 'goal_target' || activeTab === 'goal-target') && <GoalTargetView />}

              {/* TAB 4: BILL & REMINDER */}
              {(activeTab === 'bills_reminders' || activeTab === 'bill-reminder' || activeTab === 'bills-reminders') && <BillsAndRemindersView />}

              {/* TAB: INCOME STREAMS */}
              {(activeTab === 'income-streams' || activeTab === 'income_streams') && isTabAllowedForPlan('income-streams', getNormalizedPlan(currentUser)) && (
                <IncomeStreamsView />
              )}

              {/* TAB: ORGANISATION MAINTAINER */}
              {(activeTab === 'organisation_maintainer' || activeTab === 'organisation-maintainer') && isTabAllowedForPlan('organisation_maintainer', getNormalizedPlan(currentUser)) && (
                <OrganisationMaintainer currentUser={currentUser} />
              )}

              {/* TAB: REWARD */}
              {(activeTab === 'reward' || activeTab === 'rewards') && (
                <Rewards onNavigateModule={handleNavigateFromReward} />
              )}

              {/* TAB: BUSINESS PLAN */}
              {(activeTab === 'business_plan' || activeTab === 'business-plan') && (
                <BusinessPlan />
              )}

              {/* TAB: TOURIST & TRAVEL BUDGET */}
              {(activeTab === 'tourist_travel_budget' || activeTab === 'tourist-travel-budget') && (
                <TouristTravelBudget
                  onBackToSplitCollect={() => {
                    setMainNavTab('Expense');
                    setActiveTab('split_collect');
                  }}
                />
              )}

              {/* TAB 5: WALLETS */}
              {activeTab === 'wallets' && (
                <WalletsView currentUser={currentUser} />
              )}

              {/* TAB 6: CONTACT US */}
              {(activeTab === 'contact_us' || activeTab === 'contact') && (
                <ContactUsView currentUser={currentUser} />
              )}

              {/* TAB 7: SETTINGS */}
              {activeTab === 'settings' && (
                <Settings
                  currentUser={currentUser}
                  setCurrentUser={setCurrentUser}
                />
              )}

              {/* TAB 8: SUBSCRIPTION PLANS */}
              {activeTab === 'subscription' && (
                <SubscriptionPlansView currentUser={currentUser} />
              )}

              {/* TAB 6: DIRECT PAYMENTS (Preserved feature) */}
              {activeTab === 'payments' && (
                <div className="space-y-8 animate-fadeIn">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <h2 className="text-2xl font-black text-white">Direct Outflow & Payment Processing</h2>
                      <p className="text-xs text-[#A3A3A3]">Direct vendor payouts, compliance settlement, and payment dispatch</p>
                    </div>
                    <button
                      onClick={() => fetchPayments(true)}
                      disabled={refreshing}
                      className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#1f1f1f] hover:bg-[#242424] text-white text-xs font-medium border border-white/10 hover:border-[#a66bff]/60 transition"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#FEF08A]' : 'text-[#a66bff]'}`} />
                      <span>Sync Payments</span>
                    </button>
                  </div>

                  {/* Metric Cards Row */}
                  <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="rounded-2xl bg-[#1f1f1f] border border-white/10 p-5 shadow-sm">
                      <p className="text-xs font-medium uppercase text-[#A3A3A3]">Total Outflow</p>
                      <h3 className="text-2xl font-black text-white mt-1">{formatINR(stats.totalAmount)}</h3>
                      <p className="text-xs text-[#FEF08A] mt-3 font-semibold">
                        {stats.totalCount} transactions
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#1f1f1f] border border-white/10 p-5 shadow-sm">
                      <p className="text-xs font-medium uppercase text-[#A3A3A3]">Settled (Completed)</p>
                      <h3 className="text-2xl font-black text-white mt-1">{formatINR(stats.completedAmount)}</h3>
                      <p className="text-xs text-[#a66bff] mt-3 font-semibold">
                        {stats.completedCount} payments
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#1f1f1f] border border-white/10 p-5 shadow-sm">
                      <p className="text-xs font-medium uppercase text-[#A3A3A3]">In Pipeline (Pending)</p>
                      <h3 className="text-2xl font-black text-white mt-1">{formatINR(stats.pendingAmount)}</h3>
                      <p className="text-xs text-[#FEF08A] mt-3 font-semibold">
                        {stats.pendingCount} awaiting
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#1f1f1f] border border-white/10 p-5 shadow-sm">
                      <p className="text-xs font-medium uppercase text-[#A3A3A3]">Average Ticket</p>
                      <h3 className="text-2xl font-black text-white mt-1">
                        {formatINR(stats.totalCount > 0 ? stats.totalAmount / stats.totalCount : 0)}
                      </h3>
                      <p className="text-xs text-[#a66bff] mt-3 font-semibold">Real-time mean</p>
                    </div>
                  </section>

                  {/* Form & Real-time transactions list */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    <section className="lg:col-span-5 bg-[#1f1f1f] rounded-2xl border border-white/10 p-6 shadow-sm">
                      <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-6">
                        <div className="flex items-center space-x-2.5">
                          <div className="p-2 rounded-lg bg-[#a66bff]/15 text-[#a66bff]">
                            <PlusCircle className="w-5 h-5" />
                          </div>
                          <div>
                            <h2 className="text-lg font-bold text-white">Record New Payment</h2>
                            <p className="text-xs text-[#A3A3A3]">Direct vendor payment entry</p>
                          </div>
                        </div>
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#242424] text-[#a66bff] border border-[#a66bff]/30">INR (₹)</span>
                      </div>

                      {formSuccess && (
                        <div className="mb-4 p-3 rounded-xl bg-[#FEF08A]/15 border border-[#FDE047]/40 text-[#FEF08A] text-xs">
                          {formSuccess}
                        </div>
                      )}

                      {formError && (
                        <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
                          {formError}
                        </div>
                      )}

                      <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                          <label className="block text-xs font-semibold text-[#A3A3A3] uppercase mb-1">
                            Payment Title / Description
                          </label>
                          <input
                            type="text"
                            required
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g. AWS Cloud Services"
                            className="w-full bg-[#242424] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/40 focus:border-[#a66bff] transition"
                          />
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {presetTitles.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setTitle(preset)}
                                className="text-[10px] bg-[#242424] text-[#A3A3A3] hover:text-white px-2 py-0.5 rounded border border-white/10 hover:border-[#a66bff]/60 transition"
                              >
                                {preset}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#A3A3A3] uppercase mb-1">
                            Amount in INR (₹)
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            required
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="0.00"
                            className="w-full bg-[#242424] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-[#A3A3A3] font-mono focus:outline-none focus:ring-2 focus:ring-[#a66bff]/40 focus:border-[#a66bff] transition"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#A3A3A3] uppercase mb-1">Status</label>
                          <div className="grid grid-cols-3 gap-2">
                            {['completed', 'pending', 'processing'].map((s) => (
                              <button
                                key={s}
                                type="button"
                                onClick={() => setStatus(s)}
                                className={`py-2 rounded-xl text-xs capitalize border transition ${status === s
                                  ? 'bg-[#FEF08A] border-[#FDE047] text-[#1E293B] font-semibold'
                                  : 'bg-[#242424] border-white/10 text-[#A3A3A3] hover:text-white hover:border-[#a66bff]/50'
                                  }`}
                              >
                                {s}
                              </button>
                            ))}
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={submitting}
                          className="w-full py-3 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] font-semibold text-sm transition shadow-md active:scale-95 disabled:opacity-50"
                        >
                          {submitting ? 'Recording...' : 'Authorize Payment'}
                        </button>
                      </form>
                    </section>

                    <section className="lg:col-span-7 bg-[#1f1f1f] rounded-2xl border border-white/10 p-6 shadow-sm space-y-4">
                      <div className="flex items-center justify-between pb-3 border-b border-white/10">
                        <h3 className="text-base font-bold text-white">Direct Payment Records</h3>
                        <div className="flex items-center space-x-1 bg-[#242424] p-1 rounded-lg text-xs border border-white/10">
                          {['all', 'completed', 'pending'].map((tab) => (
                            <button
                              key={tab}
                              onClick={() => setStatusFilter(tab)}
                              className={`px-2.5 py-1 rounded capitalize transition ${statusFilter === tab ? 'bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] font-semibold shadow-sm' : 'text-[#A3A3A3] hover:text-white'
                                }`}
                            >
                              {tab}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2 max-h-[460px] overflow-y-auto">
                        {filteredPayments.map((item) => (
                          <div
                            key={item.id}
                            className="p-3.5 rounded-xl bg-[#242424] border border-white/10 flex items-center justify-between hover:border-[#a66bff]/50 transition"
                          >
                            <div>
                              <p className="text-sm font-semibold text-white">{item.title}</p>
                              <p className="text-xs text-[#A3A3A3]">{formatDate(item.created_at)}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-bold font-mono text-[#FEF08A]">{formatINR(item.amount)}</p>
                              <span className="text-[10px] uppercase font-semibold text-[#a66bff]">{item.status}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  </div>
                </div>
              )}
            </>
          )}
          </ErrorBoundary>
        </main>

        {/* Right-Edge Utility Dock (ONLY 3 Icons: Calendar, Calculator, Notes) */}
        {isUtilityDockOpen && (
          <RightUtilityDock
            onOpenTab={handleOpenUtility}
            activeDrawerTab={activeUtilityTab}
            isDrawerOpen={Boolean(activeUtilityTab)}
            onCloseAll={handleCloseAllUtility}
          />
        )}
      </div>

      {/* Slide-Over Utility Drawer */}
      <SlideOverUtilityDrawer
        isOpen={Boolean(activeUtilityTab)}
        onClose={handleCloseUtilityDrawer}
        activeTab={activeUtilityTab}
        setActiveTab={setActiveUtilityTab}
      />
    </div>
  );
}
