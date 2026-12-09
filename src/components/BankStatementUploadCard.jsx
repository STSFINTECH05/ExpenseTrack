import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  UploadCloud,
  FileText,
  FileSpreadsheet,
  Image as ImageIcon,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Trash2,
  AlertCircle,
  Lock,
  Plus,
  RefreshCw,
  Landmark,
  X,
  Info,
  Eye,
  Play,
  AlertTriangle,
  HelpCircle,
  Sparkles,
  Check,
  Edit3,
  Tag,
  Send,
  RotateCcw,
  SkipForward,
} from 'lucide-react';
import apiClient from '../apiClient';
import {
  ACCEPTED_FILE_EXTENSIONS,
  validateClientSelectedFiles,
  buildStatementGroupsManifest,
  isImageFilename,
  getFileExtension,
} from '../utils/statementUploadConfig';
import { REVIEW_CATEGORIES } from '../utils/categories';

function formatBytes(bytes) {
  const b = Number(bytes) || 0;
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

function formatInrString(decimalStr) {
  if (decimalStr === null || decimalStr === undefined || decimalStr === '') return '—';
  const str = String(decimalStr).trim();
  const neg = str.startsWith('-');
  const clean = neg ? str.slice(1) : str;
  const [intPart, fracPart = '00'] = clean.split('.');
  const lastThree = intPart.slice(-3);
  const rest = intPart.slice(0, -3);
  const formattedInt = rest
    ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree
    : lastThree;
  return `${neg ? '-' : ''}₹${formattedInt}.${fracPart.padEnd(2, '0')}`;
}

function CheckStatusBadge({ status }) {
  if (status === 'passed' || status === 'verified') {
    return (
      <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
        <CheckCircle2 className="w-3 h-3" />
        <span>{status === 'verified' ? 'VERIFIED' : 'PASSED'}</span>
      </span>
    );
  }
  if (status === 'chain_verified') {
    return (
      <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
        <AlertTriangle className="w-3 h-3" />
        <span>CHAIN VERIFIED</span>
      </span>
    );
  }
  if (status === 'failed' || status === 'mismatch') {
    return (
      <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30">
        <AlertCircle className="w-3 h-3" />
        <span>{status === 'mismatch' ? 'MISMATCH' : 'FAILED'}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-500/15 text-slate-700 dark:text-slate-300 border border-slate-500/30">
      <HelpCircle className="w-3 h-3" />
      <span>NOT VERIFIABLE</span>
    </span>
  );
}

const CHECK_LABELS = {
  row_validity: 'Row Date / Amount / Direction',
  period_coverage: 'Statement Period Coverage',
  running_balance_continuity: 'Running Balance Continuity',
  opening_closing_reconciliation: 'Opening + Credits − Debits = Closing',
  summary_cross_check: 'Statement Summary Cross-Check',
};

const FLOW_TYPE_OPTIONS = [
  { value: 'fixed_income', label: 'Fixed Income (Income • Fixed)' },
  { value: 'additional_income', label: 'Additional Income (Income • Additional)' },
  { value: 'fixed_expense', label: 'Fixed Expense (Expense • Fixed)' },
  { value: 'bill', label: 'Fixed, variable amount (Bill • Fixed)' },
  { value: 'additional_expense', label: 'Additional Expense (Expense • Additional)' },
  { value: 'self_transfer', label: 'Self Transfer (Neutral • Excluded)' },
  { value: 'refund', label: 'Refund (Neutral • Excluded)' },
  { value: 'investment', label: 'Investment / SIP (Neutral • Excluded)' },
  { value: 'cc_bill_payment', label: 'CC Bill Payment (Neutral • Excluded)' },
];

const DEFAULT_CATEGORIES = REVIEW_CATEGORIES;

function formatFlowAndNatureBadge(row) {
  const st = row.suggestedType;
  if (!st) return { label: 'Unclassified', cls: 'bg-slate-500/15 text-slate-500' };
  if (st === 'fixed_income') return { label: 'Fixed Income', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' };
  if (st === 'additional_income') return { label: 'Additional Income', cls: 'bg-teal-500/15 text-teal-700 dark:text-teal-300' };
  if (st === 'fixed_expense') return { label: 'Fixed Expense', cls: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300' };
  if (st === 'bill') return { label: 'Fixed, variable amount', cls: 'bg-violet-500/15 text-violet-700 dark:text-violet-300' };
  if (st === 'additional_expense') return { label: 'Additional Expense', cls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300' };
  if (st === 'self_transfer') return { label: 'Self Transfer (Neutral)', cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300' };
  if (st === 'refund') return { label: 'Refund (Neutral)', cls: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300' };
  if (st === 'investment') return { label: 'Investment (Neutral)', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' };
  if (st === 'cc_bill_payment') return { label: 'CC Bill Pay (Neutral)', cls: 'bg-slate-500/15 text-slate-700 dark:text-slate-300' };
  return { label: st, cls: 'bg-slate-500/15 text-slate-600' };
}

function SeriesStatusBadge({ status }) {
  if (status === 'confirmed') {
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
        Confirmed
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300">
        Rejected
      </span>
    );
  }
  if (status === 'needs_confirmation') {
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
        Needs Confirmation
      </span>
    );
  }
  return (
    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
      Detected
    </span>
  );
}

export default function BankStatementUploadCard({ onNavigate }) {
  const fileInputRef = useRef(null);

  const [dragActive, setDragActive] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [groupPhotos, setGroupPhotos] = useState(true);
  const [pdfPassword, setPdfPassword] = useState('');

  // Bank account selector & quick-add state
  const [bankAccounts, setBankAccounts] = useState([]);
  const [selectedBankAccountId, setSelectedBankAccountId] = useState('');
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [newBankName, setNewBankName] = useState('');
  const [newLast4, setNewLast4] = useState('');
  const [newAccountType, setNewAccountType] = useState('savings');
  const [accountSaving, setAccountSaving] = useState(false);
  const [accountError, setAccountError] = useState('');

  // Upload & real job state
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadBanner, setUploadBanner] = useState('');
  const [activeJob, setActiveJob] = useState(null);
  const [statements, setStatements] = useState([]);
  const [unlockPasswords, setUnlockPasswords] = useState({});
  const [unlockErrors, setUnlockErrors] = useState({});
  const [unlockBusyId, setUnlockBusyId] = useState(null);
  const [retryBusy, setRetryBusy] = useState(false);

  // Phase 3A/4A extraction, classification & review state
  const [extractBusyId, setExtractBusyId] = useState(null);
  const [classifyBusyId, setClassifyBusyId] = useState(null);
  const [extractPromptIds, setExtractPromptIds] = useState({});
  const [extractPasswords, setExtractPasswords] = useState({});
  const [extractErrors, setExtractErrors] = useState({});
  const [activePreview, setActivePreview] = useState(null);
  const [previewFilter, setPreviewFilter] = useState('all');

  // Phase 4A/4C inline edit, grouped uncategorised & learned rules state
  const [editingRowId, setEditingRowId] = useState(null);
  const [editFlowType, setEditFlowType] = useState('additional_expense');
  const [editCategory, setEditCategory] = useState('General');
  const [rememberPayee, setRememberPayee] = useState(false);
  const [groupEdits, setGroupEdits] = useState({});
  const [groupBusyKey, setGroupBusyKey] = useState(null);
  const [categoryRules, setCategoryRules] = useState([]);
  const [ruleDeleteBusyId, setRuleDeleteBusyId] = useState(null);
  const [rowSaveBusy, setRowSaveBusy] = useState(false);
  const [rowSaveError, setRowSaveError] = useState('');
  const [seriesBusyId, setSeriesBusyId] = useState(null);
  const [ccCardBusyKey, setCcCardBusyKey] = useState(null);

  // Phase 4B dry-run posting preview, atomic post & confirmed undo state
  const [postPreview, setPostPreview] = useState(null);
  const [acknowledgeChainVerified, setAcknowledgeChainVerified] = useState(false);
  const [postPreviewBusy, setPostPreviewBusy] = useState(false);
  const [postBusy, setPostBusy] = useState(false);
  const [postError, setPostError] = useState('');
  const [undoPreview, setUndoPreview] = useState(null);
  const [undoBusy, setUndoBusy] = useState(false);

  // Per-card delete & inline undo state
  const [deleteBusyId, setDeleteBusyId] = useState(null);
  const [deleteErrors, setDeleteErrors] = useState({});
  const [cardUndoPreview, setCardUndoPreview] = useState(null);
  const [cardUndoBusyId, setCardUndoBusyId] = useState(null);

  const loadBankAccountsAndStatements = async () => {
    try {
      const [acctRes, stmtRes, rulesRes] = await Promise.all([
        apiClient.get('/api/bank-accounts'),
        apiClient.get('/api/statements'),
        apiClient.get('/api/statements/rules'),
      ]);
      if (acctRes.ok) {
        const json = await acctRes.json();
        const list = Array.isArray(json.data) ? json.data : [];
        setBankAccounts(list);
        if (list.length > 0 && !selectedBankAccountId) {
          setSelectedBankAccountId(list[0].id);
        }
      }
      if (stmtRes.ok) {
        const json = await stmtRes.json();
        setStatements(Array.isArray(json.data) ? json.data : []);
      }
      if (rulesRes.ok) {
        const json = await rulesRes.json();
        setCategoryRules(Array.isArray(json.data) ? json.data : []);
      }
    } catch {
      // Non-blocking background refresh
    }
  };

  useEffect(() => {
    loadBankAccountsAndStatements();
  }, []);

  const photoCount = useMemo(
    () => selectedFiles.filter((f) => isImageFilename(f.name)).length,
    [selectedFiles]
  );
  const hasPdfSelected = useMemo(
    () => selectedFiles.some((f) => getFileExtension(f.name) === '.pdf'),
    [selectedFiles]
  );

  const filterCounts = useMemo(() => {
    const rows = activePreview?.rows || [];
    return {
      all: rows.length,
      needs_review: rows.filter((r) => r.needsReview && !r.isSkipped).length,
      uncategorised: rows.filter((r) => r.suggestedCategory === 'Uncategorised').length,
      flagged: rows.filter((r) => r.accuracyStatus === 'failed' || r.precisionFlagged).length,
      duplicates: rows.filter((r) => r.duplicateStatus !== 'unique').length,
      skipped: rows.filter((r) => r.isSkipped).length,
    };
  }, [activePreview]);

  const filteredPreviewRows = useMemo(() => {
    if (!activePreview?.rows) return [];
    if (previewFilter === 'needs_review') {
      return activePreview.rows.filter((r) => r.needsReview && !r.isSkipped);
    }
    if (previewFilter === 'uncategorised') {
      return activePreview.rows.filter((r) => r.suggestedCategory === 'Uncategorised');
    }
    if (previewFilter === 'flagged') {
      return activePreview.rows.filter((r) => r.accuracyStatus === 'failed' || r.precisionFlagged);
    }
    if (previewFilter === 'duplicates') {
      return activePreview.rows.filter((r) => r.duplicateStatus !== 'unique');
    }
    if (previewFilter === 'skipped') {
      return activePreview.rows.filter((r) => r.isSkipped);
    }
    return activePreview.rows;
  }, [activePreview, previewFilter]);

  const categoryOptions = useMemo(() => {
    const fromApi = Array.isArray(activePreview?.canonicalCategories)
      ? activePreview.canonicalCategories
      : DEFAULT_CATEGORIES;
    return fromApi;
  }, [activePreview]);

  const addFilesToQueue = (incomingList) => {
    setUploadError('');
    setUploadBanner('');
    const incoming = Array.from(incomingList || []);
    if (incoming.length === 0) return;

    const merged = [...selectedFiles, ...incoming];
    const check = validateClientSelectedFiles(merged);
    if (!check.valid) {
      setUploadError(check.error);
      return;
    }
    setSelectedFiles(merged);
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

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer?.files?.length) {
      addFilesToQueue(e.dataTransfer.files);
    }
  };

  const handleRemoveQueuedFile = (index) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveBankAccount = async (e) => {
    e.preventDefault();
    setAccountError('');
    const trimmedName = newBankName.trim();
    const trimmedLast4 = newLast4.trim();

    if (trimmedName.length < 2) {
      setAccountError('Enter a valid bank name (at least 2 characters).');
      return;
    }
    if (!/^[0-9]{4}$/.test(trimmedLast4)) {
      setAccountError('Enter only the last 4 digits (e.g. 1234).');
      return;
    }

    setAccountSaving(true);
    try {
      const res = await apiClient.post('/api/bank-accounts', {
        bankName: trimmedName,
        accountLast4: trimmedLast4,
        accountType: newAccountType,
      });
      const json = await res.json();
      if (!res.ok) {
        setAccountError(json.message || 'Could not save bank account.');
        return;
      }
      const saved = json.data;
      setBankAccounts((prev) => {
        const filtered = prev.filter((a) => a.id !== saved.id);
        return [saved, ...filtered];
      });
      setSelectedBankAccountId(saved.id);
      setNewBankName('');
      setNewLast4('');
      setShowAddAccount(false);
    } catch {
      setAccountError('Network error while saving bank account.');
    } finally {
      setAccountSaving(false);
    }
  };

  const handleUpload = async () => {
    setUploadError('');
    setUploadBanner('');

    const check = validateClientSelectedFiles(selectedFiles);
    if (!check.valid) {
      setUploadError(check.error);
      return;
    }

    const formData = new FormData();
    selectedFiles.forEach((file) => {
      formData.append('files', file);
    });
    if (selectedBankAccountId) {
      formData.append('bankAccountId', selectedBankAccountId);
    }
    const groups = buildStatementGroupsManifest(selectedFiles, { groupPhotos });
    formData.append('statementGroups', JSON.stringify(groups));
    if (pdfPassword) {
      formData.append('password', pdfPassword);
    }

    setUploading(true);
    try {
      const res = await apiClient.post('/api/statements/upload', formData);
      const json = await res.json().catch(() => ({}));
      setPdfPassword('');

      if (!res.ok) {
        setUploadError(json.message || 'Statement upload failed.');
        return;
      }

      setActiveJob(json.job || null);
      setSelectedFiles([]);
      setUploadBanner(
        json.message ||
          'Statements encrypted and uploaded. Click Extract on any CSV, Excel, or digital PDF below.'
      );
      await loadBankAccountsAndStatements();
    } catch {
      setPdfPassword('');
      setUploadError('Network error while uploading statement files.');
    } finally {
      setUploading(false);
    }
  };

  const handleUnlockStatement = async (statementId) => {
    const pwd = unlockPasswords[statementId] || '';
    if (!pwd) {
      setUnlockErrors((prev) => ({ ...prev, [statementId]: 'Enter PDF password.' }));
      return;
    }

    setUnlockBusyId(statementId);
    setUnlockErrors((prev) => ({ ...prev, [statementId]: '' }));
    try {
      const res = await apiClient.post(`/api/statements/${statementId}/unlock`, {
        password: pwd,
      });
      const json = await res.json().catch(() => ({}));
      setUnlockPasswords((prev) => ({ ...prev, [statementId]: '' }));

      if (!res.ok) {
        setUnlockErrors((prev) => ({
          ...prev,
          [statementId]: json.message || 'Incorrect PDF password.',
        }));
        return;
      }

      if (json.data?.job) {
        setActiveJob(json.data.job);
      }
      setUploadBanner(
        json.message || 'PDF unlocked and stored securely. Click Extract to preview & classify rows.'
      );
      await loadBankAccountsAndStatements();
    } catch {
      setUnlockPasswords((prev) => ({ ...prev, [statementId]: '' }));
      setUnlockErrors((prev) => ({
        ...prev,
        [statementId]: 'Failed to unlock PDF.',
      }));
    } finally {
      setUnlockBusyId(null);
    }
  };

  const handleClassifyStatement = async (statementId, { keepFilter = false } = {}) => {
    setClassifyBusyId(statementId);
    setExtractErrors((prev) => ({ ...prev, [statementId]: '' }));
    try {
      const res = await apiClient.post(`/api/statements/${statementId}/classify`, {});
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setExtractErrors((prev) => ({
          ...prev,
          [statementId]: json.message || 'Classification failed.',
        }));
        return null;
      }
      if (json.preview) {
        setActivePreview(json.preview);
        if (!keepFilter) setPreviewFilter('all');
        setUploadBanner(
          json.message ||
            'Deterministic classification complete (review only; main ledger not modified).'
        );
      }
      await loadBankAccountsAndStatements();
      return json.preview || null;
    } catch {
      setExtractErrors((prev) => ({
        ...prev,
        [statementId]: 'Network error while classifying statement.',
      }));
      return null;
    } finally {
      setClassifyBusyId(null);
    }
  };

  const handleExtractStatement = async (statementId, explicitPassword = null) => {
    setExtractBusyId(statementId);
    setExtractErrors((prev) => ({ ...prev, [statementId]: '' }));
    setUploadError('');
    try {
      const body =
        typeof explicitPassword === 'string' && explicitPassword.length > 0
          ? { password: explicitPassword }
          : {};
      const res = await apiClient.post(`/api/statements/${statementId}/extract`, body);
      const json = await res.json().catch(() => ({}));
      setExtractPasswords((prev) => ({ ...prev, [statementId]: '' }));

      if (!res.ok) {
        if (
          json.details?.requiresPassword ||
          json.error === 'PASSWORD_REQUIRED' ||
          json.error === 'INVALID_PDF_PASSWORD'
        ) {
          setExtractPromptIds((prev) => ({ ...prev, [statementId]: true }));
        }
        setExtractErrors((prev) => ({
          ...prev,
          [statementId]: json.message || 'Extraction failed.',
        }));
        await loadBankAccountsAndStatements();
        return;
      }

      setExtractPromptIds((prev) => ({ ...prev, [statementId]: false }));

      if (json.aiExtractionRequired) {
        setUploadBanner(json.message || 'AI extraction not available yet');
        if (activePreview?.statement?.id === statementId) {
          setActivePreview(null);
        }
        await loadBankAccountsAndStatements();
      } else if (json.preview) {
        setActivePreview(json.preview);
        setPreviewFilter('all');
        // Automatically run Phase 4A deterministic classification after successful extraction
        await handleClassifyStatement(statementId);
      }
    } catch {
      setExtractPasswords((prev) => ({ ...prev, [statementId]: '' }));
      setExtractErrors((prev) => ({
        ...prev,
        [statementId]: 'Network error while extracting statement.',
      }));
    } finally {
      setExtractBusyId(null);
    }
  };

  const handleLoadPreview = async (statementId) => {
    setExtractBusyId(statementId);
    setExtractErrors((prev) => ({ ...prev, [statementId]: '' }));
    try {
      const res = await apiClient.get(`/api/statements/${statementId}/preview`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setExtractErrors((prev) => ({
          ...prev,
          [statementId]: json.message || 'Could not load preview.',
        }));
        return;
      }
      const data = json.data || null;
      setActivePreview(data);
      setPreviewFilter('all');
      setPostPreview(null);
      setAcknowledgeChainVerified(false);
      setUndoPreview(null);
      setPostError('');
      if (data && !data.classificationAvailable && data.statement?.status === 'ready_for_review') {
        await handleClassifyStatement(statementId);
      }
    } catch {
      setExtractErrors((prev) => ({
        ...prev,
        [statementId]: 'Network error while loading preview.',
      }));
    } finally {
      setExtractBusyId(null);
    }
  };

  const handleLoadPostPreview = async (statementId) => {
    if (!statementId) return;
    setPostPreviewBusy(true);
    setPostError('');
    setAcknowledgeChainVerified(false);
    setUndoPreview(null);
    try {
      const res = await apiClient.get(`/api/statements/${statementId}/post-preview`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPostError(json.message || 'Could not compute dry-run posting preview.');
        return;
      }
      setPostPreview(json.data || null);
    } catch {
      setPostError('Network error while loading dry-run posting preview.');
    } finally {
      setPostPreviewBusy(false);
    }
  };

  const handlePostToLedger = async (statementId) => {
    if (!statementId) return;
    setPostBusy(true);
    setPostError('');
    try {
      const payload = postPreview?.requiresChainAcknowledgement
        ? { acknowledgeChainVerified: Boolean(acknowledgeChainVerified) }
        : {};
      const res = await apiClient.post(`/api/statements/${statementId}/post`, payload);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPostError(json.message || 'Could not post statement to ledger.');
        return;
      }
      setUploadBanner(json.message || 'Statement posted to ledger.');
      setPostPreview(null);
      setAcknowledgeChainVerified(false);
      setUndoPreview(null);
      const prevRes = await apiClient.get(`/api/statements/${statementId}/preview`);
      const prevJson = await prevRes.json().catch(() => ({}));
      if (prevRes.ok && prevJson.data) {
        setActivePreview(prevJson.data);
      }
      await loadBankAccountsAndStatements();
      window.dispatchEvent(new Event('sts_data_updated'));
    } catch {
      setPostError('Network error while posting statement to ledger.');
    } finally {
      setPostBusy(false);
    }
  };

  const handleLoadUndoPreview = async (statementId) => {
    if (!statementId) return;
    setUndoBusy(true);
    setPostError('');
    try {
      const res = await apiClient.get(`/api/statements/${statementId}/undo-preview`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPostError(json.message || 'Could not load undo impact preview.');
        return;
      }
      setUndoPreview(json.data || null);
    } catch {
      setPostError('Network error while checking undo impact.');
    } finally {
      setUndoBusy(false);
    }
  };

  const handleConfirmUndoImport = async (statementId) => {
    if (!statementId) return;
    setUndoBusy(true);
    setPostError('');
    try {
      const res = await apiClient.post(`/api/statements/${statementId}/undo`, {
        confirm: true,
        importJobId: undoPreview?.importJobId || null,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPostError(json.message || 'Could not undo posted import.');
        return;
      }
      setUploadBanner(json.message || 'Posted import undone.');
      setUndoPreview(null);
      setPostPreview(null);
      setDeleteErrors((prev) => {
        if (!prev[statementId]) return prev;
        const next = { ...prev };
        delete next[statementId];
        return next;
      });
      if (cardUndoPreview?.statementId === statementId) {
        setCardUndoPreview(null);
      }
      const prevRes = await apiClient.get(`/api/statements/${statementId}/preview`);
      const prevJson = await prevRes.json().catch(() => ({}));
      if (prevRes.ok && prevJson.data) {
        setActivePreview(prevJson.data);
      }
      await loadBankAccountsAndStatements();
      window.dispatchEvent(new Event('sts_data_updated'));
    } catch {
      setPostError('Network error while undoing posted import.');
    } finally {
      setUndoBusy(false);
    }
  };

  const handleRowQuickAction = async (row, body) => {
    if (!activePreview?.statement?.id) return;
    setRowSaveBusy(true);
    setRowSaveError('');
    setPostPreview(null);
    try {
      const res = await apiClient.patch(
        `/api/statements/${activePreview.statement.id}/rows/${row.id}`,
        body
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRowSaveError(json.message || 'Could not update row.');
        return;
      }
      if (json.preview) {
        setActivePreview(json.preview);
      }
    } catch {
      setRowSaveError('Network error while updating row.');
    } finally {
      setRowSaveBusy(false);
    }
  };

  const handleStartRowEdit = (row) => {
    setEditingRowId(row.id);
    setEditFlowType(row.suggestedType || (row.direction === 'credit' ? 'additional_income' : 'additional_expense'));
    setEditCategory(row.suggestedCategory || 'General');
    setRememberPayee(false);
    setRowSaveError('');
  };

  const handleSaveRowEdit = async (row) => {
    if (!activePreview?.statement?.id) return;
    const applyToSimilar = Boolean(rememberPayee);
    const confirmSaveRule = Boolean(rememberPayee);

    setRowSaveBusy(true);
    setRowSaveError('');
    try {
      const res = await apiClient.patch(
        `/api/statements/${activePreview.statement.id}/rows/${row.id}`,
        {
          suggestedType: editFlowType,
          suggestedCategory: editCategory,
          applyToSimilar,
          confirmSaveRule,
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRowSaveError(json.message || 'Could not update row classification.');
        return;
      }
      if (json.preview) {
        setActivePreview(json.preview);
        if (Array.isArray(json.preview.categoryRules)) {
          setCategoryRules(json.preview.categoryRules);
        }
      }
      if (json.savedRule) {
        setUploadBanner(
          `Remembered "${json.savedRule.displayLabel || json.savedRule.patternValue}" → ${json.savedRule.assignedCategory} (applied to ${json.updatedSimilarCount} additional row(s) across statements).`
        );
      }
      setEditingRowId(null);
      setRememberPayee(false);
    } catch {
      setRowSaveError('Network error while saving row edit.');
    } finally {
      setRowSaveBusy(false);
    }
  };

  const handleApplyUncategorisedGroup = async (group) => {
    if (!activePreview?.statement?.id || !group?.sampleRowId) return;
    const defaultType = group.direction === 'credit' ? 'additional_income' : 'additional_expense';
    const current = groupEdits[group.groupKey] || {};
    const suggestedType = current.suggestedType || defaultType;
    const suggestedCategory = current.suggestedCategory || 'General';
    const remember = Boolean(current.rememberPayee);

    setGroupBusyKey(group.groupKey);
    setRowSaveError('');
    try {
      const payload = remember
        ? {
            suggestedType,
            suggestedCategory,
            applyToSimilar: true,
            confirmSaveRule: true,
          }
        : {
            suggestedType,
            suggestedCategory,
            applyToRowIds: group.rowIds,
            applyToSimilar: false,
          };

      const res = await apiClient.patch(
        `/api/statements/${activePreview.statement.id}/rows/${group.sampleRowId}`,
        payload
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRowSaveError(json.message || 'Could not update payee group.');
        return;
      }
      if (json.preview) {
        setActivePreview(json.preview);
        if (Array.isArray(json.preview.categoryRules)) {
          setCategoryRules(json.preview.categoryRules);
        }
      }
      setUploadBanner(
        json.savedRule
          ? `Remembered "${json.savedRule.displayLabel}" → ${suggestedCategory} across statements.`
          : `Updated ${group.rowCount} row(s) for ${group.displayName} → ${suggestedCategory}.`
      );
      setGroupEdits((prev) => {
        const next = { ...prev };
        delete next[group.groupKey];
        return next;
      });
    } catch {
      setRowSaveError('Network error while updating payee group.');
    } finally {
      setGroupBusyKey(null);
    }
  };

  const handleDeleteCategoryRule = async (rule) => {
    if (!rule?.id) return;
    setRuleDeleteBusyId(rule.id);
    setRowSaveError('');
    try {
      const res = await apiClient.delete(`/api/statements/rules/${rule.id}`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRowSaveError(json.message || 'Could not delete rule.');
        return;
      }
      setCategoryRules((prev) => prev.filter((r) => r.id !== rule.id));
      if (activePreview?.statement?.id) {
        const prevRes = await apiClient.get(`/api/statements/${activePreview.statement.id}/preview`);
        const prevJson = await prevRes.json().catch(() => ({}));
        if (prevRes.ok && prevJson.data) {
          setActivePreview(prevJson.data);
          if (Array.isArray(prevJson.data.categoryRules)) {
            setCategoryRules(prevJson.data.categoryRules);
          }
        }
      }
      setUploadBanner(
        json.message || `Rule deleted (${json.data?.revertedRowCount || 0} row(s) returned to Uncategorised).`
      );
    } catch {
      setRowSaveError('Network error while deleting rule.');
    } finally {
      setRuleDeleteBusyId(null);
    }
  };

  const handleSeriesDecision = async (seriesId, action) => {
    if (!activePreview?.statement?.id) return;
    setSeriesBusyId(seriesId);
    try {
      const res = await apiClient.post(
        `/api/statements/recurring-series/${seriesId}/${action}`,
        {}
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setUploadError(json.message || `Could not ${action} recurring series.`);
        return;
      }
      setUploadBanner(
        action === 'confirm'
          ? `Confirmed recurring series (${json.series?.displayName || ''}).`
          : `Rejected recurring series (${json.series?.displayName || ''}); rows kept as additional.`
      );
      // Reload current statement preview to reflect confirmed/rejected series on rows
      const prevRes = await apiClient.get(`/api/statements/${activePreview.statement.id}/preview`);
      const prevJson = await prevRes.json().catch(() => ({}));
      if (prevRes.ok && prevJson.data) {
        setActivePreview(prevJson.data);
      }
    } catch {
      setUploadError(`Network error while updating recurring series.`);
    } finally {
      setSeriesBusyId(null);
    }
  };

  const handleToggleCreditCardStatements = async (card) => {
    if (!activePreview?.statement?.id || !card?.cardKey) return;
    setCcCardBusyKey(card.cardKey);
    setUploadError('');
    try {
      const res = await apiClient.patch(
        `/api/statements/${activePreview.statement.id}/credit-cards/${encodeURIComponent(card.cardKey)}`,
        {
          statementsUploaded: !card.statementsUploaded,
          cardLabel: card.cardLabel,
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setUploadError(json.message || 'Could not update credit card treatment.');
        return;
      }
      if (json.preview) {
        setActivePreview(json.preview);
      }
      if (json.message) {
        setUploadBanner(json.message);
      }
    } catch {
      setUploadError('Network error while updating credit card treatment.');
    } finally {
      setCcCardBusyKey(null);
    }
  };

  const handleRetryJob = async () => {
    if (!activeJob?.id) return;
    setRetryBusy(true);
    setUploadError('');
    try {
      const res = await apiClient.post(`/api/statements/jobs/${activeJob.id}/retry`, {});
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setUploadError(json.message || 'Retry failed.');
        return;
      }
      setActiveJob(json.data || null);
      setUploadBanner(json.message || 'Job re-verified. Ready for extraction.');
      await loadBankAccountsAndStatements();
    } catch {
      setUploadError('Network error while retrying job.');
    } finally {
      setRetryBusy(false);
    }
  };

  const handleCardLoadUndoPreview = async (statementId) => {
    if (!statementId) return;
    setCardUndoBusyId(statementId);
    try {
      const res = await apiClient.get(`/api/statements/${statementId}/undo-preview`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg =
          res.status >= 400 && res.status < 500 && typeof json.message === 'string'
            ? json.message
            : 'Could not check undo details right now. Please try again.';
        setDeleteErrors((prev) => ({
          ...prev,
          [statementId]: { message: msg, canUndo: false },
        }));
        return;
      }
      const data = json.data || {};
      if (!data.canUndo) {
        setDeleteErrors((prev) => ({
          ...prev,
          [statementId]: {
            message: 'No active posted import found to undo for this statement.',
            canUndo: false,
          },
        }));
        return;
      }
      setCardUndoPreview({ statementId, ...data });
    } catch {
      setDeleteErrors((prev) => ({
        ...prev,
        [statementId]: {
          message: 'Network error while checking undo details.',
          canUndo: false,
        },
      }));
    } finally {
      setCardUndoBusyId(null);
    }
  };

  const handleCardConfirmUndo = async (statementId) => {
    if (!statementId) return;
    setCardUndoBusyId(statementId);
    try {
      const res = await apiClient.post(`/api/statements/${statementId}/undo`, {
        confirm: true,
        importJobId:
          cardUndoPreview?.statementId === statementId ? cardUndoPreview.importJobId || null : null,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg =
          res.status >= 400 && res.status < 500 && typeof json.message === 'string'
            ? json.message
            : 'Could not undo posted import right now. Please try again.';
        setDeleteErrors((prev) => ({
          ...prev,
          [statementId]: { message: msg, canUndo: true },
        }));
        return;
      }
      setCardUndoPreview(null);
      setDeleteErrors((prev) => {
        const next = { ...prev };
        delete next[statementId];
        return next;
      });
      setUploadBanner(json.message || 'Posted import undone. You can now delete this statement.');
      if (activePreview?.statement?.id === statementId) {
        setUndoPreview(null);
        setPostPreview(null);
        const prevRes = await apiClient.get(`/api/statements/${statementId}/preview`);
        const prevJson = await prevRes.json().catch(() => ({}));
        if (prevRes.ok && prevJson.data) {
          setActivePreview(prevJson.data);
        }
      }
      await loadBankAccountsAndStatements();
      window.dispatchEvent(new Event('sts_data_updated'));
    } catch {
      setDeleteErrors((prev) => ({
        ...prev,
        [statementId]: {
          message: 'Network error while undoing posted import.',
          canUndo: true,
        },
      }));
    } finally {
      setCardUndoBusyId(null);
    }
  };

  const handleDeleteStatement = async (statementId) => {
    setDeleteBusyId(statementId);
    setDeleteErrors((prev) => {
      if (!prev[statementId]) return prev;
      const next = { ...prev };
      delete next[statementId];
      return next;
    });
    try {
      const res = await apiClient.delete(`/api/statements/${statementId}`);
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatements((prev) => prev.filter((s) => s.id !== statementId));
        if (cardUndoPreview?.statementId === statementId) {
          setCardUndoPreview(null);
        }
        if (activePreview?.statement?.id === statementId) {
          setActivePreview(null);
          setPostPreview(null);
          setUndoPreview(null);
          setPostError('');
        }
        setUploadBanner('Statement deleted.');
        return;
      }

      if (res.status === 409 && json.error === 'STATEMENT_HAS_POSTED_ROWS') {
        setDeleteErrors((prev) => ({
          ...prev,
          [statementId]: {
            message:
              json.message ||
              'This statement was posted to your ledger. Undo the import first, then delete it.',
            canUndo: Boolean(json.details?.canUndo ?? true),
            postedRowsCount: Number(json.details?.postedRowsCount || 0),
          },
        }));
        return;
      }

      const safeMessage =
        res.status >= 400 && res.status < 500 && typeof json.message === 'string' && json.message.trim()
          ? json.message
          : 'Could not delete statement right now. Please try again.';
      setDeleteErrors((prev) => ({
        ...prev,
        [statementId]: { message: safeMessage, canUndo: false },
      }));
    } catch {
      setDeleteErrors((prev) => ({
        ...prev,
        [statementId]: {
          message: 'Network error while deleting statement.',
          canUndo: false,
        },
      }));
    } finally {
      setDeleteBusyId(null);
    }
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-sm flex flex-col justify-between transition-all duration-200 relative overflow-hidden">
      <div>
        {/* Card Header */}
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center space-x-3.5">
            <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 flex-shrink-0">
              <UploadCloud className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                  Upload Last 12 Months Bank Statement
                </h3>
                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Local Deterministic Extraction &amp; Classification (Review Only)</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                CSV, XLS, XLSX &amp; digital PDF processed locally • Scanned PDFs &amp; photos await AI phase • Max 25 MB/file, 120 pages
              </p>
            </div>
          </div>
        </div>

        {/* Supported Format Pills */}
        <div className="flex flex-wrap items-center gap-2 mt-4 text-xs">
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border border-slate-200 dark:border-slate-700 text-[11px]">
            <FileText className="w-3.5 h-3.5" />
            <span>Digital PDF (Unlocked / Password)</span>
          </span>
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border border-slate-200 dark:border-slate-700 text-[11px]">
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>CSV / XLS / XLSX</span>
          </span>
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-semibold border border-slate-200 dark:border-slate-700 text-[11px]">
            <ImageIcon className="w-3.5 h-3.5" />
            <span>JPG / PNG / HEIC (Upload stored; AI OCR later)</span>
          </span>
        </div>

        {/* Bank Account Selector & Inline Add */}
        <div className="mt-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center space-x-1.5">
              <Landmark className="w-3.5 h-3.5 text-emerald-500" />
              <span>Bank Account (Last 4 Digits Only)</span>
            </label>
            <button
              type="button"
              onClick={() => {
                setShowAddAccount((v) => !v);
                setAccountError('');
              }}
              className="inline-flex items-center space-x-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>{showAddAccount ? 'Cancel' : 'Add Bank Account'}</span>
            </button>
          </div>

          <select
            value={selectedBankAccountId}
            onChange={(e) => setSelectedBankAccountId(e.target.value)}
            aria-label="Select bank account"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b101c] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="">-- Optional: Select bank account --</option>
            {bankAccounts.map((acct) => (
              <option key={acct.id} value={acct.id}>
                {acct.bankName} •••• {acct.accountLast4} ({acct.accountType})
              </option>
            ))}
          </select>

          {showAddAccount && (
            <form onSubmit={handleSaveBankAccount} className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              <input
                type="text"
                placeholder="Bank name (e.g. HDFC Bank)"
                value={newBankName}
                onChange={(e) => setNewBankName(e.target.value)}
                maxLength={120}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b101c] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                inputMode="numeric"
                placeholder="Last 4 digits (e.g. 1234)"
                value={newLast4}
                onChange={(e) => setNewLast4(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
                maxLength={4}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b101c] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-mono"
              />
              <div className="flex gap-1.5">
                <select
                  value={newAccountType}
                  onChange={(e) => setNewAccountType(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b101c] px-2 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="savings">Savings</option>
                  <option value="current">Current</option>
                  <option value="credit_card">Credit Card</option>
                  <option value="wallet">Wallet</option>
                </select>
                <button
                  type="submit"
                  disabled={accountSaving}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {accountSaving ? 'Saving...' : 'Add'}
                </button>
              </div>
              {accountError && (
                <p className="sm:col-span-3 text-[11px] text-rose-600 dark:text-rose-400">
                  {accountError}
                </p>
              )}
            </form>
          )}
        </div>

        {/* Interactive Dropzone */}
        <div className="mt-4">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={ACCEPTED_FILE_EXTENSIONS.join(',')}
            onChange={(e) => {
              addFilesToQueue(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
            id="bank-statement-upload"
          />

          <div
            onClick={() => fileInputRef.current?.click()}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
            className={`relative cursor-pointer rounded-2xl border-2 border-dashed p-5 sm:p-6 text-center flex flex-col items-center justify-center transition-all ${
              dragActive
                ? 'border-emerald-500 bg-emerald-500/10'
                : 'border-slate-300 dark:border-slate-700 hover:border-emerald-500/60 bg-slate-50/70 dark:bg-slate-900/50'
            }`}
          >
            <div className="p-3 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mb-2.5 border border-emerald-500/20">
              <UploadCloud className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
              Drop bank statements here or click to browse
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Supports PDF, JPG, PNG, HEIC, CSV, XLS, XLSX
            </p>
          </div>
        </div>

        {/* Selected Queue */}
        {selectedFiles.length > 0 && (
          <div className="mt-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
              <span>Selected ({selectedFiles.length} file{selectedFiles.length > 1 ? 's' : ''})</span>
              <button
                type="button"
                onClick={() => setSelectedFiles([])}
                className="text-[11px] text-slate-500 hover:text-rose-500 cursor-pointer"
              >
                Clear all
              </button>
            </div>

            <div className="max-h-32 overflow-y-auto space-y-1.5">
              {selectedFiles.map((f, idx) => (
                <div
                  key={`${f.name}-${idx}`}
                  className="flex items-center justify-between text-xs bg-white dark:bg-[#0b101c] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800"
                >
                  <span className="truncate font-medium text-slate-800 dark:text-slate-200 pr-2">
                    {f.name} ({formatBytes(f.size)})
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveQueuedFile(idx)}
                    className="text-slate-400 hover:text-rose-500 cursor-pointer"
                    aria-label={`Remove ${f.name}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {photoCount > 1 && (
              <label className="flex items-center space-x-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={groupPhotos}
                  onChange={(e) => setGroupPhotos(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span>Group all {photoCount} photos into one multi-page statement</span>
              </label>
            )}

            {hasPdfSelected && (
              <div className="flex items-center space-x-2">
                <Lock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                <input
                  type="password"
                  value={pdfPassword}
                  onChange={(e) => setPdfPassword(e.target.value)}
                  placeholder="Optional PDF password (kept in memory only)"
                  autoComplete="off"
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b101c] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
            )}

            <button
              type="button"
              onClick={handleUpload}
              disabled={uploading}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition disabled:opacity-50 cursor-pointer"
            >
              {uploading ? 'Validating & Encrypting...' : 'Upload & Encrypt Statement(s)'}
            </button>
          </div>
        )}

        {/* Error / Status Feedback */}
        {uploadError && (
          <div className="mt-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start space-x-2 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{uploadError}</span>
          </div>
        )}

        {uploadBanner && (
          <div className="mt-3 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-1 text-xs text-emerald-800 dark:text-emerald-200">
            <div className="flex items-center space-x-1.5 font-bold">
              <Info className="w-4 h-4 flex-shrink-0" />
              <span>Statement Status</span>
            </div>
            <p className="text-[11px] opacity-95">{uploadBanner}</p>
          </div>
        )}

        {/* Active Import Job Status */}
        {activeJob && (
          <div className="mt-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
            <div>
              <span className="font-bold text-slate-800 dark:text-slate-200">
                Job Status:{' '}
                <span className="uppercase font-mono text-emerald-600 dark:text-emerald-400">
                  {activeJob.status}
                </span>
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {activeJob.totalStatements} statement(s) • {activeJob.totalPages} page(s) •{' '}
                {formatBytes(activeJob.totalBytes)}
              </p>
            </div>
            {(activeJob.status === 'failed' || activeJob.status === 'awaiting_password') && (
              <button
                type="button"
                onClick={handleRetryJob}
                disabled={retryBusy}
                className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-[11px] cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${retryBusy ? 'animate-spin' : ''}`} />
                <span>Retry</span>
              </button>
            )}
          </div>
        )}

        {/* Uploaded Statements List */}
        {statements.length > 0 && (
          <div className="mt-4 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Uploaded Statements ({statements.length})
            </p>
            <div className="max-h-60 overflow-y-auto space-y-2">
              {statements.map((stmt) => {
                const isImageType = ['jpg', 'png', 'heic', 'photo_group'].includes(stmt.fileFormat);
                const canExtract =
                  stmt.storageAvailable &&
                  stmt.status !== 'needs_password' &&
                  stmt.status !== 'confirmed' &&
                  stmt.status !== 'partially_confirmed';

                return (
                  <div
                    key={stmt.id}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 dark:text-slate-100 truncate">
                          {stmt.originalFilename}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {stmt.fileFormat.toUpperCase()} • {stmt.pageCount} page(s) •{' '}
                          {formatBytes(stmt.fileSizeBytes)}
                          {stmt.bankName
                            ? ` • ${stmt.bankName} •••• ${stmt.accountLast4 || '----'}`
                            : ''}
                          {stmt.rowCountExtracted > 0
                            ? ` • ${stmt.rowCountExtracted} rows`
                            : ''}
                        </p>
                      </div>
                      <div className="flex items-center space-x-1.5 flex-shrink-0">
                        {(stmt.status === 'ready_for_review' ||
                          stmt.status === 'confirmed' ||
                          stmt.status === 'partially_confirmed') && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              stmt.reconciliationStatus === 'verified'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                                : stmt.reconciliationStatus === 'chain_verified'
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                                : stmt.reconciliationStatus === 'mismatch'
                                ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                                : 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30'
                            }`}
                            title={stmt.tailVerificationNote || stmt.openingVerificationNote || undefined}
                          >
                            {stmt.reconciliationStatus === 'verified'
                              ? 'Verified'
                              : stmt.reconciliationStatus === 'chain_verified'
                              ? 'Chain Verified'
                              : stmt.reconciliationStatus === 'mismatch'
                              ? 'Mismatch'
                              : 'Not Verifiable'}
                          </span>
                        )}

                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            stmt.status === 'confirmed'
                              ? 'bg-emerald-600 text-white'
                              : stmt.status === 'partially_confirmed'
                              ? 'bg-indigo-600 text-white'
                              : stmt.status === 'ready_for_review' || stmt.status === 'uploaded'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : stmt.status === 'needs_password'
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : stmt.status === 'ai_extraction_not_available'
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {stmt.status === 'uploaded' ? (
                            <span className="inline-flex items-center space-x-1">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Uploaded</span>
                            </span>
                          ) : stmt.status === 'confirmed' ? (
                            `Posted - ${stmt.rowCountConfirmed || 0} rows`
                          ) : stmt.status === 'partially_confirmed' ? (
                            `Partial - ${stmt.rowCountConfirmed || 0} posted`
                          ) : stmt.status === 'ready_for_review' ? (
                            stmt.classifiedAt ? 'Classified' : 'Extracted'
                          ) : stmt.status === 'ai_extraction_not_available' ? (
                            'AI Extraction Pending'
                          ) : stmt.status === 'needs_password' ? (
                            'Needs Password'
                          ) : (
                            stmt.status
                          )}
                        </span>

                        {(stmt.status === 'ready_for_review' ||
                          stmt.status === 'confirmed' ||
                          stmt.status === 'partially_confirmed') && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleLoadPreview(stmt.id)}
                              disabled={extractBusyId === stmt.id || classifyBusyId === stmt.id}
                              className="inline-flex items-center space-x-1 px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold cursor-pointer disabled:opacity-50"
                              title="Review extracted, classified & posted rows"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Review</span>
                            </button>
                            {stmt.status === 'ready_for_review' && (
                              <button
                                type="button"
                                onClick={() => handleClassifyStatement(stmt.id, { keepFilter: true })}
                                disabled={classifyBusyId === stmt.id || extractBusyId === stmt.id}
                                className="inline-flex items-center space-x-1 px-2 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[10px] font-bold cursor-pointer disabled:opacity-50"
                                title="Re-run deterministic classification (preserves your edits)"
                              >
                                <Sparkles className="w-3 h-3" />
                                <span>
                                  {classifyBusyId === stmt.id
                                    ? 'Classifying...'
                                    : stmt.classifiedAt
                                    ? 'Reclassify'
                                    : 'Classify'}
                                </span>
                              </button>
                            )}
                          </>
                        )}

                        {canExtract && stmt.status !== 'ai_extraction_not_available' && (
                          <button
                            type="button"
                            onClick={() => handleExtractStatement(stmt.id)}
                            disabled={extractBusyId === stmt.id}
                            className="inline-flex items-center space-x-1 px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold cursor-pointer disabled:opacity-50"
                            title={
                              isImageType
                                ? 'Check extraction support'
                                : 'Extract & classify transactions locally (review only)'
                            }
                          >
                            <Play className="w-3 h-3" />
                            <span>
                              {extractBusyId === stmt.id
                                ? 'Extracting...'
                                : stmt.status === 'ready_for_review'
                                ? 'Re-extract'
                                : 'Extract'}
                            </span>
                          </button>
                        )}

                        {(stmt.status === 'confirmed' ||
                          stmt.status === 'partially_confirmed' ||
                          stmt.rowCountConfirmed > 0) && (
                          <button
                            type="button"
                            onClick={() => handleCardLoadUndoPreview(stmt.id)}
                            disabled={cardUndoBusyId === stmt.id || deleteBusyId === stmt.id}
                            className="inline-flex items-center space-x-1 px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer disabled:opacity-50"
                            title="Undo posted ledger rows from this statement"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>{cardUndoBusyId === stmt.id ? 'Checking...' : 'Undo Import'}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDeleteStatement(stmt.id)}
                          disabled={deleteBusyId === stmt.id}
                          className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer disabled:opacity-50"
                          title="Delete uploaded statement"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {deleteErrors[stmt.id] && (
                      <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 flex flex-wrap items-center justify-between gap-2 text-[11px] text-rose-700 dark:text-rose-300">
                        <div className="flex items-start space-x-1.5 min-w-0 flex-1">
                          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                          <span>{deleteErrors[stmt.id].message}</span>
                        </div>
                        <div className="flex items-center space-x-1.5 flex-shrink-0">
                          {deleteErrors[stmt.id].canUndo && (
                            <button
                              type="button"
                              onClick={() => handleCardLoadUndoPreview(stmt.id)}
                              disabled={cardUndoBusyId === stmt.id}
                              className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>{cardUndoBusyId === stmt.id ? 'Checking...' : 'Undo Import'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteErrors((prev) => {
                                const next = { ...prev };
                                delete next[stmt.id];
                                return next;
                              })
                            }
                            className="p-0.5 text-rose-500 hover:text-rose-700 dark:hover:text-rose-200 cursor-pointer"
                            aria-label="Dismiss delete error"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}

                    {cardUndoPreview?.statementId === stmt.id && cardUndoPreview.canUndo && (
                      <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 flex flex-wrap items-center justify-between gap-2 text-[11px] text-rose-900 dark:text-rose-200">
                        <div className="space-y-0.5 min-w-0 flex-1">
                          <p className="font-bold">
                            Confirm Undo: remove {cardUndoPreview.rowsToRemove} posted row(s)
                            {cardUndoPreview.affectedMonths?.length > 0
                              ? ` across ${cardUndoPreview.affectedMonths.join(', ')}`
                              : ''}.
                          </p>
                          {cardUndoPreview.editedAfterPostingCount > 0 && (
                            <p className="font-semibold text-rose-700 dark:text-rose-300">
                              Warning: {cardUndoPreview.editedAfterPostingCount} edited row(s) will also be removed.
                            </p>
                          )}
                          {cardUndoPreview.linkedExternalRefundsCount > 0 && (
                            <p className="font-semibold text-amber-800 dark:text-amber-300">
                              Warning: {cardUndoPreview.linkedExternalRefundsCount} external refund(s) will be unlinked and flagged for review.
                            </p>
                          )}
                        </div>
                        <div className="flex items-center space-x-1.5 flex-shrink-0">
                          <button
                            type="button"
                            disabled={cardUndoBusyId === stmt.id}
                            onClick={() => handleCardConfirmUndo(stmt.id)}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer disabled:opacity-50"
                          >
                            {cardUndoBusyId === stmt.id ? 'Undoing...' : 'Confirm Undo'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setCardUndoPreview(null)}
                            className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[10px] font-bold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {stmt.status === 'ai_extraction_not_available' && (
                      <p className="text-[11px] text-amber-700 dark:text-amber-300 flex items-center space-x-1">
                        <Info className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>AI extraction not available yet for scanned PDFs or photos.</span>
                      </p>
                    )}

                    {stmt.status === 'needs_password' && (
                      <div className="flex flex-col gap-1 pt-1">
                        <div className="flex items-center gap-2">
                          <input
                            type="password"
                            value={unlockPasswords[stmt.id] || ''}
                            onChange={(e) =>
                              setUnlockPasswords((prev) => ({
                                ...prev,
                                [stmt.id]: e.target.value,
                              }))
                            }
                            placeholder="Enter PDF password to unlock"
                            autoComplete="off"
                            className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b101c] px-2.5 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleUnlockStatement(stmt.id)}
                            disabled={unlockBusyId === stmt.id}
                            className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                          >
                            {unlockBusyId === stmt.id ? 'Checking...' : 'Unlock'}
                          </button>
                        </div>
                        {unlockErrors[stmt.id] && (
                          <p className="text-[11px] text-rose-600 dark:text-rose-400">
                            {unlockErrors[stmt.id]}
                          </p>
                        )}
                      </div>
                    )}

                    {extractPromptIds[stmt.id] && stmt.status !== 'needs_password' && (
                      <div className="flex flex-col gap-1 pt-1">
                        <div className="flex items-center gap-2">
                          <input
                            type="password"
                            value={extractPasswords[stmt.id] || ''}
                            onChange={(e) =>
                              setExtractPasswords((prev) => ({
                                ...prev,
                                [stmt.id]: e.target.value,
                              }))
                            }
                            placeholder="Re-enter PDF password for extraction (in memory only)"
                            autoComplete="off"
                            className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b101c] px-2.5 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleExtractStatement(stmt.id, extractPasswords[stmt.id] || '')
                            }
                            disabled={extractBusyId === stmt.id}
                            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                          >
                            {extractBusyId === stmt.id ? 'Extracting...' : 'Unlock & Extract'}
                          </button>
                        </div>
                      </div>
                    )}

                    {extractErrors[stmt.id] && (
                      <p className="text-[11px] text-rose-600 dark:text-rose-400">
                        {extractErrors[stmt.id]}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Phase 3A / 4A Classification & Review Panel */}
        {activePreview && (
          <div className="mt-5 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-black text-slate-900 dark:text-slate-100">
                    Classification &amp; Review Preview: {activePreview.statement.originalFilename}
                  </h4>
                  <CheckStatusBadge status={activePreview.statement.reconciliationStatus} />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Method: {activePreview.statement.extractionMethod || '—'} • Order:{' '}
                  {activePreview.statement.detectedOrder || '—'} • Period:{' '}
                  {activePreview.statement.periodStart && activePreview.statement.periodEnd
                    ? `${activePreview.statement.periodStart} to ${activePreview.statement.periodEnd}`
                    : 'Not declared in file metadata'}
                </p>
                {(activePreview.statement.tailVerificationNote ||
                  activePreview.statement.openingVerificationNote) && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold mt-0.5">
                    {[
                      activePreview.statement.openingVerificationNote,
                      activePreview.statement.tailVerificationNote,
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleClassifyStatement(activePreview.statement.id, { keepFilter: true })
                  }
                  disabled={classifyBusyId === activePreview.statement.id}
                  className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>
                    {classifyBusyId === activePreview.statement.id ? 'Reclassifying...' : 'Reclassify'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActivePreview(null)}
                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  aria-label="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className={`p-2.5 rounded-xl border text-[11px] flex flex-wrap items-center justify-between gap-2 ${
              activePreview.statement.status === 'confirmed'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-200'
            }`}>
              <div className="flex items-center space-x-2">
                <Info className="w-4 h-4 flex-shrink-0" />
                <span>
                  {activePreview.statement.status === 'confirmed'
                    ? `Posted - ${activePreview.statement.rowCountConfirmed || 0} rows landed in your Expense Tracker ledger.`
                    : activePreview.statement.status === 'partially_confirmed'
                    ? `Partially Posted - ${activePreview.statement.rowCountConfirmed || 0} rows posted. Unskip & resolve remaining rows to post them.`
                    : 'Review your classifications below, preview monthly ledger impact, then click Post to Ledger.'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activePreview.statement.status === 'confirmed' && (
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold">
                    Posted - {activePreview.statement.rowCountConfirmed || 0} rows
                  </span>
                )}
                {activePreview.statement.status !== 'confirmed' && (
                  <button
                    type="button"
                    disabled={postPreviewBusy || postBusy}
                    onClick={() => handleLoadPostPreview(activePreview.statement.id)}
                    className="inline-flex items-center space-x-1 px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{postPreviewBusy ? 'Loading Preview...' : 'Preview Posting'}</span>
                  </button>
                )}
                {(activePreview.statement.rowCountConfirmed > 0 ||
                  activePreview.statement.status === 'confirmed' ||
                  activePreview.statement.status === 'partially_confirmed') && (
                  <button
                    type="button"
                    disabled={undoBusy || postBusy}
                    onClick={() => handleLoadUndoPreview(activePreview.statement.id)}
                    className="inline-flex items-center space-x-1 px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{undoBusy ? 'Checking Undo...' : 'Undo Import'}</span>
                  </button>
                )}
              </div>
            </div>

            {postError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start space-x-2 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{postError}</span>
              </div>
            )}

            {/* Undo Confirmation Panel */}
            {undoPreview && undoPreview.canUndo && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-2.5 text-xs text-rose-900 dark:text-rose-200">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <p className="font-black">Confirm Undo Posted Import</p>
                    <p className="text-[11px]">
                      This will remove <strong>{undoPreview.rowsToRemove}</strong> posted row(s) from the ledger
                      {undoPreview.affectedMonths?.length > 0
                        ? ` across ${undoPreview.affectedMonths.join(', ')}`
                        : ''}.
                    </p>
                    {undoPreview.editedAfterPostingCount > 0 && (
                      <p className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                        Warning: {undoPreview.editedAfterPostingCount} posted row(s) were edited in the ledger after posting and will be removed.
                      </p>
                    )}
                    {undoPreview.linkedExternalRefundsCount > 0 && (
                      <p className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
                        Warning: {undoPreview.linkedExternalRefundsCount} refund(s) posted from other statements link to this import — they will be unlinked and flagged for review.
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      type="button"
                      disabled={undoBusy}
                      onClick={() => handleConfirmUndoImport(activePreview.statement.id)}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                    >
                      {undoBusy ? 'Undoing...' : 'Confirm Undo'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setUndoPreview(null)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Dry-run Monthly Posting Preview Panel */}
            {postPreview && (
              <div className="p-3.5 rounded-xl bg-white dark:bg-[#0b101c] border border-indigo-500/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h5 className="text-xs font-black text-slate-900 dark:text-slate-100">
                      Dry-Run Monthly Posting Preview
                    </h5>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {postPreview.rowsToPostCount} row(s) ready to post •{' '}
                      {postPreview.duplicatesWillSkipCount} duplicate(s) skipped •{' '}
                      {postPreview.skippedReviewCount} user-skipped
                      {postPreview.totals?.manualDuplicateWarnings > 0
                        ? ` • ${postPreview.totals.manualDuplicateWarnings} manual match warning(s)`
                        : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={
                        !postPreview.canPost ||
                        (postPreview.requiresChainAcknowledgement && !acknowledgeChainVerified) ||
                        postBusy
                      }
                      onClick={() => handlePostToLedger(activePreview.statement.id)}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {postBusy
                          ? 'Posting...'
                          : postPreview.alreadyPostedCount > 0
                          ? `Post Remaining (${postPreview.rowsToPostCount})`
                          : `Post to Ledger (${postPreview.rowsToPostCount})`}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPostPreview(null);
                        setAcknowledgeChainVerified(false);
                      }}
                      className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                      aria-label="Close posting preview"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {postPreview.requiresChainAcknowledgement && (
                  <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-200 space-y-1.5">
                    <p className="font-bold flex items-center space-x-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>
                        Chain Verified — {postPreview.tailVerificationNote || 'tail not independently verified'}
                        {postPreview.openingVerificationNote ? ` (${postPreview.openingVerificationNote})` : ''}
                      </span>
                    </p>
                    <p>
                      Every row&apos;s running balance chains mathematically, but nothing printed in this file independently confirms the final balance. Confirm the last row matches your bank statement before posting.
                    </p>
                    <label className="inline-flex items-center space-x-2 font-bold text-slate-900 dark:text-slate-100 cursor-pointer select-none pt-0.5">
                      <input
                        type="checkbox"
                        checked={acknowledgeChainVerified}
                        onChange={(e) => setAcknowledgeChainVerified(e.target.checked)}
                        className="rounded border-amber-400 text-amber-600"
                      />
                      <span>{postPreview.chainAcknowledgementLabel || 'I checked the last transaction'}</span>
                    </label>
                  </div>
                )}

                {Array.isArray(postPreview.blockingReasons) && postPreview.blockingReasons.length > 0 && (
                  <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-700 dark:text-rose-300 space-y-1">
                    <p className="font-bold">Posting Blocked:</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {postPreview.blockingReasons.map((reason, idx) => (
                        <li key={idx}>{reason}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {postPreview.months?.length > 0 && (
                  <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead className="bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300">
                        <tr>
                          <th className="py-1.5 px-2 font-bold">Month</th>
                          <th className="py-1.5 px-2 font-bold text-right">Rows</th>
                          <th className="py-1.5 px-2 font-bold text-right">Income</th>
                          <th className="py-1.5 px-2 font-bold text-right">Fixed Exp</th>
                          <th className="py-1.5 px-2 font-bold text-right">Addl Exp (NET)</th>
                          <th className="py-1.5 px-2 font-bold text-right">Refunds Netted</th>
                          <th className="py-1.5 px-2 font-bold text-right">Neutral Excl</th>
                          <th className="py-1.5 px-2 font-bold text-right">Dup Skip</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {postPreview.months.map((m) => (
                          <tr key={m.month}>
                            <td className="py-1.5 px-2 font-mono font-bold">{m.month}</td>
                            <td className="py-1.5 px-2 text-right font-mono">{m.rowsToPost}</td>
                            <td className="py-1.5 px-2 text-right font-mono text-emerald-600 dark:text-emerald-400">
                              {formatInrString(m.income)}
                            </td>
                            <td className="py-1.5 px-2 text-right font-mono text-rose-600 dark:text-rose-400">
                              {formatInrString(m.fixedExpense)}
                            </td>
                            <td className="py-1.5 px-2 text-right font-mono text-rose-600 dark:text-rose-400">
                              {formatInrString(m.additionalExpense)}
                            </td>
                            <td className="py-1.5 px-2 text-right font-mono text-cyan-600 dark:text-cyan-400">
                              {formatInrString(m.refundsCredited)}
                            </td>
                            <td className="py-1.5 px-2 text-right font-mono text-slate-500">
                              {formatInrString(m.neutralExcludedAmount)}
                            </td>
                            <td className="py-1.5 px-2 text-right font-mono text-slate-500">
                              {m.duplicatesWillSkip}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Summary KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-white dark:bg-[#0b101c] border border-slate-200 dark:border-slate-800">
                <p className="text-[10px] font-bold uppercase text-slate-400">Extracted Rows</p>
                <p className="font-black text-slate-900 dark:text-slate-100 mt-0.5">
                  {activePreview.statement.rowCountExtracted}
                  {filterCounts.needs_review > 0 && (
                    <span className="text-amber-600 dark:text-amber-400 text-[11px] ml-1">
                      ({filterCounts.needs_review} review)
                    </span>
                  )}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-[#0b101c] border border-slate-200 dark:border-slate-800">
                <p className="text-[10px] font-bold uppercase text-slate-400">Total Credits</p>
                <p className="font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {formatInrString(activePreview.statement.totalCredits)}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-[#0b101c] border border-slate-200 dark:border-slate-800">
                <p className="text-[10px] font-bold uppercase text-slate-400">Total Debits</p>
                <p className="font-black text-rose-600 dark:text-rose-400 mt-0.5">
                  {formatInrString(activePreview.statement.totalDebits)}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-[#0b101c] border border-slate-200 dark:border-slate-800">
                <p className="text-[10px] font-bold uppercase text-slate-400">Closing Balance</p>
                <p className="font-black text-slate-900 dark:text-slate-100 mt-0.5">
                  {formatInrString(activePreview.statement.closingBalance)}
                </p>
              </div>
            </div>

            {/* Account Month Coverage & Fixed Income Eligibility Note */}
            {activePreview.monthCoverage && (
              <div
                className={`p-3 rounded-xl border text-[11px] space-y-1.5 ${
                  activePreview.fixedIncomeStatus?.canDetermine
                    ? 'bg-emerald-500/5 border-emerald-500/25 text-slate-700 dark:text-slate-200'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">
                    Account Month Coverage: {activePreview.monthCoverage.coveredMonthsCount} month(s) uploaded
                    {activePreview.monthCoverage.coveredMonths?.length > 0 && (
                      <span className="font-normal opacity-85 ml-1.5">
                        ({activePreview.monthCoverage.coveredMonths[0]} to{' '}
                        {activePreview.monthCoverage.coveredMonths[
                          activePreview.monthCoverage.coveredMonths.length - 1
                        ]}
                        )
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-[10px] font-bold uppercase">
                    {activePreview.fixedIncomeStatus?.canDetermine
                      ? 'Fixed Income Analysis Active'
                      : `Need ${activePreview.monthCoverage.minMonthsForFixedIncome}+ Months`}
                  </span>
                </div>
                <p>{activePreview.fixedIncomeStatus?.message}</p>
              </div>
            )}

            {/* Credit Card Bill Payments Per-Card Toggle */}
            {activePreview.classificationAvailable &&
              Array.isArray(activePreview.creditCards) &&
              activePreview.creditCards.length > 0 && (
                <div className="p-3 rounded-xl bg-white dark:bg-[#0b101c] border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h5 className="text-xs font-black text-slate-900 dark:text-slate-100">
                        Credit Card Bill Payments ({activePreview.creditCards.length} card
                        {activePreview.creditCards.length > 1 ? 's' : ''})
                      </h5>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        Counted as Expense by default so spending is captured. Toggle ON for any card whose statements you also upload to avoid double counting.
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {activePreview.creditCards.map((card) => (
                      <div
                        key={card.cardKey}
                        className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-[11px]"
                      >
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-slate-900 dark:text-slate-100">
                              {card.cardLabel}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                card.statementsUploaded
                                  ? 'bg-slate-500/15 text-slate-700 dark:text-slate-300'
                                  : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                              }`}
                            >
                              {card.statementsUploaded
                                ? 'Neutral (CC Bill Payment)'
                                : 'Expense (Credit Card Bill)'}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            {card.rowCount} payment{card.rowCount > 1 ? 's' : ''} •{' '}
                            {formatInrString(card.totalAmount)}
                          </p>
                        </div>

                        <label className="inline-flex items-center space-x-2 cursor-pointer select-none">
                          <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                            Card statements also uploaded?
                          </span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={card.statementsUploaded}
                            aria-label={`Toggle statements uploaded for ${card.cardLabel}`}
                            disabled={
                              ccCardBusyKey === card.cardKey ||
                              Number(activePreview.statement.rowCountConfirmed || 0) > 0 ||
                              activePreview.statement.status === 'confirmed' ||
                              activePreview.statement.status === 'partially_confirmed'
                            }
                            onClick={() => handleToggleCreditCardStatements(card)}
                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                              card.statementsUploaded
                                ? 'bg-emerald-600'
                                : 'bg-slate-300 dark:bg-slate-700'
                            }`}
                          >
                            <span
                              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                                card.statementsUploaded ? 'translate-x-4' : 'translate-x-1'
                              }`}
                            />
                          </button>
                        </label>
                      </div>
                    ))}
                    {(Number(activePreview.statement.rowCountConfirmed || 0) > 0 ||
                      activePreview.statement.status === 'confirmed' ||
                      activePreview.statement.status === 'partially_confirmed') && (
                      <p className="text-[10px] text-amber-700 dark:text-amber-300 font-semibold">
                        Undo the import to change this, then post again.
                      </p>
                    )}
                  </div>
                </div>
              )}

            {/* Fixed Income & Fixed Expenses Cards with Confirm / Reject */}
            {activePreview.classificationAvailable && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {/* Fixed Income Card */}
                <div className="p-3 rounded-xl bg-white dark:bg-[#0b101c] border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <h5 className="text-xs font-black text-slate-900 dark:text-slate-100">
                      Detected Fixed Income ({activePreview.recurringSeries?.fixedIncome?.length || 0})
                    </h5>
                    <span className="text-[10px] font-semibold text-slate-400">
                      Per-Account ≥ 70% &amp; 3+ months
                    </span>
                  </div>

                  {(!activePreview.recurringSeries?.fixedIncome ||
                    activePreview.recurringSeries.fixedIncome.length === 0) ? (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {activePreview.fixedIncomeStatus?.canDetermine
                        ? 'No recurring fixed income series detected on this account yet.'
                        : 'Cannot be decided yet — upload at least 3 months of statements for this account.'}
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {activePreview.recurringSeries.fixedIncome.map((s) => (
                        <div
                          key={s.id}
                          className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-[11px] space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-slate-900 dark:text-slate-100">
                                  {s.displayName}
                                </span>
                                <SeriesStatusBadge status={s.reviewStatus} />
                              </div>
                              <p className="text-slate-500 dark:text-slate-400">
                                {formatInrString(s.expectedAmount)} • {s.cadence} • {s.occurrenceCount} month(s)
                                {s.expectedDayOfMonth ? ` • around day ${s.expectedDayOfMonth}` : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <button
                                type="button"
                                onClick={() => handleSeriesDecision(s.id, 'confirm')}
                                disabled={seriesBusyId === s.id || s.reviewStatus === 'confirmed'}
                                className="inline-flex items-center space-x-0.5 px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold cursor-pointer disabled:opacity-40"
                              >
                                <Check className="w-3 h-3" />
                                <span>Confirm</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSeriesDecision(s.id, 'reject')}
                                disabled={seriesBusyId === s.id || s.reviewStatus === 'rejected'}
                                className="inline-flex items-center space-x-0.5 px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer disabled:opacity-40"
                              >
                                <X className="w-3 h-3" />
                                <span>Reject</span>
                              </button>
                            </div>
                          </div>

                          {s.metadata?.stepChange && (
                            <p className="text-[10px] text-emerald-700 dark:text-emerald-300 font-semibold">
                              Raise detected: {formatInrString(s.metadata.stepChange.previousAmount)} →{' '}
                              {formatInrString(s.metadata.stepChange.newAmount)} from{' '}
                              {s.metadata.stepChange.effectiveMonth} (+{s.metadata.stepChange.changePct}%)
                            </p>
                          )}
                          {Array.isArray(s.metadata?.lateOccurrences) && s.metadata.lateOccurrences.length > 0 && (
                            <p className="text-[10px] text-amber-700 dark:text-amber-300">
                              Late outlier(s):{' '}
                              {s.metadata.lateOccurrences
                                .map((l) => `${l.month} (+${l.delayDays}d)`)
                                .join(', ')}
                            </p>
                          )}
                          {Array.isArray(s.metadata?.gapReasons) && s.metadata.gapReasons.length > 0 && (
                            <p className="text-[10px] text-amber-700 dark:text-amber-300">
                              Below auto-threshold: {s.metadata.gapReasons.join(', ')}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Fixed Expenses Card */}
                <div className="p-3 rounded-xl bg-white dark:bg-[#0b101c] border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <h5 className="text-xs font-black text-slate-900 dark:text-slate-100">
                      Detected Fixed Expenses &amp; Bills ({activePreview.recurringSeries?.fixedExpenses?.length || 0})
                    </h5>
                    <span className="text-[10px] font-semibold text-slate-400">
                      Rent / EMI / NACH / Subscriptions / Utilities
                    </span>
                  </div>

                  {(!activePreview.recurringSeries?.fixedExpenses ||
                    activePreview.recurringSeries.fixedExpenses.length === 0) ? (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      No recurring fixed expenses or variable bills detected on this account yet.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {activePreview.recurringSeries.fixedExpenses.map((s) => (
                        <div
                          key={s.id}
                          className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-[11px] space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-slate-900 dark:text-slate-100">
                                  {s.displayName}
                                </span>
                                <SeriesStatusBadge status={s.reviewStatus} />
                                {s.amountVariability === 'variable_amount' && (
                                  <span className="px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-700 dark:text-violet-300 text-[10px] font-bold">
                                    Fixed, variable amount
                                  </span>
                                )}
                              </div>
                              <p className="text-slate-500 dark:text-slate-400">
                                ~{formatInrString(s.expectedAmount)} • {s.cadence} • {s.category} •{' '}
                                {s.occurrenceCount}x
                              </p>
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <button
                                type="button"
                                onClick={() => handleSeriesDecision(s.id, 'confirm')}
                                disabled={seriesBusyId === s.id || s.reviewStatus === 'confirmed'}
                                className="inline-flex items-center space-x-0.5 px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold cursor-pointer disabled:opacity-40"
                              >
                                <Check className="w-3 h-3" />
                                <span>Confirm</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSeriesDecision(s.id, 'reject')}
                                disabled={seriesBusyId === s.id || s.reviewStatus === 'rejected'}
                                className="inline-flex items-center space-x-0.5 px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer disabled:opacity-40"
                              >
                                <X className="w-3 h-3" />
                                <span>Reject</span>
                              </button>
                            </div>
                          </div>

                          {s.metadata?.priceChange && (
                            <p className="text-[10px] text-amber-700 dark:text-amber-300 font-semibold">
                              Subscription price change: {formatInrString(s.metadata.priceChange.previousAmount)} →{' '}
                              {formatInrString(s.metadata.priceChange.newAmount)} from{' '}
                              {s.metadata.priceChange.effectiveMonth} (
                              {s.metadata.priceChange.changePct > 0 ? '+' : ''}
                              {s.metadata.priceChange.changePct}%)
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Honest Verification Checks */}
            {activePreview.statement.reconciliationDetails?.checks && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Verification Checks (Honest Statement Proof)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Object.entries(activePreview.statement.reconciliationDetails.checks).map(
                    ([key, chk]) => (
                      <div
                        key={key}
                        className="p-2.5 rounded-xl bg-white dark:bg-[#0b101c] border border-slate-200 dark:border-slate-800 text-[11px] space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            {CHECK_LABELS[key] || key}
                          </span>
                          <CheckStatusBadge status={chk.status} />
                        </div>
                        <p className="text-slate-500 dark:text-slate-400">{chk.reason}</p>
                      </div>
                    )
                  )}
                </div>
              </div>
            )}

            {/* Month-wise Breakdown */}
            {activePreview.monthSummaries?.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Month-Wise Coverage
                </p>
                <div className="flex flex-wrap gap-2">
                  {activePreview.monthSummaries.map((ms) => (
                    <div
                      key={ms.month}
                      className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0b101c] border border-slate-200 dark:border-slate-800 text-[11px]"
                    >
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {ms.month}
                      </span>{' '}
                      <span className="text-slate-500">({ms.totalCount} rows)</span>
                      <span className="ml-2 text-emerald-600 dark:text-emerald-400">
                        +{formatInrString(ms.totalCredits)}
                      </span>
                      <span className="ml-1.5 text-rose-600 dark:text-rose-400">
                        -{formatInrString(ms.totalDebits)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Grouped Uncategorised Payees (sorted by total amount desc) */}
            {activePreview.classificationAvailable &&
              Array.isArray(activePreview.uncategorisedGroups) &&
              activePreview.uncategorisedGroups.length > 0 && (
                <div className="p-3 rounded-xl bg-white dark:bg-[#0b101c] border border-amber-500/30 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h5 className="text-xs font-black text-slate-900 dark:text-slate-100">
                        Uncategorised Payees ({activePreview.uncategorisedGroups.length} group
                        {activePreview.uncategorisedGroups.length > 1 ? 's' : ''})
                      </h5>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        Grouped by payee and sorted by total spend. One choice updates every matching row.
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {activePreview.uncategorisedGroups.map((group) => {
                      const defaultType =
                        group.direction === 'credit' ? 'additional_income' : 'additional_expense';
                      const gState = groupEdits[group.groupKey] || {
                        suggestedType: defaultType,
                        suggestedCategory: 'General',
                        rememberPayee: false,
                      };
                      const isBusy = groupBusyKey === group.groupKey;

                      return (
                        <div
                          key={group.groupKey}
                          className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                              {group.displayName} - {group.rowCount} row{group.rowCount > 1 ? 's' : ''} -{' '}
                              {formatInrString(group.totalAmount)}
                            </div>
                            {group.vpaHandle && (
                              <div className="text-[10px] text-slate-400 font-mono truncate">
                                {group.vpaHandle}
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <select
                              value={gState.suggestedType}
                              onChange={(e) =>
                                setGroupEdits((prev) => ({
                                  ...prev,
                                  [group.groupKey]: { ...gState, suggestedType: e.target.value },
                                }))
                              }
                              aria-label={`Flow type for ${group.displayName}`}
                              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b101c] px-2 py-1 text-[10px]"
                            >
                              {FLOW_TYPE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>

                            <select
                              value={gState.suggestedCategory}
                              onChange={(e) =>
                                setGroupEdits((prev) => ({
                                  ...prev,
                                  [group.groupKey]: { ...gState, suggestedCategory: e.target.value },
                                }))
                              }
                              aria-label={`Category for ${group.displayName}`}
                              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b101c] px-2 py-1 text-[10px]"
                            >
                              {categoryOptions.map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>

                            <label className="inline-flex items-center space-x-1 text-[10px] font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none px-1">
                              <input
                                type="checkbox"
                                checked={Boolean(gState.rememberPayee)}
                                onChange={(e) =>
                                  setGroupEdits((prev) => ({
                                    ...prev,
                                    [group.groupKey]: { ...gState, rememberPayee: e.target.checked },
                                  }))
                                }
                                className="rounded border-slate-300"
                              />
                              <span>Remember this payee</span>
                            </label>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleApplyUncategorisedGroup(group)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              {isBusy ? 'Saving...' : 'Apply'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

            {/* My Rules (User-Confirmed Learn-From-Me Payee Rules) */}
            {(activePreview.categoryRules?.length > 0 || categoryRules.length > 0) && (
              <div className="p-3 rounded-xl bg-white dark:bg-[#0b101c] border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <h5 className="text-xs font-black text-slate-900 dark:text-slate-100">
                    My rules ({(activePreview.categoryRules || categoryRules).length})
                  </h5>
                  <span className="text-[10px] text-slate-400">
                    Applied across statements &amp; future uploads
                  </span>
                </div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {(activePreview.categoryRules || categoryRules).map((rule) => (
                    <div
                      key={rule.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-[11px]"
                    >
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                          {rule.displayLabel}
                        </span>
                        <span className="text-slate-400">→</span>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                          {rule.assignedCategory}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          ({rule.assignedType})
                        </span>
                        {typeof rule.appliedRowCount === 'number' && (
                          <span className="text-[10px] text-slate-400">
                            • {rule.appliedRowCount} row{rule.appliedRowCount === 1 ? '' : 's'}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={ruleDeleteBusyId === rule.id}
                        onClick={() => handleDeleteCategoryRule(rule)}
                        className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-[10px] font-bold cursor-pointer disabled:opacity-50"
                        title="Delete rule and return rule-assigned rows to Uncategorised"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{ruleDeleteBusyId === rule.id ? 'Deleting...' : 'Delete'}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Row Filter & Table */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-bold uppercase tracking-wider text-slate-400">
                  Classified Transactions ({filteredPreviewRows.length})
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { id: 'all', label: `All (${filterCounts.all})` },
                    { id: 'needs_review', label: `Needs Review (${filterCounts.needs_review})` },
                    { id: 'uncategorised', label: `Uncategorised (${filterCounts.uncategorised})` },
                    { id: 'flagged', label: `Flagged (${filterCounts.flagged})` },
                    { id: 'duplicates', label: `Duplicates (${filterCounts.duplicates})` },
                    { id: 'skipped', label: `Skipped (${filterCounts.skipped})` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPreviewFilter(tab.id)}
                      className={`px-2 py-0.5 rounded-md font-bold cursor-pointer ${
                        previewFilter === tab.id
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white dark:bg-[#0b101c] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {rowSaveError && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold">
                  {rowSaveError}
                </p>
              )}

              <div className="max-h-96 overflow-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b101c]">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800/95 text-slate-600 dark:text-slate-300 z-10">
                    <tr>
                      <th className="py-2 px-2.5 font-bold">Date</th>
                      <th className="py-2 px-2.5 font-bold">Channel</th>
                      <th className="py-2 px-2.5 font-bold">Counterparty</th>
                      <th className="py-2 px-2.5 font-bold text-right">Amount</th>
                      <th className="py-2 px-2.5 font-bold">Flow &amp; Nature</th>
                      <th className="py-2 px-2.5 font-bold">Category</th>
                      <th className="py-2 px-2.5 font-bold">Confidence &amp; Reason</th>
                      <th className="py-2 px-2.5 font-bold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredPreviewRows.slice(0, 250).map((row) => {
                      const flowBadge = formatFlowAndNatureBadge(row);
                      const isEditing = editingRowId === row.id;
                      const confPct =
                        row.classificationConfidence !== null
                          ? `${Math.round(Number(row.classificationConfidence) * 100)}%`
                          : '—';

                      return (
                        <React.Fragment key={row.id}>
                          <tr className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                            <td className="py-1.5 px-2.5 font-mono whitespace-nowrap text-slate-700 dark:text-slate-300">
                              {row.txnDate || row.rawDateText || '—'}
                            </td>
                            <td className="py-1.5 px-2.5 whitespace-nowrap">
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[10px] font-bold">
                                {row.detectedChannel || 'OTHER'}
                              </span>
                            </td>
                            <td className="py-1.5 px-2.5 text-slate-800 dark:text-slate-200 max-w-[190px]">
                              <div className="truncate font-semibold">
                                {row.counterpartyDisplay || row.normalizedCounterparty || row.cleanMerchant}
                              </div>
                              {(row.vpaHandle ||
                                (row.cleanMerchant &&
                                  row.cleanMerchant.toLowerCase() !==
                                    String(
                                      row.counterpartyDisplay || row.normalizedCounterparty || ''
                                    ).toLowerCase())) && (
                                <div className="truncate text-[10px] text-slate-400">
                                  {row.vpaHandle || row.cleanMerchant}
                                </div>
                              )}
                            </td>
                            <td
                              className={`py-1.5 px-2.5 text-right font-mono whitespace-nowrap font-bold ${
                                row.direction === 'credit'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : row.direction === 'debit'
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-slate-500'
                              }`}
                            >
                              {row.amount
                                ? `${row.direction === 'credit' ? '+' : '-'}${formatInrString(row.amount)}`
                                : row.rawAmountText || '—'}
                            </td>
                            <td className="py-1.5 px-2.5 whitespace-nowrap">
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${flowBadge.cls}`}>
                                {flowBadge.label}
                              </span>
                              {row.isUserEdited && (
                                <span className="ml-1 px-1 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[9px] font-bold">
                                  Edited
                                </span>
                              )}
                            </td>
                            <td className="py-1.5 px-2.5 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                  row.suggestedCategory === 'Uncategorised'
                                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                                }`}
                              >
                                <Tag className="w-2.5 h-2.5" />
                                <span>{row.suggestedCategory || 'Uncategorised'}</span>
                              </span>
                            </td>
                            <td className="py-1.5 px-2.5 max-w-[230px]">
                              <div className="flex items-center gap-1 flex-wrap">
                                <span className="font-mono font-bold text-[10px] text-slate-600 dark:text-slate-300">
                                  {confPct}
                                </span>
                                {row.needsReview && (
                                  <span className="px-1 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold text-[9px]">
                                    Review
                                  </span>
                                )}
                                {row.accuracyStatus === 'failed' && (
                                  <span className="inline-flex items-center space-x-0.5 px-1 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-300 font-bold text-[9px]">
                                    <AlertTriangle className="w-2.5 h-2.5" />
                                    <span>{row.accuracyErrors.join(', ')}</span>
                                  </span>
                                )}
                                {row.duplicateStatus === 'exact_statement_duplicate' && (
                                  <span className="px-1 py-0.5 rounded bg-slate-500/15 text-slate-600 dark:text-slate-300 font-bold text-[9px]">
                                    Overlap
                                  </span>
                                )}
                                {row.duplicateStatus === 'potential_manual_duplicate' && (
                                  <span className="px-1 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold text-[9px]">
                                    Manual Match
                                  </span>
                                )}
                                {row.isSkipped && (
                                  <span className="px-1 py-0.5 rounded bg-slate-500/20 text-slate-600 dark:text-slate-300 font-bold text-[9px]">
                                    Skipped
                                  </span>
                                )}
                                {row.postedSegregationId !== null && (
                                  <span className="px-1 py-0.5 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold text-[9px]">
                                    Posted
                                  </span>
                                )}
                              </div>
                              <p
                                className="truncate text-[10px] text-slate-500 dark:text-slate-400"
                                title={row.classificationReason || ''}
                              >
                                {row.classificationReason || '—'}
                              </p>
                            </td>
                            <td className="py-1.5 px-2.5 whitespace-nowrap">
                              {row.postedSegregationId !== null ? (
                                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                                  In Ledger
                                </span>
                              ) : (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      isEditing ? setEditingRowId(null) : handleStartRowEdit(row)
                                    }
                                    className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-[10px] font-bold cursor-pointer"
                                  >
                                    <Edit3 className="w-2.5 h-2.5" />
                                    <span>{isEditing ? 'Close' : 'Edit'}</span>
                                  </button>
                                  {row.needsReview && !row.isSkipped && (
                                    <button
                                      type="button"
                                      disabled={rowSaveBusy}
                                      onClick={() => handleRowQuickAction(row, { confirmRow: true })}
                                      className="inline-flex items-center space-x-0.5 px-1.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold cursor-pointer disabled:opacity-50"
                                      title="Confirm row classification"
                                    >
                                      <Check className="w-2.5 h-2.5" />
                                      <span>Confirm</span>
                                    </button>
                                  )}
                                  {!row.isSkipped ? (
                                    <button
                                      type="button"
                                      disabled={rowSaveBusy}
                                      onClick={() => handleRowQuickAction(row, { isSkipped: true })}
                                      className="inline-flex items-center space-x-0.5 px-1.5 py-0.5 rounded bg-slate-500/15 hover:bg-slate-500/25 text-slate-700 dark:text-slate-300 text-[10px] font-bold cursor-pointer disabled:opacity-50"
                                      title="Skip for now and post other rows"
                                    >
                                      <SkipForward className="w-2.5 h-2.5" />
                                      <span>Skip</span>
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={rowSaveBusy}
                                      onClick={() => handleRowQuickAction(row, { isSkipped: false })}
                                      className="inline-flex items-center space-x-0.5 px-1.5 py-0.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold cursor-pointer disabled:opacity-50"
                                      title="Include row back in posting"
                                    >
                                      <span>Unskip</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </td>
                          </tr>

                          {isEditing && (
                            <tr className="bg-emerald-500/5">
                              <td colSpan={8} className="p-2.5 space-y-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <select
                                    value={editFlowType}
                                    onChange={(e) => setEditFlowType(e.target.value)}
                                    aria-label="Edit flow and nature"
                                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b101c] px-2 py-1 text-[11px]"
                                  >
                                    {FLOW_TYPE_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>

                                  <select
                                    value={editCategory}
                                    onChange={(e) => setEditCategory(e.target.value)}
                                    aria-label="Edit category"
                                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b101c] px-2 py-1 text-[11px]"
                                  >
                                    {categoryOptions.map((cat) => (
                                      <option key={cat} value={cat}>
                                        {cat}
                                      </option>
                                    ))}
                                  </select>

                                  <label className="inline-flex items-center space-x-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer select-none px-1">
                                    <input
                                      type="checkbox"
                                      checked={rememberPayee}
                                      onChange={(e) => setRememberPayee(e.target.checked)}
                                      className="rounded border-slate-300"
                                    />
                                    <span>Remember this payee</span>
                                  </label>

                                  <button
                                    type="button"
                                    disabled={rowSaveBusy}
                                    onClick={() => handleSaveRowEdit(row)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                                  >
                                    {rowSaveBusy ? 'Saving...' : 'Save'}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Card Footer Status */}
      <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
        <span>
          {activePreview?.ledgerPostingEnabled
            ? 'Ledger posting: Enabled — Review, Preview Posting, and Post to Ledger'
            : 'Ledger posting: Controlled by ENABLE_STATEMENT_LEDGER_POSTING'}
        </span>
        <button
          type="button"
          onClick={() => onNavigate?.('segregation')}
          className="inline-flex items-center space-x-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
        >
          <span>Open Manual Ledger</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
