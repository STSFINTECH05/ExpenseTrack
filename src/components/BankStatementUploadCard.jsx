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
} from 'lucide-react';
import apiClient from '../apiClient';
import {
  ACCEPTED_FILE_EXTENSIONS,
  validateClientSelectedFiles,
  buildStatementGroupsManifest,
  isImageFilename,
  getFileExtension,
} from '../utils/statementUploadConfig';

function formatBytes(bytes) {
  const b = Number(bytes) || 0;
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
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

  const loadBankAccountsAndStatements = async () => {
    try {
      const [acctRes, stmtRes] = await Promise.all([
        apiClient.get('/api/bank-accounts'),
        apiClient.get('/api/statements'),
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
      // Clear password from memory immediately after request completes
      setPdfPassword('');

      if (!res.ok) {
        setUploadError(json.message || 'Statement upload failed.');
        return;
      }

      setActiveJob(json.job || null);
      setSelectedFiles([]);
      setUploadBanner(
        json.message ||
          'Statements encrypted and uploaded. Transaction extraction is not available yet.'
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
        json.message ||
          'PDF unlocked and stored securely. Transaction extraction is not available yet.'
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
      setUploadBanner(
        json.message || 'Job re-verified. Transaction extraction is not available yet.'
      );
      await loadBankAccountsAndStatements();
    } catch {
      setUploadError('Network error while retrying job.');
    } finally {
      setRetryBusy(false);
    }
  };

  const handleDeleteStatement = async (statementId) => {
    try {
      const res = await apiClient.delete(`/api/statements/${statementId}`);
      if (res.ok) {
        setStatements((prev) => prev.filter((s) => s.id !== statementId));
      }
    } catch {
      // Ignore transient delete error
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
                  <span>AES-256 Encrypted Upload</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                PDF, JPG, PNG, HEIC (multi-page photo grouping), CSV, XLS &amp; XLSX • Max 25 MB/file, 120 pages, 250 MB batch
              </p>
            </div>
          </div>
        </div>

        {/* Supported Format Pills */}
        <div className="flex flex-wrap items-center gap-2 mt-4 text-xs">
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border border-slate-200 dark:border-slate-700 text-[11px]">
            <FileText className="w-3.5 h-3.5" />
            <span>PDF (Unlocked or Password)</span>
          </span>
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border border-slate-200 dark:border-slate-700 text-[11px]">
            <ImageIcon className="w-3.5 h-3.5" />
            <span>JPG / PNG / HEIC</span>
          </span>
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border border-slate-200 dark:border-slate-700 text-[11px]">
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>CSV / XLS / XLSX</span>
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

        {/* Error / Upload Status Feedback */}
        {uploadError && (
          <div className="mt-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start space-x-2 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{uploadError}</span>
          </div>
        )}

        {uploadBanner && (
          <div className="mt-3 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1 text-xs text-amber-800 dark:text-amber-200">
            <div className="flex items-center space-x-1.5 font-bold">
              <Info className="w-4 h-4 flex-shrink-0" />
              <span>Upload Complete — Transaction Extraction Not Available Yet</span>
            </div>
            <p className="text-[11px] opacity-90">{uploadBanner}</p>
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
            <div className="max-h-48 overflow-y-auto space-y-2">
              {statements.map((stmt) => (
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
                        {stmt.bankName ? ` • ${stmt.bankName} •••• ${stmt.accountLast4 || '----'}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2 flex-shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          stmt.status === 'uploaded'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : stmt.status === 'needs_password'
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {stmt.status === 'uploaded' ? (
                          <span className="inline-flex items-center space-x-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Uploaded</span>
                          </span>
                        ) : stmt.status === 'needs_password' ? (
                          'Needs Password'
                        ) : (
                          stmt.status
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteStatement(stmt.id)}
                        className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                        title="Delete uploaded statement"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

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
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Card Footer Status */}
      <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
        <span>Extraction &amp; ledger posting: Not available yet</span>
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
