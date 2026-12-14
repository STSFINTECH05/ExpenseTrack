import React, { useState, useEffect, useCallback } from 'react';
import {
  Bell,
  Receipt,
  Plus,
  RefreshCw,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Tag,
  Wallet,
  Pencil,
  Trash2,
  X,
  Check,
} from 'lucide-react';
import AddIncomeModal from './AddIncomeModal';
import apiClient, { API_BASE_URL } from '../apiClient';
import { useLanguage } from '../context/LanguageContext';
import { formatINR, formatDateDDMMMYYYY } from '../utils/formatters';
import { toLocalYMD } from '../utils/smsParser';

const formatDate = (dateString) => formatDateDDMMMYYYY(dateString, 'Pending Date');

const getBillYMD = (bill) => {
  const raw = bill?.date || bill?.dueDate || '';
  if (!raw) return '';
  const str = String(raw).trim();
  const ymdMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (ymdMatch) return `${ymdMatch[1]}-${ymdMatch[2]}-${ymdMatch[3]}`;
  const parsed = new Date(str);
  return !isNaN(parsed.getTime()) ? toLocalYMD(parsed) : '';
};

export default function BillsAndRemindersView() {
  const { t } = useLanguage();
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBill, setEditingBill] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Status Box: All Clear state
  const [isAllCleared, setIsAllCleared] = useState(() => {
    try {
      return localStorage.getItem('sts_reminders_cleared') === 'true';
    } catch (_) {
      return false;
    }
  });

  const fetchBills = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);
    setError(null);

    try {
      const res = await apiClient.get('/api/segregation?type=bill');
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        const uniqueEntries = Array.from(new Map(json.data.map((item) => [item.id || item.name, item])).values());
        setBills(uniqueEntries);
        try {
          localStorage.setItem('sts_bills', JSON.stringify(uniqueEntries));
        } catch (e) {}
      } else if (Array.isArray(json)) {
        const billItems = json.filter((r) => r.type === 'bill');
        const uniqueEntries = Array.from(new Map(billItems.map((item) => [item.id || item.name, item])).values());
        setBills(uniqueEntries);
        try {
          localStorage.setItem('sts_bills', JSON.stringify(uniqueEntries));
        } catch (e) {}
      } else {
        setBills([]);
      }
    } catch (err) {
      console.error('Failed to load bills:', err);
      setError('Unable to load bills from backend.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchBills();
    const handleUpdate = () => fetchBills(true);
    window.addEventListener('sts_data_updated', handleUpdate);
    return () => window.removeEventListener('sts_data_updated', handleUpdate);
  }, [fetchBills]);

  const handleModalSuccess = (newRecord) => {
    setIsAllCleared(false);
    try {
      localStorage.removeItem('sts_reminders_cleared');
    } catch (e) {}
    setBills((prev) => {
      const combined = [newRecord, ...prev];
      const unique = Array.from(new Map(combined.map((item) => [item.id || item.name, item])).values());
      try {
        localStorage.setItem('sts_bills', JSON.stringify(unique));
      } catch (e) {}
      return unique;
    });
    setToastMessage(`"${newRecord.name}" successfully added to Bills & Reminders.`);
    setTimeout(() => setToastMessage(null), 4000);
    fetchBills(true);
  };

  const handleEditSuccess = (updatedBill) => {
    setIsAllCleared(false);
    try {
      localStorage.removeItem('sts_reminders_cleared');
    } catch (e) {}
    setBills((prev) => {
      const updated = prev.map((item) =>
        (item.id && item.id === updatedBill.id) || item.name === updatedBill.name
          ? updatedBill
          : item
      );
      try {
        localStorage.setItem('sts_bills', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    setToastMessage(`"${updatedBill.name || updatedBill.title}" successfully updated in Bills & Reminders.`);
    setTimeout(() => setToastMessage(null), 4000);
    fetchBills(true);
  };

  const handleDeleteBill = async (bill) => {
    if (!window.confirm('Delete this bill reminder?')) return;

    const targetId = bill.id;
    const targetName = bill.name || bill.title;

    setBills((prev) => {
      const updated = prev.filter((item) =>
        targetId ? item.id !== targetId : (item.name || item.title) !== targetName
      );
      try {
        localStorage.setItem('sts_bills', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });

    setToastMessage(`"${targetName || 'Bill reminder'}" deleted from Bills & Reminders.`);
    setTimeout(() => setToastMessage(null), 4000);

    if (targetId) {
      try {
        const res = await apiClient.delete(`/api/segregation/${targetId}`);
        if (!res.ok) {
          console.warn(`Failed to delete bill on backend (HTTP ${res.status})`);
        }
      } catch (err) {
        console.warn('API error deleting bill reminder:', err);
      }
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('sts_data_updated'));
    }
  };

  const handleClearAllReminders = () => {
    setIsAllCleared(true);
    try {
      localStorage.setItem('sts_reminders_cleared', 'true');
      localStorage.setItem('sts_reminders_cleared_at', new Date().toISOString());

      // Mark all reminders as cleared in client cache
      const cachedBills = localStorage.getItem('sts_bills');
      if (cachedBills) {
        const parsed = JSON.parse(cachedBills);
        if (Array.isArray(parsed)) {
          const clearedBills = parsed.map((b) => ({ ...b, status: 'cleared', acknowledged: true }));
          localStorage.setItem('sts_bills', JSON.stringify(clearedBills));
          setBills(clearedBills);
        }
      }

      // Reset any active reminder notification alerts in client storage
      localStorage.setItem('sts_notifications_count', '0');
      localStorage.setItem('sts_bills_alert_count', '0');
    } catch (e) {
      console.warn('Error clearing bill reminders:', e);
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('sts_data_updated'));
      window.dispatchEvent(new Event('sts_notifications_cleared'));
    }

    setToastMessage('All bill reminders cleared and up to date.');
    setTimeout(() => setToastMessage(null), 4000);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="p-3 rounded-xl bg-[#1f1f1f] border border-[#a66bff]/40 text-white text-xs flex items-center justify-between shadow-sm animate-fadeIn">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-[#FEF08A] flex-shrink-0" />
            <span className="font-medium">{toastMessage}</span>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="text-[#A3A3A3] hover:text-white font-bold ml-2 text-xs cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Card Container */}
      <div className="rounded-2xl bg-[#1f1f1f] border border-white/10 p-6 sm:p-7 shadow-sm relative overflow-hidden transition-colors">
        {/* Header & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start sm:items-center space-x-3.5">
            {/* Bell icon in a rounded container with crimson red alert theme */}
            <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex-shrink-0">
              <Bell className="w-6 h-6" />
            </div>

            <div>
              <div className="flex items-center space-x-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  {t('bills_reminders', 'Bills & Reminders')}
                </h2>
                {/* Badge: AUTOMATION ACTIVE */}
                <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30 tracking-wider">
                  AUTOMATION ACTIVE
                </span>
                {refreshing && (
                  <RefreshCw className="w-3.5 h-3.5 text-[#FEF08A] animate-spin ml-1" />
                )}
              </div>

              {/* Subtitle */}
              <p className="text-xs sm:text-sm text-[#A3A3A3] mt-1">
                Scheduled payment alerts, utility renewals, and statutory compliance due dates
              </p>
            </div>
          </div>

          {/* Action Button: + Add Bill */}
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] font-bold text-xs sm:text-sm transition shadow-md shadow-[#FEF08A]/10 self-start sm:self-auto active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5] text-[#1E293B]" />
            <span>Add Bill</span>
          </button>
        </div>

        {/* Status Box & Bills List */}
        <div className="mt-6 pt-5 border-t border-white/10 space-y-4">
          {/* Status Box with Real Due-Today Detection & Interactive All Clear */}
          {(() => {
            const todayYmd = toLocalYMD();
            const dueTodayBills = bills.filter(
              (b) => !b.acknowledged && b.status !== 'cleared' && getBillYMD(b) === todayYmd
            );

            if (isAllCleared) {
              return (
                <div className="flex items-center justify-between p-4 rounded-xl bg-[#242424] border border-[#a66bff]/30 text-xs sm:text-sm text-white shadow-sm transition-all duration-200">
                  <div className="flex items-center space-x-2.5">
                    <CheckCircle2 className="w-5 h-5 text-[#FEF08A] flex-shrink-0" />
                    <span className="font-medium">All bill reminders cleared and up to date.</span>
                  </div>
                  <span className="inline-flex items-center space-x-1 text-xs px-2.5 py-1 rounded-full bg-[#a66bff]/20 text-[#a66bff] border border-[#a66bff]/40 font-bold whitespace-nowrap shadow-xs">
                    <span>✓ Cleared</span>
                  </span>
                </div>
              );
            }

            if (dueTodayBills.length > 0) {
              const summaryText = dueTodayBills
                .map((b) => `${b.name || b.title} (${formatINR(b.amount)})`)
                .join(', ');
              return (
                <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#FDF9EC] dark:bg-amber-500/15 border border-[#EAD18A] dark:border-amber-500/30 text-xs sm:text-sm text-slate-900 dark:text-[#FEF08A] shadow-sm transition-all duration-200">
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <AlertCircle className="w-5 h-5 text-amber-600 dark:text-[#FEF08A] flex-shrink-0" />
                    <span className="font-semibold">
                      {dueTodayBills.length === 1
                        ? `Due Today: ${summaryText}`
                        : `${dueTodayBills.length} Bills Due Today: ${summaryText}`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearAllReminders}
                    className="text-xs text-amber-800 dark:text-[#FEF08A] hover:underline font-bold whitespace-nowrap pl-2 cursor-pointer active:scale-95 transition-all shrink-0"
                    title="Acknowledge and clear all bill reminders"
                  >
                    All clear
                  </button>
                </div>
              );
            }

            return (
              <div className="flex items-center justify-between p-4 rounded-xl bg-[#242424] border border-white/10 text-xs sm:text-sm text-[#A3A3A3] shadow-sm transition-all duration-200">
                <div className="flex items-center space-x-2.5">
                  <Receipt className="w-5 h-5 text-[#A3A3A3] flex-shrink-0" />
                  <span>No urgent bill reminders due today. All active bills are synchronized.</span>
                </div>
                <button
                  type="button"
                  onClick={handleClearAllReminders}
                  className="text-xs text-[#FEF08A] hover:text-[#FDE047] font-bold whitespace-nowrap pl-2 hover:underline cursor-pointer active:scale-95 transition-all"
                  title="Acknowledge and clear all bill reminders"
                >
                  All clear
                </button>
              </div>
            );
          })()}

          {/* Bills List / Grid */}
          {loading ? (
            <div className="py-8 text-center text-xs text-[#A3A3A3]">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto text-[#FEF08A] mb-2" />
              <span>Checking scheduled bills & automation status...</span>
            </div>
          ) : bills.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-2">
              {bills.map((bill) => (
                <div
                  key={bill.id || bill.name}
                  className="p-4 rounded-xl bg-[#242424] border border-white/10 shadow-sm flex flex-col justify-between text-xs hover:border-[#a66bff]/50 hover:shadow transition gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h5 className="font-bold text-white text-sm break-words">
                        {bill.name || bill.title}
                      </h5>
                      <p className="text-[11px] text-[#A3A3A3] mt-0.5 leading-snug">
                        Due: {formatDate(bill.date || bill.dueDate)} • {bill.schedule || bill.frequency || 'Monthly'}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono font-bold text-slate-900 dark:text-[#FEF08A] text-sm block">
                        {formatINR(bill.amount)}
                      </span>
                      <p className="text-[10px] text-[#A3A3A3]">
                        {bill.category || 'Utilities & Bills'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBill(bill);
                        setIsEditModalOpen(true);
                      }}
                      className="text-xs font-medium text-white hover:text-[#1E293B] bg-[#1f1f1f] hover:bg-[#FEF08A] hover:border-[#FDE047] border border-white/10 px-2.5 py-1 rounded-lg transition-colors flex items-center space-x-1 cursor-pointer"
                      title={`Edit ${bill.name || bill.title}`}
                      aria-label={`Edit ${bill.name || bill.title}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteBill(bill)}
                      className="bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/30 dark:hover:bg-rose-500/25 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors flex items-center space-x-1 cursor-pointer"
                      title={`Delete ${bill.name || bill.title}`}
                      aria-label={`Delete ${bill.name || bill.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Entry Modal: Add Bill */}
      <AddIncomeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        defaultType="bill"
        onSuccess={handleModalSuccess}
      />

      {/* Entry Modal: Edit Bill & Reminder */}
      <EditBillModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingBill(null);
        }}
        bill={editingBill}
        onSuccess={handleEditSuccess}
      />
    </div>
  );
}

// ============================================================================
// EDIT BILL MODAL COMPONENT (Header: Edit Bill & Reminder | Submit: Save Changes)
// ============================================================================
function EditBillModal({ isOpen, onClose, bill, onSuccess }) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [schedule, setSchedule] = useState('Monthly (1st)');
  const [category, setCategory] = useState('Utilities & Bills');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (bill) {
      setName(bill.name || bill.title || '');
      setAmount(bill.amount !== undefined ? String(bill.amount) : '');
      setDueDate(bill.date || bill.dueDate || toLocalYMD());
      setSchedule(bill.schedule || bill.frequency || 'Monthly (1st)');
      setCategory(bill.category || 'Utilities & Bills');
      setNotes(bill.description || bill.notes || '');
      setError(null);
    }
  }, [bill, isOpen]);

  if (!isOpen || !bill) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please provide a valid bill title/name.');
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount < 0) {
      setError('Please specify a valid numeric amount in ₹ INR.');
      return;
    }

    const updatedRecord = {
      ...bill,
      id: bill.id || `bill-${Date.now()}`,
      type: 'bill',
      name: name.trim(),
      title: name.trim(),
      amount: numAmount,
      date: dueDate,
      dueDate: dueDate,
      schedule: schedule,
      frequency: schedule,
      category: category,
      description: notes.trim(),
      notes: notes.trim(),
    };

    setLoading(true);

    try {
      if (bill.id) {
        await apiClient.put(`/api/segregation/${bill.id}`, {
          type: 'bill',
          name: updatedRecord.name,
          amount: updatedRecord.amount,
          date: updatedRecord.date,
          schedule: updatedRecord.schedule,
          category: updatedRecord.category,
          description: updatedRecord.description,
        }).catch((err) => {
          console.warn('API update failed, updating client cache:', err);
        });
      }
    } catch (err) {
      console.warn('Network error during bill update:', err);
    } finally {
      setLoading(false);
      onSuccess(updatedRecord);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('sts_data_updated'));
      }
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-fadeIn">
      <div className="bg-[#1f1f1f] rounded-3xl border border-white/10 shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto p-6 space-y-6 relative transition-colors">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center flex-shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white tracking-tight">
                Edit Bill & Reminder
              </h3>
              <p className="text-xs text-[#A3A3A3] mt-0.5">
                Modify scheduled bill details, due dates, and frequencies
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="p-2 rounded-xl text-[#A3A3A3] hover:text-white hover:bg-[#242424] transition cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 dark:bg-red-950/60 dark:border-red-500/40 dark:text-red-200 text-xs flex items-center space-x-2 font-medium">
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Bill Title / Name */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#A3A3A3] mb-1.5">
              Bill Title / Name <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Home Rent, Electricity Bill, Internet Plan"
              className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#242424] text-xs font-semibold text-white placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/30 focus:border-[#a66bff] transition"
            />
          </div>

          {/* Amount (₹ INR) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#A3A3A3] mb-1.5">
              Amount (₹ INR) <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-[#A3A3A3] text-xs">
                ₹
              </span>
              <input
                type="number"
                step="any"
                min="0"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-white/10 bg-[#242424] text-xs font-mono font-bold text-white placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/30 focus:border-[#a66bff] transition"
              />
            </div>
          </div>

          {/* Due Date & Recurrence / Frequency */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#A3A3A3] mb-1.5">
                Due Date <span className="text-rose-400">*</span>
              </label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#242424] text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#a66bff]/30 focus:border-[#a66bff] transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#A3A3A3] mb-1.5">
                Recurrence / Frequency
              </label>
              <select
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#242424] text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#a66bff]/30 focus:border-[#a66bff] transition cursor-pointer"
              >
                <option value="Monthly (1st)">Monthly (1st)</option>
                <option value="Monthly (15th)">Monthly (15th)</option>
                <option value="Monthly">Monthly</option>
                <option value="Bi-weekly">Bi-weekly</option>
                <option value="Quarterly">Quarterly</option>
                <option value="Annually">Annually</option>
                <option value="One-time">One-time</option>
              </select>
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#A3A3A3] mb-1.5">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#242424] text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#a66bff]/30 focus:border-[#a66bff] transition cursor-pointer"
            >
              <option value="Utilities & Bills">Utilities & Bills</option>
              <option value="Home Rent">Home Rent</option>
              <option value="Software Subscription">Software Subscription</option>
              <option value="Infrastructure & Cloud">Infrastructure & Cloud</option>
              <option value="Credit Card">Credit Card</option>
              <option value="Card Settlement">Card Settlement</option>
              <option value="Operations & Travel">Operations & Travel</option>
              <option value="Legal & Compliance">Legal & Compliance</option>
              <option value="General">General</option>
            </select>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#A3A3A3] mb-1.5">
              Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add payment instructions, provider account numbers, or reference..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#242424] text-xs font-normal text-white placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/30 focus:border-[#a66bff] transition resize-none"
            />
          </div>

          {/* Buttons: Cancel & Save Changes */}
          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl bg-[#242424] hover:bg-white/10 text-white text-xs font-semibold border border-white/10 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] text-xs font-bold transition shadow-sm active:scale-95 cursor-pointer disabled:opacity-50 flex items-center space-x-1.5"
            >
              {loading && <div className="w-3.5 h-3.5 border-2 border-[#1E293B]/30 border-t-[#1E293B] rounded-full animate-spin mr-1" />}
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
