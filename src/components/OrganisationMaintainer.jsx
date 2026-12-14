import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2,
  Users,
  UserCheck,
  Plus,
  Search,
  Pencil,
  Trash2,
  IndianRupee,
  Phone,
  TrendingUp,
  Receipt,
  AlertCircle
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { toLocalYMD } from '../utils/smsParser';

const ORG_MEMBERS_KEY = 'sts_org_members';

const CATEGORY_OPTIONS = [
  'Staff',
  'Manager',
  'Accountant',
  'Operations',
  'Faculty',
  'Administrative Staff',
  'Technical Staff',
  'Support Employee',
];

const normalizeIndianMobile = (rawPhone) => {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
};

const formatRoleTitle = (rawRole, fallback) => {
  const src = String(rawRole || fallback || '').trim();
  if (!src) return 'Staff';
  return src
    .replace(/\bIn-?Charge\b/gi, 'Incharge')
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

export default function OrganisationMaintainer() {
  const { t } = useLanguage();
  const [members, setMembers] = useState(() => {
    try {
      const stored = localStorage.getItem(ORG_MEMBERS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(ORG_MEMBERS_KEY, JSON.stringify(members));
    } catch (e) {}
  }, [members]);

  // Form states (shared for Add & Edit)
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState('Staff');
  const [role, setRole] = useState('');
  const [baseSalary, setBaseSalary] = useState('');
  const [additionalSalary, setAdditionalSalary] = useState('');
  const [expenses, setExpenses] = useState('');
  const [formError, setFormError] = useState('');

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Currency Formatter
  const formatINR = (val) => {
    return `₹${Number(val || 0).toLocaleString('en-IN', {
      maximumFractionDigits: 2
    })}`;
  };

  const resetForm = () => {
    setEditingMemberId(null);
    setName('');
    setPhone('');
    setCategory('Staff');
    setRole('');
    setBaseSalary('');
    setAdditionalSalary('');
    setExpenses('');
    setFormError('');
  };

  const handleOpenAddModal = () => {
    resetForm();
    setShowAddModal(true);
  };

  const handleOpenEditModal = (member) => {
    setEditingMemberId(member.id);
    setName(member.name || '');
    setPhone(member.phone || '');
    setCategory(member.category || 'Staff');
    setRole(member.role || '');
    setBaseSalary(String(member.baseSalary ?? ''));
    setAdditionalSalary(String(member.additionalSalary ?? ''));
    setExpenses(String(member.expenses ?? ''));
    setFormError('');
    setShowAddModal(true);
  };

  // Add or Update Member Handler
  const handleSaveMember = (e) => {
    e.preventDefault();
    setFormError('');

    const trimmedName = name.trim();
    if (!trimmedName || trimmedName.length < 2) {
      setFormError('Please enter a valid employee / staff name (at least 2 characters).');
      return;
    }

    const cleanedMobile = normalizeIndianMobile(phone);
    if (!/^[6-9]\d{9}$/.test(cleanedMobile)) {
      setFormError('Please enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }

    const base = parseFloat(baseSalary);
    if (!Number.isFinite(base) || base <= 0 || base > 10000000) {
      setFormError('Base monthly salary must be between ₹1 and ₹1,00,00,000.');
      return;
    }

    const additional = additionalSalary === '' ? 0 : parseFloat(additionalSalary);
    if (!Number.isFinite(additional) || additional < 0 || additional > 10000000) {
      setFormError('Additional salary / bonus must be a realistic non-negative amount.');
      return;
    }

    const claim = expenses === '' ? 0 : parseFloat(expenses);
    if (!Number.isFinite(claim) || claim < 0 || claim > 10000000) {
      setFormError('Expense claim must be a realistic non-negative amount.');
      return;
    }

    const formattedPhone = `+91 ${cleanedMobile}`;
    const formattedRole = formatRoleTitle(role, category);

    if (editingMemberId) {
      setMembers((prev) =>
        prev.map((m) =>
          m.id === editingMemberId
            ? {
                ...m,
                name: trimmedName,
                phone: formattedPhone,
                role: formattedRole,
                category,
                baseSalary: base,
                additionalSalary: additional,
                expenses: claim,
              }
            : m
        )
      );
    } else {
      const newMember = {
        id: `emp-${Date.now()}`,
        name: trimmedName,
        phone: formattedPhone,
        role: formattedRole,
        category,
        baseSalary: base,
        additionalSalary: additional,
        expenses: claim,
        joinedDate: toLocalYMD(),
      };
      setMembers((prev) => [newMember, ...prev]);
    }

    resetForm();
    setShowAddModal(false);
  };

  // Delete Member Handler
  const handleDeleteMember = (id) => {
    if (window.confirm('Are you sure you want to remove this employee record?')) {
      setMembers((prev) => prev.filter((m) => m.id !== id));
    }
  };

  // Filtered members list
  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        (m.name || '').toLowerCase().includes(q) ||
        (m.phone || '').includes(searchQuery) ||
        (m.role || '').toLowerCase().includes(q);
      const matchesCat = categoryFilter === 'All' || m.category === categoryFilter;
      return matchesSearch && matchesCat;
    });
  }, [members, searchQuery, categoryFilter]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    const safeMembers = Array.isArray(members) ? members : [];
    const totalHeadcount = safeMembers.length;
    const totalBase = safeMembers.reduce((sum, m) => sum + (Number(m?.baseSalary) || 0), 0);
    const totalAdditional = safeMembers.reduce((sum, m) => sum + (Number(m?.additionalSalary) || 0), 0);
    const totalExpenses = safeMembers.reduce((sum, m) => sum + (Number(m?.expenses) || 0), 0);
    const netPayout = totalBase + totalAdditional + totalExpenses;

    return { totalHeadcount, totalBase, totalAdditional, totalExpenses, netPayout };
  }, [members]);

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* 1. Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-white/10">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="p-2.5 rounded-xl bg-[#a66bff]/15 border border-[#a66bff]/30 text-[#a66bff] flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-white">
                {t('org_title', 'Organisation Maintainer')}
              </h1>
              <p className="text-xs text-[#A3A3A3] mt-0.5">
                {t('org_subtitle', 'Staff & employee directory, payroll structures, allowances, and departmental expenses')}
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenAddModal}
          className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] text-xs sm:text-sm font-bold shadow-sm transition active:scale-95 cursor-pointer self-start md:self-auto"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>{t('add_staff', 'Add Staff / Employee')}</span>
        </button>
      </div>

      {/* 2. Top Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#1f1f1f] border border-white/10 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3]">{t('total_headcount', 'TOTAL HEADCOUNT')}</p>
            <h3 className="text-2xl font-black text-white mt-1">
              {metrics.totalHeadcount} <span className="text-xs font-normal text-[#A3A3A3]">{t('members_count', 'Members')}</span>
            </h3>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#242424] text-[#a66bff] flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#1f1f1f] border border-white/10 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3]">{t('base_payroll', 'BASE PAYROLL')}</p>
            <h3 className="text-xl font-black font-mono text-white mt-1">
              {formatINR(metrics.totalBase)}
            </h3>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#a66bff]/15 text-[#a66bff] flex items-center justify-center">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#1f1f1f] border border-white/10 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3]">{t('allowances_extra', 'ALLOWANCES & EXTRA')}</p>
            <h3 className="text-xl font-black font-mono text-[#FEF08A] mt-1">
              +{formatINR(metrics.totalAdditional)}
            </h3>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#a66bff]/15 text-[#a66bff] flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#1f1f1f] border border-[#a66bff]/40 text-white shadow-md flex items-center justify-between">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#A3A3A3]">{t('total_net_outflow', 'TOTAL NET OUTFLOW')}</p>
            <h3 className="text-xl font-black font-mono text-[#FEF08A] mt-1">
              {formatINR(metrics.netPayout)}
            </h3>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30 flex items-center justify-center">
            <Receipt className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 3. Controls: Search, Category Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {[
            { id: 'All', label: t('cat_all', 'All') },
            { id: 'Staff', label: 'Staff' },
            { id: 'Manager', label: 'Manager' },
            { id: 'Accountant', label: 'Accountant' },
            { id: 'Operations', label: 'Operations' },
            { id: 'Faculty', label: t('cat_faculty', 'Faculty') },
            { id: 'Administrative Staff', label: t('cat_admin', 'Administrative Staff') },
            { id: 'Technical Staff', label: t('cat_tech', 'Technical Staff') },
            { id: 'Support Employee', label: t('cat_support', 'Support Employee') },
          ].map(({ id: cat, label }) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${categoryFilter === cat
                ? 'bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] shadow-xs font-bold'
                : 'bg-[#1f1f1f] text-[#A3A3A3] hover:text-white border border-white/10'
                }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="w-3.5 h-3.5 text-[#A3A3A3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, phone, role..."
            className="w-full pl-8 pr-3 py-2 bg-[#1f1f1f] border border-white/10 rounded-xl text-xs text-white placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/40 transition shadow-xs"
          />
        </div>
      </div>

      {/* 4. Table / Directory View */}
      <div className="rounded-2xl bg-[#1f1f1f] border border-white/10 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[#A3A3A3] font-semibold bg-[#242424]">
                <th className="py-3.5 pl-4">{t('th_staff', 'Staff / Employee')}</th>
                <th className="py-3.5">{t('th_category_role', 'Category & Role')}</th>
                <th className="py-3.5">{t('th_base_salary', 'Base Salary')}</th>
                <th className="py-3.5">{t('th_additional_comp', 'Additional Comp')}</th>
                <th className="py-3.5">{t('th_expense_claim', 'Expense / Claim')}</th>
                <th className="py-3.5">{t('th_net_payout', 'Net Monthly Payout')}</th>
                <th className="py-3.5 text-right pr-4">{t('th_actions', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#A3A3A3]">
                    {t('no_staff_found', 'No staff or employee records found matching your filters.')}
                  </td>
                </tr>
              ) : (
                filteredMembers.map((member) => {
                  const net = (Number(member.baseSalary) || 0) + (Number(member.additionalSalary) || 0) + (Number(member.expenses) || 0);

                  return (
                    <tr
                      key={member.id}
                      className="hover:bg-[#242424]/70 transition-colors"
                    >
                      {/* Name & Phone */}
                      <td className="py-3 pl-4">
                        <div className="flex items-center space-x-2.5">
                          <div className="w-8 h-8 rounded-lg bg-[#a66bff]/15 text-[#a66bff] flex items-center justify-center font-bold text-xs flex-shrink-0">
                            {member.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-white">{member.name}</p>
                            <p className="text-[11px] text-[#A3A3A3] flex items-center gap-1 mt-0.5">
                              <Phone className="w-3 h-3" />
                              <span>{member.phone}</span>
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Category & Role */}
                      <td className="py-3">
                        <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-[#242424] text-[#A3A3A3] border border-white/10">
                          {member.category}
                        </span>
                        <p className="text-[11px] text-[#A3A3A3] mt-0.5">{formatRoleTitle(member.role, member.category)}</p>
                      </td>

                      {/* Base Salary */}
                      <td className="py-3 font-mono font-semibold text-white">
                        {formatINR(member.baseSalary)}
                      </td>

                      {/* Additional Salary */}
                      <td className="py-3 font-mono text-[#FEF08A]">
                        {member.additionalSalary > 0 ? `+${formatINR(member.additionalSalary)}` : '—'}
                      </td>

                      {/* Expenses / Reimbursements */}
                      <td className="py-3 font-mono text-[#a66bff]">
                        {member.expenses > 0 ? `+${formatINR(member.expenses)}` : '—'}
                      </td>

                      {/* Net Monthly Payout */}
                      <td className="py-3 font-mono font-bold text-white">
                        {formatINR(net)}
                      </td>

                      {/* Actions: Edit & Delete */}
                      <td className="py-3 text-right pr-4">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(member)}
                            title="Edit record"
                            aria-label={`Edit ${member.name}`}
                            className="p-1.5 rounded-lg text-[#A3A3A3] hover:text-slate-900 dark:hover:text-[#FEF08A] hover:bg-[#FEF08A]/20 transition cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMember(member.id)}
                            title="Remove record"
                            aria-label={`Delete ${member.name}`}
                            className="p-1.5 rounded-lg text-[#A3A3A3] hover:text-rose-400 hover:bg-rose-500/15 transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Add / Edit Employee / Staff Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#1f1f1f] rounded-3xl border border-white/10 shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto p-6 sm:p-7 space-y-5 relative">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center space-x-2">
                <div className="p-2 rounded-xl bg-[#a66bff]/15 text-[#a66bff]">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">
                    {editingMemberId ? 'Edit Staff / Employee' : 'Add New Staff / Employee'}
                  </h3>
                  <p className="text-xs text-[#A3A3A3]">Record salary and compensation structures</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  resetForm();
                }}
                className="text-[#A3A3A3] hover:text-white p-1 rounded-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 dark:bg-red-950/60 dark:border-red-500/40 dark:text-red-200 text-xs flex items-center space-x-2 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveMember} className="space-y-4">
              {/* Name & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1">
                    Employee / Staff Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Dr. Rajesh Kumar"
                    className="w-full bg-[#242424] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/40"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1">
                    Contact Number (10-digit Mobile) *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 9840123456"
                    className="w-full bg-[#242424] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/40"
                  />
                </div>
              </div>

              {/* Category & Role */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-[#242424] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#a66bff]/40"
                  >
                    {CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1">
                    Role / Designation
                  </label>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="e.g. Lab Incharge, Operations Manager"
                    className="w-full bg-[#242424] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/40"
                  />
                </div>
              </div>

              {/* Base Salary */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1">
                  Base Monthly Salary (₹) *
                </label>
                <input
                  type="number"
                  min="1"
                  max="10000000"
                  step="any"
                  required
                  value={baseSalary}
                  onChange={(e) => setBaseSalary(e.target.value)}
                  placeholder="e.g. 50000"
                  className="w-full bg-[#242424] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/40"
                />
              </div>

              {/* Additional Salary & Expenses Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1">
                    Additional Salary / Bonus (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="10000000"
                    step="any"
                    value={additionalSalary}
                    onChange={(e) => setAdditionalSalary(e.target.value)}
                    placeholder="e.g. 5000"
                    className="w-full bg-[#242424] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/40"
                  />
                  <p className="text-[10px] text-[#A3A3A3] mt-0.5">Overtime, research grant, bonus</p>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1">
                    Additional Expenses / Claim (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="10000000"
                    step="any"
                    value={expenses}
                    onChange={(e) => setExpenses(e.target.value)}
                    placeholder="e.g. 1500"
                    className="w-full bg-[#242424] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/40"
                  />
                  <p className="text-[10px] text-[#A3A3A3] mt-0.5">Travel reimbursement, supplies</p>
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] font-bold text-xs shadow-md transition cursor-pointer active:scale-95"
              >
                {editingMemberId ? 'Update Record' : 'Save Record'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}