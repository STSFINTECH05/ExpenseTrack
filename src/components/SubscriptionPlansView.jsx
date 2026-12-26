import React, { useState, useEffect } from 'react';
import {
  Crown,
  Sparkles,
  Gem,
  CheckCircle2,
  Landmark,
  QrCode,
  ShieldCheck,
  X,
  ArrowRight,
  Zap,
  Check,
  Building2,
  Clock,
  Lock,
  Layers,
  CreditCard,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { formatDateDDMMMYYYY } from '../utils/formatters';

const PLAN_RANK = { student: 1, single: 2, family: 3 };

const PLAN_LABELS = {
  student: 'Student Plan',
  single: 'Single Plan (Man / Woman)',
  family: 'Family Plan',
};

function getStoredSubscription() {
  try {
    const stored = localStorage.getItem('sts_active_subscription');
    if (stored) {
      const parsed = JSON.parse(stored);
      if (!parsed.activatedAt) {
        parsed.activatedAt = new Date().toISOString();
        localStorage.setItem('sts_active_subscription', JSON.stringify(parsed));
      }
      return parsed;
    }
    const defaultSub = {
      id: 'family',
      name: 'Family Plan',
      price: '₹239',
      method: 'Net Banking',
      activatedAt: new Date().toISOString(),
    };
    localStorage.setItem('sts_active_subscription', JSON.stringify(defaultSub));
    return defaultSub;
  } catch (e) {
    console.warn('Error reading sts_active_subscription:', e);
    return { id: 'family', name: 'Family Plan', activatedAt: new Date().toISOString() };
  }
}

function getNormalizedPlanId(sub) {
  const raw = String(sub?.id || sub?.name || 'family').toLowerCase();
  if (raw.includes('student') || raw.includes('silver')) return 'student';
  if (raw.includes('family') || raw.includes('elite')) return 'family';
  if (raw.includes('single') || raw.includes('gold')) return 'single';
  return 'family';
}

function calculateRenewalDate(sub) {
  const baseTime = sub?.activatedAt ? new Date(sub.activatedAt).getTime() : NaN;
  const startMs = !isNaN(baseTime) ? baseTime : Date.now();
  const renewalMs = startMs + 30 * 24 * 60 * 60 * 1000;
  return formatDateDDMMMYYYY(new Date(renewalMs));
}

export default function SubscriptionPlansView({ currentUser }) {
  let t = (key, fallback) => fallback || key;
  try {
    const lang = useLanguage();
    if (lang && typeof lang.t === 'function') {
      t = lang.t;
    }
  } catch (err) {
    console.warn('SubscriptionPlansView LanguageContext fallback:', err);
  }

  // Active Plan State (persisted in localStorage)
  const [activeSub, setActiveSub] = useState(getStoredSubscription);
  const activePlanId = getNormalizedPlanId(activeSub);
  const activePlan = PLAN_LABELS[activePlanId] || 'Family Plan';
  const renewalDate = calculateRenewalDate(activeSub);

  // Calculate remaining days out of 30 days based on 24-hour intervals
  const calculateDaysLeft = (sub = getStoredSubscription()) => {
    try {
      if (sub?.activatedAt) {
        const activatedTime = new Date(sub.activatedAt).getTime();
        if (!isNaN(activatedTime)) {
          const diffMs = Date.now() - activatedTime;
          const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
          return Math.max(0, 30 - diffDays);
        }
      }
    } catch (e) {
      console.warn('Error calculating days left:', e);
    }
    return 30;
  };

  const [daysLeft, setDaysLeft] = useState(() => calculateDaysLeft(activeSub));

  // Sync state if subscription changes elsewhere
  useEffect(() => {
    const handleSubChange = () => {
      const sub = getStoredSubscription();
      setActiveSub(sub);
      setDaysLeft(calculateDaysLeft(sub));
    };

    window.addEventListener('sts_subscription_changed', handleSubChange);
    window.addEventListener('storage', handleSubChange);
    return () => {
      window.removeEventListener('sts_subscription_changed', handleSubChange);
      window.removeEventListener('storage', handleSubChange);
    };
  }, []);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  const plans = [
    {
      id: 'student',
      name: 'Student Plan',
      subtitle: 'For verified students & learners',
      badge: 'Starter',
      price: '₹59',
      period: '/ month',
      icon: Gem,
      accentBorder: 'border-white/10 hover:border-[#a66bff]/50',
      iconBg: 'bg-[#242424] text-[#A3A3A3]',
      buttonVariant: 'secondary',
      popular: false,
      features: [
        'Basic statement parser (PDF & CSV)',
        'Single bank wallet synchronization',
        'Standard email support (< 24h SLA)',
        'Income & expense segregation ledger',
        'Direct settlement balance calculation',
      ],
    },
    {
      id: 'single',
      name: 'Single Plan (Man / Woman)',
      subtitle: 'For individual users, single men & women',
      badge: 'Individual',
      price: '₹149',
      period: '/ month',
      icon: Crown,
      accentBorder: 'border-white/10 hover:border-[#a66bff]/60',
      iconBg: 'bg-[#a66bff]/15 text-[#a66bff]',
      buttonVariant: 'secondary',
      popular: false,
      features: [
        'Unlimited bank parsing & statement OCR',
        'Multi-wallets & unlimited bank accounts',
        'AI Financial Assistant',
        'Split automation & shared group ledgers',
        'Priority 24/7 support (< 15 mins SLA)',
        'Goal target milestones & lockup escrow',
        'Automated bill calendar & due alerts',
      ],
    },
    {
      id: 'family',
      name: 'Family Plan',
      subtitle: 'For households, couples & joint family accounts',
      badge: 'Popular',
      price: '₹239',
      period: '/ month',
      icon: Sparkles,
      accentBorder: 'border-[#FDE047]/80 shadow-lg shadow-[#FEF08A]/10 ring-1 ring-[#FDE047]/30',
      iconBg: 'bg-[#FEF08A]/15 text-[#FEF08A]',
      buttonVariant: 'primary',
      popular: true,
      features: [
        'Full fintech suite & automated ledger sorting',
        'Developer API access & custom webhooks',
        'Dedicated account manager & live concierge',
        'Security & compliance audit export reports',
        'Direct disbursement settlement dispatch',
        'Multi-entity company ledger balancing',
      ],
    },
  ];

  const handleOpenPlanModal = (plan) => {
    setSelectedPlan(plan);
    setPaymentSuccess(false);
    setSelectedMethod(null);
    setIsModalOpen(true);
  };

  const handleActivatePayment = (methodName) => {
    if (!selectedPlan) return;
    setSelectedMethod(methodName);

    const activatedAt = new Date().toISOString();
    const subData = {
      id: selectedPlan.id,
      name: selectedPlan.name,
      price: selectedPlan.price,
      method: methodName,
      activatedAt: activatedAt,
    };

    try {
      localStorage.setItem('sts_active_subscription', JSON.stringify(subData));
      window.dispatchEvent(new Event('sts_subscription_changed'));
    } catch (e) {
      console.warn('Error saving subscription:', e);
    }

    setActiveSub(subData);
    setDaysLeft(30);
    setPaymentSuccess(true);
    setToastMessage(`Active Plan: ${selectedPlan.name}`);

    // Auto-dismiss confirmation after 3 seconds
    setTimeout(() => {
      setIsModalOpen(false);
      setPaymentSuccess(false);
    }, 2800);
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-16">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-xl bg-[#1f1f1f] border border-[#a66bff]/40 text-white text-xs shadow-2xl flex items-center space-x-3 backdrop-blur-md animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-[#FEF08A] flex-shrink-0" />
          <span className="font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* Header bar matching clean STS FINTECH aesthetic */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {t('subscription_plan', 'Subscription plan')}
          </h1>
        </div>
      </div>

      {/* 3 Tiers Side-by-Side Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 items-stretch">
        {plans.map((plan) => {
          const Icon = plan.icon;
          const isCurrentActive = activePlanId === plan.id || activePlan === plan.name;
          const isLowerTier = !isCurrentActive && PLAN_RANK[plan.id] < PLAN_RANK[activePlanId];

          return (
            <div
              key={plan.id}
              className={`rounded-2xl bg-[#1f1f1f] border p-6 sm:p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl flex flex-col justify-between relative overflow-hidden group ${plan.accentBorder}`}
            >
              {/* Subtle Ambient Glow for popular tier */}
              {plan.popular && (
                <div className="absolute top-0 right-0 w-44 h-44 bg-[#FEF08A]/10 rounded-full blur-3xl pointer-events-none" />
              )}

              <div>
                {/* Popular / Active Badge */}
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className={`p-2.5 rounded-xl ${plan.iconBg} border border-current/10 shadow-inner`}>
                    <Icon className="w-5 h-5" />
                  </div>

                  <div className="flex items-center space-x-1.5">
                    {plan.popular && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#FEF08A] border border-[#FDE047] text-[#1E293B] shadow-sm shadow-[#FEF08A]/20">
                        Popular
                      </span>
                    )}
                    {isCurrentActive && (
                      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#a66bff]/20 text-[#a66bff] border border-[#a66bff]/40">
                        <Check className="w-3 h-3 stroke-[3]" />
                        <span>Active</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Plan Title */}
                <div>
                  <h3 className="text-xl font-black text-white tracking-tight">
                    {plan.name}
                  </h3>
                  {plan.subtitle && (
                    <p className="text-xs text-[#A3A3A3] mt-1 leading-snug">
                      {plan.subtitle}
                    </p>
                  )}
                </div>

                {/* Price Display */}
                <div className="mt-5 pb-5 border-b border-white/10">
                  <div className="flex items-baseline space-x-1">
                    <span className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                      {plan.price}
                    </span>
                    <span className="text-xs font-semibold text-[#A3A3A3]">
                      {plan.period}
                    </span>
                  </div>
                </div>

                {/* Features List */}
                <div className="mt-5 space-y-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#A3A3A3]">
                    Included Capabilities
                  </p>
                  <ul className="space-y-2.5 text-xs text-white/90">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start space-x-2.5">
                        <CheckCircle2 className="w-4 h-4 text-[#a66bff] flex-shrink-0 mt-0.5" />
                        <span className="leading-snug">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Action Button: Active plan details, Included in current tier for lower tiers, or Upgrade here */}
              <div className="mt-8 pt-5 border-t border-white/10">
                {isCurrentActive ? (
                  <div className="space-y-2">
                    <div className="text-center text-[11px] font-semibold text-[#FEF08A] tabular-nums">
                      {daysLeft} Days Remaining • Renews {renewalDate}
                    </div>
                    <button
                      type="button"
                      disabled
                      className="w-full py-3 px-5 rounded-xl text-xs sm:text-sm font-bold bg-[#242424] text-[#FEF08A] border border-[#FDE047]/40 flex items-center justify-center space-x-2 cursor-not-allowed opacity-90 shadow-sm"
                    >
                      <Check className="w-4 h-4 stroke-[2.5]" />
                      <span>Active plan</span>
                    </button>
                  </div>
                ) : isLowerTier ? (
                  <div className="w-full py-3 px-5 rounded-xl text-xs sm:text-sm font-semibold bg-[#242424]/70 text-[#A3A3A3] border border-white/10 flex items-center justify-center space-x-2 select-none">
                    <Check className="w-4 h-4 text-[#A3A3A3]" />
                    <span>Included in current tier</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleOpenPlanModal(plan)}
                    className={`w-full py-3 px-5 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 flex items-center justify-center space-x-2 active:scale-98 cursor-pointer shadow-md ${
                      plan.popular
                        ? 'bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] shadow-[#FEF08A]/10 hover:shadow-lg'
                        : 'bg-[#242424] hover:bg-[#a66bff]/20 text-white border border-white/10 hover:border-[#a66bff]/50'
                    }`}
                  >
                    <span>Upgrade here</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* PAYMENT MODAL / POPUP (Net Banking & UPI Options)                         */}
      {/* ========================================================================= */}
      {isModalOpen && selectedPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
            onClick={() => !paymentSuccess && setIsModalOpen(false)}
          />

          {/* Modal Container */}
          <div className="relative w-full max-w-lg rounded-2xl bg-[#1f1f1f] border border-white/10 shadow-2xl p-6 sm:p-7 z-10 animate-fadeIn max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-[#FEF08A]/15 text-[#FEF08A] border border-[#FDE047]/40">
                  <Crown className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white">
                    Confirm Plan Activation
                  </h3>
                  <p className="text-xs text-[#A3A3A3]">
                    Select your preferred payment channel to activate {selectedPlan.name}
                  </p>
                </div>
              </div>

              {!paymentSuccess && (
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 rounded-lg text-[#A3A3A3] hover:text-white hover:bg-[#242424] transition"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Modal Body */}
            {paymentSuccess ? (
              /* Immediate Confirmation Screen */
              <div className="py-8 text-center space-y-4 animate-fadeIn">
                <div className="w-16 h-16 rounded-full bg-[#FEF08A]/15 text-[#FEF08A] border-2 border-[#FDE047]/40 flex items-center justify-center mx-auto shadow-lg shadow-[#FEF08A]/20 animate-bounce">
                  <CheckCircle2 className="w-9 h-9" />
                </div>

                <div>
                  <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30 text-xs font-black uppercase tracking-wider mb-2">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                    <span>Plan Activated</span>
                  </div>
                  <h4 className="text-2xl font-black text-white tracking-tight">
                    Active Plan: {selectedPlan.name}
                  </h4>
                  <p className="text-xs text-[#A3A3A3] mt-1 max-w-sm mx-auto">
                    Payment processed via {selectedMethod}. All {selectedPlan.name} features and API limits are now fully live on your ledger.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-[#242424] border border-white/10 text-xs font-mono text-white/90 max-w-xs mx-auto">
                  <span>Billing Cycle: Monthly • {selectedPlan.price}</span>
                </div>
              </div>
            ) : (
              /* Payment Methods Selection */
              <div className="mt-5 space-y-5">
                {/* Plan Summary Card */}
                <div className="p-4 rounded-xl bg-[#242424] border border-white/10 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#A3A3A3] block">
                      Selected Tier
                    </span>
                    <span className="text-base font-black text-white">
                      {selectedPlan.name}
                    </span>
                    <span className="text-xs text-[#FEF08A] block font-semibold">
                      Full access granted immediately
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-xl font-black text-white">
                      {selectedPlan.price}
                    </span>
                    <span className="text-xs text-[#A3A3A3] block">{selectedPlan.period}</span>
                  </div>
                </div>

                {/* Two Primary Payment Options */}
                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#A3A3A3]">
                    Choose Payment Method
                  </p>

                  {/* Option 1: Net Banking */}
                  <button
                    type="button"
                    onClick={() => handleActivatePayment('Net Banking')}
                    className="w-full p-4 rounded-xl text-left bg-[#242424] border border-white/10 hover:border-[#a66bff]/60 hover:bg-[#a66bff]/5 hover:shadow-md transition-all duration-200 cursor-pointer flex items-center justify-between group"
                  >
                    <div className="flex items-center space-x-3.5">
                      <div className="p-2.5 rounded-xl bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/25 group-hover:scale-105 transition-transform">
                        <Landmark className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-sm font-bold text-white block group-hover:text-[#FEF08A] transition-colors">
                          Net Banking
                        </span>
                        <span className="text-[11px] text-[#A3A3A3] block">
                          HDFC, ICICI, SBI, Axis, Kotak & all major Indian banks
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#A3A3A3] group-hover:text-[#FEF08A] group-hover:translate-x-1 transition-all" />
                  </button>

                  {/* Option 2: UPI */}
                  <button
                    type="button"
                    onClick={() => handleActivatePayment('UPI')}
                    className="w-full p-4 rounded-xl text-left bg-[#242424] border border-white/10 hover:border-[#a66bff]/60 hover:bg-[#a66bff]/5 hover:shadow-md transition-all duration-200 cursor-pointer flex items-center justify-between group"
                  >
                    <div className="flex items-center space-x-3.5">
                      <div className="p-2.5 rounded-xl bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/25 group-hover:scale-105 transition-transform">
                        <QrCode className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-sm font-bold text-white block group-hover:text-[#FEF08A] transition-colors">
                          UPI
                        </span>
                        <span className="text-[11px] text-[#A3A3A3] block">
                          Instant UPI QR, Google Pay, PhonePe, Paytm & BHIM
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#A3A3A3] group-hover:text-[#FEF08A] group-hover:translate-x-1 transition-all" />
                  </button>
                </div>

                {/* Security Guarantee */}
                <div className="pt-2 flex items-center justify-center space-x-1.5 text-[11px] text-[#A3A3A3]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#FEF08A]" />
                  <span>256-Bit Bank Grade Encryption • 100% Secure Checkout</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
