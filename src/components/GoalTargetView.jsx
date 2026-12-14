import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Target,
  Wallet,
  IndianRupee,
  TrendingUp,
  Sparkles,
  Search,
  Plus,
  Clock,
  MoreVertical,
  X,
  Lock,
  Trash2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ArrowUpRight,
} from 'lucide-react';

import apiClient, { API_BASE_URL } from '../apiClient';
import { useLanguage } from '../context/LanguageContext';
import { formatINR } from '../utils/formatters';
import { saveCachedGoalWallets } from '../utils/financialTotals';

export default function GoalTargetView() {
  const { t } = useLanguage();
  const [wallets, setWallets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Filter & Search states
  const [activeFilter, setActiveFilter] = useState('all'); // 'all', 'in_progress', 'target_met', 'claimed'
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchInput, setShowSearchInput] = useState(false);

  // Setup Modal State
  const [isSetupModalOpen, setIsSetupModalOpen] = useState(false);
  const [purposeName, setPurposeName] = useState('');
  const [targetCap, setTargetCap] = useState('');
  const [descriptiveNotes, setDescriptiveNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState(null);
  const [successNotification, setSuccessNotification] = useState(null);

  // Add Cash Modal State
  const [isAddCashModalOpen, setIsAddCashModalOpen] = useState(false);
  const [selectedWallet, setSelectedWallet] = useState(null);
  const [addCashAmount, setAddCashAmount] = useState('');
  const [isAddingCash, setIsAddingCash] = useState(false);
  const [addCashError, setAddCashError] = useState(null);

  // Card menu dropdown state
  const [activeMenuId, setActiveMenuId] = useState(null);

  // Fetch Wallets from Database API
  const fetchWallets = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);
    setError(null);

    try {
      const res = await apiClient.get('/api/wallets');
      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setWallets(data.data);
        saveCachedGoalWallets(data.data);
      } else if (Array.isArray(data)) {
        setWallets(data);
        saveCachedGoalWallets(data);
      } else {
        setWallets([]);
        saveCachedGoalWallets([]);
      }
    } catch (err) {
      console.error('Error fetching goal wallets:', err);
      setError(err.message || 'Failed to load dedicated goal wallets');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchWallets();
    const handleUpdate = () => fetchWallets(true);
    window.addEventListener('sts_data_updated', handleUpdate);
    return () => window.removeEventListener('sts_data_updated', handleUpdate);
  }, [fetchWallets]);

  // Handle Create Wallet Submit
  const handleSetupSubmit = async (e) => {
    e.preventDefault();
    setModalError(null);

    const name = purposeName.trim();
    if (!name) {
      setModalError('Please enter a Purpose / Item Name');
      return;
    }

    const cap = parseFloat(targetCap);
    if (isNaN(cap) || cap <= 0) {
      setModalError('Please enter a valid target cap amount greater than ₹0');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name,
        purpose: name,
        target_amount: cap,
        targetAmount: cap,
        target_cap: cap,
        description: descriptiveNotes.trim(),
        notes: descriptiveNotes.trim(),
        type: 'goal',
        category: 'goal',
      };

      const res = await apiClient.post('/api/wallets', payload);

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || data.error || 'Failed to create isolated container');
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('sts_data_updated'));
      }

      // Reset form state
      setPurposeName('');
      setTargetCap('');
      setDescriptiveNotes('');
      setModalError(null);

      // Close modal
      setIsSetupModalOpen(false);

      // Display success indicator
      setSuccessNotification(
        data.message || `Goal wallet "${name}" activated successfully!`
      );
      setTimeout(() => {
        setSuccessNotification(null);
      }, 5000);

      // Refresh target wallets list from database
      await fetchWallets(true);
    } catch (err) {
      console.error('Setup wallet error:', err);
      setModalError(err.message || 'Could not save wallet to database');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Add Cash to Wallet
  const handleAddCashSubmit = async (e) => {
    e.preventDefault();
    setAddCashError(null);

    if (!selectedWallet) return;
    const amount = parseFloat(addCashAmount);
    if (isNaN(amount) || amount <= 0) {
      setAddCashError('Please enter a valid cash amount greater than ₹0');
      return;
    }

    const saved = Number(selectedWallet.saved_amount) || 0;
    const target = Number(selectedWallet.target_amount) || 0;
    const remaining = Math.max(0, target - saved);

    if (amount > remaining) {
      setAddCashError('Deposit cannot exceed the target ceiling');
      return;
    }

    setIsAddingCash(true);
    try {
      const res = await apiClient.post(`/api/wallets/${selectedWallet.id}/add-cash`, { amount });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to allocate cash');
      }

      setAddCashAmount('');
      setIsAddCashModalOpen(false);
      setSelectedWallet(null);

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('sts_data_updated'));
      }

      // Refresh list
      await fetchWallets(true);
    } catch (err) {
      console.error('Add cash error:', err);
      setAddCashError(err.message || 'Error updating wallet');
    } finally {
      setIsAddingCash(false);
    }
  };

  // Quick Add & Fill Remaining Handlers
  const handleQuickAdd = (increment) => {
    if (!selectedWallet) return;
    const saved = Number(selectedWallet.saved_amount) || 0;
    const target = Number(selectedWallet.target_amount) || 0;
    const remaining = Math.max(0, target - saved);
    const current = parseFloat(addCashAmount) || 0;
    const nextAmount = current + increment;
    const clamped = Math.min(remaining, nextAmount);
    setAddCashAmount(String(clamped));
    setAddCashError(null);
  };

  const handleFillRemaining = () => {
    if (!selectedWallet) return;
    const saved = Number(selectedWallet.saved_amount) || 0;
    const target = Number(selectedWallet.target_amount) || 0;
    const remaining = Math.max(0, target - saved);
    setAddCashAmount(String(remaining));
    setAddCashError(null);
  };

  // Handle Claim Goal Wallet
  const handleClaimWallet = async (wallet) => {
    if (!wallet) return;
    if ((wallet.status || '') === 'claimed') return;

    try {
      const res = await apiClient.put(`/api/wallets/${wallet.id}`, {
        status: 'claimed',
      }).catch(() => null);

      setWallets((prev) => {
        const updated = prev.map((w) =>
          w.id === wallet.id ? { ...w, status: 'claimed' } : w
        );
        saveCachedGoalWallets(updated);
        return updated;
      });
      setSuccessNotification(`Goal "${wallet.name}" claimed and funds unlocked!`);
      setTimeout(() => setSuccessNotification(null), 4000);

      if (res && res.ok) {
        await fetchWallets(true);
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('sts_data_updated'));
      }
    } catch (err) {
      console.error('Claim wallet error:', err);
    }
  };

  // Handle Delete Wallet
  const handleDeleteWallet = async (walletId) => {
    if (!window.confirm('Are you sure you want to delete this dedicated goal container?')) {
      return;
    }

    try {
      const res = await apiClient.delete(`/api/wallets/${walletId}`);
      if (res.ok) {
        await fetchWallets(true);
        setActiveMenuId(null);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('sts_data_updated'));
        }
      }
    } catch (err) {
      console.error('Delete wallet error:', err);
    }
  };

  // Close menus on outside click
  useEffect(() => {
    const handleDocumentClick = () => setActiveMenuId(null);
    document.addEventListener('click', handleDocumentClick);
    return () => document.removeEventListener('click', handleDocumentClick);
  }, []);

  // Compute 4 KPI Metrics
  const { activeCount, totalSaved, totalTarget, accomplishmentPercent } = useMemo(() => {
    const activeWallets = wallets.filter((w) => (w.status || 'in_progress') !== 'claimed');
    const activeCount = activeWallets.length;
    const totalSaved = wallets.reduce((acc, w) => acc + (Number(w.saved_amount) || 0), 0);
    const totalTarget = wallets.reduce((acc, w) => acc + (Number(w.target_amount) || 0), 0);
    const accomplishmentPercent = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;

    return {
      activeCount,
      totalSaved,
      totalTarget,
      accomplishmentPercent,
    };
  }, [wallets]);

  // Counts for Filter Tabs
  const counts = useMemo(() => {
    return {
      all: wallets.length,
      in_progress: wallets.filter((w) => (w.status || 'in_progress') === 'in_progress').length,
      target_met: wallets.filter((w) => w.status === 'target_met').length,
      claimed: wallets.filter((w) => w.status === 'claimed').length,
    };
  }, [wallets]);

  // Filtered Wallets
  const filteredWallets = useMemo(() => {
    return wallets.filter((w) => {
      // Tab filter
      if (activeFilter === 'in_progress' && (w.status || 'in_progress') !== 'in_progress') return false;
      if (activeFilter === 'target_met' && w.status !== 'target_met') return false;
      if (activeFilter === 'claimed' && w.status !== 'claimed') return false;

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = (w.name || '').toLowerCase().includes(query);
        const matchesDesc = (w.description || '').toLowerCase().includes(query);
        return matchesName || matchesDesc;
      }
      return true;
    });
  }, [wallets, activeFilter, searchQuery]);

  // Derived state for the selected wallet in Add Cash modal
  const selectedSaved = selectedWallet ? Number(selectedWallet.saved_amount) || 0 : 0;
  const selectedTarget = selectedWallet ? Number(selectedWallet.target_amount) || 0 : 0;
  const selectedRemaining = Math.max(0, selectedTarget - selectedSaved);
  const numericAddCashInput = parseFloat(addCashAmount) || 0;
  const isDepositExceeded = numericAddCashInput > selectedRemaining;
  const isDepositZeroOrEmpty = !addCashAmount || numericAddCashInput <= 0;
  const isDepositValid = !isDepositZeroOrEmpty && !isDepositExceeded && selectedRemaining > 0;
  const projectedBalance = selectedSaved + (isDepositExceeded ? 0 : numericAddCashInput);

  return (
    <div className="space-y-7 animate-fadeIn">
      {/* ========================================================= */}
      {/* A. TOP HEADER & METRIC CARDS                              */}
      {/* ========================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-white/10">
        <div>
          <div className="flex items-center space-x-2.5 flex-wrap gap-y-2">
            <h2 className="text-xl sm:text-2xl font-black tracking-wider uppercase text-slate-900 dark:text-white">
              SET YOUR TARGET FOR YOUR FUTURE
            </h2>
            <button
              type="button"
              onClick={() => setShowSearchInput(!showSearchInput)}
              className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#A3A3A3] hover:text-white bg-[#242424]/60 hover:bg-[#242424] border border-white/10 transition cursor-pointer"
              title="Search Goal Wallets"
              aria-label="Search Goal Wallets"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search Goal Wallets</span>
            </button>
            {refreshing && (
              <RefreshCw className="w-4 h-4 text-[#FEF08A] animate-spin" />
            )}
          </div>
          <p className="text-xs text-[#A3A3A3] mt-1 font-medium">
            Plan, allocate, and secure funds toward your milestone achievements.
          </p>
        </div>

        {/* Top-Right Action Button: Setup Purpose Wallet */}
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setIsSetupModalOpen(true)}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] font-bold text-xs shadow-sm transition active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Setup Purpose Wallet</span>
          </button>
        </div>
      </div>

      {/* Expandable Search Input */}
      {showSearchInput && (
        <div className="p-3 bg-[#1f1f1f] border border-white/10 rounded-xl flex items-center space-x-2">
          <Search className="w-4 h-4 text-[#A3A3A3]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search Goal Wallets"
            placeholder="Search Goal Wallets by name or description..."
            className="w-full bg-transparent text-xs text-white placeholder-[#A3A3A3] focus:outline-none"
            autoFocus
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-[#A3A3A3] hover:text-white text-xs cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      )}

      {/* Success Notification Banner */}
      {successNotification && (
        <div className="p-3.5 rounded-xl bg-[#1f1f1f] border border-[#a66bff]/40 text-white text-xs flex items-center justify-between shadow-sm animate-fadeIn">
          <div className="flex items-center space-x-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#FEF08A] flex-shrink-0" />
            <span className="font-semibold">{successNotification}</span>
          </div>
          <button
            onClick={() => setSuccessNotification(null)}
            className="text-[#A3A3A3] hover:text-white p-1 rounded hover:bg-[#242424] transition"
            title="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4 KPI Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Target Wallets Active */}
        <div className="rounded-2xl bg-[#1f1f1f] border border-white/10 p-5 shadow-sm hover:border-[#a66bff]/40 transition">
          <div className="flex items-center justify-between text-[#A3A3A3] mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3]">
              Target Wallets Active
            </span>
            <div className="p-2 rounded-xl bg-[#a66bff]/15 text-[#a66bff]">
              <Target className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white mt-1">{activeCount}</div>
          <p className="text-[11px] text-[#A3A3A3] mt-2 font-medium">Active Savings Goals</p>
        </div>

        {/* KPI 2: Total Goal Funds */}
        <div className="rounded-2xl bg-[#1f1f1f] border border-white/10 p-5 shadow-sm hover:border-[#a66bff]/40 transition">
          <div className="flex items-center justify-between text-[#A3A3A3] mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3]">
              Total Goal Saved Funds
            </span>
            <div className="p-2 rounded-xl bg-[#FEF08A]/15 text-[#FEF08A]">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#FEF08A] mt-1">{formatINR(totalSaved)}</div>
          <p className="text-[11px] text-[#A3A3A3] mt-2 font-medium">Secured in dedicated reserve</p>
        </div>

        {/* KPI 3: Goal Completion Target */}
        <div className="rounded-2xl bg-[#1f1f1f] border border-white/10 p-5 shadow-sm hover:border-[#a66bff]/40 transition">
          <div className="flex items-center justify-between text-[#A3A3A3] mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3]">
              Goal Completion Target
            </span>
            <div className="p-2 rounded-xl bg-[#a66bff]/15 text-[#a66bff]">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white mt-1">{formatINR(totalTarget)}</div>
          <p className="text-[11px] text-[#A3A3A3] mt-2 font-medium">Total ceiling goal</p>
        </div>

        {/* KPI 4: Target Accomplishment */}
        <div className="rounded-2xl bg-[#1f1f1f] border border-white/10 p-5 shadow-sm hover:border-[#a66bff]/40 transition">
          <div className="flex items-center justify-between text-[#A3A3A3] mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3]">
              Target Accomplishment
            </span>
            <div className="p-2 rounded-xl bg-[#a66bff]/15 text-[#a66bff]">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white mt-1">{accomplishmentPercent}%</div>
          <p className="text-[11px] text-[#A3A3A3] mt-2 font-medium">Progress towards target</p>
        </div>
      </section>

      {/* ========================================================= */}
      {/* B. FILTER TABS                                            */}
      {/* ========================================================= */}
      <div className="flex items-center space-x-2 border-b border-white/10 pb-3 overflow-x-auto">
        <button
          onClick={() => setActiveFilter('all')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center space-x-1.5 cursor-pointer whitespace-nowrap ${
            activeFilter === 'all'
              ? 'bg-[#FEF08A] text-[#1E293B] border border-[#FDE047] shadow-sm font-bold'
              : 'bg-[#1f1f1f] text-[#A3A3A3] hover:bg-[#242424] hover:text-white border border-white/10'
          }`}
        >
          <span>All Containers</span>
          <span
            className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
              activeFilter === 'all' ? 'bg-[#1E293B]/15 text-[#1E293B]' : 'bg-[#242424] text-[#A3A3A3]'
            }`}
          >
            {counts.all}
          </span>
        </button>

        <button
          onClick={() => setActiveFilter('in_progress')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center space-x-1.5 cursor-pointer whitespace-nowrap ${
            activeFilter === 'in_progress'
              ? 'bg-[#FEF08A] text-[#1E293B] border border-[#FDE047] shadow-sm font-bold'
              : 'bg-[#1f1f1f] text-[#A3A3A3] hover:bg-[#242424] hover:text-white border border-white/10'
          }`}
        >
          <span>In Progress</span>
          <span
            className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
              activeFilter === 'in_progress' ? 'bg-[#1E293B]/15 text-[#1E293B]' : 'bg-[#242424] text-[#A3A3A3]'
            }`}
          >
            {counts.in_progress}
          </span>
        </button>

        <button
          onClick={() => setActiveFilter('target_met')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center space-x-1.5 cursor-pointer whitespace-nowrap ${
            activeFilter === 'target_met'
              ? 'bg-[#FEF08A] text-[#1E293B] border border-[#FDE047] shadow-sm font-bold'
              : 'bg-[#1f1f1f] text-[#A3A3A3] hover:bg-[#242424] hover:text-white border border-white/10'
          }`}
        >
          <span>Target Met</span>
          <span
            className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
              activeFilter === 'target_met' ? 'bg-[#1E293B]/15 text-[#1E293B]' : 'bg-[#242424] text-[#A3A3A3]'
            }`}
          >
            {counts.target_met}
          </span>
        </button>

        <button
          onClick={() => setActiveFilter('claimed')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center space-x-1.5 cursor-pointer whitespace-nowrap ${
            activeFilter === 'claimed'
              ? 'bg-[#FEF08A] text-[#1E293B] border border-[#FDE047] shadow-sm font-bold'
              : 'bg-[#1f1f1f] text-[#A3A3A3] hover:bg-[#242424] hover:text-white border border-white/10'
          }`}
        >
          <span>Claimed</span>
          <span
            className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
              activeFilter === 'claimed' ? 'bg-[#1E293B]/15 text-[#1E293B]' : 'bg-[#242424] text-[#A3A3A3]'
            }`}
          >
            {counts.claimed}
          </span>
        </button>
      </div>

      {/* ========================================================= */}
      {/* C. CONTENT STATES                                         */}
      {/* ========================================================= */}
      {loading ? (
        <div className="py-20 text-center">
          <RefreshCw className="w-8 h-8 text-[#FEF08A] animate-spin mx-auto mb-3" />
          <p className="text-xs text-[#A3A3A3] font-medium">Loading dedicated goal wallets from database...</p>
        </div>
      ) : filteredWallets.length === 0 ? (
        /* Empty State */
        <div className="py-16 px-4 bg-[#1f1f1f] rounded-3xl border-2 border-dashed border-white/10 text-center max-w-2xl mx-auto my-8">
          <div className="w-16 h-16 rounded-2xl bg-[#242424] border border-white/10 flex items-center justify-center mx-auto mb-4 text-[#a66bff] shadow-inner">
            <Wallet className="w-8 h-8 stroke-[1.5]" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">No Goal Wallets Yet</h3>
          <p className="text-xs text-[#A3A3A3] leading-relaxed max-w-md mx-auto mb-6">
            Setup dedicated goal-driven buckets! For example, reserve money sequentially to buy future equipment, specialized electronics, or family milestones.
          </p>
          <button
            onClick={() => setIsSetupModalOpen(true)}
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] font-bold text-xs shadow-sm transition active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Setup Purpose Wallet</span>
          </button>
        </div>
      ) : (
        /* Active Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredWallets.map((wallet) => {
            const saved = Number(wallet.saved_amount) || 0;
            const target = Number(wallet.target_amount) || 0;
            const percentage = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
            const isTargetMet = saved >= target && target > 0;
            const isClaimed = (wallet.status || '').toLowerCase() === 'claimed';

            return (
              <div
                key={wallet.id}
                className="bg-[#1f1f1f] rounded-2xl border border-white/10 hover:border-[#a66bff]/50 p-5 shadow-sm hover:shadow-md transition-all relative flex flex-col justify-between"
              >
                <div>
                  {/* Card Header: Goal name, status badge, history icon, three-dots menu */}
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center space-x-2 flex-wrap">
                      <h4 className="text-base font-extrabold text-white capitalize tracking-tight">
                        {wallet.name}
                      </h4>
                      {isClaimed ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 uppercase tracking-wider shadow-2xs">
                          CLAIMED
                        </span>
                      ) : isTargetMet ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FEF08A]/15 text-[#FEF08A] border border-[#FDE047]/40 uppercase tracking-wider shadow-2xs">
                          TARGET MET
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/40 uppercase tracking-wider shadow-2xs">
                          GROWING
                        </span>
                      )}
                    </div>

                    <div className="flex items-center space-x-1 flex-shrink-0">
                      {/* History icon */}
                      <button
                        type="button"
                        className="p-1.5 rounded-lg text-[#A3A3A3] hover:text-white hover:bg-[#242424] transition"
                        title="View Ledger History"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Clock className="w-4 h-4" />
                      </button>

                      {/* Three-dots menu */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveMenuId(activeMenuId === wallet.id ? null : wallet.id);
                          }}
                          className="p-1.5 rounded-lg text-[#A3A3A3] hover:text-white hover:bg-[#242424] transition cursor-pointer"
                          title="More Options"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {/* Dropdown Menu */}
                        {activeMenuId === wallet.id && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute right-0 top-full mt-1 w-40 bg-[#242424] rounded-xl shadow-xl border border-white/10 py-1.5 z-20"
                          >
                            <button
                              type="button"
                              disabled={isTargetMet || isClaimed}
                              onClick={() => {
                                if (isTargetMet || isClaimed) return;
                                setSelectedWallet(wallet);
                                setAddCashAmount('');
                                setAddCashError(null);
                                setIsAddCashModalOpen(true);
                                setActiveMenuId(null);
                              }}
                              className="w-full text-left px-3 py-1.5 text-xs text-white hover:bg-[#1f1f1f] flex items-center space-x-2 disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <Plus className="w-3.5 h-3.5 text-[#FEF08A]" />
                              <span>{isTargetMet || isClaimed ? 'Target Met' : 'Add Cash'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteWallet(wallet.id)}
                              className="w-full text-left px-3 py-1.5 text-xs text-rose-400 hover:bg-rose-500/15 flex items-center space-x-2"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete Wallet</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Description text (e.g., "for wedding") */}
                  <p className="text-xs text-[#A3A3A3] mb-4 line-clamp-2">
                    {wallet.description || 'No descriptive notes added.'}
                  </p>

                  {/* Stat box showing Saved Allocated (₹0) and Target Ceiling (₹2,00,000) */}
                  <div className="bg-[#242424] rounded-xl p-3 border border-white/10 mb-4 grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#A3A3A3] block mb-0.5">
                        Saved Allocated
                      </span>
                      <span className="text-sm font-black text-white font-mono">
                        {formatINR(saved)}
                      </span>
                    </div>
                    <div className="border-l border-white/10 pl-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#A3A3A3] block mb-0.5">
                        Target Ceiling
                      </span>
                      <span className="text-sm font-black text-white font-mono">
                        {formatINR(target)}
                      </span>
                    </div>
                  </div>

                  {/* Goal Status progress bar with percentage (0%) */}
                  <div className="space-y-1.5 mb-5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[11px] font-semibold text-[#A3A3A3]">Goal Status</span>
                      <span className="text-xs font-bold text-[#FEF08A] font-mono">{percentage}%</span>
                    </div>
                    <div className="h-2 w-full bg-[#242424] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#FEF08A] rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Bottom action buttons: "+ Add Cash" (disabled when Target Met) and "Claim" / "Locked" */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    disabled={isTargetMet || isClaimed}
                    onClick={() => {
                      if (isTargetMet || isClaimed) return;
                      setSelectedWallet(wallet);
                      setAddCashAmount('');
                      setAddCashError(null);
                      setIsAddCashModalOpen(true);
                    }}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1 ${
                      isTargetMet || isClaimed
                        ? 'bg-[#242424] text-[#A3A3A3] border border-white/10 cursor-not-allowed opacity-60'
                        : 'cursor-pointer bg-[#FEF08A] text-[#1E293B] hover:bg-[#FDE047] border border-[#FDE047] active:scale-95'
                    }`}
                  >
                    {isTargetMet || isClaimed ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Target Met</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Cash</span>
                      </>
                    )}
                  </button>

                  {isClaimed ? (
                    <button
                      type="button"
                      disabled
                      className="py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center space-x-1 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 cursor-not-allowed select-none"
                      title="Goal claimed and unlocked"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Claimed</span>
                    </button>
                  ) : isTargetMet ? (
                    <button
                      type="button"
                      onClick={() => handleClaimWallet(wallet)}
                      className="py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-1 bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] cursor-pointer active:scale-95 transition"
                      title="Target achieved — click to claim and unlock funds"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Claim</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center space-x-1 bg-[#242424] text-[#A3A3A3] border border-white/10 cursor-not-allowed select-none"
                      title="Funds remain locked until target ceiling is reached"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Locked</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================= */}
      {/* D. "Setup Target Wallet" MODAL POPUP                      */}
      {/* ========================================================= */}
      {isSetupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#1f1f1f] rounded-2xl border border-white/10 shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto relative">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-white/10">
              <h3 className="text-base font-bold text-white">Setup Target Wallet</h3>
              <button
                onClick={() => {
                  setIsSetupModalOpen(false);
                  setModalError(null);
                }}
                className="p-1 rounded-lg text-[#A3A3A3] hover:text-white hover:bg-[#242424] transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSetupSubmit} className="p-5 space-y-4">
              {modalError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 dark:bg-red-950/60 dark:border-red-500/40 dark:text-red-200 text-xs flex items-center space-x-2 font-medium">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600 dark:text-red-400" />
                  <span>{modalError}</span>
                </div>
              )}

              {/* PURPOSE / ITEM NAME */}
              <div>
                <label className="block text-[11px] font-bold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
                  PURPOSE / ITEM NAME
                </label>
                <input
                  type="text"
                  required
                  value={purposeName}
                  onChange={(e) => setPurposeName(e.target.value)}
                  placeholder="e.g. gold"
                  className="w-full bg-[#242424] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#a66bff] transition"
                />
              </div>

              {/* TARGET CAP AMOUNT (INR) with ₹ prefix */}
              <div>
                <label className="block text-[11px] font-bold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
                  TARGET CAP AMOUNT (INR)
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3.5 text-[#A3A3A3] font-bold text-xs">₹</span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={targetCap}
                    onChange={(e) => setTargetCap(e.target.value)}
                    placeholder="200000"
                    className="w-full bg-[#242424] border border-white/10 rounded-xl pl-8 pr-3.5 py-2.5 text-xs text-white font-mono placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#a66bff] transition"
                  />
                </div>
              </div>

              {/* DESCRIPTIVE NOTES */}
              <div>
                <label className="block text-[11px] font-bold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
                  DESCRIPTIVE NOTES
                </label>
                <textarea
                  rows="3"
                  value={descriptiveNotes}
                  onChange={(e) => setDescriptiveNotes(e.target.value)}
                  placeholder="e.g. for wedding"
                  className="w-full bg-[#242424] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#a66bff] transition resize-none"
                />
              </div>

              {/* Action Button: Full-width button: "Activate Isolated Container" */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] font-bold text-xs uppercase tracking-wider shadow-md transition active:scale-95 disabled:opacity-50 cursor-pointer mt-2"
              >
                {isSubmitting ? 'Activating Container...' : 'Activate Isolated Container'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. "Add Cash to [Wallet Name]" MODAL POPUP                */}
      {/* ========================================================= */}
      {isAddCashModalOpen && selectedWallet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#1f1f1f] rounded-2xl border border-white/10 shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto animate-scaleIn">
            {/* A. Modal Header */}
            <div className="flex items-start justify-between p-5 border-b border-white/10">
              <div className="flex items-start space-x-3.5">
                {/* Rounded circular badge with + icon */}
                <div className="w-10 h-10 rounded-full bg-[#a66bff]/15 border border-[#a66bff]/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Plus className="w-5 h-5 text-[#a66bff] stroke-[2.5]" />
                </div>

                <div>
                  <h3 className="text-base font-extrabold text-white capitalize tracking-tight">
                    Add Cash to {selectedWallet.name}
                  </h3>
                  <p className="text-xs text-[#A3A3A3] mt-1">
                    Saved: <span className="font-semibold text-white">{formatINR(selectedSaved)}</span> of{' '}
                    <span className="font-semibold text-white">{formatINR(selectedTarget)}</span> • Remaining:{' '}
                    <span className="text-[#FEF08A] font-black font-mono">
                      {formatINR(selectedRemaining)}
                    </span>
                  </p>
                </div>
              </div>

              {/* Close Button: Top-right circular close button (✕) */}
              <button
                type="button"
                onClick={() => {
                  setIsAddCashModalOpen(false);
                  setSelectedWallet(null);
                  setAddCashAmount('');
                  setAddCashError(null);
                }}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#A3A3A3] hover:text-white hover:bg-[#242424] transition cursor-pointer flex-shrink-0"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body & Form */}
            <form onSubmit={handleAddCashSubmit} className="p-5 space-y-4">
              {/* B. Input & Quick-Add Pills */}
              <div className="space-y-2.5">
                <label className="block text-[10px] font-bold text-[#A3A3A3] uppercase tracking-wider">
                  ENTER DEPOSIT AMOUNT (INR)
                </label>

                {/* Input Box with Prefix badge inside: ₹ INR */}
                <div
                  className={`flex items-center rounded-xl border bg-[#242424] overflow-hidden transition ${
                    isDepositExceeded
                      ? 'border-rose-500 ring-2 ring-rose-500/20'
                      : 'border-white/10 focus-within:ring-2 focus-within:ring-[#a66bff] focus-within:border-[#a66bff]'
                  }`}
                >
                  <span className="px-3.5 py-2.5 bg-[#171717] border-r border-white/10 text-xs font-bold text-[#FEF08A] select-none flex items-center whitespace-nowrap">
                    ₹ INR
                  </span>
                  <input
                    type="number"
                    min="1"
                    max={selectedRemaining}
                    step="1"
                    value={addCashAmount}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAddCashAmount(val);
                      const num = parseFloat(val) || 0;
                      if (num > selectedRemaining) {
                        setAddCashError('Deposit cannot exceed the target ceiling');
                      } else {
                        setAddCashError(null);
                      }
                    }}
                    placeholder={selectedRemaining > 0 ? `0 (Max: ₹${selectedRemaining.toLocaleString('en-IN')})` : '0'}
                    className="w-full bg-transparent px-3.5 py-2.5 text-sm font-bold text-white font-mono placeholder-[#A3A3A3] focus:outline-none"
                    autoFocus
                  />
                </div>

                {/* Inline validation error */}
                {(isDepositExceeded || addCashError) && (
                  <p className="text-[11px] font-semibold text-rose-400 flex items-center space-x-1.5 mt-1 animate-fadeIn">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{addCashError || 'Deposit cannot exceed the target ceiling'}</span>
                  </p>
                )}

                {/* Quick-Fill Buttons Row */}
                <div className="flex items-center flex-wrap gap-2 pt-1">
                  {/* "Fill Remaining (₹[remaining])" */}
                  <button
                    type="button"
                    onClick={handleFillRemaining}
                    disabled={selectedRemaining <= 0}
                    className="px-2.5 py-1.5 rounded-lg border border-[#a66bff]/40 text-[#a66bff] bg-[#a66bff]/10 hover:bg-[#a66bff]/20 text-xs font-bold transition disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer active:scale-95"
                  >
                    Fill Remaining ({formatINR(selectedRemaining)})
                  </button>

                  {/* "+₹1,000", "+₹5,000", "+₹10,000", "+₹25,000" */}
                  {[1000, 5000, 10000, 25000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => handleQuickAdd(amt)}
                      disabled={selectedRemaining <= 0}
                      className="px-2.5 py-1.5 rounded-lg border border-white/10 bg-[#242424] text-[#FEF08A] hover:border-[#FDE047]/60 text-xs font-bold transition disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer active:scale-95"
                    >
                      +₹{amt.toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>
              </div>

              {/* C. Projected Calculation Box */}
              <div className="bg-[#242424] border border-white/10 rounded-xl p-3.5 flex items-center justify-between">
                <span className="text-xs font-medium text-[#A3A3A3]">
                  Projected Balance After Deposit:
                </span>
                <span className="text-sm font-black font-mono text-[#FEF08A]">
                  {formatINR(projectedBalance)}
                </span>
              </div>

              {/* D. Action Buttons (Footer) */}
              <div className="flex items-center justify-end space-x-2.5 pt-3 border-t border-white/10">
                {/* "Cancel" */}
                <button
                  type="button"
                  onClick={() => {
                    setIsAddCashModalOpen(false);
                    setSelectedWallet(null);
                    setAddCashAmount('');
                    setAddCashError(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-white/10 text-white hover:bg-[#242424] text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>

                {/* "✓ Deposit Cash": Primary action button */}
                <button
                  type="submit"
                  disabled={!isDepositValid || isAddingCash || selectedRemaining <= 0}
                  className={`px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow ${
                    isDepositValid && selectedRemaining > 0 && !isAddingCash
                      ? 'bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] active:scale-95 cursor-pointer shadow-[#FEF08A]/10'
                      : 'bg-[#242424] text-[#A3A3A3] cursor-not-allowed opacity-60 shadow-none'
                  }`}
                >
                  {isAddingCash ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Depositing...</span>
                    </>
                  ) : (
                    <span>✓ Deposit Cash</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
