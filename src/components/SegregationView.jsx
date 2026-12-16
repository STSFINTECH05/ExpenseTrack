import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Briefcase,
  Plus,
  Pencil,
  Trash2,
  Bell,
  Calendar,
  Clock,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  IndianRupee,
  Receipt,
  ShieldAlert,
  PieChart,
  BarChart3,
  Copy,
  Sparkles,
  Flame,
  FileText,
  Send,
  ShieldCheck,
  AlertTriangle,
  Search,
  Check,
  SkipForward,
  Filter,
  ArrowLeft,
} from 'lucide-react';
import AddIncomeModal from './AddIncomeModal';
import EditIncomeModal from './EditIncomeModal';
import { useLanguage } from '../context/LanguageContext';
import apiClient, { API_BASE_URL } from '../apiClient';
import { formatINR, formatDateDDMMMYYYY as formatDate } from '../utils/formatters';
import {
  computeUnifiedFinancialTotals,
  readCachedGoalWallets,
  saveCachedRecords,
} from '../utils/financialTotals';
import {
  toLocalYMD,
  getIstCurrentTimeLabel,
  parseSmsTransaction,
} from '../utils/smsParser';
import {
  FLOW_TYPE_OPTIONS,
  getFlaggedReasonText,
  computeStatementFilterCounts,
  matchesStatementStatusFilter,
} from '../utils/statementReviewHelpers';

const formatCompactINR = (value) => {
  const num = Number(value) || 0;
  if (num === 0) return '₹0';
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(1)}Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(1)}k`;
  return `₹${Math.round(num)}`;
};

export default function SegregationView({ fromDashboard = false, onBackToDashboard }) {
  const { t } = useLanguage();
  const [records, setRecords] = useState([]);
  const [goalWalletsVersion, setGoalWalletsVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState('additional_income');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // Extracted Bank Statement Review & Ledger Sync State
  const [statementLoading, setStatementLoading] = useState(false);
  const [activeStatement, setActiveStatement] = useState(null);
  const [extractedRows, setExtractedRows] = useState([]);
  const [postPreview, setPostPreview] = useState(null);
  const [statementActionBusy, setStatementActionBusy] = useState(false);
  const [statementError, setStatementError] = useState(null);
  const [acknowledgeChainVerified, setAcknowledgeChainVerified] = useState(false);
  const [showExtractedRows, setShowExtractedRows] = useState(true);
  const [statementSearch, setStatementSearch] = useState('');
  const [statementStatusFilter, setStatementStatusFilter] = useState('all');
  const [statementFlowFilter, setStatementFlowFilter] = useState('all');
  const postPreviewDebounceRef = useRef(null);
  const lastRowPatchAtRef = useRef(0);

  // Individual Analytics Filter States ('all' | 'income' | 'expense')
  const [fixedAnalyticsFilter, setFixedAnalyticsFilter] = useState('all');
  const [additionalAnalyticsFilter, setAdditionalAnalyticsFilter] = useState('all');
  const [overallAnalyticsFilter, setOverallAnalyticsFilter] = useState('all');
  const [graphAnalyticsFilter, setGraphAnalyticsFilter] = useState('all');

  // Smart SMS & Clipboard Parser State
  const [smsRawText, setSmsRawText] = useState('');
  const [parsedAmount, setParsedAmount] = useState('');
  const [parsedMerchant, setParsedMerchant] = useState('');
  const [parsedDate, setParsedDate] = useState(() => toLocalYMD());
  const [parsedCategory, setParsedCategory] = useState('🍔 Food & Dining');
  const [sourceType, setSourceType] = useState('Additional Source');
  const [entryType, setEntryType] = useState('Expense');
  const [parsedDescription, setParsedDescription] = useState('');
  const [parsedTime, setParsedTime] = useState(() => getIstCurrentTimeLabel());
  const [parsedSchedule, setParsedSchedule] = useState('One-Time');
  const [isSubmittingSms, setIsSubmittingSms] = useState(false);
  const [parserFeedback, setParserFeedback] = useState(null);

  // Calendar Heatmap State
  const [selectedCalendarDay, setSelectedCalendarDay] = useState(() => new Date().getDate());

  // Overall Expense & Overall Income Table Filter State
  const [overallMonthFilter, setOverallMonthFilter] = useState(null);
  const [salaryCycleEnabled, setSalaryCycleEnabled] = useState(false);
  const [selectedSalaryId, setSelectedSalaryId] = useState('');

  const getDayIntensityClass = (amount, isSelected) => {
    let base = '';
    if (amount === 0) {
      base = 'bg-[#242424] text-[#A3A3A3] border-white/10 hover:bg-white/10';
    } else if (amount < 500) {
      base = 'bg-[#FEF08A]/15 text-[#FEF08A] border-[#FDE047]/30 hover:bg-[#FEF08A]/25';
    } else if (amount < 2000) {
      base = 'bg-[#a66bff]/20 text-[#a66bff] border-[#a66bff]/35 hover:bg-[#a66bff]/30';
    } else {
      base = 'bg-rose-500/20 text-rose-300 border-rose-500/35 hover:bg-rose-500/30';
    }

    if (isSelected) {
      base += ' ring-2 ring-[#FDE047] shadow-md scale-[1.02] font-bold z-10';
    }
    return base;
  };

  // Parse SMS text in real-time using shared IST/UPI-aware parser
  const parseSmsContent = useCallback((text) => {
    const result = parseSmsTransaction(text);
    setParsedAmount(result.amount);
    setParsedMerchant(result.merchant);
    setParsedDate(result.date);
    setParsedTime(result.time);
    setParsedCategory(result.category);
    setSourceType(result.sourceType);
    setEntryType(result.entryType);
    setParsedDescription(result.description);
    setParsedSchedule(result.schedule);

    if (result.hasSignal) {
      setParserFeedback({
        type: 'success',
        message: `Parsed: ${result.amount ? '₹' + result.amount : ''} ${result.merchant ? '• ' + result.merchant : ''} [${result.sourceType} • ${result.entryType}]`,
      });
    } else {
      setParserFeedback(null);
    }
  }, []);

  const handleSmsTextChange = (e) => {
    const val = e.target.value;
    setSmsRawText(val);
    parseSmsContent(val);
  };

  const handleResetParser = () => {
    setSmsRawText('');
    setParsedAmount('');
    setParsedMerchant('');
    setParsedDate(toLocalYMD());
    setParsedCategory('🍔 Food & Dining');
    setSourceType('Additional Source');
    setEntryType('Expense');
    setParsedDescription('');
    setParsedTime(getIstCurrentTimeLabel());
    setParsedSchedule('One-Time');
    setParserFeedback(null);
  };

  const handleLogSmsExpense = async () => {
    if (isSubmittingSms) return;
    const numAmount = parseFloat(parsedAmount);
    if (isNaN(numAmount) || numAmount <= 0) {
      alert('Please enter or parse a valid amount.');
      return;
    }
    const entryName = (parsedMerchant || `${entryType === 'Income' ? 'Income' : 'Expense'} Entry`).trim();

    setIsSubmittingSms(true);
    const timeStr = (parsedTime || getIstCurrentTimeLabel()).trim();

    // Map source and entry type directly to the matching ledger section type
    let targetType = 'additional_expense';
    if (sourceType === 'Fixed Source') {
      targetType = entryType === 'Income' ? 'fixed_income' : 'fixed_expense';
    } else {
      targetType = entryType === 'Income' ? 'additional_income' : 'additional_expense';
    }

    const cleanCategory = (parsedCategory || 'Miscellaneous').replace(/^[^\w\s]+\s*/, '');

    const payload = {
      type: targetType,
      sourceType,
      entryType,
      name: entryName,
      description: (parsedDescription || (smsRawText ? `SMS Parser: ${smsRawText.slice(0, 80)}...` : 'Logged via Smart SMS & Clipboard Parser')).trim(),
      date: parsedDate || toLocalYMD(),
      time: timeStr,
      schedule: parsedSchedule || (sourceType === 'Fixed Source' ? 'Monthly' : 'One-Time'),
      category: cleanCategory,
      associated_wallet: 'HDFC Corporate Account',
      amount: numAmount,
    };

    try {
      const res = await apiClient.post('/api/segregation', payload);
      const data = await res.json();
      if (res.ok && data?.data) {
        handleModalSuccess(data.data);
      } else {
        const fallbackRecord = {
          id: `sms-${Date.now()}`,
          ...payload,
        };
        handleModalSuccess(fallbackRecord);
      }
      handleResetParser();
    } catch (err) {
      console.warn('SMS log fallback:', err);
      const fallbackRecord = {
        id: `sms-${Date.now()}`,
        ...payload,
      };
      handleModalSuccess(fallbackRecord);
      handleResetParser();
    } finally {
      setIsSubmittingSms(false);
    }
  };

  const fetchRecords = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);
    setError(null);

    try {
      const res = await apiClient.get('/api/segregation');
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        const uniqueEntries = Array.from(
          new Map(
            json.data.map((item) => [
              item.id || `${item.type || ''}-${item.name || ''}-${item.date || ''}-${item.amount || ''}-${item.time || ''}`,
              item,
            ])
          ).values()
        );
        setRecords(uniqueEntries);
        saveCachedRecords(uniqueEntries);
      } else {
        setRecords([]);
        saveCachedRecords([]);
      }
    } catch (err) {
      console.error('Failed to load segregation records:', err);
      setError('Unable to load segregation records from backend.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const fetchStatementLedger = useCallback(async () => {
    setStatementLoading(true);
    setStatementError(null);
    try {
      const listRes = await apiClient.get('/api/statements');
      if (!listRes.ok) {
        setActiveStatement(null);
        setExtractedRows([]);
        setPostPreview(null);
        return;
      }
      const listJson = await listRes.json().catch(() => ({}));
      const list = Array.isArray(listJson.data) ? listJson.data : [];
      const target =
        list.find((s) => ['ready_for_review', 'partially_confirmed', 'uploaded'].includes(s.status)) ||
        list.find((s) => s.status === 'confirmed') ||
        null;

      if (!target) {
        setActiveStatement(null);
        setExtractedRows([]);
        setPostPreview(null);
        return;
      }

      if (target.status === 'uploaded') {
        setActiveStatement(target);
        setExtractedRows([]);
        setPostPreview(null);
        return;
      }

      let previewData = null;
      const previewRes = await apiClient.get(`/api/statements/${target.id}/preview`);
      if (previewRes.ok) {
        const previewJson = await previewRes.json().catch(() => ({}));
        previewData = previewJson.data || null;
      }

      // Automatically run deterministic classification if not yet classified
      if (
        previewData?.statement &&
        ['ready_for_review', 'partially_confirmed'].includes(previewData.statement.status) &&
        !previewData.statement.classifiedAt
      ) {
        const classifyRes = await apiClient.post(`/api/statements/${target.id}/classify`, {});
        if (classifyRes.ok) {
          const classifyJson = await classifyRes.json().catch(() => ({}));
          if (classifyJson.preview) {
            previewData = classifyJson.preview;
          }
        }
      }

      const stmt = previewData?.statement || target;
      const rows = Array.isArray(previewData?.rows) ? previewData.rows : [];
      setActiveStatement(stmt);
      setExtractedRows(rows);
      setShowExtractedRows(stmt.status !== 'confirmed');

      if (['ready_for_review', 'partially_confirmed'].includes(stmt.status)) {
        const ppRes = await apiClient.get(`/api/statements/${stmt.id}/post-preview`);
        if (ppRes.ok) {
          const ppJson = await ppRes.json().catch(() => ({}));
          setPostPreview(ppJson.data || null);
        } else {
          setPostPreview(null);
        }
      } else {
        setPostPreview(null);
      }
    } catch (err) {
      console.warn('Failed to load extracted statement ledger:', err);
      setStatementError('Unable to load extracted bank statement preview.');
    } finally {
      setStatementLoading(false);
    }
  }, []);

  const handleExtractPendingStatement = async () => {
    if (!activeStatement?.id || statementActionBusy) return;
    setStatementActionBusy(true);
    setStatementError(null);
    try {
      const res = await apiClient.post(`/api/statements/${activeStatement.id}/extract`, {});
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatementError(json.message || 'Failed to parse bank statement.');
        return;
      }
      await fetchStatementLedger();
      window.dispatchEvent(new CustomEvent('sts_data_updated'));
      setToastMessage('Statement parsed successfully! Ready for ledger synchronization.');
      setTimeout(() => setToastMessage(null), 4000);
    } catch (err) {
      setStatementError(err?.message || 'Unable to parse bank statement.');
    } finally {
      setStatementActionBusy(false);
    }
  };

  const refreshPostPreview = useCallback(async (stmtObj) => {
    if (!stmtObj?.id || !['ready_for_review', 'partially_confirmed'].includes(stmtObj.status)) {
      setPostPreview(null);
      return;
    }
    try {
      const ppRes = await apiClient.get(`/api/statements/${stmtObj.id}/post-preview`);
      if (ppRes.ok) {
        const ppJson = await ppRes.json().catch(() => ({}));
        setPostPreview(ppJson.data || null);
      }
    } catch {
      // Ignore transient preview refresh failure
    }
  }, []);

  const schedulePostPreviewRefresh = useCallback(
    (stmtObj) => {
      if (postPreviewDebounceRef.current) {
        clearTimeout(postPreviewDebounceRef.current);
      }
      postPreviewDebounceRef.current = setTimeout(() => {
        refreshPostPreview(stmtObj);
      }, 350);
    },
    [refreshPostPreview]
  );

  useEffect(() => {
    return () => {
      if (postPreviewDebounceRef.current) {
        clearTimeout(postPreviewDebounceRef.current);
      }
    };
  }, []);

  const handleUpdateExtractedRow = async (row, patchPayload) => {
    if (!activeStatement?.id || !row?.id || statementActionBusy) return;
    const now = Date.now();
    if (now - lastRowPatchAtRef.current < 250) return;
    lastRowPatchAtRef.current = now;

    setStatementActionBusy(true);
    setStatementError(null);
    try {
      const res = await apiClient.patch(`/api/statements/${activeStatement.id}/rows/${row.id}`, patchPayload);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatementError(json.message || 'Could not update row.');
        return;
      }
      if (json.preview?.statement && Array.isArray(json.preview?.rows)) {
        setActiveStatement(json.preview.statement);
        setExtractedRows(json.preview.rows);
        schedulePostPreviewRefresh(json.preview.statement);
      } else {
        await fetchStatementLedger();
      }
    } catch (err) {
      setStatementError(err?.message || 'Could not update row.');
    } finally {
      setStatementActionBusy(false);
    }
  };

  const handleBulkStatementRowsAction = async (action, targetRowIds = null) => {
    if (!activeStatement?.id || statementActionBusy) return;
    setStatementActionBusy(true);
    setStatementError(null);
    try {
      const body = {
        action,
        ...(Array.isArray(targetRowIds) && targetRowIds.length > 0 ? { rowIds: targetRowIds } : {}),
      };
      const res = await apiClient.patch(
        `/api/statements/${activeStatement.id}/rows/bulk-action`,
        body
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatementError(json.message || 'Could not perform bulk row action.');
        return;
      }
      if (json.preview?.statement && Array.isArray(json.preview?.rows)) {
        setActiveStatement(json.preview.statement);
        setExtractedRows(json.preview.rows);
        await refreshPostPreview(json.preview.statement);
      } else {
        await fetchStatementLedger();
      }
      setToastMessage(
        json.message ||
          (action === 'confirm'
            ? 'All filtered rows confirmed.'
            : 'All filtered rows skipped.')
      );
      setTimeout(() => setToastMessage(null), 4000);
    } catch (err) {
      setStatementError(err?.message || 'Could not perform bulk row action.');
    } finally {
      setStatementActionBusy(false);
    }
  };

  const handlePostStatementToLedger = async () => {
    if (!activeStatement?.id || statementActionBusy) return;
    const isMismatch = activeStatement.reconciliationStatus === 'mismatch';
    const syncCount = postPreview?.rowsToPostCount ?? extractedRows.length;
    if (
      isMismatch &&
      !window.confirm(
        `This statement has a balance reconciliation mismatch. Sync these ${syncCount} rows to your ledger anyway?`
      )
    ) {
      return;
    }
    setStatementActionBusy(true);
    setStatementError(null);
    try {
      const res = await apiClient.post(`/api/statements/${activeStatement.id}/post`, {
        acknowledgeChainVerified,
        ...(isMismatch ? { allowMismatch: true } : {}),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatementError(json.message || 'Could not sync extracted transactions to ledger.');
        return;
      }
      setStatementError(null);
      setPostPreview(null);
      setAcknowledgeChainVerified(false);
      await Promise.all([fetchRecords(true), fetchStatementLedger()]);
      window.dispatchEvent(new CustomEvent('sts_data_updated'));
      setToastMessage(json.message || 'Extracted ledger synced successfully.');
      setTimeout(() => setToastMessage(null), 4500);
    } catch (err) {
      setStatementError(err?.message || 'Could not sync extracted transactions to ledger.');
    } finally {
      setStatementActionBusy(false);
    }
  };

  const isStatementPosted = activeStatement?.status === 'confirmed';

  const statementRowCounts = useMemo(
    () => computeStatementFilterCounts(extractedRows),
    [extractedRows]
  );

  const filteredExtractedRows = useMemo(() => {
    const query = statementSearch.trim().toLowerCase();
    return extractedRows.filter((row) => {
      if (!matchesStatementStatusFilter(row, statementStatusFilter)) return false;

      if (statementFlowFilter !== 'all') {
        const flow = String(row.suggestedFlowType || '').toLowerCase();
        const type = String(row.suggestedType || '').toLowerCase();
        if (statementFlowFilter === 'expense') {
          const isExp =
            flow === 'expense' ||
            flow === 'bill' ||
            ['fixed_expense', 'additional_expense', 'bill'].includes(type);
          if (!isExp) return false;
        } else if (statementFlowFilter === 'income') {
          const isInc =
            flow === 'income' || ['fixed_income', 'additional_income'].includes(type);
          if (!isInc) return false;
        } else if (statementFlowFilter === 'refund') {
          const isRef = flow === 'refund' || type === 'refund';
          if (!isRef) return false;
        }
      }

      if (query) {
        const haystack = [
          row.counterpartyDisplay,
          row.cleanMerchant,
          row.vpaHandle,
          row.rawDescription,
          row.suggestedCategory,
          row.detectedChannel,
          row.amount,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });
  }, [extractedRows, statementSearch, statementStatusFilter, statementFlowFilter]);

  useEffect(() => {
    fetchRecords();
    fetchStatementLedger();
    const handleUpdate = () => {
      setGoalWalletsVersion((v) => v + 1);
      fetchRecords(true);
      fetchStatementLedger();
    };
    window.addEventListener('sts_data_updated', handleUpdate);
    return () => window.removeEventListener('sts_data_updated', handleUpdate);
  }, [fetchRecords, fetchStatementLedger]);

  const openAddModal = (type) => {
    setModalType(type);
    setIsModalOpen(true);
  };

  const handleModalSuccess = (newRecord) => {
    setRecords((prev) => {
      const combined = [newRecord, ...prev];
      const deduped = Array.from(
        new Map(
          combined.map((item) => [
            item.id || `${item.type || ''}-${item.name || ''}-${item.date || ''}-${item.amount || ''}-${item.time || ''}`,
            item,
          ])
        ).values()
      );
      saveCachedRecords(deduped);
      return deduped;
    });
    setToastMessage(`"${newRecord.name}" successfully added to ${newRecord.type.replace('_', ' ')}.`);
    setTimeout(() => setToastMessage(null), 4000);
    fetchRecords(true);
  };

  const openEditModal = (item) => {
    setEditingRecord(item);
    setIsEditModalOpen(true);
  };

  const handleEditSuccess = (updatedRecord) => {
    setRecords((prev) => {
      const updated = prev.map((item) =>
        item.id === updatedRecord.id ? updatedRecord : item
      );
      const deduped = Array.from(
        new Map(
          updated.map((item) => [
            item.id || `${item.type || ''}-${item.name || ''}-${item.date || ''}-${item.amount || ''}-${item.time || ''}`,
            item,
          ])
        ).values()
      );
      saveCachedRecords(deduped);
      return deduped;
    });
    setToastMessage(`"${updatedRecord.name}" successfully updated.`);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Are you sure you want to delete "${item.name}"?`)) return;

    setRecords((prev) => {
      const next = prev.filter((r) => r.id !== item.id);
      saveCachedRecords(next);
      return next;
    });
    setToastMessage(`"${item.name}" successfully removed.`);
    setTimeout(() => setToastMessage(null), 4000);

    try {
      await apiClient.delete(`/api/segregation/${item.id}`);
    } catch (err) {
      console.warn('API error deleting record:', err);
    }
  };

  const getRecordKey = (item) =>
    item.id || `${item.type || ''}-${item.name || ''}-${item.date || ''}-${item.amount || ''}-${item.time || ''}`;

  // Segregated categories
  const additionalIncome = useMemo(() => {
    const items = records.filter((r) => r.type === 'additional_income');
    return Array.from(new Map(items.map((item) => [getRecordKey(item), item])).values());
  }, [records]);

  const additionalExpense = useMemo(() => {
    const items = records.filter((r) => r.type === 'additional_expense');
    return Array.from(new Map(items.map((item) => [getRecordKey(item), item])).values());
  }, [records]);

  const fixedIncome = useMemo(() => {
    const items = records.filter((r) => r.type === 'fixed_income');
    return Array.from(new Map(items.map((item) => [getRecordKey(item), item])).values());
  }, [records]);

  const fixedExpense = useMemo(() => {
    const items = records.filter((r) => r.type === 'fixed_expense');
    return Array.from(new Map(items.map((item) => [getRecordKey(item), item])).values());
  }, [records]);

  const bills = useMemo(() => {
    const items = records.filter((r) => r.type === 'bill');
    return Array.from(new Map(items.map((item) => [getRecordKey(item), item])).values());
  }, [records]);

  // Financial aggregates unified across Ledger + Goal Target Savings
  const totals = useMemo(() => {
    const unified = computeUnifiedFinancialTotals({
      records: [
        ...additionalIncome,
        ...fixedIncome,
        ...additionalExpense,
        ...fixedExpense,
        ...bills,
      ],
      wallets: readCachedGoalWallets(),
    });
    return {
      totalIncome: unified.totalIncome,
      totalExpenses: unified.totalExpenses,
      monthlySavings: unified.monthlySavings,
      netWorth: unified.netWorth,
    };
  }, [additionalIncome, fixedIncome, additionalExpense, fixedExpense, bills, goalWalletsVersion]);

  // Active-month Monthly Savings (EX-06) scoped strictly to current YYYY-MM
  const activeMonthSummary = useMemo(() => {
    const currentYMD = toLocalYMD();
    const activeMonthKey = currentYMD.slice(0, 7);
    const [yr, mo] = activeMonthKey.split('-').map(Number);
    const monthLabel = new Date(yr, mo - 1, 1).toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
    });

    const monthlyIncome = [...fixedIncome, ...additionalIncome]
      .filter((r) => (r.date || '').startsWith(activeMonthKey))
      .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

    const monthlyExpenses = [...fixedExpense, ...additionalExpense, ...bills]
      .filter((r) => (r.date || '').startsWith(activeMonthKey))
      .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

    const monthlySavings = monthlyIncome - monthlyExpenses;
    const retentionPct =
      monthlyIncome > 0 ? ((monthlySavings / monthlyIncome) * 100).toFixed(1) : '0';

    return {
      activeMonthKey,
      monthLabel,
      monthlyIncome,
      monthlyExpenses,
      monthlySavings,
      retentionPct,
    };
  }, [fixedIncome, additionalIncome, fixedExpense, additionalExpense, bills]);

  // Overall Expense & Overall Income Table Data & Filters
  const overallAllExpenses = useMemo(() => {
    return [...fixedExpense, ...additionalExpense, ...bills].sort((a, b) =>
      (b.date || '').localeCompare(a.date || '')
    );
  }, [fixedExpense, additionalExpense, bills]);

  const overallAllIncomes = useMemo(() => {
    return [...fixedIncome, ...additionalIncome].sort((a, b) =>
      (b.date || '').localeCompare(a.date || '')
    );
  }, [fixedIncome, additionalIncome]);

  const availableOverallMonths = useMemo(() => {
    const monthSet = new Set();
    [...overallAllExpenses, ...overallAllIncomes].forEach((item) => {
      if (item?.date && /^\d{4}-\d{2}/.test(item.date)) {
        monthSet.add(item.date.slice(0, 7));
      }
    });
    return Array.from(monthSet).sort((a, b) => b.localeCompare(a));
  }, [overallAllExpenses, overallAllIncomes]);

  const effectiveOverallMonth = useMemo(() => {
    if (overallMonthFilter !== null) return overallMonthFilter;
    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    if (availableOverallMonths.includes(currentMonthKey)) return currentMonthKey;
    if (availableOverallMonths.length > 0) return availableOverallMonths[0];
    return 'all';
  }, [overallMonthFilter, availableOverallMonths]);

  const salaryCreditOptions = useMemo(() => {
    const isSalaryLike = (item) => {
      const text = `${item.category || ''} ${item.name || ''} ${item.description || ''}`.toLowerCase();
      return (
        item.type === 'fixed_income' ||
        /salary|payroll|stipend|wages/.test(text)
      );
    };
    return [...overallAllIncomes]
      .filter((item) => item?.date && /^\d{4}-\d{2}-\d{2}/.test(item.date))
      .sort((a, b) => {
        const aScore = isSalaryLike(a) ? 1 : 0;
        const bScore = isSalaryLike(b) ? 1 : 0;
        if (aScore !== bScore) return bScore - aScore;
        return (b.date || '').localeCompare(a.date || '');
      });
  }, [overallAllIncomes]);

  const effectiveSelectedSalary = useMemo(() => {
    if (salaryCreditOptions.length === 0) return null;
    if (selectedSalaryId) {
      const found = salaryCreditOptions.find(
        (item) => String(item.id || `${item.name}-${item.date}-${item.amount}`) === selectedSalaryId
      );
      if (found) return found;
    }
    return salaryCreditOptions[0];
  }, [salaryCreditOptions, selectedSalaryId]);

  const salaryCycleRange = useMemo(() => {
    if (!salaryCycleEnabled || !effectiveSelectedSalary?.date) return null;
    const parts = effectiveSelectedSalary.date.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
    const [year, month, day] = parts;
    const targetMonthIndex = month; // 0-based index for next month (month is 1-based)
    const targetYear = year + Math.floor(targetMonthIndex / 12);
    const normalizedTargetMonth = targetMonthIndex % 12;
    const daysInTargetMonth = new Date(targetYear, normalizedTargetMonth + 1, 0).getDate();
    const clampedDay = Math.min(day, daysInTargetMonth);
    const endDateObj = new Date(targetYear, normalizedTargetMonth, clampedDay - 1);
    const endStr = `${endDateObj.getFullYear()}-${String(endDateObj.getMonth() + 1).padStart(2, '0')}-${String(endDateObj.getDate()).padStart(2, '0')}`;
    return {
      start: effectiveSelectedSalary.date,
      end: endStr,
    };
  }, [salaryCycleEnabled, effectiveSelectedSalary]);

  const filteredOverallExpenses = useMemo(() => {
    if (salaryCycleEnabled && salaryCycleRange) {
      return overallAllExpenses.filter(
        (item) => item.date && item.date >= salaryCycleRange.start && item.date <= salaryCycleRange.end
      );
    }
    if (effectiveOverallMonth !== 'all') {
      return overallAllExpenses.filter(
        (item) => item.date && item.date.startsWith(effectiveOverallMonth)
      );
    }
    return overallAllExpenses;
  }, [overallAllExpenses, salaryCycleEnabled, salaryCycleRange, effectiveOverallMonth]);

  const filteredOverallIncomes = useMemo(() => {
    if (salaryCycleEnabled && salaryCycleRange) {
      return overallAllIncomes.filter(
        (item) => item.date && item.date >= salaryCycleRange.start && item.date <= salaryCycleRange.end
      );
    }
    if (effectiveOverallMonth !== 'all') {
      return overallAllIncomes.filter(
        (item) => item.date && item.date.startsWith(effectiveOverallMonth)
      );
    }
    return overallAllIncomes;
  }, [overallAllIncomes, salaryCycleEnabled, salaryCycleRange, effectiveOverallMonth]);

  const overallComparisonTotals = useMemo(() => {
    const totalExpense = filteredOverallExpenses.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    const totalIncome = filteredOverallIncomes.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    return {
      totalExpense,
      totalIncome,
      balance: totalIncome - totalExpense,
    };
  }, [filteredOverallExpenses, filteredOverallIncomes]);

  // Monthly Spend Patterns & Calendar Heatmap data
  const calendarSpendData = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const todayDay = now.getDate();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const firstDayOfWeek = new Date(currentYear, currentMonth, 1).getDay();

    const dailyMap = {};
    for (let d = 1; d <= daysInMonth; d++) {
      dailyMap[d] = {
        day: d,
        totalSpend: 0,
        items: [],
      };
    }

    const allExpenses = [...fixedExpense, ...additionalExpense];
    allExpenses.forEach((item) => {
      if (!item.date) return;
      const parts = item.date.split('-');
      if (parts.length === 3) {
        const y = Number(parts[0]);
        const m = Number(parts[1]);
        const d = Number(parts[2]);
        if (y === currentYear && m === currentMonth + 1 && d >= 1 && d <= daysInMonth) {
          const amt = Number(item.amount) || 0;
          dailyMap[d].totalSpend += amt;
          dailyMap[d].items.push(item);
        }
      }
    });

    // Zero-Spend Streak: consecutive ₹0 days up to today
    let zeroSpendStreak = 0;
    for (let d = todayDay; d >= 1; d--) {
      if (dailyMap[d].totalSpend === 0) {
        zeroSpendStreak++;
      } else {
        break;
      }
    }

    const elapsedDaysList = Object.values(dailyMap).filter((d) => d.day >= 1 && d.day <= todayDay);

    // Low-Spend Days (<₹500): elapsed days up to today where totalSpend > 0 and < 500
    const lowSpendDays = elapsedDaysList.filter((d) => d.totalSpend > 0 && d.totalSpend < 500).length;

    // Peak Spend Days (₹2,000+): elapsed days up to today where totalSpend >= 2000
    const peakSpendDays = elapsedDaysList.filter((d) => d.totalSpend >= 2000).length;

    return {
      currentYear,
      currentMonth,
      monthLabel: now.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      todayDay,
      elapsedDays: todayDay,
      daysInMonth,
      firstDayOfWeek,
      dailyMap,
      zeroSpendStreak,
      lowSpendDays,
      peakSpendDays,
    };
  }, [fixedExpense, additionalExpense]);

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-xl bg-[#1f1f1f]/95 border border-[#FDE047]/40 text-white text-xs shadow-2xl flex items-center space-x-3 backdrop-blur-md animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-[#FEF08A] flex-shrink-0" />
          <span className="font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          {onBackToDashboard && (
            <button
              type="button"
              onClick={onBackToDashboard}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[#242424] hover:bg-white/10 text-white text-xs font-semibold border border-white/10 transition active:scale-95 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Dashboard</span>
            </button>
          )}
          <h2 className="text-2xl font-black tracking-tight text-white">
            {t('expenses', 'Expenses')}
          </h2>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => fetchRecords(true)}
            disabled={refreshing}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[#242424] hover:bg-white/10 text-white text-xs font-medium border border-white/10 transition active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#FEF08A]' : ''}`} />
            <span>{t('sync_ledger', 'Sync Ledger')}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 dark:bg-red-950/60 dark:border-red-500/40 dark:text-red-200 text-xs flex items-center justify-between font-medium">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
            <span>{error}</span>
          </div>
          <button
            onClick={() => fetchRecords()}
            className="px-2.5 py-1 bg-red-600 rounded text-[11px] font-semibold text-white hover:bg-red-700 transition cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* EXTRACTED BANK STATEMENT LEDGER & SYNC SECTION                            */}
      {/* ========================================================================= */}
      {activeStatement && (
        <section className="bg-[#1f1f1f] rounded-2xl border border-white/10 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-3 border-b border-white/10">
            <div className="flex items-start space-x-3">
              <div className="p-2.5 rounded-xl bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30 flex-shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base sm:text-lg font-bold text-white">
                    Extracted Statement Ledger
                  </h3>
                  <span className="text-[11px] font-mono text-[#FEF08A] bg-[#FEF08A]/15 border border-[#FDE047]/30 px-2 py-0.5 rounded-full">
                    {activeStatement.originalFilename}
                  </span>
                  {activeStatement.reconciliationStatus === 'verified' && (
                    <span className="inline-flex items-center space-x-1 text-[11px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Verified</span>
                    </span>
                  )}
                  {activeStatement.reconciliationStatus === 'chain_verified' && (
                    <span className="inline-flex items-center space-x-1 text-[11px] font-semibold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-full">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Chain Verified (tail not independently verified)</span>
                    </span>
                  )}
                  {['mismatch', 'not_verifiable'].includes(activeStatement.reconciliationStatus) && (
                    <span className="inline-flex items-center space-x-1 text-[11px] font-semibold text-rose-300 bg-rose-500/15 border border-rose-500/30 px-2 py-0.5 rounded-full">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>{activeStatement.reconciliationStatus}</span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#A3A3A3] mt-0.5">
                  {activeStatement.status === 'uploaded'
                    ? 'Statement is uploaded and awaiting extraction.'
                    : `${extractedRows.length} extracted transaction(s)${
                        activeStatement.periodStart && activeStatement.periodEnd
                          ? ` • ${formatDate(activeStatement.periodStart)} – ${formatDate(activeStatement.periodEnd)}`
                          : ''
                      }${activeStatement.status === 'confirmed' ? ' • Posted to ledger' : ' • Ready for review & ledger sync'}`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeStatement.status === 'uploaded' && (
                <button
                  type="button"
                  onClick={handleExtractPendingStatement}
                  disabled={statementActionBusy}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-[#1E293B] bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] transition cursor-pointer disabled:opacity-50"
                >
                  {statementActionBusy ? 'Parsing...' : 'Parse now'}
                </button>
              )}

              {extractedRows.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowExtractedRows((v) => !v)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#242424] hover:bg-white/10 border border-white/10 transition cursor-pointer"
                >
                  {showExtractedRows ? 'Hide Rows' : `Show Rows (${extractedRows.length})`}
                </button>
              )}

              {['ready_for_review', 'partially_confirmed'].includes(activeStatement.status) && !isStatementPosted && (
                <button
                  type="button"
                  onClick={handlePostStatementToLedger}
                  disabled={
                    statementActionBusy ||
                    (!postPreview?.canPost &&
                      !(
                        activeStatement.reconciliationStatus === 'mismatch' &&
                        postPreview?.canPostWithMismatchOverride
                      )) ||
                    (postPreview?.requiresChainAcknowledgement && !acknowledgeChainVerified)
                  }
                  className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#1E293B] bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {statementActionBusy
                      ? 'Syncing...'
                      : `Sync to Ledger (${postPreview?.rowsToPostCount ?? extractedRows.length})`}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Reconciliation Balances Strip */}
          {(activeStatement.openingBalance !== null && activeStatement.openingBalance !== undefined) ||
          (activeStatement.closingBalance !== null && activeStatement.closingBalance !== undefined) ||
          (activeStatement.computedClosing !== null && activeStatement.computedClosing !== undefined) ||
          activeStatement.reconciliationDetails?.summary ? (
            <div
              className={`p-3 rounded-xl border text-xs space-y-1 ${
                activeStatement.reconciliationStatus === 'mismatch'
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                  : activeStatement.reconciliationStatus === 'chain_verified'
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                  : 'bg-[#242424] border-white/10 text-[#E5E5E5]'
              }`}
            >
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                <span>
                  Opening Balance:{' '}
                  <strong className="font-mono text-white">
                    {formatINR(activeStatement.openingBalance)}
                  </strong>
                </span>
                <span>
                  Calculated Closing:{' '}
                  <strong className="font-mono text-white">
                    {formatINR(activeStatement.computedClosing)}
                  </strong>
                </span>
                <span>
                  Statement Closing:{' '}
                  <strong className="font-mono text-white">
                    {formatINR(activeStatement.closingBalance)}
                  </strong>
                </span>
                {activeStatement.difference !== null &&
                  activeStatement.difference !== undefined &&
                  Number(activeStatement.difference) !== 0 && (
                    <span className="text-rose-300 font-bold">
                      Difference:{' '}
                      <span className="font-mono">{formatINR(activeStatement.difference)}</span>
                    </span>
                  )}
              </div>
              {activeStatement.reconciliationDetails?.summary && (
                <p className="text-[11px] text-[#A3A3A3]">
                  {activeStatement.reconciliationDetails.summary}
                </p>
              )}
            </div>
          ) : null}

          {statementError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 dark:bg-red-950/60 dark:border-red-500/40 dark:text-red-200 text-xs flex items-center space-x-2 font-medium">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600 dark:text-red-400" />
              <span>{statementError}</span>
            </div>
          )}

          {postPreview?.requiresChainAcknowledgement && (
            <label className="flex items-center space-x-2 text-xs text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={acknowledgeChainVerified}
                onChange={(e) => setAcknowledgeChainVerified(e.target.checked)}
                className="rounded border-amber-400"
              />
              <span>
                {postPreview.chainAcknowledgementLabel || 'I checked the last transaction'} (running balance chain is continuous; tail not independently verified)
              </span>
            </label>
          )}

          {Array.isArray(postPreview?.blockingReasons) && postPreview.blockingReasons.length > 0 && (
            <div className="p-3 rounded-xl text-amber-800 bg-amber-50 border border-amber-200 dark:bg-amber-500/10 dark:border-amber-500/30 dark:text-amber-200 text-xs space-y-1 font-medium">
              {postPreview.blockingReasons.map((reason, idx) => (
                <div key={idx}>• {reason}</div>
              ))}
            </div>
          )}

          {statementLoading && extractedRows.length === 0 && (
            <div className="py-4 text-xs text-[#A3A3A3]">Loading extracted transactions...</div>
          )}

          {showExtractedRows && extractedRows.length > 0 && (
            <div className="space-y-3">
              {/* Compact Action & Filter Toolbar */}
              {(() => {
                const unpostedFilteredIds = filteredExtractedRows
                  .filter((r) => !r.postedSegregationId)
                  .map((r) => r.id);
                const hasActiveFilter =
                  statementSearch.trim() !== '' ||
                  statementStatusFilter !== 'all' ||
                  statementFlowFilter !== 'all';
                return (
                  <div className="p-3 rounded-xl bg-[#FDF9EC] dark:bg-[#242424] border border-[#F3E8C8] dark:border-white/10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
                      <div className="relative flex-1 min-w-[180px] max-w-xs">
                        <Search className="w-3.5 h-3.5 text-slate-400 dark:text-[#A3A3A3] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={statementSearch}
                          onChange={(e) => setStatementSearch(e.target.value)}
                          placeholder="Search payee or description..."
                          className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-white dark:bg-[#171717] border border-[#EAD18A] dark:border-white/15 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-[#737373] focus:outline-none focus:ring-1 focus:ring-[#D4AF37] dark:focus:ring-[#a66bff]"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        {[
                          { id: 'all', label: `All (${statementRowCounts.all})` },
                          { id: 'needs_review', label: `Needs Review (${statementRowCounts.needs_review})` },
                          { id: 'uncategorised', label: `Uncategorised (${statementRowCounts.uncategorised})` },
                          { id: 'flagged', label: `Flagged (${statementRowCounts.flagged})` },
                          { id: 'duplicates', label: `Duplicates (${statementRowCounts.duplicates})` },
                          { id: 'skipped', label: `Skipped (${statementRowCounts.skipped})` },
                        ].map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setStatementStatusFilter(tab.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                              statementStatusFilter === tab.id
                                ? 'bg-[#F5E1A4] text-[#1E293B] border border-[#E2C675] dark:bg-[#FEF08A] dark:text-[#1E293B] dark:border-[#FDE047]'
                                : 'bg-white dark:bg-[#171717] text-slate-600 dark:text-[#A3A3A3] border border-[#F3E8C8] dark:border-white/10 hover:border-[#E2C675]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <div className="inline-flex items-center space-x-1.5">
                        <Filter className="w-3.5 h-3.5 text-slate-500 dark:text-[#A3A3A3]" />
                        <select
                          value={statementFlowFilter}
                          onChange={(e) => setStatementFlowFilter(e.target.value)}
                          aria-label="Filter by flow"
                          className="bg-white dark:bg-[#171717] border border-[#EAD18A] dark:border-white/15 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-800 dark:text-white cursor-pointer focus:outline-none"
                        >
                          <option value="all">All Flows</option>
                          <option value="expense">Expense</option>
                          <option value="income">Income</option>
                          <option value="refund">Refund</option>
                        </select>
                      </div>
                    </div>

                    {['ready_for_review', 'partially_confirmed'].includes(activeStatement.status) && !isStatementPosted && (
                      <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                        <button
                          type="button"
                          disabled={statementActionBusy || unpostedFilteredIds.length === 0 || isStatementPosted}
                          onClick={() =>
                            handleBulkStatementRowsAction(
                              'confirm',
                              hasActiveFilter ? unpostedFilteredIds : null
                            )
                          }
                          className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 dark:text-emerald-300 dark:border-emerald-500/30 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>
                            All Confirm
                            {hasActiveFilter && unpostedFilteredIds.length > 0
                              ? ` (${unpostedFilteredIds.length})`
                              : ''}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={statementActionBusy || unpostedFilteredIds.length === 0 || isStatementPosted}
                          onClick={() =>
                            handleBulkStatementRowsAction(
                              'skip',
                              hasActiveFilter ? unpostedFilteredIds : null
                            )
                          }
                          className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white hover:bg-amber-50 text-slate-700 border border-[#EAD18A] dark:bg-[#171717] dark:hover:bg-white/10 dark:text-[#A3A3A3] dark:border-white/15 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <SkipForward className="w-3.5 h-3.5" />
                          <span>
                            All Skip
                            {hasActiveFilter && unpostedFilteredIds.length > 0
                              ? ` (${unpostedFilteredIds.length})`
                              : ''}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="overflow-x-auto overflow-y-auto max-h-[680px] rounded-xl border border-white/10">
                <table className="w-full text-left text-xs min-w-[740px]">
                  <thead className="sticky top-0 z-10 bg-[#FDFBF7] dark:bg-[#242424] text-[11px] uppercase tracking-wider text-[#A3A3A3] border-b border-white/10">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Date</th>
                      <th className="py-2.5 px-3 font-semibold">Payee / Counterparty</th>
                      <th className="py-2.5 px-3 font-semibold">Flow</th>
                      <th className="py-2.5 px-3 font-semibold">Category</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Amount</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Status &amp; Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 font-medium">
                    {filteredExtractedRows.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-6 px-3 text-center text-xs text-[#A3A3A3]">
                          No extracted transactions match the current search or filter.
                        </td>
                      </tr>
                    ) : (
                      filteredExtractedRows.map((row) => {
                        const flagReasonText = getFlaggedReasonText(row);
                        const userEdited = Boolean(row.isUserEdited || row.editedByUser);
                        const isDup =
                          row.duplicateStatus &&
                          !['unique', 'none', ''].includes(String(row.duplicateStatus).toLowerCase());
                        const flowLabel =
                          FLOW_TYPE_OPTIONS.find((opt) => opt.value === row.suggestedType)?.label ||
                          row.suggestedType ||
                          '—';

                        return (
                          <tr key={row.id} className="hover:bg-[#242424]/70 transition">
                            <td className="py-2.5 px-3 text-[#A3A3A3] whitespace-nowrap">
                              {formatDate(row.txnDate)}
                            </td>
                            <td className="py-2.5 px-3 text-white min-w-[180px] max-w-[260px] whitespace-normal break-words">
                              <div className="font-semibold break-words" title={row.rawDescription}>
                                {row.counterpartyDisplay || row.cleanMerchant || 'Transaction'}
                              </div>
                              {(row.vpaHandle || row.detectedChannel || row.rawDescription) && (
                                <div className="text-[10px] text-[#A3A3A3] break-all mt-0.5">
                                  {row.detectedChannel ? `${row.detectedChannel} • ` : ''}
                                  {row.vpaHandle || row.rawDescription}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              {row.postedSegregationId || row.isSkipped || isStatementPosted ? (
                                <div className="flex flex-wrap items-center gap-1">
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/10 text-[#A3A3A3]">
                                    {flowLabel}
                                  </span>
                                  {userEdited && (
                                    <span className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-emerald-500/15 text-emerald-300">
                                      Edited by user
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <div className="flex flex-col gap-1 items-start">
                                  <select
                                    value={row.suggestedType || (row.direction === 'credit' ? 'additional_income' : 'additional_expense')}
                                    onChange={(e) =>
                                      handleUpdateExtractedRow(row, {
                                        suggestedType: e.target.value,
                                        suggestedCategory: row.suggestedCategory || 'General',
                                      })
                                    }
                                    disabled={statementActionBusy || isStatementPosted}
                                    className="bg-[#171717] border border-white/15 rounded-lg px-2 py-1 text-[11px] text-white cursor-pointer disabled:opacity-50"
                                  >
                                    {FLOW_TYPE_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                  {userEdited && (
                                    <span className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-emerald-500/15 text-emerald-300">
                                      Edited by user
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-[#A3A3A3] whitespace-nowrap">
                              {row.suggestedCategory || 'Uncategorised'}
                            </td>
                            <td
                              className={`py-2.5 px-3 text-right font-mono font-bold whitespace-nowrap ${
                                row.direction === 'credit' ? 'text-[#FEF08A]' : 'text-rose-400'
                              }`}
                            >
                              {row.direction === 'credit' ? '+' : '-'}
                              {formatINR(row.amount)}
                            </td>
                            <td className="py-2.5 px-3 text-right min-w-[160px] max-w-[240px] whitespace-normal break-words">
                              <div className="flex flex-col items-end gap-1">
                                {row.postedSegregationId ? (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                    Synced
                                  </span>
                                ) : isStatementPosted ? (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/10 text-[#A3A3A3]">
                                    Locked (Posted)
                                  </span>
                                ) : row.isSkipped ? (
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateExtractedRow(row, { isSkipped: false })}
                                    disabled={statementActionBusy || isStatementPosted}
                                    className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/10 text-[#A3A3A3] hover:text-white cursor-pointer disabled:opacity-50"
                                  >
                                    Skipped (Undo)
                                  </button>
                                ) : row.needsReview ? (
                                  <div className="inline-flex items-center space-x-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleUpdateExtractedRow(row, {
                                          confirmRow: true,
                                          suggestedType: row.suggestedType,
                                          suggestedCategory: row.suggestedCategory,
                                        })
                                      }
                                      disabled={statementActionBusy || isStatementPosted}
                                      className="px-2 py-0.5 rounded bg-emerald-600/80 hover:bg-emerald-500 text-white text-[10px] font-semibold cursor-pointer disabled:opacity-50"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateExtractedRow(row, { isSkipped: true })}
                                      disabled={statementActionBusy || isStatementPosted}
                                      className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[#A3A3A3] text-[10px] font-semibold cursor-pointer disabled:opacity-50"
                                    >
                                      Skip
                                    </button>
                                  </div>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30">
                                    {isDup ? row.duplicateStatus.replace(/_/g, ' ') : 'Ready'}
                                  </span>
                                )}
                                {flagReasonText && (
                                  <span className="text-[10px] text-rose-300 text-right leading-snug">
                                    {flagReasonText}
                                  </span>
                                )}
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
          )}
        </section>
      )}

      {/* ========================================================================= */}
      {/* SMART SMS & CLIPBOARD PARSER SECTION                                      */}
      {/* ========================================================================= */}
      <section className="bg-[#1f1f1f] rounded-2xl border border-white/10 p-5 sm:p-6 shadow-sm mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-white">
              Smart SMS & Clipboard Parser
            </h3>
            <p className="text-xs text-[#A3A3A3] mt-0.5">
              Paste raw SMS or UPI transaction alert text for instant automated regex parsing
            </p>
          </div>
          <span className="text-xs text-[#a66bff] bg-[#a66bff]/15 border border-[#a66bff]/30 px-2.5 py-0.5 rounded-full font-medium inline-block self-start sm:self-auto">
            Smart SMS &amp; UPI Text Auto-Parsing
          </span>
        </div>

        {/* Input Textarea */}
        <div className="mt-3">
          <textarea
            value={smsRawText}
            onChange={handleSmsTextChange}
            placeholder="Paste Bank/UPI SMS or Transaction Details Here (e.g. Debited INR 1,500.00 from HDFC Bank A/c XX1234 to UPI merchant Zomato on 21-Nov-2026)"
            className="w-full border border-white/10 rounded-xl p-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#a66bff] bg-[#242424] text-white placeholder-[#737373] min-h-[90px] mb-4 transition"
          />
        </div>

        {/* Real-time Parsed Preview Textboxes / Inputs - Row 1 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-3.5">
          {/* Amount */}
          <div className="bg-[#242424] border border-white/10 rounded-xl p-3">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1">
              Amount (₹)
            </label>
            <input
              type="number"
              step="0.01"
              value={parsedAmount}
              onChange={(e) => setParsedAmount(e.target.value)}
              placeholder="0.00"
              className="w-full bg-[#171717] border border-white/10 rounded-lg px-2.5 py-1.5 text-sm font-mono font-bold text-white text-right focus:outline-none focus:ring-1 focus:ring-[#a66bff]"
            />
          </div>

          {/* Merchant */}
          <div className="bg-[#242424] border border-white/10 rounded-xl p-3">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1">
              Merchant / Payee
            </label>
            <input
              type="text"
              value={parsedMerchant}
              onChange={(e) => setParsedMerchant(e.target.value)}
              placeholder="Merchant Name"
              className="w-full bg-[#171717] border border-white/10 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-white text-right focus:outline-none focus:ring-1 focus:ring-[#a66bff]"
            />
          </div>

          {/* Date */}
          <div className="bg-[#242424] border border-white/10 rounded-xl p-3">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3]">
                Date
              </label>
              <span className="text-[10px] font-mono font-semibold text-[#FEF08A]">
                {formatDate(parsedDate)}
              </span>
            </div>
            <input
              type="date"
              value={parsedDate}
              onChange={(e) => setParsedDate(e.target.value)}
              className="w-full bg-[#171717] border border-white/10 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-white text-right focus:outline-none focus:ring-1 focus:ring-[#a66bff]"
            />
          </div>

          {/* Category Dropdown */}
          <div className="bg-[#242424] border border-white/10 rounded-xl p-3">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1">
              Category
            </label>
            <select
              value={parsedCategory}
              onChange={(e) => setParsedCategory(e.target.value)}
              className="w-full bg-[#171717] border border-white/10 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-white text-right focus:outline-none focus:ring-1 focus:ring-[#a66bff] cursor-pointer"
            >
              <option value="🍔 Food & Dining">🍔 Food & Dining</option>
              <option value="🚗 Travel">🚗 Travel</option>
              <option value="🛍️ Shopping">🛍️ Shopping</option>
              <option value="Miscellaneous">Miscellaneous</option>
            </select>
          </div>
        </div>

        {/* Real-time Parsed Preview Textboxes / Inputs - Row 2 (Ledger Columns Mapping) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 mb-4">
          {/* Source Group */}
          <div className="lg:col-span-2 bg-[#242424] border border-white/10 rounded-xl p-3">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1">
              Source Group
            </label>
            <select
              value={sourceType}
              onChange={(e) => {
                const val = e.target.value;
                setSourceType(val);
                if (val === 'Fixed Source' && (parsedSchedule === 'One-Time' || !parsedSchedule)) {
                  setParsedSchedule('Monthly');
                } else if (val === 'Additional Source' && parsedSchedule === 'Monthly') {
                  setParsedSchedule('One-Time');
                }
              }}
              className="w-full bg-[#171717] border border-white/10 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-white focus:outline-none focus:ring-1 focus:ring-[#a66bff] cursor-pointer"
            >
              <option value="Additional Source">Additional Source</option>
              <option value="Fixed Source">Fixed Source</option>
            </select>
          </div>

          {/* Entry Type */}
          <div className="lg:col-span-2 bg-[#242424] border border-white/10 rounded-xl p-3">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1">
              Entry Type
            </label>
            <select
              value={entryType}
              onChange={(e) => setEntryType(e.target.value)}
              className="w-full bg-[#171717] border border-white/10 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-white focus:outline-none focus:ring-1 focus:ring-[#a66bff] cursor-pointer"
            >
              <option value="Expense">Expense</option>
              <option value="Income">Income</option>
            </select>
          </div>

          {/* Description */}
          <div className="sm:col-span-2 lg:col-span-4 bg-[#242424] border border-white/10 rounded-xl p-3">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1">
              Description
            </label>
            <input
              type="text"
              value={parsedDescription}
              onChange={(e) => setParsedDescription(e.target.value)}
              placeholder="e.g. Travel • UPI Ref 49201847"
              className="w-full bg-[#171717] border border-white/10 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-white focus:outline-none focus:ring-1 focus:ring-[#a66bff]"
            />
          </div>

          {/* Time */}
          <div className="lg:col-span-2 bg-[#242424] border border-white/10 rounded-xl p-3">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1">
              Time
            </label>
            <input
              type="text"
              value={parsedTime}
              onChange={(e) => setParsedTime(e.target.value)}
              placeholder="12:05 PM"
              className="w-full bg-[#171717] border border-white/10 rounded-lg px-2.5 py-1.5 text-sm font-semibold font-mono text-white focus:outline-none focus:ring-1 focus:ring-[#a66bff]"
            />
          </div>

          {/* Schedule */}
          <div className="lg:col-span-2 bg-[#242424] border border-white/10 rounded-xl p-3">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1">
              Schedule
            </label>
            <select
              value={parsedSchedule}
              onChange={(e) => setParsedSchedule(e.target.value)}
              className="w-full bg-[#171717] border border-white/10 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-white focus:outline-none focus:ring-1 focus:ring-[#a66bff] cursor-pointer"
            >
              <option value="One-Time">One-Time</option>
              <option value="Monthly">Monthly</option>
              <option value="Weekly">Weekly</option>
              <option value="Yearly">Yearly</option>
            </select>
          </div>
        </div>

        {/* Action Buttons Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
          <div className="text-xs text-[#A3A3A3] flex items-center space-x-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#a66bff]" />
            <span>
              {parserFeedback?.message || 'Regex-powered real-time client-side extraction'}
            </span>
          </div>

          <div className="flex items-center space-x-2.5">
            <button
              type="button"
              onClick={() => {
                const targetType = sourceType === 'Fixed Source'
                  ? (entryType === 'Income' ? 'fixed_income' : 'fixed_expense')
                  : (entryType === 'Income' ? 'additional_income' : 'additional_expense');
                openAddModal(targetType);
                handleResetParser();
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[#242424] hover:bg-white/10 border border-white/10 transition cursor-pointer flex items-center space-x-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Quick Add manual</span>
            </button>

            <button
              type="button"
              onClick={handleLogSmsExpense}
              disabled={isSubmittingSms || !parsedAmount}
              className="px-4 py-2 rounded-xl text-xs font-bold text-[#1E293B] bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-md shadow-[#FEF08A]/15 cursor-pointer flex items-center space-x-1.5"
            >
              {isSubmittingSms ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Logging...</span>
                </>
              ) : (
                <>
                  <span>📥 Log to Expenses</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 1. TOP OVERVIEW CARDS                                                     */}
      {/* ========================================================================= */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Income */}
        <div className="p-5 rounded-2xl bg-[#1f1f1f] border border-white/10 shadow-sm relative overflow-hidden group hover:border-[#a66bff]/50 hover:shadow-md transition">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider uppercase text-[#A3A3A3]">{t('total_income', 'Total Income')}</p>
              <h3 className="text-2xl font-black text-white mt-1 tracking-tight">
                {formatINR(totals.totalIncome)}
              </h3>
            </div>
            <div className="p-2.5 rounded-xl bg-[#FEF08A]/15 text-[#FEF08A] border border-[#FDE047]/30">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-[11px] text-[#FEF08A]">
            <ArrowUpRight className="w-3.5 h-3.5 mr-1" />
            <span>Fixed + Additional inflows combined</span>
          </div>
        </div>

        {/* Total Expenses */}
        <div className="p-5 rounded-2xl bg-[#1f1f1f] border border-white/10 shadow-sm relative overflow-hidden group hover:border-rose-500/40 hover:shadow-md transition">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider uppercase text-[#A3A3A3]">{t('total_expenses', 'Total Expenses')}</p>
              <h3 className="text-2xl font-black text-white mt-1 tracking-tight">
                {formatINR(totals.totalExpenses)}
              </h3>
            </div>
            <div className="p-2.5 rounded-xl bg-rose-500/15 text-rose-400 border border-rose-500/30">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-[11px] text-rose-400">
            <ArrowDownRight className="w-3.5 h-3.5 mr-1" />
            <span>Total operating & capital outflow</span>
          </div>
        </div>

        {/* Monthly Savings (scoped to active calendar month) */}
        <div className="p-5 rounded-2xl bg-[#1f1f1f] border border-white/10 shadow-sm relative overflow-hidden group hover:border-[#a66bff]/50 hover:shadow-md transition">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider uppercase text-[#A3A3A3]">
                {t('monthly_savings', 'Monthly Savings')} ({activeMonthSummary.monthLabel})
              </p>
              <h3
                className={`text-2xl font-black mt-1 tracking-tight ${
                  activeMonthSummary.monthlySavings >= 0 ? 'text-[#FEF08A]' : 'text-rose-400'
                }`}
              >
                {formatINR(activeMonthSummary.monthlySavings)}
              </h3>
            </div>
            <div className="p-2.5 rounded-xl bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30">
              <PiggyBank className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-[11px] text-[#A3A3A3]">
            <span className="text-[#FEF08A] font-semibold mr-1">
              {activeMonthSummary.retentionPct}%
            </span>
            <span>net retention rate ({activeMonthSummary.monthLabel})</span>
          </div>
        </div>

        {/* Net Worth */}
        <div className="p-5 rounded-2xl bg-[#1f1f1f] border border-white/10 shadow-sm relative overflow-hidden group hover:border-[#a66bff]/50 hover:shadow-md transition">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider uppercase text-[#A3A3A3]">{t('net_worth', 'Net Worth')}</p>
              <h3 className="text-2xl font-black text-[#FEF08A] mt-1 tracking-tight">
                {formatINR(totals.netWorth)}
              </h3>
            </div>
            <div className="p-2.5 rounded-xl bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30">
              <Briefcase className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-[11px] text-[#A3A3A3]">
            <span className="text-[#a66bff] font-semibold mr-1">Verified</span>
            <span>personal wealth standing</span>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. FIXED SOURCE SECTION (Side-by-side tables)                             */}
      {/* ========================================================================= */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white">
              {t('fixed_source', 'Fixed Source')}
            </h3>
            <p className="text-xs text-[#A3A3A3]">Scheduled income, home rent, utilities, and recurring expenses</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Table: Fixed Income */}
          <div className="rounded-2xl bg-[#1f1f1f] border border-white/10 p-5 shadow-sm flex flex-col">
            <div className="flex items-center justify-between pb-3.5 border-b border-white/10 mb-3">
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FEF08A]" />
                <h4 className="text-sm font-bold text-white uppercase tracking-wide">
                  {t('fixed_income', 'Fixed Income')}
                </h4>
                <span className="text-[11px] font-mono text-[#FEF08A] bg-[#FEF08A]/15 px-2 py-0.5 rounded border border-[#FDE047]/30 font-semibold">
                  {fixedIncome.length} entries
                </span>
              </div>
              <button
                onClick={() => openAddModal('fixed_income')}
                className="flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] font-bold text-xs transition shadow-sm active:scale-95 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>{t('add', 'Add')}</span>
              </button>
            </div>

            <div className="overflow-x-auto overflow-y-auto max-h-[520px] w-full flex-1">
              <table className="w-full text-left text-xs min-w-[520px]">
                <thead className="sticky top-0 z-10 bg-white dark:bg-[#1f1f1f]">
                  <tr className="text-[11px] uppercase tracking-wider text-[#A3A3A3] border-b border-white/10">
                    <th className="py-2.5 px-2 font-semibold">{t('name', 'Name')}</th>
                    <th className="py-2.5 px-2 font-semibold">{t('description', 'Description')}</th>
                    <th className="py-2.5 px-2 font-semibold">{t('date', 'Date')}</th>
                    <th className="py-2.5 px-2 font-semibold">{t('time', 'Time')}</th>
                    <th className="py-2.5 px-2 font-semibold">{t('schedule', 'Schedule')}</th>
                    <th className="py-2.5 px-2 font-semibold text-right">{t('actions', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 font-medium">
                  {fixedIncome.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 px-4">
                        <div className="flex flex-col items-center justify-center text-center space-y-2.5">
                          <div className="w-11 h-11 rounded-2xl bg-[#FEF08A]/10 border border-[#FDE047]/30 flex items-center justify-center text-[#FEF08A]">
                            <TrendingUp className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-white">No fixed income entries yet</p>
                            <p className="text-[11px] text-[#A3A3A3] mt-0.5">
                              Add your monthly salary, stipend, or recurring rental inflow.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => openAddModal('fixed_income')}
                            className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] font-bold text-xs transition cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[3]" />
                            <span>Add Fixed Income</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    fixedIncome.map((item) => (
                      <tr key={getRecordKey(item)} className="hover:bg-[#242424] transition">
                        <td className="py-3 px-2 font-semibold text-white max-w-[170px]">
                          <div className="truncate" title={item.name}>
                            {item.name}
                          </div>
                          <span className="text-[10px] text-[#FEF08A] font-mono font-bold">{formatINR(item.amount)}</span>
                        </td>
                        <td className="py-3 px-2 text-[#A3A3A3] max-w-[150px] truncate" title={item.description}>
                          {item.description || '—'}
                        </td>
                        <td className="py-3 px-2 text-[#A3A3A3] whitespace-nowrap">{formatDate(item.date)}</td>
                        <td className="py-3 px-2 text-[#A3A3A3] font-mono whitespace-nowrap">{item.time || '—'}</td>
                        <td className="py-3 px-2 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FEF08A]/15 text-[#FEF08A] border border-[#FDE047]/30">
                            {item.schedule || 'Monthly'}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end space-x-1">
                            <button
                              onClick={() => openEditModal(item)}
                              className="p-1.5 rounded-lg text-[#A3A3A3] hover:text-[#a66bff] hover:bg-[#a66bff]/15 transition cursor-pointer"
                              title={t('edit', 'Edit')}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(item)}
                              className="p-1.5 rounded-lg text-[#A3A3A3] hover:text-rose-400 hover:bg-rose-500/15 transition cursor-pointer"
                              title={t('delete', 'Delete')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Table: Fixed Expense */}
          <div className="rounded-2xl bg-[#1f1f1f] border border-white/10 p-5 shadow-sm flex flex-col">
            <div className="flex items-center justify-between pb-3.5 border-b border-white/10 mb-3">
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                <h4 className="text-sm font-bold text-white uppercase tracking-wide">
                  {t('fixed_expense', 'Fixed Expense')}
                </h4>
                <span className="text-[11px] font-mono text-rose-300 bg-rose-500/15 px-2 py-0.5 rounded border border-rose-500/30 font-semibold">
                  {fixedExpense.length} entries
                </span>
              </div>
              <button
                onClick={() => openAddModal('fixed_expense')}
                className="flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition shadow-sm active:scale-95 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>{t('add', 'Add')}</span>
              </button>
            </div>

            <div className="overflow-x-auto overflow-y-auto max-h-[520px] w-full flex-1">
              <table className="w-full text-left text-xs min-w-[520px]">
                <thead className="sticky top-0 z-10 bg-white dark:bg-[#1f1f1f]">
                  <tr className="text-[11px] uppercase tracking-wider text-[#A3A3A3] border-b border-white/10">
                    <th className="py-2.5 px-2 font-semibold">{t('name', 'Name')}</th>
                    <th className="py-2.5 px-2 font-semibold">{t('description', 'Description')}</th>
                    <th className="py-2.5 px-2 font-semibold">{t('date', 'Date')}</th>
                    <th className="py-2.5 px-2 font-semibold">{t('time', 'Time')}</th>
                    <th className="py-2.5 px-2 font-semibold">{t('schedule', 'Schedule')}</th>
                    <th className="py-2.5 px-2 font-semibold text-right">{t('actions', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 font-medium">
                  {fixedExpense.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 px-4">
                        <div className="flex flex-col items-center justify-center text-center space-y-2.5">
                          <div className="w-11 h-11 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
                            <Receipt className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-white">No fixed expenses yet</p>
                            <p className="text-[11px] text-[#A3A3A3] mt-0.5">
                              Track recurring rent, EMIs, subscriptions, and insurance commitments.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => openAddModal('fixed_expense')}
                            className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[3]" />
                            <span>Add Fixed Expense</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    fixedExpense.map((item) => (
                      <tr key={getRecordKey(item)} className="hover:bg-[#242424] transition">
                        <td className="py-3 px-2 font-semibold text-white max-w-[170px]">
                          <div className="truncate" title={item.name}>
                            {item.name}
                          </div>
                          <span className="text-[10px] text-rose-400 font-mono font-bold">{formatINR(item.amount)}</span>
                        </td>
                        <td className="py-3 px-2 text-[#A3A3A3] max-w-[150px] truncate" title={item.description}>
                          {item.description || '—'}
                        </td>
                        <td className="py-3 px-2 text-[#A3A3A3] whitespace-nowrap">{formatDate(item.date)}</td>
                        <td className="py-3 px-2 text-[#A3A3A3] font-mono whitespace-nowrap">{item.time || '—'}</td>
                        <td className="py-3 px-2 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                            {item.schedule || 'Monthly'}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end space-x-1">
                            <button
                              onClick={() => openEditModal(item)}
                              className="p-1.5 rounded-lg text-[#A3A3A3] hover:text-[#a66bff] hover:bg-[#a66bff]/15 transition cursor-pointer"
                              title={t('edit', 'Edit')}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(item)}
                              className="p-1.5 rounded-lg text-[#A3A3A3] hover:text-rose-400 hover:bg-rose-500/15 transition cursor-pointer"
                              title={t('delete', 'Delete')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. ADDITIONAL SOURCE SECTION (Side-by-side tables)                         */}
      {/* ========================================================================= */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white">
              {t('additional_source', 'Additional Source')}
            </h3>
            <p className="text-xs text-[#A3A3A3]">Unscheduled or variable income bonuses and project expenses</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Table: Additional Income */}
          <div className="rounded-2xl bg-[#1f1f1f] border border-white/10 p-5 shadow-sm flex flex-col">
            <div className="flex items-center justify-between pb-3.5 border-b border-white/10 mb-3">
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FEF08A]" />
                <h4 className="text-sm font-bold text-white uppercase tracking-wide">
                  {t('additional_income', 'Additional Income')}
                </h4>
                <span className="text-[11px] font-mono text-[#FEF08A] bg-[#FEF08A]/15 px-2 py-0.5 rounded border border-[#FDE047]/30 font-semibold">
                  {additionalIncome.length} entries
                </span>
              </div>
              <button
                onClick={() => openAddModal('additional_income')}
                className="flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] font-bold text-xs transition shadow-sm active:scale-95 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>{t('add', 'Add')}</span>
              </button>
            </div>

            <div className="overflow-x-auto overflow-y-auto max-h-[520px] w-full flex-1">
              <table className="w-full text-left text-xs min-w-[520px]">
                <thead className="sticky top-0 z-10 bg-white dark:bg-[#1f1f1f]">
                  <tr className="text-[11px] uppercase tracking-wider text-[#A3A3A3] border-b border-white/10">
                    <th className="py-2.5 px-2 font-semibold">{t('name', 'Name')}</th>
                    <th className="py-2.5 px-2 font-semibold">{t('description', 'Description')}</th>
                    <th className="py-2.5 px-2 font-semibold">{t('date', 'Date')}</th>
                    <th className="py-2.5 px-2 font-semibold">{t('time', 'Time')}</th>
                    <th className="py-2.5 px-2 font-semibold text-right">{t('amount', 'Amount')}</th>
                    <th className="py-2.5 px-2 font-semibold text-right">{t('actions', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 font-medium">
                  {additionalIncome.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 px-4">
                        <div className="flex flex-col items-center justify-center text-center space-y-2.5">
                          <div className="w-11 h-11 rounded-2xl bg-[#FEF08A]/10 border border-[#FDE047]/30 flex items-center justify-center text-[#FEF08A]">
                            <IndianRupee className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-white">No additional income entries yet</p>
                            <p className="text-[11px] text-[#A3A3A3] mt-0.5">
                              Record bonuses, freelance payouts, dividends, or refunds.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => openAddModal('additional_income')}
                            className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] font-bold text-xs transition cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[3]" />
                            <span>Add Additional Income</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    additionalIncome.map((item) => (
                      <tr key={getRecordKey(item)} className="hover:bg-[#242424] transition">
                        <td className="py-3 px-2 font-semibold text-white max-w-[170px] truncate" title={item.name}>
                          {item.name}
                        </td>
                        <td className="py-3 px-2 text-[#A3A3A3] max-w-[160px] truncate" title={item.description}>
                          {item.description || '—'}
                        </td>
                        <td className="py-3 px-2 text-[#A3A3A3] whitespace-nowrap">{formatDate(item.date)}</td>
                        <td className="py-3 px-2 text-[#A3A3A3] font-mono whitespace-nowrap">{item.time || '—'}</td>
                        <td className="py-3 px-2 text-right font-mono font-bold text-[#FEF08A] whitespace-nowrap">
                          {formatINR(item.amount)}
                        </td>
                        <td className="py-3 px-2 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end space-x-1">
                            <button
                              onClick={() => openEditModal(item)}
                              className="p-1.5 rounded-lg text-[#A3A3A3] hover:text-[#a66bff] hover:bg-[#a66bff]/15 transition cursor-pointer"
                              title={t('edit', 'Edit')}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(item)}
                              className="p-1.5 rounded-lg text-[#A3A3A3] hover:text-rose-400 hover:bg-rose-500/15 transition cursor-pointer"
                              title={t('delete', 'Delete')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Table: Additional Expense */}
          <div className="rounded-2xl bg-[#1f1f1f] border border-white/10 p-5 shadow-sm flex flex-col">
            <div className="flex items-center justify-between pb-3.5 border-b border-white/10 mb-3">
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                <h4 className="text-sm font-bold text-white uppercase tracking-wide">
                  {t('additional_expense', 'Additional Expense')}
                </h4>
                <span className="text-[11px] font-mono text-rose-300 bg-rose-500/15 px-2 py-0.5 rounded border border-rose-500/30 font-semibold">
                  {additionalExpense.length} entries
                </span>
              </div>
              <button
                onClick={() => openAddModal('additional_expense')}
                className="flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition shadow-sm active:scale-95 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>{t('add', 'Add')}</span>
              </button>
            </div>

            <div className="overflow-x-auto overflow-y-auto max-h-[520px] w-full flex-1">
              <table className="w-full text-left text-xs min-w-[520px]">
                <thead className="sticky top-0 z-10 bg-white dark:bg-[#1f1f1f]">
                  <tr className="text-[11px] uppercase tracking-wider text-[#A3A3A3] border-b border-white/10">
                    <th className="py-2.5 px-2 font-semibold">{t('name', 'Name')}</th>
                    <th className="py-2.5 px-2 font-semibold">{t('description', 'Description')}</th>
                    <th className="py-2.5 px-2 font-semibold">{t('date', 'Date')}</th>
                    <th className="py-2.5 px-2 font-semibold">{t('time', 'Time')}</th>
                    <th className="py-2.5 px-2 font-semibold text-right">{t('amount', 'Amount')}</th>
                    <th className="py-2.5 px-2 font-semibold text-right">{t('actions', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 font-medium">
                  {additionalExpense.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 px-4">
                        <div className="flex flex-col items-center justify-center text-center space-y-2.5">
                          <div className="w-11 h-11 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
                            <TrendingDown className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-white">No additional expenses yet</p>
                            <p className="text-[11px] text-[#A3A3A3] mt-0.5">
                              Log day-to-day spends via Smart SMS Parser or click + Add.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => openAddModal('additional_expense')}
                            className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[3]" />
                            <span>Add Additional Expense</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    additionalExpense.map((item) => (
                      <tr key={getRecordKey(item)} className="hover:bg-[#242424] transition">
                        <td className="py-3 px-2 font-semibold text-white max-w-[170px] truncate" title={item.name}>
                          {item.name}
                        </td>
                        <td className="py-3 px-2 text-[#A3A3A3] max-w-[160px] truncate" title={item.description}>
                          {item.description || '—'}
                        </td>
                        <td className="py-3 px-2 text-[#A3A3A3] whitespace-nowrap">{formatDate(item.date)}</td>
                        <td className="py-3 px-2 text-[#A3A3A3] font-mono whitespace-nowrap">{item.time || '—'}</td>
                        <td className="py-3 px-2 text-right font-mono font-bold text-rose-400 whitespace-nowrap">
                          {formatINR(item.amount)}
                        </td>
                        <td className="py-3 px-2 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end space-x-1">
                            <button
                              onClick={() => openEditModal(item)}
                              className="p-1.5 rounded-lg text-[#A3A3A3] hover:text-[#a66bff] hover:bg-[#a66bff]/15 transition cursor-pointer"
                              title={t('edit', 'Edit')}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(item)}
                              className="p-1.5 rounded-lg text-[#A3A3A3] hover:text-rose-400 hover:bg-rose-500/15 transition cursor-pointer"
                              title={t('delete', 'Delete')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. LEDGER ANALYTICS OVERVIEW SECTION                                      */}
      {/* ========================================================================= */}
      <section className="mt-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center space-x-2">
              <PieChart className="w-5 h-5 text-[#FEF08A]" />
              <span>{t('ledger_analytics_overview', 'Ledger Analytics Overview')}</span>
            </h3>
            <p className="text-xs text-[#A3A3A3]">
              Interactive visual breakdown of income streams, operational expenditures, and overall financial proportions
            </p>
          </div>
        </div>

        {/* 4-Card Responsive Analytics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* --------------------------------------------------------------------- */}
          {/* Card 1: Fixed Source (Pie Chart)                                      */}
          {/* --------------------------------------------------------------------- */}
          {(() => {
            const rawIncome = fixedIncome.reduce((s, r) => s + (Number(r.amount) || 0), 0);
            const rawExpense = fixedExpense.reduce((s, r) => s + (Number(r.amount) || 0), 0);
            const inc = fixedAnalyticsFilter === 'expense' ? 0 : rawIncome;
            const exp = fixedAnalyticsFilter === 'income' ? 0 : rawExpense;
            const sum = inc + exp;
            const incPct = sum > 0 ? (inc / sum) * 100 : 0;
            const expPct = sum > 0 ? (exp / sum) * 100 : 0;
            const radius = 38;
            const circumference = 2 * Math.PI * radius; // ~238.76
            const incDash = (incPct / 100) * circumference;
            const expDash = (expPct / 100) * circumference;

            const centerLabel =
              fixedAnalyticsFilter === 'all'
                ? 'Net'
                : fixedAnalyticsFilter === 'income'
                ? 'Income'
                : 'Expense';
            const netVal = inc - exp;
            const centerAmount =
              fixedAnalyticsFilter === 'all'
                ? `${netVal >= 0 ? '+' : '-'}${formatINR(Math.abs(netVal))}`
                : formatINR(sum);
            const centerCls =
              fixedAnalyticsFilter === 'all'
                ? netVal >= 0
                  ? 'text-[#FEF08A]'
                  : 'text-rose-400'
                : 'text-white';

            return (
              <div className="rounded-2xl bg-[#1f1f1f] border border-white/10 p-4 shadow-sm flex flex-col justify-between">
                <div>
                  {/* Card Header & Filter */}
                  <div className="flex flex-wrap items-center justify-between pb-2.5 border-b border-white/10 mb-3 gap-2">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wide whitespace-nowrap">
                      Fixed Source
                    </h4>
                    <div className="inline-flex rounded-lg bg-[#242424] p-0.5 text-[10px] font-semibold">
                      {['all', 'income', 'expense'].map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setFixedAnalyticsFilter(f)}
                          className={`px-2 py-0.5 rounded-md capitalize transition-all cursor-pointer ${
                            fixedAnalyticsFilter === f
                              ? 'bg-[#FEF08A] text-[#1E293B] shadow-xs font-bold'
                              : 'text-[#A3A3A3] hover:text-white'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* SVG Pie / Donut Chart */}
                  <div className="relative flex items-center justify-center my-3">
                    <svg className="w-32 h-32 -rotate-90 transform" viewBox="0 0 100 100">
                      {sum === 0 ? (
                        <circle
                          cx="50"
                          cy="50"
                          r={radius}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="11"
                          className="text-white/10"
                        />
                      ) : (
                        <>
                          <circle
                            cx="50"
                            cy="50"
                            r={radius}
                            fill="none"
                            stroke="#2a2a2a"
                            strokeWidth="11"
                          />
                          {incDash > 0 && (
                            <circle
                              cx="50"
                              cy="50"
                              r={radius}
                              fill="none"
                              stroke="#FEF08A"
                              strokeWidth="11"
                              strokeDasharray={`${incDash} ${circumference}`}
                              strokeDashoffset="0"
                              strokeLinecap="round"
                            />
                          )}
                          {expDash > 0 && (
                            <circle
                              cx="50"
                              cy="50"
                              r={radius}
                              fill="none"
                              stroke="#a66bff"
                              strokeWidth="11"
                              strokeDasharray={`${expDash} ${circumference}`}
                              strokeDashoffset={-incDash}
                              strokeLinecap="round"
                            />
                          )}
                        </>
                      )}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                      <span className="text-[10px] uppercase font-bold text-[#A3A3A3]">{centerLabel}</span>
                      <span className={`text-[11px] font-mono font-bold px-1 truncate max-w-[92px] ${centerCls}`}>
                        {centerAmount}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Legend & Breakdown */}
                <div className="pt-2 border-t border-white/10 space-y-1.5 text-xs font-medium">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center space-x-1.5 text-[#A3A3A3]">
                      <span className="w-2 h-2 rounded-full bg-[#FEF08A]" />
                      <span>Income</span>
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#FEF08A]">
                      {formatINR(inc)} ({incPct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center space-x-1.5 text-[#A3A3A3]">
                      <span className="w-2 h-2 rounded-full bg-[#a66bff]" />
                      <span>Expense</span>
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#a66bff]">
                      {formatINR(exp)} ({expPct.toFixed(1)}%)
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* --------------------------------------------------------------------- */}
          {/* Card 2: Additional Source (Pie Chart)                                 */}
          {/* --------------------------------------------------------------------- */}
          {(() => {
            const rawIncome = additionalIncome.reduce((s, r) => s + (Number(r.amount) || 0), 0);
            const rawExpense = additionalExpense.reduce((s, r) => s + (Number(r.amount) || 0), 0);
            const inc = additionalAnalyticsFilter === 'expense' ? 0 : rawIncome;
            const exp = additionalAnalyticsFilter === 'income' ? 0 : rawExpense;
            const sum = inc + exp;
            const incPct = sum > 0 ? (inc / sum) * 100 : 0;
            const expPct = sum > 0 ? (exp / sum) * 100 : 0;
            const radius = 38;
            const circumference = 2 * Math.PI * radius;
            const incDash = (incPct / 100) * circumference;
            const expDash = (expPct / 100) * circumference;
            const centerLabel =
              additionalAnalyticsFilter === 'all'
                ? 'Net'
                : additionalAnalyticsFilter === 'income'
                ? 'Income'
                : 'Expense';
            const netVal = inc - exp;
            const centerAmount =
              additionalAnalyticsFilter === 'all'
                ? `${netVal >= 0 ? '+' : '-'}${formatINR(Math.abs(netVal))}`
                : formatINR(sum);
            const centerCls =
              additionalAnalyticsFilter === 'all'
                ? netVal >= 0
                  ? 'text-[#FEF08A]'
                  : 'text-rose-400'
                : 'text-white';

            return (
              <div className="rounded-2xl bg-[#1f1f1f] border border-white/10 p-4 shadow-sm flex flex-col justify-between">
                <div>
                  {/* Card Header & Filter */}
                  <div className="flex flex-wrap items-center justify-between pb-2.5 border-b border-white/10 mb-3 gap-2">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wide whitespace-nowrap">
                      Additional Source
                    </h4>
                    <div className="inline-flex rounded-lg bg-[#242424] p-0.5 text-[10px] font-semibold">
                      {['all', 'income', 'expense'].map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setAdditionalAnalyticsFilter(f)}
                          className={`px-2 py-0.5 rounded-md capitalize transition-all cursor-pointer ${
                            additionalAnalyticsFilter === f
                              ? 'bg-[#FEF08A] text-[#1E293B] shadow-xs font-bold'
                              : 'text-[#A3A3A3] hover:text-white'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* SVG Pie / Donut Chart */}
                  <div className="relative flex items-center justify-center my-3">
                    <svg className="w-32 h-32 -rotate-90 transform" viewBox="0 0 100 100">
                      {sum === 0 ? (
                        <circle
                          cx="50"
                          cy="50"
                          r={radius}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="11"
                          className="text-white/10"
                        />
                      ) : (
                        <>
                          <circle
                            cx="50"
                            cy="50"
                            r={radius}
                            fill="none"
                            stroke="#2a2a2a"
                            strokeWidth="11"
                          />
                          {incDash > 0 && (
                            <circle
                              cx="50"
                              cy="50"
                              r={radius}
                              fill="none"
                              stroke="#FEF08A"
                              strokeWidth="11"
                              strokeDasharray={`${incDash} ${circumference}`}
                              strokeDashoffset="0"
                              strokeLinecap="round"
                            />
                          )}
                          {expDash > 0 && (
                            <circle
                              cx="50"
                              cy="50"
                              r={radius}
                              fill="none"
                              stroke="#a66bff"
                              strokeWidth="11"
                              strokeDasharray={`${expDash} ${circumference}`}
                              strokeDashoffset={-incDash}
                              strokeLinecap="round"
                            />
                          )}
                        </>
                      )}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                      <span className="text-[10px] uppercase font-bold text-[#A3A3A3]">{centerLabel}</span>
                      <span className={`text-[11px] font-mono font-bold px-1 truncate max-w-[92px] ${centerCls}`}>
                        {centerAmount}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Legend & Breakdown */}
                <div className="pt-2 border-t border-white/10 space-y-1.5 text-xs font-medium">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center space-x-1.5 text-[#A3A3A3]">
                      <span className="w-2 h-2 rounded-full bg-[#FEF08A]" />
                      <span>Income</span>
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#FEF08A]">
                      {formatINR(inc)} ({incPct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center space-x-1.5 text-[#A3A3A3]">
                      <span className="w-2 h-2 rounded-full bg-[#a66bff]" />
                      <span>Expense</span>
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#a66bff]">
                      {formatINR(exp)} ({expPct.toFixed(1)}%)
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* --------------------------------------------------------------------- */}
          {/* Card 3: Overall Proportion (Pie Chart)                                */}
          {/* --------------------------------------------------------------------- */}
          {(() => {
            const rawIncome =
              fixedIncome.reduce((s, r) => s + (Number(r.amount) || 0), 0) +
              additionalIncome.reduce((s, r) => s + (Number(r.amount) || 0), 0);
            const rawExpense =
              fixedExpense.reduce((s, r) => s + (Number(r.amount) || 0), 0) +
              additionalExpense.reduce((s, r) => s + (Number(r.amount) || 0), 0) +
              bills.reduce((s, r) => s + (Number(r.amount) || 0), 0);
            const inc = overallAnalyticsFilter === 'expense' ? 0 : rawIncome;
            const exp = overallAnalyticsFilter === 'income' ? 0 : rawExpense;
            const sum = inc + exp;
            const incPct = sum > 0 ? (inc / sum) * 100 : 0;
            const expPct = sum > 0 ? (exp / sum) * 100 : 0;
            const radius = 38;
            const circumference = 2 * Math.PI * radius;
            const incDash = (incPct / 100) * circumference;
            const expDash = (expPct / 100) * circumference;
            const centerLabel =
              overallAnalyticsFilter === 'all'
                ? 'Net'
                : overallAnalyticsFilter === 'income'
                ? 'Income'
                : 'Expense';
            const netVal = inc - exp;
            const centerAmount =
              overallAnalyticsFilter === 'all'
                ? `${netVal >= 0 ? '+' : '-'}${formatINR(Math.abs(netVal))}`
                : formatINR(sum);
            const centerCls =
              overallAnalyticsFilter === 'all'
                ? netVal >= 0
                  ? 'text-[#FEF08A]'
                  : 'text-rose-400'
                : 'text-white';

            return (
              <div className="rounded-2xl bg-[#1f1f1f] border border-white/10 p-4 shadow-sm flex flex-col justify-between">
                <div>
                  {/* Card Header & Filter */}
                  <div className="flex flex-wrap items-center justify-between pb-2.5 border-b border-white/10 mb-3 gap-2">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wide whitespace-nowrap">
                      Overall Proportion
                    </h4>
                    <div className="inline-flex rounded-lg bg-[#242424] p-0.5 text-[10px] font-semibold">
                      {['all', 'income', 'expense'].map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setOverallAnalyticsFilter(f)}
                          className={`px-2 py-0.5 rounded-md capitalize transition-all cursor-pointer ${
                            overallAnalyticsFilter === f
                              ? 'bg-[#FEF08A] text-[#1E293B] shadow-xs font-bold'
                              : 'text-[#A3A3A3] hover:text-white'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* SVG Pie / Donut Chart */}
                  <div className="relative flex items-center justify-center my-3">
                    <svg className="w-32 h-32 -rotate-90 transform" viewBox="0 0 100 100">
                      {sum === 0 ? (
                        <circle
                          cx="50"
                          cy="50"
                          r={radius}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="11"
                          className="text-white/10"
                        />
                      ) : (
                        <>
                          <circle
                            cx="50"
                            cy="50"
                            r={radius}
                            fill="none"
                            stroke="#2a2a2a"
                            strokeWidth="11"
                          />
                          {incDash > 0 && (
                            <circle
                              cx="50"
                              cy="50"
                              r={radius}
                              fill="none"
                              stroke="#FEF08A"
                              strokeWidth="11"
                              strokeDasharray={`${incDash} ${circumference}`}
                              strokeDashoffset="0"
                              strokeLinecap="round"
                            />
                          )}
                          {expDash > 0 && (
                            <circle
                              cx="50"
                              cy="50"
                              r={radius}
                              fill="none"
                              stroke="#a66bff"
                              strokeWidth="11"
                              strokeDasharray={`${expDash} ${circumference}`}
                              strokeDashoffset={-incDash}
                              strokeLinecap="round"
                            />
                          )}
                        </>
                      )}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                      <span className="text-[10px] uppercase font-bold text-[#A3A3A3]">{centerLabel}</span>
                      <span className={`text-[11px] font-mono font-bold px-1 truncate max-w-[92px] ${centerCls}`}>
                        {centerAmount}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Legend & Breakdown */}
                <div className="pt-2 border-t border-white/10 space-y-1.5 text-xs font-medium">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center space-x-1.5 text-[#A3A3A3]">
                      <span className="w-2 h-2 rounded-full bg-[#FEF08A]" />
                      <span>Total Income</span>
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#FEF08A]">
                      {formatINR(inc)} ({incPct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center space-x-1.5 text-[#A3A3A3]">
                      <span className="w-2 h-2 rounded-full bg-[#a66bff]" />
                      <span>Total Expense</span>
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#a66bff]">
                      {formatINR(exp)} ({expPct.toFixed(1)}%)
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* --------------------------------------------------------------------- */}
          {/* Card 4: Income vs Expense Graph (Bar Chart with Y-Axis Scale)         */}
          {/* --------------------------------------------------------------------- */}
          {(() => {
            const fixedInc = fixedIncome.reduce((s, r) => s + (Number(r.amount) || 0), 0);
            const fixedExp = fixedExpense.reduce((s, r) => s + (Number(r.amount) || 0), 0);
            const addInc = additionalIncome.reduce((s, r) => s + (Number(r.amount) || 0), 0);
            const addExp = additionalExpense.reduce((s, r) => s + (Number(r.amount) || 0), 0);

            const showInc = graphAnalyticsFilter !== 'expense';
            const showExp = graphAnalyticsFilter !== 'income';

            const valuesToCompare = [];
            if (showInc) valuesToCompare.push(fixedInc, addInc);
            if (showExp) valuesToCompare.push(fixedExp, addExp);
            const maxVal = Math.max(...valuesToCompare, 1);

            const fixedIncHeight = showInc ? Math.max(4, Math.round((fixedInc / maxVal) * 88)) : 0;
            const fixedExpHeight = showExp ? Math.max(4, Math.round((fixedExp / maxVal) * 88)) : 0;
            const addIncHeight = showInc ? Math.max(4, Math.round((addInc / maxVal) * 88)) : 0;
            const addExpHeight = showExp ? Math.max(4, Math.round((addExp / maxVal) * 88)) : 0;

            return (
              <div className="rounded-2xl bg-[#1f1f1f] border border-white/10 p-4 shadow-sm flex flex-col justify-between">
                <div>
                  {/* Card Header & Filter */}
                  <div className="flex flex-wrap items-center justify-between pb-2.5 border-b border-white/10 mb-3 gap-2">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wide whitespace-nowrap">
                      Income vs Expense
                    </h4>
                    <div className="inline-flex rounded-lg bg-[#242424] p-0.5 text-[10px] font-semibold">
                      {['all', 'income', 'expense'].map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setGraphAnalyticsFilter(f)}
                          className={`px-2 py-0.5 rounded-md capitalize transition-all cursor-pointer ${
                            graphAnalyticsFilter === f
                              ? 'bg-[#FEF08A] text-[#1E293B] shadow-xs font-bold'
                              : 'text-[#A3A3A3] hover:text-white'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Side-by-Side Bar Chart with Y-Axis Scale & Gridlines */}
                  <div className="h-36 flex items-stretch pt-3 pb-2 border-b border-white/10">
                    {/* Y-Axis Scale */}
                    <div className="flex flex-col justify-between pr-2 text-[9px] font-mono text-[#737373] h-24 self-start mt-1 select-none text-right min-w-[38px]">
                      <span>{maxVal > 1 ? formatCompactINR(maxVal) : '₹1k'}</span>
                      <span>{maxVal > 1 ? formatCompactINR(maxVal / 2) : '₹500'}</span>
                      <span>₹0</span>
                    </div>

                    {/* Bars + Dashed Gridlines */}
                    <div className="relative flex-1 flex items-end justify-around px-1">
                      <div className="pointer-events-none absolute inset-x-0 top-1 h-24 flex flex-col justify-between">
                        <div className="border-t border-dashed border-white/10 w-full" />
                        <div className="border-t border-dashed border-white/10 w-full" />
                        <div className="border-t border-white/15 w-full" />
                      </div>

                      {/* Fixed Source Group */}
                      <div className="relative z-10 flex flex-col items-center w-1/2">
                        <div className="flex items-end space-x-1.5 h-24">
                          {showInc && (
                            <div
                              className="w-5 bg-[#FEF08A] rounded-t-md transition-all duration-500 relative group"
                              style={{ height: `${fixedInc > 0 ? fixedIncHeight : 2}px` }}
                              title={`Fixed Income: ${formatINR(fixedInc)}`}
                            >
                              <span className="opacity-0 group-hover:opacity-100 absolute -top-6 left-1/2 -translate-x-1/2 text-[9px] font-mono font-bold bg-[#171717] text-white border border-white/10 px-1 py-0.5 rounded pointer-events-none transition-opacity whitespace-nowrap z-10">
                                {formatINR(fixedInc)}
                              </span>
                            </div>
                          )}
                          {showExp && (
                            <div
                              className="w-5 bg-[#a66bff] rounded-t-md transition-all duration-500 relative group"
                              style={{ height: `${fixedExp > 0 ? fixedExpHeight : 2}px` }}
                              title={`Fixed Expense: ${formatINR(fixedExp)}`}
                            >
                              <span className="opacity-0 group-hover:opacity-100 absolute -top-6 left-1/2 -translate-x-1/2 text-[9px] font-mono font-bold bg-[#171717] text-white border border-white/10 px-1 py-0.5 rounded pointer-events-none transition-opacity whitespace-nowrap z-10">
                                {formatINR(fixedExp)}
                              </span>
                            </div>
                          )}
                        </div>
                        <span className="text-[10px] font-bold text-[#A3A3A3] mt-2 truncate max-w-full">
                          Fixed
                        </span>
                      </div>

                      {/* Additional Source Group */}
                      <div className="relative z-10 flex flex-col items-center w-1/2">
                        <div className="flex items-end space-x-1.5 h-24">
                          {showInc && (
                            <div
                              className="w-5 bg-[#FEF08A] rounded-t-md transition-all duration-500 relative group"
                              style={{ height: `${addInc > 0 ? addIncHeight : 2}px` }}
                              title={`Addl Income: ${formatINR(addInc)}`}
                            >
                              <span className="opacity-0 group-hover:opacity-100 absolute -top-6 left-1/2 -translate-x-1/2 text-[9px] font-mono font-bold bg-[#171717] text-white border border-white/10 px-1 py-0.5 rounded pointer-events-none transition-opacity whitespace-nowrap z-10">
                                {formatINR(addInc)}
                              </span>
                            </div>
                          )}
                          {showExp && (
                            <div
                              className="w-5 bg-[#a66bff] rounded-t-md transition-all duration-500 relative group"
                              style={{ height: `${addExp > 0 ? addExpHeight : 2}px` }}
                              title={`Addl Expense: ${formatINR(addExp)}`}
                            >
                              <span className="opacity-0 group-hover:opacity-100 absolute -top-6 left-1/2 -translate-x-1/2 text-[9px] font-mono font-bold bg-[#171717] text-white border border-white/10 px-1 py-0.5 rounded pointer-events-none transition-opacity whitespace-nowrap z-10">
                                {formatINR(addExp)}
                              </span>
                            </div>
                          )}
                        </div>
                        <span className="text-[10px] font-bold text-[#A3A3A3] mt-2 truncate max-w-full">
                          Additional
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Legend & Summary Values */}
                <div className="pt-2 space-y-1 text-[11px] font-medium">
                  {showInc && (
                    <div className="flex items-center justify-between">
                      <span className="flex items-center space-x-1.5 text-[#A3A3A3]">
                        <span className="w-2 h-2 rounded-full bg-[#FEF08A]" />
                        <span>Income</span>
                      </span>
                      <span className="font-mono font-bold text-[#FEF08A]">
                        {formatINR(fixedInc + addInc)}
                      </span>
                    </div>
                  )}
                  {showExp && (
                    <div className="flex items-center justify-between">
                      <span className="flex items-center space-x-1.5 text-[#A3A3A3]">
                        <span className="w-2 h-2 rounded-full bg-[#a66bff]" />
                        <span>Expense</span>
                      </span>
                      <span className="font-mono font-bold text-[#a66bff]">
                        {formatINR(fixedExp + addExp)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5. MONTHLY SPEND PATTERNS & DAY STREAKS HEATMAP CALENDAR                  */}
      {/* ========================================================================= */}
      <section className="bg-[#1f1f1f] rounded-2xl border border-white/10 p-5 sm:p-6 shadow-sm mb-6">
        {/* Header & Legend */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 pb-3 border-b border-white/10">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <span>Monthly Spend Patterns &amp; Day Streaks</span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#242424] text-[#A3A3A3] border border-white/10">
                  {calendarSpendData.monthLabel}
                </span>
              </h3>
              <p className="text-xs text-[#A3A3A3] mt-0.5">
                Client-side daily spending calendar, streak tracking, and day-by-day expense drilldown
              </p>
            </div>
          </div>

          {/* Compact 4-Dot Color Legend */}
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-[#A3A3A3] bg-[#242424] p-2 sm:px-3 sm:py-1.5 rounded-xl border border-white/10 self-start sm:self-auto">
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#3a3a3a] border border-white/20" />
              <span>₹0</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FEF08A] border border-[#FDE047]/40" />
              <span>&lt;₹500</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#a66bff] border border-[#a66bff]/40" />
              <span>₹500–₹2k</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400 border border-rose-500/40" />
              <span>&gt;₹2k</span>
            </div>
          </div>
        </div>

        {/* Streak Summary Pills */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#242424] text-[#A3A3A3] border border-white/10">
            <Flame className="w-3.5 h-3.5 text-[#FEF08A]" />
            <span>Zero-Spend Streak: <strong className="font-bold text-white">{calendarSpendData.zeroSpendStreak} Days</strong></span>
          </div>
          <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#FEF08A]/10 text-[#FEF08A] border border-[#FDE047]/30">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#FEF08A]" />
            <span>Low-Spend Days (&lt;₹500): <strong className="font-bold text-white">{calendarSpendData.lowSpendDays} / {calendarSpendData.elapsedDays}</strong></span>
          </div>
          <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-red-100 text-red-800 border border-red-200 dark:bg-red-950/60 dark:text-red-200 dark:border-red-500/40">
            <AlertCircle className="w-3.5 h-3.5 text-red-700 dark:text-red-300" />
            <span>
              Peak Spend Days (₹2,000+):{' '}
              <strong className="font-bold text-red-900 dark:text-white">
                {calendarSpendData.peakSpendDays} / {calendarSpendData.elapsedDays}
              </strong>
            </span>
          </div>
        </div>

        {/* Responsive 7-Column Calendar Grid */}
        <div className="w-full overflow-hidden">
          {/* Day Headers (Sun to Sat) */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center mb-1.5">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#737373] py-1">
                {d}
              </div>
            ))}
          </div>

          {/* Calendar Grid Tiles */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {/* Empty slots before first day of month */}
            {Array.from({ length: calendarSpendData.firstDayOfWeek }).map((_, idx) => (
              <div key={`empty-${idx}`} className="min-h-[50px] sm:min-h-[58px] opacity-0 pointer-events-none" />
            ))}

            {/* Days of Month */}
            {Array.from({ length: calendarSpendData.daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const dayData = calendarSpendData.dailyMap[dayNum] || { totalSpend: 0, items: [] };
              const isSelected = selectedCalendarDay === dayNum;
              const isToday = dayNum === calendarSpendData.todayDay;
              const isFutureDay = dayNum > calendarSpendData.todayDay;
              const tileClass = isFutureDay
                ? `bg-[#1a1a1a] text-[#666666] border-white/5 opacity-60 hover:opacity-80${
                    isSelected ? ' ring-2 ring-[#FDE047] shadow-md font-bold z-10' : ''
                  }`
                : getDayIntensityClass(dayData.totalSpend, isSelected);

              return (
                <button
                  key={dayNum}
                  type="button"
                  onClick={() => setSelectedCalendarDay(dayNum)}
                  className={`p-1.5 sm:p-2 rounded-xl border flex flex-col justify-between items-center transition cursor-pointer text-center min-h-[50px] sm:min-h-[58px] relative ${tileClass}`}
                  title={isFutureDay ? `Day ${dayNum}: Upcoming` : `Day ${dayNum}: ${formatINR(dayData.totalSpend)}`}
                >
                  <div className="flex items-center justify-between w-full px-0.5">
                    <span className="text-[11px] sm:text-xs font-bold leading-none">
                      {dayNum}
                    </span>
                    {isToday && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#FEF08A] animate-pulse" title="Today" />
                    )}
                  </div>
                  <span className="text-[9px] sm:text-[10px] font-mono font-bold leading-tight truncate w-full block">
                    {isFutureDay ? '—' : formatCompactINR(dayData.totalSpend)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Inline Breakdown */}
        {(() => {
          const selectedDayData = calendarSpendData.dailyMap[selectedCalendarDay] || { totalSpend: 0, items: [] };
          const selectedYMD = `${calendarSpendData.currentYear}-${String(calendarSpendData.currentMonth + 1).padStart(2, '0')}-${String(selectedCalendarDay).padStart(2, '0')}`;
          const selectedDateLabel = formatDate(selectedYMD);
          const isFutureSelected = selectedCalendarDay > calendarSpendData.todayDay;

          return (
            <div className="mt-4 pt-3.5 border-t border-white/10">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-2.5">
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4 text-[#FEF08A]" />
                  <h4 className="text-xs sm:text-sm font-bold text-white">
                    Breakdown for {selectedDateLabel}
                  </h4>
                  {selectedCalendarDay === calendarSpendData.todayDay && (
                    <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-[#FEF08A]/15 text-[#FEF08A] border border-[#FDE047]/30">
                      Today
                    </span>
                  )}
                </div>
                <span className="text-xs font-mono font-bold text-[#A3A3A3]">
                  Total Day Spend: <span className={selectedDayData.totalSpend > 0 ? 'text-rose-400' : 'text-[#737373]'}>{formatINR(selectedDayData.totalSpend)}</span>
                </span>
              </div>

              {selectedDayData.items.length === 0 ? (
                <div className="p-3.5 rounded-xl bg-[#242424] border border-white/10 text-center text-xs text-[#A3A3A3]">
                  {isFutureSelected
                    ? 'Upcoming day — no expenses recorded yet'
                    : 'No expenses logged on this day'}
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {selectedDayData.items.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-[#242424] border border-white/10 hover:border-[#a66bff]/40 transition text-xs"
                    >
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <span className="w-2 h-2 rounded-full bg-rose-400 flex-shrink-0" />
                        <div className="truncate">
                          <span className="font-semibold text-white truncate block">
                            {item.name || 'Expense'}
                          </span>
                          <span className="text-[11px] text-[#A3A3A3]">
                            {item.category || 'General'} {item.time ? `• ${item.time}` : ''} {item.schedule ? `(${item.schedule})` : ''}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono font-bold text-rose-400 whitespace-nowrap ml-2">
                        {formatINR(item.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}
      </section>

      {/* Overall Expense & Overall Income 4-Column Comparison Table */}
      <section className="bg-white dark:bg-[#1f1f1f] border border-neutral-300 dark:border-white/15 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Overall Expense &amp; Overall Income
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#A3A3A3] mt-0.5">
              Side-by-side ledger comparison filtered by calendar month or salary credit cycle
            </p>
          </div>

          {/* Filter Controls: Monthly Filter + Salary-Credit 1-Month Cycle */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center space-x-2">
              <label
                htmlFor="overall-month-filter"
                className="text-xs font-semibold text-slate-600 dark:text-[#A3A3A3] flex items-center space-x-1"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Month:</span>
              </label>
              <select
                id="overall-month-filter"
                value={effectiveOverallMonth}
                onChange={(e) => {
                  setOverallMonthFilter(e.target.value);
                  if (salaryCycleEnabled) setSalaryCycleEnabled(false);
                }}
                className={`text-xs font-medium rounded-lg border px-2.5 py-1.5 bg-white dark:bg-[#242424] text-slate-800 dark:text-white border-neutral-300 dark:border-white/15 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/40 ${
                  salaryCycleEnabled ? 'opacity-60' : ''
                }`}
              >
                <option value="all">All Months</option>
                {availableOverallMonths.map((ym) => {
                  const [y, m] = ym.split('-').map(Number);
                  const label = new Date(y, m - 1, 1).toLocaleDateString('en-IN', {
                    month: 'short',
                    year: 'numeric',
                  });
                  return (
                    <option key={ym} value={ym}>
                      {label}
                    </option>
                  );
                })}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setSalaryCycleEnabled((prev) => !prev)}
              disabled={salaryCreditOptions.length === 0}
              className={`inline-flex items-center space-x-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition ${
                salaryCycleEnabled
                  ? 'bg-[#FDF9EC] dark:bg-[#FEF08A]/15 text-amber-900 dark:text-[#FEF08A] border-amber-400 dark:border-[#FDE047]/40'
                  : 'bg-white dark:bg-[#242424] text-slate-700 dark:text-[#A3A3A3] border-neutral-300 dark:border-white/15 hover:bg-neutral-50 dark:hover:bg-white/10'
              } disabled:opacity-40 disabled:cursor-not-allowed`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Salary Cycle (1 Month)</span>
            </button>

            {salaryCycleEnabled && salaryCreditOptions.length > 0 && (
              <select
                aria-label="Select salary credit entry"
                value={
                  effectiveSelectedSalary
                    ? String(
                        effectiveSelectedSalary.id ||
                          `${effectiveSelectedSalary.name}-${effectiveSelectedSalary.date}-${effectiveSelectedSalary.amount}`
                      )
                    : ''
                }
                onChange={(e) => setSelectedSalaryId(e.target.value)}
                className="text-xs font-medium rounded-lg border px-2.5 py-1.5 bg-white dark:bg-[#242424] text-slate-800 dark:text-white border-neutral-300 dark:border-white/15 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/40 max-w-[260px]"
              >
                {salaryCreditOptions.map((item) => {
                  const optVal = String(item.id || `${item.name}-${item.date}-${item.amount}`);
                  return (
                    <option key={optVal} value={optVal}>
                      {item.name || 'Income'} • {formatDate(item.date)} (+{formatINR(item.amount)})
                    </option>
                  );
                })}
              </select>
            )}
          </div>
        </div>

        {salaryCycleEnabled && salaryCycleRange && (
          <div className="mb-3 text-xs font-medium text-amber-800 dark:text-[#FEF08A] bg-[#FDF9EC] dark:bg-[#FEF08A]/10 border border-amber-200 dark:border-[#FDE047]/25 rounded-lg px-3 py-1.5 inline-flex items-center space-x-2">
            <Clock className="w-3.5 h-3.5 flex-shrink-0" />
            <span>
              1-Month Salary Cycle Window: {formatDate(salaryCycleRange.start)} – {formatDate(salaryCycleRange.end)}
            </span>
          </div>
        )}

        {/* Exact 4-Column Bordered Table */}
        <div className="border border-neutral-300 dark:border-white/15 rounded-xl overflow-hidden bg-white dark:bg-[#1f1f1f]">
          <div className="max-h-[420px] overflow-y-auto overflow-x-auto">
            <table className="w-full min-w-[680px] table-fixed border-separate border-spacing-0 text-sm">
              <colgroup>
                <col className="w-[34%]" />
                <col className="w-[16%]" />
                <col className="w-[34%]" />
                <col className="w-[16%]" />
              </colgroup>

              <thead className="sticky top-0 z-10 bg-white dark:bg-[#1f1f1f]">
                <tr>
                  <th className="text-left font-bold text-slate-900 dark:text-white px-4 py-3 border-b border-r border-neutral-300 dark:border-white/15">
                    Overall Expense
                  </th>
                  <th className="text-right font-bold text-slate-900 dark:text-white px-4 py-3 border-b border-r-2 border-neutral-300 dark:border-white/20">
                    Amount
                  </th>
                  <th className="text-left font-bold text-slate-900 dark:text-white px-4 py-3 border-b border-r border-neutral-300 dark:border-white/15">
                    Overall Income
                  </th>
                  <th className="text-right font-bold text-slate-900 dark:text-white px-4 py-3 border-b border-neutral-300 dark:border-white/15">
                    Amount
                  </th>
                </tr>
              </thead>

              <tbody>
                {(() => {
                  const maxRows = Math.max(
                    filteredOverallExpenses.length,
                    filteredOverallIncomes.length
                  );
                  if (maxRows === 0) {
                    return (
                      <tr>
                        <td
                          colSpan={4}
                          className="text-center text-xs text-slate-500 dark:text-[#A3A3A3] py-10 px-4"
                        >
                          No expenses or income entries found for the selected filter.
                        </td>
                      </tr>
                    );
                  }

                  return Array.from({ length: maxRows }).map((_, idx) => {
                    const exp = filteredOverallExpenses[idx] || null;
                    const inc = filteredOverallIncomes[idx] || null;
                    const expMeta = exp
                      ? [exp.category, exp.description, formatDate(exp.date)]
                          .filter(Boolean)
                          .join(' • ')
                      : '';
                    const incMeta = inc
                      ? [inc.category, inc.description, formatDate(inc.date)]
                          .filter(Boolean)
                          .join(' • ')
                      : '';

                    return (
                      <tr
                        key={idx}
                        className="hover:bg-neutral-50/80 dark:hover:bg-white/[0.03] transition-colors"
                      >
                        <td className="align-top px-4 py-2.5 border-b border-r border-neutral-200 dark:border-white/10">
                          {exp ? (
                            <div className="min-w-0">
                              <div className="font-medium text-slate-900 dark:text-white truncate">
                                {exp.name || 'Expense'}
                              </div>
                              {expMeta && (
                                <div className="text-xs text-slate-500 dark:text-[#A3A3A3] truncate mt-0.5">
                                  {expMeta}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-transparent select-none">-</span>
                          )}
                        </td>

                        <td className="align-top text-right px-4 py-2.5 border-b border-r-2 border-neutral-200 border-r-neutral-300 dark:border-white/10 dark:border-r-white/20 whitespace-nowrap font-mono">
                          {exp ? (
                            <span className="text-red-600 dark:text-rose-400 font-semibold">
                              -{formatINR(Math.abs(Number(exp.amount) || 0))}
                            </span>
                          ) : (
                            <span className="text-transparent select-none">-</span>
                          )}
                        </td>

                        <td className="align-top px-4 py-2.5 border-b border-r border-neutral-200 dark:border-white/10">
                          {inc ? (
                            <div className="min-w-0">
                              <div className="font-medium text-slate-900 dark:text-white truncate">
                                {inc.name || 'Income'}
                              </div>
                              {incMeta && (
                                <div className="text-xs text-slate-500 dark:text-[#A3A3A3] truncate mt-0.5">
                                  {incMeta}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-transparent select-none">-</span>
                          )}
                        </td>

                        <td className="align-top text-right px-4 py-2.5 border-b border-neutral-200 dark:border-white/10 whitespace-nowrap font-mono">
                          {inc ? (
                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                              +{formatINR(Math.abs(Number(inc.amount) || 0))}
                            </span>
                          ) : (
                            <span className="text-transparent select-none">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  });
                })()}
              </tbody>

              <tfoot className="sticky bottom-0 z-10 bg-[#FDF9EC] dark:bg-[#242424] font-bold">
                <tr>
                  <td className="text-left text-slate-900 dark:text-white px-4 py-3 border-t-2 border-r border-neutral-300 dark:border-white/20 dark:border-r-white/15">
                    Total
                  </td>
                  <td className="text-right px-4 py-3 border-t-2 border-r-2 border-neutral-300 dark:border-white/20 whitespace-nowrap font-mono text-red-600 dark:text-rose-400">
                    -{formatINR(Math.abs(overallComparisonTotals.totalExpense))}
                  </td>
                  <td className="text-left text-slate-900 dark:text-white px-4 py-3 border-t-2 border-r border-neutral-300 dark:border-white/20 dark:border-r-white/15">
                    Total
                  </td>
                  <td className="text-right px-4 py-3 border-t-2 border-neutral-300 dark:border-white/20 whitespace-nowrap font-mono text-emerald-600 dark:text-emerald-400">
                    +{formatINR(Math.abs(overallComparisonTotals.totalIncome))}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Remaining Balance Display */}
        <div className="mt-3 flex items-center justify-end">
          <div className="inline-flex items-center space-x-3 px-4 py-2 rounded-xl border border-neutral-300 dark:border-white/15 bg-[#FDF9EC]/60 dark:bg-[#242424]">
            <span className="text-sm font-bold text-slate-800 dark:text-white">Balance:</span>
            <span
              className={`text-sm sm:text-base font-mono font-bold ${
                overallComparisonTotals.balance >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-red-600 dark:text-rose-400'
              }`}
            >
              {overallComparisonTotals.balance >= 0 ? '+' : '-'}
              {formatINR(Math.abs(overallComparisonTotals.balance))}
            </span>
          </div>
        </div>
      </section>

      {/* Add Entry Modal */}
      <AddIncomeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        defaultType={modalType}
        onSuccess={handleModalSuccess}
      />

      {/* Edit Entry Modal */}
      <EditIncomeModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingRecord(null);
        }}
        entry={editingRecord}
        onSuccess={handleEditSuccess}
      />
    </div>
  );
}
