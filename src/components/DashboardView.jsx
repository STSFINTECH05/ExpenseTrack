import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  UploadCloud,
  FileText,
  FileSpreadsheet,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Trash2,
  AlertCircle,
  Sparkles,
  Layers,
  PieChart,
  Target,
  Flag,
  Bell,
  Clock,
  Users,
  Split,
  Lock,
  Wallet,
  TrendingUp,
  ExternalLink,
  Trophy,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import apiClient, { API_BASE_URL } from '../apiClient';

const formatINR = (value) => {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(num);
};

export default function DashboardView({ setActiveTab, onNavigateToSegregation, onNavigate }) {
  let t = (key, fallback) => fallback || key;
  try {
    const lang = useLanguage();
    if (lang && typeof lang.t === 'function') {
      t = lang.t;
    }
  } catch (err) {
    console.warn('DashboardView LanguageContext fallback:', err);
  }

  // Unified navigation dispatcher supporting exact required signatures
  const handleNavigate = (tabId) => {
    if (typeof setActiveTab === 'function') {
      setActiveTab(tabId);
    } else if (typeof onNavigate === 'function') {
      onNavigate(tabId);
    } else if (tabId === 'segregation' && typeof onNavigateToSegregation === 'function') {
      onNavigateToSegregation();
    }
  };

  // =========================================================================
  // 1. File Upload & Backend Statement Rehydration State (Card 1)
  // =========================================================================
  const [dragActive, setDragActive] = useState(false);
  const [selectedStatement, setSelectedStatement] = useState(null);
  const [uploadStatus, setUploadStatus] = useState('idle'); // 'idle' | 'uploading' | 'uploaded' | 'needs_password' | 'success' | 'error'
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [pdfPassword, setPdfPassword] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [deletingStatement, setDeletingStatement] = useState(false);
  const fileInputRef = useRef(null);
  const isMutatingStatementRef = useRef(false);

  const toStatementCardModel = (stmt) => {
    if (!stmt) return null;
    return {
      id: stmt.id || null,
      name: stmt.originalFilename || stmt.name || 'Bank Statement',
      size: Number(stmt.fileSizeBytes ?? stmt.size ?? 0) || 0,
      status: stmt.status || null,
      reconciliationStatus: stmt.reconciliationStatus || null,
      rowCountExtracted: Number(stmt.rowCountExtracted || 0),
    };
  };

  const applyBackendStatement = (stmt) => {
    if (!stmt) {
      setSelectedStatement(null);
      setUploadStatus('idle');
      setUploadProgress(0);
      setErrorMessage('');
      setPdfPassword('');
      return;
    }

    setSelectedStatement(toStatementCardModel(stmt));
    if (['ready_for_review', 'partially_confirmed', 'confirmed'].includes(stmt.status)) {
      setUploadStatus('success');
      setUploadProgress(100);
      setErrorMessage('');
      setPdfPassword('');
    } else if (stmt.status === 'needs_password') {
      setUploadStatus('needs_password');
      setUploadProgress(100);
      setErrorMessage(stmt.errorMessage || '');
    } else if (stmt.status === 'uploaded') {
      setUploadStatus('uploaded');
      setUploadProgress(100);
      setErrorMessage('');
    } else {
      setUploadStatus('error');
      setUploadProgress(0);
      setErrorMessage(stmt.errorMessage || 'Statement extraction failed.');
    }
  };

  const refreshLatestStatement = async (preferredId = null) => {
    try {
      const res = await apiClient.get('/api/statements');
      if (!res.ok) return null;
      const json = await res.json();
      const list = Array.isArray(json.data) ? json.data : [];
      const preferred = preferredId ? list.find((s) => s.id === preferredId) : null;
      const latest =
        preferred ||
        list.find((s) =>
          ['ready_for_review', 'partially_confirmed', 'confirmed', 'needs_password', 'uploaded'].includes(
            s.status
          )
        ) ||
        list[0] ||
        null;
      applyBackendStatement(latest);
      return latest;
    } catch {
      return null;
    }
  };

  const extractStatementById = async (statementId, explicitPassword) => {
    if (!statementId) return false;
    const wasMutating = isMutatingStatementRef.current;
    isMutatingStatementRef.current = true;
    setUploadStatus('uploading');
    setUploadProgress(75);
    setErrorMessage('');

    try {
      const body =
        typeof explicitPassword === 'string' && explicitPassword.length > 0
          ? { password: explicitPassword }
          : {};
      const extractRes = await apiClient.post(`/api/statements/${statementId}/extract`, body);
      const extractJson = await extractRes.json().catch(() => ({}));

      if (!extractRes.ok) {
        if (
          extractJson.error === 'PASSWORD_REQUIRED' ||
          extractJson.error === 'INVALID_PDF_PASSWORD'
        ) {
          setUploadStatus('needs_password');
          setUploadProgress(100);
          setErrorMessage(extractJson.message || 'Enter the PDF password to extract this statement.');
          return false;
        }
        const isRetryable =
          extractRes.status >= 500 ||
          extractJson.error === 'CONNECTION_FAILED' ||
          extractJson.error === 'REQUEST_TIMEOUT';
        if (isRetryable) {
          setUploadStatus('uploaded');
          setUploadProgress(100);
          setErrorMessage(
            extractJson.message || 'Extraction service is temporarily unavailable. Click "Parse now" to retry.'
          );
          return false;
        }
        setUploadStatus('error');
        setUploadProgress(0);
        setErrorMessage(extractJson.message || 'Failed to parse bank statement.');
        return false;
      }

      if (extractJson.statement) {
        applyBackendStatement(extractJson.statement);
      } else {
        await refreshLatestStatement(statementId);
      }
      window.dispatchEvent(new CustomEvent('sts_data_updated'));
      return true;
    } catch (err) {
      setUploadStatus('uploaded');
      setUploadProgress(100);
      setErrorMessage(err?.message || 'Unable to parse bank statement. Click "Parse now" to retry.');
      return false;
    } finally {
      isMutatingStatementRef.current = wasMutating;
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const validateAndProcessFile = async (file) => {
    if (!file) return;

    const validExtensions = ['.pdf', '.csv'];
    const fileName = file.name.toLowerCase();
    const isValid = validExtensions.some((ext) => fileName.endsWith(ext));

    if (!isValid) {
      setErrorMessage('Invalid file type. Please upload a PDF or CSV bank statement.');
      setUploadStatus('error');
      setSelectedStatement(null);
      return;
    }

    isMutatingStatementRef.current = true;
    setErrorMessage('');
    setPdfPassword('');
    setSelectedStatement({ id: null, name: file.name, size: file.size, status: 'uploading', rowCountExtracted: 0 });
    setUploadStatus('uploading');
    setUploadProgress(25);

    try {
      const formData = new FormData();
      formData.append('files', file);

      const uploadRes = await apiClient.post('/api/statements/upload', formData);
      const uploadJson = await uploadRes.json().catch(() => ({}));

      if (!uploadRes.ok) {
        if (uploadRes.status === 409 && uploadJson.error === 'DUPLICATE_STATEMENT_FILE') {
          const existingId = uploadJson.details?.existingStatementId || null;
          const target = await refreshLatestStatement(existingId);
          if (target && target.status === 'uploaded') {
            await extractStatementById(target.id);
          }
          return;
        }
        setUploadStatus('error');
        setUploadProgress(0);
        setSelectedStatement(null);
        setErrorMessage(uploadJson.message || 'Failed to upload bank statement.');
        return;
      }

      const uploadedStmt = Array.isArray(uploadJson.statements) ? uploadJson.statements[0] : null;
      if (!uploadedStmt) {
        await refreshLatestStatement();
        return;
      }

      setSelectedStatement(toStatementCardModel(uploadedStmt));
      setUploadProgress(60);

      if (uploadedStmt.status === 'needs_password') {
        setUploadStatus('needs_password');
        setUploadProgress(100);
        setErrorMessage(uploadedStmt.errorMessage || '');
        window.dispatchEvent(new CustomEvent('sts_data_updated'));
        return;
      }

      await extractStatementById(uploadedStmt.id);
    } catch (err) {
      setUploadStatus('error');
      setUploadProgress(0);
      setErrorMessage(err?.message || 'Unable to upload bank statement. Please try again.');
    } finally {
      isMutatingStatementRef.current = false;
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleUnlockAndExtract = async (e) => {
    e?.preventDefault();
    if (!selectedStatement?.id || !pdfPassword) return;

    isMutatingStatementRef.current = true;
    setUnlocking(true);
    setErrorMessage('');
    try {
      const unlockRes = await apiClient.post(`/api/statements/${selectedStatement.id}/unlock`, {
        password: pdfPassword,
      });
      const unlockJson = await unlockRes.json().catch(() => ({}));
      if (!unlockRes.ok) {
        setErrorMessage(unlockJson.message || 'Incorrect PDF password.');
        return;
      }
      const pwd = pdfPassword;
      setPdfPassword('');
      await extractStatementById(selectedStatement.id, pwd);
    } catch (err) {
      setErrorMessage(err?.message || 'Unable to unlock PDF statement.');
    } finally {
      setUnlocking(false);
      isMutatingStatementRef.current = false;
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndProcessFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      validateAndProcessFile(e.target.files[0]);
    }
  };

  const removeFile = async (e) => {
    e?.stopPropagation();
    if (deletingStatement) return;

    if (selectedStatement?.id) {
      isMutatingStatementRef.current = true;
      setDeletingStatement(true);
      setErrorMessage('');
      try {
        const res = await apiClient.delete(`/api/statements/${selectedStatement.id}`);
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setErrorMessage(json.message || 'Could not remove statement.');
          return;
        }
        await refreshLatestStatement();
        window.dispatchEvent(new CustomEvent('sts_data_updated'));
      } catch (err) {
        setErrorMessage(err?.message || 'Could not remove statement.');
      } finally {
        setDeletingStatement(false);
        isMutatingStatementRef.current = false;
      }
    } else {
      setSelectedStatement(null);
      setUploadStatus('idle');
      setUploadProgress(0);
      setErrorMessage('');
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // =========================================================================
  // 2. Dynamic Financial Data Hooks & Synchronization (Card 2)
  // =========================================================================
  const [billsList, setBillsList] = useState([]);
  const [splitsData, setSplitsData] = useState(null);
  const [goalsList, setGoalsList] = useState([]);

  useEffect(() => {
    const loadLocalData = () => {
      // 1. Bills
      try {
        const storedBills = localStorage.getItem('sts_bills');
        if (storedBills) {
          const parsed = JSON.parse(storedBills);
          if (Array.isArray(parsed) && parsed.length > 0) setBillsList(parsed);
        }
      } catch (e) {}

      // 2. Splits
      try {
        const storedSplits = localStorage.getItem('sts_splits');
        if (storedSplits) {
          const parsed = JSON.parse(storedSplits);
          if (parsed) setSplitsData(parsed);
        }
      } catch (e) {}

      // 3. Goals
      try {
        const storedGoals = localStorage.getItem('sts_goals');
        if (storedGoals) {
          const parsed = JSON.parse(storedGoals);
          if (Array.isArray(parsed) && parsed.length > 0) setGoalsList(parsed);
        }
      } catch (e) {}
    };

    loadLocalData();

    // Also fetch initial data from backend APIs if available
    const fetchApiBacking = async () => {
      try {
        const [billsRes, walletsRes, splitsRes, statementsRes] = await Promise.allSettled([
          apiClient.get('/api/segregation?type=bill'),
          apiClient.get('/api/wallets'),
          apiClient.get('/api/splits/groups'),
          isMutatingStatementRef.current
            ? Promise.resolve(null)
            : apiClient.get('/api/statements'),
        ]);

        if (billsRes.status === 'fulfilled' && billsRes.value.ok) {
          const json = await billsRes.value.json();
          const items = json.data || (Array.isArray(json) ? json : []);
          setBillsList(Array.isArray(items) ? items : []);
        }

        if (walletsRes.status === 'fulfilled' && walletsRes.value.ok) {
          const json = await walletsRes.value.json();
          const items = json.data || (Array.isArray(json) ? json : []);
          setGoalsList(Array.isArray(items) ? items : []);
        }

        if (splitsRes.status === 'fulfilled' && splitsRes.value.ok) {
          const json = await splitsRes.value.json();
          const items = json.data || (Array.isArray(json) ? json : []);
          setSplitsData(Array.isArray(items) ? items : []);
        }

        if (
          !isMutatingStatementRef.current &&
          statementsRes.status === 'fulfilled' &&
          statementsRes.value &&
          statementsRes.value.ok
        ) {
          const json = await statementsRes.value.json();
          const items = Array.isArray(json.data) ? json.data : [];
          const latest =
            items.find((s) =>
              ['ready_for_review', 'partially_confirmed', 'confirmed', 'needs_password', 'uploaded'].includes(
                s.status
              )
            ) ||
            items[0] ||
            null;
          applyBackendStatement(latest);
        }
      } catch (e) {}
    };

    fetchApiBacking();

    const handleUpdate = () => {
      loadLocalData();
      fetchApiBacking();
    };

    window.addEventListener('storage', handleUpdate);
    window.addEventListener('sts_data_updated', handleUpdate);
    return () => {
      window.removeEventListener('storage', handleUpdate);
      window.removeEventListener('sts_data_updated', handleUpdate);
    };
  }, []);

  // Compute: Earliest Bill to Pay
  const earliestBill = useMemo(() => {
    if (!Array.isArray(billsList) || billsList.length === 0) {
      return null;
    }

    // Filter unpaid bills
    const unpaidBills = billsList.filter((b) => {
      const status = (b.status || '').toUpperCase();
      return status !== 'PAID';
    });

    if (unpaidBills.length === 0) {
      return null;
    }

    const parsed = unpaidBills.map((b) => {
      const rawDate = b.date || b.dueDate || b.due_date || '';
      let d = rawDate ? new Date(rawDate) : null;
      if (!d || isNaN(d.getTime())) {
        d = null;
      }
      return {
        name: b.name || b.title || 'Scheduled Bill',
        amount: Number(b.amount) || 0,
        dateObj: d,
        rawDate,
      };
    });

    // Sort by due date (earliest first, null dates at the end)
    parsed.sort((a, b) => {
      if (!a.dateObj && !b.dateObj) return 0;
      if (!a.dateObj) return 1;
      if (!b.dateObj) return -1;
      return a.dateObj.getTime() - b.dateObj.getTime();
    });

    const item = parsed[0];
    if (!item) return null;

    const dateStr = item.dateObj
      ? item.dateObj.toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : 'No date';

    return {
      name: item.name,
      amount: item.amount,
      dateStr,
    };
  }, [billsList]);

  // Compute: Settlement Balances (Split & Collect)
  const settlementBalances = useMemo(() => {
    let owedToYou = 0;
    let youOwe = 0;

    if (Array.isArray(splitsData) && splitsData.length > 0) {
      splitsData.forEach((item) => {
        if (typeof item.owedToYou === 'number') owedToYou += item.owedToYou;
        if (typeof item.youOwe === 'number') youOwe += item.youOwe;

        if (Array.isArray(item.debts)) {
          item.debts.forEach((debt) => {
            const amt = Number(debt.amount) || 0;
            const toLower = (debt.to || '').toLowerCase();
            const fromLower = (debt.from || '').toLowerCase();
            if (toLower === 'you' || toLower.includes('sts')) owedToYou += amt;
            if (fromLower === 'you' || fromLower.includes('sts')) youOwe += amt;
          });
        }

        if (Array.isArray(item.expenses) && Array.isArray(item.participants) && item.participants.length > 0) {
          const total = item.expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
          const share = total / item.participants.length;
          const paidByYou = item.expenses
            .filter((e) => (e.paidBy || '').toLowerCase() === 'you')
            .reduce((s, e) => s + (Number(e.amount) || 0), 0);
          const net = paidByYou - share;
          if (net > 0) owedToYou += net;
          else if (net < 0) youOwe += Math.abs(net);
        }
      });
    } else if (splitsData && typeof splitsData === 'object') {
      if (typeof splitsData.owedToYou === 'number') {
        owedToYou = splitsData.owedToYou;
      }
      if (typeof splitsData.youOwe === 'number') {
        youOwe = splitsData.youOwe;
      }
    }

    return {
      owedToYou: Math.round(owedToYou),
      youOwe: Math.round(youOwe),
    };
  }, [splitsData]);

  // Compute: Highest Progress Goal (Goal Target)
  const highestProgressGoal = useMemo(() => {
    if (!Array.isArray(goalsList) || goalsList.length === 0) {
      return null;
    }

    const computed = goalsList.map((g) => {
      const saved = Number(g.saved || g.saved_amount || g.currentAmount || 0);
      const target = Number(g.target || g.target_amount || g.targetCap || 0);
      const percentage = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
      return {
        name: g.name || g.purpose || g.title || 'Goal',
        saved,
        target,
        percentage,
      };
    });

    computed.sort((a, b) => b.percentage - a.percentage);

    return computed[0] || null;
  }, [goalsList]);

  // Quick Action Modules definition (Light Gold & Light White / Dark Mode fallback)
  const quickModules = [
    {
      id: 'segregation',
      title: 'Segregation',
      subtitle: 'Income & Expense',
      icon: Layers,
      accentBg: 'bg-[#FAF0D1] dark:bg-[#a66bff]/15 border border-[#EAD18A] dark:border-[#a66bff]/30',
      accentColor: 'text-[#9A7318] dark:text-[#a66bff]',
      borderHover: 'hover:border-[#E2C675] dark:hover:border-[#a66bff]/60',
    },
    {
      id: 'goal-target',
      title: 'Goal Target',
      subtitle: 'Savings & Ceilings',
      icon: Target,
      accentBg: 'bg-[#FAF0D1] dark:bg-[#FEF08A]/15 border border-[#EAD18A] dark:border-[#FEF08A]/30',
      accentColor: 'text-[#9A7318] dark:text-[#FEF08A]',
      borderHover: 'hover:border-[#E2C675] dark:hover:border-[#a66bff]/60',
    },
    {
      id: 'bill-reminder',
      title: 'Bill & Reminder',
      subtitle: 'Recurring Dues',
      icon: Bell,
      accentBg: 'bg-[#FAF0D1] dark:bg-[#a66bff]/15 border border-[#EAD18A] dark:border-[#a66bff]/30',
      accentColor: 'text-[#9A7318] dark:text-[#a66bff]',
      borderHover: 'hover:border-[#E2C675] dark:hover:border-[#a66bff]/60',
    },
    {
      id: 'split-collect',
      title: 'Split & Collect',
      subtitle: 'Shared Balances',
      icon: Users,
      accentBg: 'bg-[#FAF0D1] dark:bg-[#FEF08A]/15 border border-[#EAD18A] dark:border-[#FEF08A]/30',
      accentColor: 'text-[#9A7318] dark:text-[#FEF08A]',
      borderHover: 'hover:border-[#E2C675] dark:hover:border-[#a66bff]/60',
    },
  ];

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Header bar */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t('dashboard', 'Dashboard')}
        </h1>
      </div>

      {/* Main Two Cards Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* ========================================================================= */}
        {/* CARD 1: Upload Last 12 Months Bank Statement                              */}
        {/* ========================================================================= */}
        <div className="rounded-2xl bg-[linear-gradient(180deg,#FDF9EC_0%,#FFFFFF_45%)] dark:bg-none dark:bg-[#1f1f1f] border border-[#F3E8C8] dark:border-white/10 p-6 sm:p-7 shadow-[0_4px_20px_rgba(212,175,55,0.06)] flex flex-col justify-between hover:border-[#E2C675] dark:hover:border-[#a66bff]/60 transition-all duration-200 relative overflow-hidden group">
          <div className="hidden dark:block absolute top-0 right-0 w-32 h-32 bg-[#a66bff]/10 rounded-full blur-2xl pointer-events-none" />

          <div>
            {/* Card Header */}
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#F3E8C8] dark:border-white/10">
              <div className="flex items-center space-x-3.5">
                <div className="p-3 rounded-xl bg-[#FAF0D1] dark:bg-[#a66bff]/15 text-[#9A7318] dark:text-[#a66bff] border border-[#EAD18A] dark:border-[#a66bff]/30 flex-shrink-0">
                  <UploadCloud className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                    Upload Last 12 Months Bank Statement
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#A3A3A3] mt-0.5">
                    Automated transaction extraction for all recognized banks
                  </p>
                </div>
              </div>
            </div>

            {/* Supported Badges */}
            <div className="flex flex-wrap items-center gap-2 mt-4 text-xs">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-[#A3A3A3] uppercase tracking-wider">
                Supported formats:
              </span>
              <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-[#FAF3DC] dark:bg-rose-500/15 text-[#6B4F12] dark:text-rose-400 font-bold border border-[#E8D296] dark:border-rose-500/30 text-[11px]">
                <FileText className="w-3.5 h-3.5 text-[#9A7318] dark:text-rose-400" />
                <span>PDF</span>
              </span>
              <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-[#FAF3DC] dark:bg-[#a66bff]/15 text-[#6B4F12] dark:text-[#a66bff] font-bold border border-[#E8D296] dark:border-[#a66bff]/30 text-[11px]">
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#9A7318] dark:text-[#a66bff]" />
                <span>CSV</span>
              </span>
            </div>

            {/* File Dropzone */}
            <div className="mt-5">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.csv"
                onChange={handleFileChange}
                className="hidden"
                id="bank-statement-upload"
              />

              {!selectedStatement ? (
                <div
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`relative cursor-pointer rounded-2xl border-2 border-dashed p-7 sm:p-9 text-center transition-all duration-200 flex flex-col items-center justify-center ${
                    dragActive
                      ? 'border-[#9A7318] dark:border-[#FDE047] bg-[#FAF3DC] dark:bg-[#FEF08A]/10 scale-[1.01] shadow-md'
                      : 'border-[#E2C675] dark:border-white/15 bg-[#FEFCF6] dark:bg-[#242424] hover:border-[#9A7318] dark:hover:border-[#a66bff]/60 hover:bg-[#FDF9EC] dark:hover:bg-[#242424]/80'
                  }`}
                >
                  <div className="p-3.5 rounded-full bg-[#FAF0D1] dark:bg-[#a66bff]/15 text-[#9A7318] dark:text-[#a66bff] mb-3 border border-[#EAD18A] dark:border-[#a66bff]/30">
                    <UploadCloud className="w-7 h-7 animate-pulse" />
                  </div>

                  <p className="text-sm font-bold text-slate-800 dark:text-white">
                    <span className="text-[#9A7318] dark:text-[#FEF08A] underline underline-offset-2">
                      Click to browse
                    </span>{' '}
                    or drag & drop your statement here
                  </p>
                  <p className="text-xs text-slate-500 dark:text-[#A3A3A3] mt-1">
                    Upload your 12-month PDF or CSV statement (up to 25MB)
                  </p>

                  <div className="mt-4 flex items-center space-x-2 text-[11px] text-[#6B4F12] dark:text-[#A3A3A3] bg-[#FAF3DC] dark:bg-[#171717] px-3 py-1.5 rounded-lg border border-[#E8D296] dark:border-white/10">
                    <Lock className="w-3.5 h-3.5 text-[#9A7318] dark:text-[#a66bff]" />
                    <span>Password-protected bank statements are supported</span>
                  </div>
                </div>
              ) : (
                /* Selected File Card State */
                <div className="rounded-2xl border border-[#F3E8C8] dark:border-white/10 bg-[#FEFCF6] dark:bg-[#242424] p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center space-x-3 overflow-hidden">
                      <div className="p-2.5 rounded-xl bg-[#FAF0D1] dark:bg-[#a66bff]/15 text-[#9A7318] dark:text-[#a66bff] border border-[#EAD18A] dark:border-[#a66bff]/30 flex-shrink-0">
                        {selectedStatement.name.toLowerCase().endsWith('.csv') ? (
                          <FileSpreadsheet className="w-6 h-6" />
                        ) : (
                          <FileText className="w-6 h-6" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate" title={selectedStatement.name}>
                          {selectedStatement.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-[#A3A3A3] mt-0.5">
                          {formatFileSize(selectedStatement.size)} • Statement Ready
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={removeFile}
                      disabled={deletingStatement}
                      className="p-1.5 rounded-lg text-slate-400 dark:text-[#A3A3A3] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition cursor-pointer disabled:opacity-50"
                      title="Remove file"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Progress Bar / Unlock / Success */}
                  {uploadStatus === 'uploading' && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs text-slate-600 dark:text-[#A3A3A3]">
                        <span>Parsing bank statements...</span>
                        <span className="font-mono font-bold text-[#9A7318] dark:text-[#FEF08A]">{uploadProgress}%</span>
                      </div>
                      <div className="w-full bg-[#FAF3DC] dark:bg-[#171717] rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-[linear-gradient(90deg,#E8C973_0%,#C89D28_100%)] dark:bg-none dark:bg-[#FEF08A] h-2 rounded-full transition-all duration-300"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {uploadStatus === 'needs_password' && (
                    <form onSubmit={handleUnlockAndExtract} className="flex items-center gap-2">
                      <input
                        type="password"
                        value={pdfPassword}
                        onChange={(e) => setPdfPassword(e.target.value)}
                        placeholder="Enter PDF password to unlock"
                        className="flex-1 px-3 py-1.5 rounded-lg border border-[#E2C675] dark:border-white/15 bg-white dark:bg-[#171717] text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#9A7318]"
                      />
                      <button
                        type="submit"
                        disabled={unlocking || !pdfPassword}
                        className="px-3 py-1.5 rounded-lg bg-[linear-gradient(135deg,#FBF0C9_0%,#F5E1A4_100%)] dark:bg-none dark:bg-[#FEF08A] border border-[#E8C973] dark:border-[#FDE047] text-[#1E293B] text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {unlocking ? 'Unlocking...' : 'Unlock & Parse'}
                      </button>
                    </form>
                  )}

                  {uploadStatus === 'uploaded' && (
                    <div className="p-3 rounded-xl bg-[#FAF3DC] dark:bg-[#a66bff]/15 border border-[#E8D296] dark:border-[#a66bff]/30 text-xs flex items-center justify-between gap-2">
                      <span className="font-medium text-[#6B4F12] dark:text-white">
                        Statement uploaded. Ready to parse.
                      </span>
                      <button
                        type="button"
                        onClick={() => extractStatementById(selectedStatement.id)}
                        disabled={!selectedStatement?.id}
                        className="px-2.5 py-1 rounded-md bg-white dark:bg-[#171717] border border-[#E8C973] dark:border-[#a66bff]/40 text-[#9A7318] dark:text-[#FEF08A] font-semibold cursor-pointer disabled:opacity-50"
                      >
                        Parse now
                      </button>
                    </div>
                  )}

                  {uploadStatus === 'error' && selectedStatement?.id && selectedStatement.status !== 'ai_extraction_not_available' && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => extractStatementById(selectedStatement.id)}
                        className="px-2.5 py-1 rounded-md bg-white dark:bg-[#171717] border border-[#E8C973] dark:border-[#a66bff]/40 text-[#9A7318] dark:text-[#FEF08A] text-xs font-semibold cursor-pointer"
                      >
                        Retry parse
                      </button>
                    </div>
                  )}

                  {uploadStatus === 'success' && (
                    <div className="p-3 rounded-xl bg-[#FAF3DC] dark:bg-[#a66bff]/15 border border-[#E8D296] dark:border-[#a66bff]/30 text-[#9A7318] dark:text-[#a66bff] text-xs flex items-center justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                        <span className="font-medium text-[#6B4F12] dark:text-white">
                          Statement parsed successfully! Ready for ledger synchronization.
                        </span>
                      </div>
                      {selectedStatement.rowCountExtracted > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-white/80 dark:bg-[#171717] border border-[#E8D296] dark:border-white/10 text-[11px] font-mono font-bold text-[#6B4F12] dark:text-[#FEF08A] whitespace-nowrap">
                          {selectedStatement.rowCountExtracted} rows
                        </span>
                      )}
                    </div>
                  )}

                  {/* Action row when file is loaded */}
                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs font-semibold text-[#9A7318] dark:text-[#a66bff] hover:text-[#6B4F12] dark:hover:text-white underline cursor-pointer"
                    >
                      Choose different file
                    </button>

                    <button
                      type="button"
                      onClick={() => handleNavigate('segregation')}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[linear-gradient(135deg,#FBF0C9_0%,#F5E1A4_100%)] hover:brightness-95 dark:bg-none dark:bg-[#FEF08A] dark:hover:bg-[#FDE047] border border-[#E8C973] dark:border-[#FDE047] text-[#1E293B] text-xs font-semibold transition shadow-sm active:scale-95 cursor-pointer"
                    >
                      <span>View Extracted Ledger</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {errorMessage && (
                <div className="mt-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </div>
          </div>

          {/* Card Footer Security Guarantee */}
          <div className="mt-6 pt-4 border-t border-[#F3E8C8] dark:border-white/10 flex items-center justify-between text-xs text-slate-500 dark:text-[#A3A3A3]">
            <div className="flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4 text-[#9A7318] dark:text-[#a66bff]" />
              <span>256-Bit Bank-Grade Encryption</span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-[#A3A3A3]">100% Confidential</span>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* CARD 2: I Will Enter Manually (Enhanced with Live Widgets & 4-Button Grid)*/}
        {/* ========================================================================= */}
        <div className="rounded-2xl bg-[linear-gradient(180deg,#FDF9EC_0%,#FFFFFF_45%)] dark:bg-none dark:bg-[#1f1f1f] border border-[#F3E8C8] dark:border-white/10 p-6 sm:p-7 shadow-[0_4px_20px_rgba(212,175,55,0.06)] flex flex-col justify-between hover:border-[#E2C675] dark:hover:border-[#a66bff]/60 transition-all duration-200 relative overflow-hidden group">
          <div className="hidden dark:block absolute top-0 right-0 w-32 h-32 bg-[#FEF08A]/10 rounded-full blur-2xl pointer-events-none" />

          <div className="space-y-5">
            {/* Card Header */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#F3E8C8] dark:border-white/10">
              <div className="flex items-center space-x-3.5">
                <div className="p-3 rounded-xl bg-[#FAF0D1] dark:bg-[#a66bff]/15 text-[#9A7318] dark:text-[#a66bff] border border-[#EAD18A] dark:border-[#a66bff]/30 flex-shrink-0">
                  <Layers className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                    I Will Enter Manually
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#A3A3A3] mt-0.5">
                    Real-time financial widgets & instant module shortcuts
                  </p>
                </div>
              </div>
            </div>

            {/* =================================================================== */}
            {/* LIVE DYNAMIC HIGHLIGHTS SECTION                                     */}
            {/* =================================================================== */}
            <div className="space-y-3">
              {/* Highlight 1: Earliest Bill to Pay (Bill & Reminder) */}
              <div
                onClick={() => handleNavigate('bill-reminder')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && handleNavigate('bill-reminder')}
                className="p-3 sm:p-3.5 rounded-xl bg-[#FEFCF6] dark:bg-[#242424] border border-rose-200 dark:border-rose-500/30 hover:border-[#E2C675] dark:hover:border-[#a66bff]/60 transition-all duration-200 cursor-pointer flex items-center justify-between group shadow-sm"
                title="Click to view Bill & Reminder"
              >
                <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                  <span className="flex h-2.5 w-2.5 relative flex-shrink-0">
                    {earliestBill && (
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                    )}
                    <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${earliestBill ? 'bg-rose-500' : 'bg-slate-400 dark:bg-[#A3A3A3]'}`}></span>
                  </span>
                  <p className="text-xs font-semibold text-slate-800 dark:text-white truncate">
                    <span className="font-black text-rose-600 dark:text-rose-400">Earliest Due:</span>{' '}
                    {earliestBill ? (
                      `${earliestBill.name} (${formatINR(earliestBill.amount)}) • Due ${earliestBill.dateStr}`
                    ) : (
                      'No upcoming bills'
                    )}
                  </p>
                </div>
                {earliestBill && (
                  <div className="flex items-center space-x-1 flex-shrink-0 text-[10px] font-semibold uppercase tracking-wider text-[#1E293B] bg-[linear-gradient(135deg,#FBF0C9_0%,#F5E1A4_100%)] hover:brightness-95 dark:bg-none dark:bg-[#FEF08A] dark:hover:bg-[#FDE047] border border-[#E8C973] dark:border-[#FDE047] px-2 py-0.5 rounded transition">
                    <span>Pay</span>
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                )}
              </div>

              {/* Highlight 2: Settlement Balances (Split & Collect) */}
              <div
                onClick={() => handleNavigate('split-collect')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && handleNavigate('split-collect')}
                className="p-3 sm:p-3.5 rounded-xl bg-[#FEFCF6] dark:bg-[#242424] border border-[#F3E8C8] dark:border-white/10 hover:border-[#E2C675] dark:hover:border-[#a66bff]/60 transition-all duration-200 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-sm group"
                title="Click to view Split & Collect"
              >
                <div className="flex items-center space-x-2">
                  <div className="p-1.5 rounded bg-[#FAF0D1] dark:bg-[#a66bff]/15 text-[#9A7318] dark:text-[#a66bff] border border-[#EAD18A] dark:border-transparent">
                    <Users className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs font-bold text-slate-800 dark:text-white">
                    Settlement Balances:
                  </span>
                </div>

                <div className="flex items-center space-x-2 flex-wrap gap-y-1.5">
                  {/* Emerald / Dark Violet Pill: Owed to you */}
                  <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-[#a66bff]/15 text-emerald-700 dark:text-[#a66bff] border border-emerald-200 dark:border-[#a66bff]/30 group-hover:border-emerald-300 dark:group-hover:border-[#a66bff]/60 transition">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-[#a66bff] flex-shrink-0 animate-pulse" />
                    <span>Owed to you: {formatINR(settlementBalances.owedToYou)}</span>
                  </span>

                  {/* Rose Pill: You owe */}
                  <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 group-hover:border-rose-300 dark:group-hover:border-rose-500/50 transition">
                    <span className="w-2 h-2 rounded-full bg-rose-500 flex-shrink-0" />
                    <span>You owe: {formatINR(settlementBalances.youOwe)}</span>
                  </span>
                </div>
              </div>

              {/* Highlight 3: Highest Progress Goal (Goal Target) */}
              <div
                onClick={() => handleNavigate('goal-target')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && handleNavigate('goal-target')}
                className="p-3.5 rounded-xl bg-[#FEFCF6] dark:bg-[#242424] border border-[#F3E8C8] dark:border-white/10 hover:border-[#E2C675] dark:hover:border-[#a66bff]/60 transition-all duration-200 cursor-pointer space-y-2 shadow-sm group"
                title="Click to view Goal Target"
              >
                <div className="flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center space-x-2 min-w-0">
                    <span className="p-1.5 rounded-lg bg-[#FAF0D1] dark:bg-[#a66bff]/15 text-[#9A7318] dark:text-[#FEF08A] border border-[#EAD18A] dark:border-[#a66bff]/30 flex-shrink-0">
                      <Trophy className="w-3.5 h-3.5" />
                    </span>
                    <span className="font-bold text-slate-800 dark:text-white truncate">
                      Leading Goal: {highestProgressGoal ? highestProgressGoal.name : 'No active goals'}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono font-bold text-[#6B4F12] dark:text-[#a66bff] bg-[#FAF3DC] dark:bg-[#a66bff]/15 px-2 py-0.5 rounded border border-[#E8D296] dark:border-[#a66bff]/30 flex-shrink-0">
                    {highestProgressGoal ? highestProgressGoal.percentage : 0}% completed
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-[#FAF3DC] dark:bg-[#171717] rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-[linear-gradient(90deg,#E8C973_0%,#C89D28_100%)] dark:bg-none dark:bg-[#FEF08A] h-2 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(0, highestProgressGoal ? highestProgressGoal.percentage : 0))}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-[#A3A3A3] font-mono">
                  <span>Saved: {formatINR(highestProgressGoal ? highestProgressGoal.saved : 0)}</span>
                  <span>Target: {formatINR(highestProgressGoal ? highestProgressGoal.target : 0)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* =================================================================== */}
          {/* MODULE QUICK-ACTION BUTTONS (Structured 4-Button Grid)             */}
          {/* =================================================================== */}
          <div className="mt-6 pt-5 border-t border-[#F3E8C8] dark:border-white/10">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A3A3A3] mb-3">
              Quick Launch Modules
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
              {quickModules.map((mod) => {
                const Icon = mod.icon;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => handleNavigate(mod.id)}
                    className={`p-3 sm:p-3.5 rounded-xl text-left bg-[#FEFCF6] dark:bg-[#242424] border border-[#F3E8C8] dark:border-white/10 ${mod.borderHover} hover:bg-white dark:hover:bg-[#242424] hover:shadow-[0_4px_16px_rgba(212,175,55,0.08)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer flex flex-col justify-between group`}
                  >
                    <div className="flex items-center justify-between w-full mb-2">
                      <div
                        className={`p-2 rounded-lg ${mod.accentBg} ${mod.accentColor} transition-transform group-hover:scale-105`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 dark:text-[#A3A3A3] group-hover:text-[#9A7318] dark:group-hover:text-[#FEF08A] group-hover:translate-x-0.5 transition-all" />
                    </div>
                    <div>
                      <span className="block text-xs font-bold text-slate-900 dark:text-white group-hover:text-[#9A7318] dark:group-hover:text-[#FEF08A] transition-colors">
                        {mod.title}
                      </span>
                      <span className="block text-[10px] text-slate-500 dark:text-[#A3A3A3] truncate mt-0.5 font-medium">
                        {mod.subtitle}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
