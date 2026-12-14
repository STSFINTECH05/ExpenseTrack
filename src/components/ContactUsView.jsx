import React, { useState, useEffect } from 'react';
import {
  Headset,
  Mail,
  Phone,
  User,
  MessageSquare,
  Send,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertCircle,
  Sparkles,
  Building2,
  RefreshCw,
  Tag,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const INQUIRY_CATEGORIES = [
  'General Inquiry',
  'Statement & OCR Parsing',
  'Split & Collect / Settlements',
  'Billing & Subscription',
  'Technical Bug / Account Security',
];

function getInitialUserContact(currentUser) {
  let user = currentUser;
  if (!user) {
    try {
      const raw = localStorage.getItem('sts_user');
      if (raw) user = JSON.parse(raw);
    } catch {}
  }
  return {
    name: user?.name || user?.fullName || '',
    phone: user?.phone || user?.phoneNumber || '',
    email: user?.email || '',
  };
}

function resolveSupportTierInfo(currentUser) {
  let planStr =
    currentUser?.subscription?.id ||
    currentUser?.subscription?.name ||
    (typeof currentUser?.subscription === 'string' ? currentUser.subscription : '') ||
    currentUser?.plan ||
    '';
  if (!planStr) {
    try {
      const raw = localStorage.getItem('sts_active_subscription');
      if (raw) {
        const parsed = JSON.parse(raw);
        planStr = parsed?.id || parsed?.name || '';
      }
    } catch {}
  }
  const lower = String(planStr).toLowerCase();
  if (lower.includes('silver')) {
    return {
      tier: 'silver',
      headerBadge: 'STS Fintech Standard Email Support (< 24h SLA)',
      sentSla: 'Our fintech desk typically responds within 24 hours to your registered email.',
      cardTitle: 'STS Fintech Standard Support',
      cardSpeed: '< 24 Hours guaranteed email support response',
    };
  }
  if (lower.includes('elite')) {
    return {
      tier: 'elite',
      headerBadge: 'STS Fintech Dedicated Account Manager (< 5 mins SLA)',
      sentSla: 'Your dedicated account manager typically responds within 5 minutes to your registered email.',
      cardTitle: 'STS Fintech Elite Concierge SLA',
      cardSpeed: '< 5 Minutes dedicated account manager & escalation response',
    };
  }
  return {
    tier: 'gold',
    headerBadge: 'STS Fintech 24/7 Priority Support (< 15 mins SLA)',
    sentSla: 'Our fintech desk typically responds within 15 minutes to your registered email.',
    cardTitle: 'STS Fintech Priority SLA',
    cardSpeed: '< 15 Minutes guaranteed for active settlement issues',
  };
}

export default function ContactUsView({ currentUser }) {
  let t = (key, fallback) => fallback || key;
  try {
    const lang = useLanguage();
    if (lang && typeof lang.t === 'function') {
      t = lang.t;
    }
  } catch (err) {
    console.warn('ContactUsView LanguageContext fallback:', err);
  }

  // Prefill contact details from currentUser / sts_user while keeping category & description editable
  const [formData, setFormData] = useState(() => ({
    ...getInitialUserContact(currentUser),
    category: 'General Inquiry',
    description: '',
  }));

  const [tierInfo, setTierInfo] = useState(() => resolveSupportTierInfo(currentUser));
  const [formErrors, setFormErrors] = useState({});
  const [status, setStatus] = useState('idle'); // 'idle' | 'loading' | 'sent'
  const [ticketId, setTicketId] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    const contact = getInitialUserContact(currentUser);
    setFormData((prev) => ({
      ...prev,
      name: prev.name || contact.name,
      phone: prev.phone || contact.phone,
      email: prev.email || contact.email,
    }));
    setTierInfo(resolveSupportTierInfo(currentUser));
  }, [currentUser]);

  useEffect(() => {
    const handleSubChange = () => setTierInfo(resolveSupportTierInfo(currentUser));
    window.addEventListener('sts_subscription_changed', handleSubChange);
    window.addEventListener('storage', handleSubChange);
    return () => {
      window.removeEventListener('sts_subscription_changed', handleSubChange);
      window.removeEventListener('storage', handleSubChange);
    };
  }, [currentUser]);

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errors = {};

    if (!formData.name.trim()) {
      errors.name = 'Please provide your full name';
    }
    if (!formData.phone.trim()) {
      errors.phone = 'Please provide a contact phone number';
    }
    if (!formData.email.trim() || !formData.email.includes('@')) {
      errors.email = 'Please provide a valid email address';
    }
    if (!formData.description.trim() || formData.description.trim().length < 10) {
      errors.description = 'Please describe your inquiry in detail (minimum 10 characters)';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setStatus('loading');

    // Simulate reliable dispatch to support queue
    setTimeout(() => {
      const generatedTicketId = `STS-${Math.floor(100000 + Math.random() * 900000)}`;
      setTicketId(generatedTicketId);
      setStatus('sent');
      setToastMessage(`Inquiry submitted successfully! Reference: #${generatedTicketId}`);
      setTimeout(() => setToastMessage(null), 5000);
    }, 1200);
  };

  const handleReset = () => {
    const contact = getInitialUserContact(currentUser);
    setFormData((prev) => ({
      name: contact.name || prev.name,
      phone: contact.phone || prev.phone,
      email: contact.email || prev.email,
      category: 'General Inquiry',
      description: '',
    }));
    setFormErrors({});
    setStatus('idle');
    setTicketId(null);
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn pb-16">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-xl bg-[#1f1f1f] border border-[#a66bff]/40 text-white text-xs shadow-2xl flex items-center space-x-3 backdrop-blur-md animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-[#FEF08A] flex-shrink-0" />
          <span className="font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {t('contact', 'Contact')}
          </h1>
          <p className="text-xs sm:text-sm text-[#A3A3A3] mt-0.5">
            Connect directly with STS FINTECH operations, engineering dispatch, and priority customer care.
          </p>
        </div>

        {/* Plan-aware SLA Badge */}
        <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30 text-xs font-bold shadow-sm self-start sm:self-auto">
          <span className="w-2 h-2 rounded-full bg-[#FEF08A] animate-pulse flex-shrink-0" />
          <span>{tierInfo.headerBadge}</span>
        </div>
      </div>

      {/* Main Grid: Form Container + Side Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* ========================================================================= */}
        {/* LEFT / CENTER: Inquiry Form Card                                          */}
        {/* ========================================================================= */}
        <div className="lg:col-span-2 rounded-2xl bg-[#1f1f1f] border border-white/10 p-6 sm:p-8 shadow-sm transition-all duration-200 relative overflow-hidden">
          {status === 'sent' ? (
            /* Sent / Feedback State */
            <div className="py-8 sm:py-12 text-center space-y-4 animate-fadeIn">
              <div className="w-16 h-16 rounded-2xl bg-[#FEF08A]/15 text-[#FEF08A] border border-[#FDE047]/30 flex items-center justify-center mx-auto shadow-md">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  Inquiry Received!
                </h3>
                <p className="text-xs sm:text-sm text-[#A3A3A3] mt-1 max-w-md mx-auto">
                  Thank you for contacting us. Your priority ticket has been logged into our core dispatch system.
                </p>
              </div>

              <div className="inline-block bg-[#242424] border border-white/10 rounded-xl px-5 py-3 text-xs">
                <span className="text-[#A3A3A3] block text-[11px] uppercase font-semibold">
                  Ticket Reference ID
                </span>
                <span className="font-mono text-[#FEF08A] font-bold text-sm">
                  #{ticketId}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#a66bff]/10 border border-[#a66bff]/30 max-w-md mx-auto text-xs text-[#a66bff] flex items-center space-x-2">
                <Clock className="w-4 h-4 flex-shrink-0" />
                <span>{tierInfo.sentSla}</span>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-5 py-2.5 rounded-xl bg-[#242424] hover:bg-white/10 text-white border border-white/10 font-bold text-xs transition"
                >
                  Submit Another Inquiry
                </button>
              </div>
            </div>
          ) : (
            /* Standard Form State */
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="pb-4 border-b border-white/10 flex items-center justify-between">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white">
                    Submit a Support Ticket / Inquiry
                  </h3>
                  <p className="text-xs text-[#A3A3A3] mt-0.5">
                    Fill in the details below and an engineer or support lead will review your case.
                  </p>
                </div>
                <div className="p-2 rounded-xl bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30 hidden sm:block">
                  <Headset className="w-5 h-5" />
                </div>
              </div>

              {/* Grid: Name & Phone Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Field 1: Name */}
                <div>
                  <label className="block text-xs font-bold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
                    Your Name <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#A3A3A3] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="enter your name"
                      value={formData.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl text-xs bg-[#242424] border border-white/10 text-white placeholder-[#A3A3A3] focus:outline-none focus:border-[#a66bff] transition"
                    />
                  </div>
                  {formErrors.name && (
                    <p className="text-[11px] text-rose-400 mt-1 flex items-center space-x-1">
                      <AlertCircle className="w-3 h-3" />
                      <span>{formErrors.name}</span>
                    </p>
                  )}
                </div>

                {/* Field 2: Phone Number */}
                <div>
                  <label className="block text-xs font-bold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
                    Phone Number <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#A3A3A3] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      placeholder="enter your number"
                      value={formData.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl text-xs bg-[#242424] border border-white/10 text-white placeholder-[#A3A3A3] focus:outline-none focus:border-[#a66bff] transition"
                    />
                  </div>
                  {formErrors.phone && (
                    <p className="text-[11px] text-rose-400 mt-1 flex items-center space-x-1">
                      <AlertCircle className="w-3 h-3" />
                      <span>{formErrors.phone}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Field 3: Gmail / Email */}
              <div>
                <label className="block text-xs font-bold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
                  Gmail / Email Address <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#A3A3A3] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    placeholder="enter your mail"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl text-xs bg-[#242424] border border-white/10 text-white placeholder-[#A3A3A3] focus:outline-none focus:border-[#a66bff] transition"
                  />
                </div>
                {formErrors.email && (
                  <p className="text-[11px] text-rose-400 mt-1 flex items-center space-x-1">
                    <AlertCircle className="w-3 h-3" />
                    <span>{formErrors.email}</span>
                  </p>
                )}
              </div>

              {/* Field 3.5: Inquiry Category */}
              <div>
                <label className="block text-xs font-bold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
                  Inquiry Category <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <Tag className="w-4 h-4 text-[#A3A3A3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={formData.category}
                    onChange={(e) => handleInputChange('category', e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl text-xs bg-[#242424] border border-white/10 text-white focus:outline-none focus:border-[#a66bff] transition cursor-pointer"
                  >
                    {INQUIRY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Field 4: Description */}
              <div>
                <label className="block text-xs font-bold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
                  Description / Issue Details <span className="text-rose-400">*</span>
                </label>
                <textarea
                  rows={5}
                  placeholder="Describe your problem here... (Please include transaction IDs or module names if applicable)"
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  className="w-full p-3.5 rounded-xl text-xs bg-[#242424] border border-white/10 text-white placeholder-[#A3A3A3] focus:outline-none focus:border-[#a66bff] transition resize-y"
                />
                {formErrors.description && (
                  <p className="text-[11px] text-rose-400 mt-1 flex items-center space-x-1">
                    <AlertCircle className="w-3 h-3" />
                    <span>{formErrors.description}</span>
                  </p>
                )}
              </div>

              {/* Primary CTA Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={status === 'loading'}
                  className="w-full sm:w-auto min-w-[200px] py-3.5 px-8 rounded-xl font-bold text-xs sm:text-sm text-[#1E293B] bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] shadow-md shadow-[#FEF08A]/10 hover:shadow-lg transition-all duration-200 flex items-center justify-center space-x-2 active:scale-98 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                >
                  {status === 'loading' ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Submitting Inquiry...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Submit Inquiry</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* ========================================================================= */}
        {/* RIGHT: Side Widget / Priority Support Channels                            */}
        {/* ========================================================================= */}
        <div className="space-y-4">
          {/* Card 1: 24/7 Priority Support Overview */}
          <div className="rounded-2xl bg-[#1f1f1f] border border-white/10 p-6 shadow-sm space-y-4">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">
                  {tierInfo.cardTitle}
                </h4>
                <p className="text-[11px] text-[#A3A3A3]">
                  Institutional grade customer service
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-2 text-xs">
              <div className="flex items-start space-x-3 p-3 rounded-xl bg-[#242424] border border-white/10">
                <Mail className="w-4 h-4 text-[#a66bff] mt-0.5 flex-shrink-0" />
                <div>
                  <span className="font-bold text-white block">
                    Direct Email Support
                  </span>
                  <a
                    href="mailto:support@stsfintech.in"
                    className="text-[#FEF08A] hover:underline text-[11px] font-mono"
                  >
                    support@stsfintech.in
                  </a>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-3 rounded-xl bg-[#242424] border border-white/10">
                <Clock className="w-4 h-4 text-[#a66bff] mt-0.5 flex-shrink-0" />
                <div>
                  <span className="font-bold text-white block">
                    Response Speed SLA
                  </span>
                  <span className="text-[11px] text-[#A3A3A3]">
                    {tierInfo.cardSpeed}
                  </span>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-3 rounded-xl bg-[#242424] border border-white/10">
                <Building2 className="w-4 h-4 text-[#FEF08A] mt-0.5 flex-shrink-0" />
                <div>
                  <span className="font-bold text-white block">
                    Engineering & Support Desk
                  </span>
                  <span className="text-[11px] text-[#A3A3A3]">
                    Bengaluru Tech Park, Karnataka, India
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Live Operational Status */}
          <div className="rounded-2xl bg-[#1f1f1f] border border-[#a66bff]/30 p-5 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#FEF08A] flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-[#FEF08A] animate-ping" />
                <span>Desk Status: Operational</span>
              </span>
              <span className="text-[10px] font-mono text-[#A3A3A3]">24/7/365</span>
            </div>
            <p className="text-[11px] text-[#A3A3A3]">
              All OCR parsing services, ledger sync, and support escalation queues are operating with optimal response metrics.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
