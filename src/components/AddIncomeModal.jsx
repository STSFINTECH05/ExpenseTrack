import React, { useState, useEffect } from 'react';
import { X, IndianRupee, Calendar, Clock, Tag, Wallet, FileText, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import apiClient, { API_BASE_URL } from '../apiClient';

const CATEGORY_OPTIONS = [
  'Consulting',
  'Retainer',
  'Software Subscription',
  'Investment & Yield',
  'Infrastructure & Cloud',
  'Home Rent',
  'Payroll & Salaries',
  'Utilities & Bills',
  'Operations & Travel',
  'Legal & Compliance',
  'General',
];

const WALLET_OPTIONS = [
  'HDFC Corporate Account',
  'ICICI Business Banking',
  'Razorpay Escrow Gateway',
  'Zerodha Investment Pool',
  'Petty Cash Reserve',
];

const SCHEDULE_OPTIONS = [
  'One-time',
  'Monthly (1st)',
  'Monthly (15th)',
  'Bi-weekly',
  'Quarterly',
  'Annually',
];

export default function AddIncomeModal({ isOpen, onClose, defaultType, onSuccess }) {
  const [type, setType] = useState(defaultType || 'additional_income');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(() => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  });
  const [schedule, setSchedule] = useState('One-time');
  const [category, setCategory] = useState('General');
  const [associatedWallet, setAssociatedWallet] = useState('HDFC Corporate Account');
  const [amount, setAmount] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (defaultType) {
      setType(defaultType);
      if (defaultType.startsWith('fixed_')) {
        setSchedule('Monthly (1st)');
      } else if (defaultType === 'bill') {
        setSchedule('Monthly (1st)');
      } else {
        setSchedule('One-time');
      }
    }
    setError(null);
  }, [defaultType, isOpen]);

  if (!isOpen) return null;

  const isIncome = type.includes('income');
  const isBill = type === 'bill';
  const isFixed = type.startsWith('fixed_') || isBill;

  const modalTitle = isIncome
    ? type === 'fixed_income'
      ? 'Add Fixed Income'
      : 'Add Additional Income'
    : isBill
    ? 'Add Bill / Recurring Reminder'
    : type === 'fixed_expense'
    ? 'Add Fixed Expense'
    : 'Add Additional Expense';

  const buttonText = isIncome ? 'Save Income' : isBill ? 'Save Bill Reminder' : 'Save Expense';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please provide a valid entry name.');
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount < 0) {
      setError('Please specify a valid numeric amount in ₹ INR.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        type,
        name: name.trim(),
        description: description.trim(),
        date,
        time,
        schedule: isFixed ? schedule : 'One-time',
        category,
        associated_wallet: associatedWallet,
        amount: numAmount,
      };

      const res = await apiClient.post('/api/segregation', payload);

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || (data.errors && data.errors.join(', ')) || 'Failed to persist record');
      }

      onSuccess(data.data);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('sts_data_updated'));
      }
      onClose();
    } catch (err) {
      console.error('AddIncomeModal submission error:', err);
      setError(err.message || 'Error occurred while saving record.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      <div
        className="relative w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto rounded-2xl bg-[#1f1f1f] border border-white/10 shadow-2xl p-5 sm:p-7 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Glow Accent */}
        <div
          className={`absolute top-0 right-0 w-48 h-48 rounded-full blur-3xl pointer-events-none -z-10 ${
            isIncome ? 'bg-[#FEF08A]/10' : 'bg-[#a66bff]/10'
          }`}
        />

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center space-x-3">
            <div
              className={`p-2.5 rounded-xl border ${
                isIncome
                  ? 'bg-[#FEF08A]/15 border-[#FDE047]/30 text-[#FEF08A]'
                  : 'bg-[#a66bff]/15 border-[#a66bff]/30 text-[#a66bff]'
              }`}
            >
              <IndianRupee className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                <span>{modalTitle}</span>
              </h3>
              <p className="text-xs text-[#A3A3A3]">STS FINTECH • Ledger Record Entry</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-[#A3A3A3] hover:text-white hover:bg-[#242424] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error notification */}
        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 dark:bg-red-950/60 dark:border-red-500/40 dark:text-red-200 text-xs flex items-center space-x-2 font-medium">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600 dark:text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Record Name */}
          <div>
            <label className="block text-xs font-semibold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
              {isIncome ? 'Income Source Name' : 'Expense / Payment Name'} *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={isIncome ? 'e.g. Enterprise Client SLA, Advisory' : 'e.g. AWS Cloud GPU, Office Maintenance'}
              className="w-full bg-[#242424] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/50 focus:border-[#a66bff] transition"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
              Description / Notes
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide context, invoice reference, or ledger remarks..."
              className="w-full bg-[#242424] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/50 focus:border-[#a66bff] transition resize-none"
            />
          </div>

          {/* Date and Time Row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#A3A3A3] uppercase tracking-wider mb-1.5 flex items-center">
                <Calendar className="w-3.5 h-3.5 mr-1 text-[#A3A3A3]" /> Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-[#242424] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#a66bff]/50 focus:border-[#a66bff] transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#A3A3A3] uppercase tracking-wider mb-1.5 flex items-center">
                <Clock className="w-3.5 h-3.5 mr-1 text-[#A3A3A3]" /> Time
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full bg-[#242424] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#a66bff]/50 focus:border-[#a66bff] transition"
              />
            </div>
          </div>

          {/* Category & Associated Wallet Row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#A3A3A3] uppercase tracking-wider mb-1.5 flex items-center">
                <Tag className="w-3.5 h-3.5 mr-1 text-[#A3A3A3]" /> Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-[#242424] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#a66bff]/50 focus:border-[#a66bff] transition"
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#A3A3A3] uppercase tracking-wider mb-1.5 flex items-center">
                <Wallet className="w-3.5 h-3.5 mr-1 text-[#A3A3A3]" /> Associated Wallet
              </label>
              <select
                value={associatedWallet}
                onChange={(e) => setAssociatedWallet(e.target.value)}
                className="w-full bg-[#242424] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#a66bff]/50 focus:border-[#a66bff] transition"
              >
                {WALLET_OPTIONS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Amount & Schedule */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#A3A3A3] uppercase tracking-wider mb-1.5 flex items-center">
                <IndianRupee className="w-3.5 h-3.5 mr-1 text-[#A3A3A3]" /> Amount in INR (₹) *
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#A3A3A3] text-sm font-bold">
                  ₹
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-[#242424] border border-white/10 rounded-xl pl-8 pr-3 py-2 text-sm font-semibold font-mono text-white placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/50 focus:border-[#a66bff] transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#A3A3A3] uppercase tracking-wider mb-1.5 flex items-center">
                <Clock className="w-3.5 h-3.5 mr-1 text-[#A3A3A3]" /> Schedule / Frequency
              </label>
              <select
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                className="w-full bg-[#242424] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#a66bff]/50 focus:border-[#a66bff] transition"
              >
                {SCHEDULE_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Submit Actions */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-white/10 bg-[#242424] text-[#A3A3A3] hover:text-white hover:border-[#a66bff]/50 text-xs font-medium transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition shadow-lg flex items-center space-x-2 ${
                isIncome
                  ? 'bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] border border-[#FDE047] shadow-[#FEF08A]/15'
                  : 'bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] border border-[#FDE047] shadow-[#FEF08A]/15'
              } disabled:opacity-50`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{loading ? 'Saving...' : buttonText}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
