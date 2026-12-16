import React from 'react';
import {
  X,
  Trophy,
  CheckCircle2,
  AlertTriangle,
  Download,
  Gift,
  Upload,
  ShieldCheck,
  Image as ImageIcon,
  Users,
  Clock,
  Loader2,
  Calendar,
} from 'lucide-react';
import { getActiveTripPlanTier, TRIP_REWARD_MONTHLY_CAPS } from '../context/RewardContext';

const WhatsAppBadgeIcon = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.47 0 .1 5.37.1 11.96c0 2.11.55 4.17 1.6 5.98L0 24l6.23-1.63a11.94 11.94 0 0 0 5.83 1.49h.01c6.59 0 11.96-5.37 11.96-11.96 0-3.19-1.24-6.19-3.51-8.42Zm-8.46 18.35h-.01a9.9 9.9 0 0 1-5.05-1.38l-.36-.22-3.7.97.99-3.6-.23-.37a9.9 9.9 0 0 1-1.52-5.27c0-5.47 4.45-9.92 9.93-9.92 2.65 0 5.14 1.03 7.01 2.91a9.86 9.86 0 0 1 2.91 7.01c0 5.47-4.46 9.87-9.97 9.87Zm5.44-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z" />
  </svg>
);

export function AddExpenseReceiptSection({
  receiptPhotoData,
  isProcessingReceipt,
  proofType = 'receipt_photo',
  setProofType,
  receiptMerchant,
  setReceiptMerchant,
  receiptDate,
  setReceiptDate,
  ocrConfidence = {},
  addExpenseError,
  onSelectReceiptFile,
  onClearReceipt,
}) {
  const isVenueSelfie = proofType === 'venue_photo';
  const lowMerchant = Boolean(receiptPhotoData && ocrConfidence?.merchant === 'low');
  const lowDate = Boolean(receiptPhotoData && ocrConfidence?.date === 'low');

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-dashed border-[#a66bff]/40 bg-[#242424] p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#a66bff]/15 text-[#a66bff] flex items-center justify-center shrink-0">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-white">
                Upload Proof Photo (Earn Trip Points)
              </p>
              <p className="text-[10px] text-[#A3A3A3]">
                Bill receipts, Group Venue Selfies (up to ₹3,000/trip), + 20% unbilled cash allowance.
              </p>
            </div>
          </div>
          {receiptPhotoData && (
            <button
              type="button"
              onClick={onClearReceipt}
              className="text-[11px] font-semibold text-rose-400 hover:text-rose-300 transition cursor-pointer shrink-0"
            >
              Remove
            </button>
          )}
        </div>

        {/* Proof Type Selector: Bill/Receipt Photo vs Group Venue Selfie */}
        {typeof setProofType === 'function' && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setProofType('receipt_photo')}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                !isVenueSelfie
                  ? 'bg-[#a66bff]/20 text-[#a66bff] border-[#a66bff]/50'
                  : 'bg-[#1a1a1a] text-[#A3A3A3] border-white/10 hover:text-white'
              }`}
            >
              Receipt / Bill Photo
            </button>
            <button
              type="button"
              onClick={() => setProofType('venue_photo')}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                isVenueSelfie
                  ? 'bg-[#FEF08A]/15 text-[#FEF08A] border-[#FDE047]/40'
                  : 'bg-[#1a1a1a] text-[#A3A3A3] border-white/10 hover:text-white'
              }`}
            >
              Group Venue Selfie (≤₹3,000)
            </button>
          </div>
        )}

        {!receiptPhotoData ? (
          <label className="flex flex-col items-center justify-center gap-1.5 py-3 px-4 rounded-xl border border-white/10 bg-[#1a1a1a] hover:border-[#a66bff]/60 transition cursor-pointer text-center">
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onSelectReceiptFile(file);
                e.target.value = '';
              }}
            />
            {isProcessingReceipt ? (
              <div className="flex items-center gap-2 text-xs text-[#FEF08A] font-semibold">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Compressing (~120 KB), running OCR &amp; SHA-256...</span>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#FEF08A]">
                  <ImageIcon className="w-4 h-4" />
                  <span>
                    {isVenueSelfie
                      ? 'Select Group Venue Selfie (JPG, PNG, WEBP)'
                      : 'Select Receipt / Bill Image (JPG, PNG, WEBP)'}
                  </span>
                </div>
                <span className="text-[10px] text-[#737373]">
                  {isVenueSelfie
                    ? 'Selfie showing venue/shop sign • max ₹3,000/trip (60 pts) • Auto-purged 30d post-settlement'
                    : 'Auto-extracts Merchant, Date & Amount • Permanent SHA-256 duplicate block'}
                </span>
              </>
            )}
          </label>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#1a1a1a] border border-emerald-500/30">
              <img
                src={receiptPhotoData.receiptImageUrl}
                alt={isVenueSelfie ? 'Venue selfie thumbnail' : 'Receipt thumbnail'}
                className="w-12 h-12 rounded-lg object-cover border border-white/10 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    <ShieldCheck className="w-3 h-3" />
                    {isVenueSelfie ? 'Group Venue Selfie Proof' : 'Verified Receipt Proof'}
                  </span>
                  {receiptPhotoData.compressedSizeKb > 0 && (
                    <span className="text-[10px] font-mono text-[#A3A3A3]">
                      {receiptPhotoData.compressedSizeKb} KB
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-[#A3A3A3] mt-1 truncate font-mono">
                  SHA-256: {receiptPhotoData.imageDigestBase?.slice(0, 18)}…
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[10px] font-bold uppercase text-[#A3A3A3]">
                    {isVenueSelfie ? 'Venue / Shop Name' : 'Extracted Merchant'}
                  </label>
                  {lowMerchant && (
                    <span className="text-[9px] font-bold text-amber-300 bg-amber-500/15 px-1.5 py-0.5 rounded border border-amber-500/30">
                      Verify OCR
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={receiptMerchant}
                  onChange={(e) => setReceiptMerchant(e.target.value)}
                  placeholder={isVenueSelfie ? 'Venue / Restaurant Name' : 'Merchant / Restaurant'}
                  className={`w-full rounded-lg px-3 py-1.5 text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-1 ${
                    lowMerchant
                      ? 'bg-amber-500/10 border border-amber-400 focus:ring-amber-400'
                      : 'bg-[#1a1a1a] border border-white/10 focus:ring-[#a66bff]'
                  }`}
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[10px] font-bold uppercase text-[#A3A3A3]">
                    Receipt / Expense Date
                  </label>
                  {lowDate && (
                    <span className="text-[9px] font-bold text-amber-300 bg-amber-500/15 px-1.5 py-0.5 rounded border border-amber-500/30">
                      Verify OCR
                    </span>
                  )}
                </div>
                <input
                  type="date"
                  value={receiptDate}
                  onChange={(e) => setReceiptDate(e.target.value)}
                  className={`w-full rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 ${
                    lowDate
                      ? 'bg-amber-500/10 border border-amber-400 focus:ring-amber-400'
                      : 'bg-[#1a1a1a] border border-white/10 focus:ring-[#a66bff]'
                  }`}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {addExpenseError && (
        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{addExpenseError}</span>
        </div>
      )}
    </div>
  );
}

export function TripRewardRulesModal({
  isOpen,
  onClose,
  activeTicket,
  activeParticipants,
  activeExpenses,
  totalOutlay,
  tripRewardWalletBalance,
  tripRewardPendingPoints,
  tripRewardMeta,
  tripRewardClaimsByTicket,
  planPdfDownloadedByTicket,
  tripRewardFeedback,
  tripRewardError,
  isClaimingTripReward,
  rewardParticipantDrafts,
  setRewardParticipantDrafts,
  onSaveInlineParticipantDetail,
  onDownloadTripPlanPdf,
  onClaimTripReward,
  onSendWhatsAppInvite,
  getMemberPhone,
  formatCurrency,
}) {
  if (!isOpen || !activeTicket) return null;

  const ticketKey = String(activeTicket.id);
  const invitedFriends = activeParticipants.filter(
    (member) => !member.isSelf && member.role !== 'owner'
  );

  // Deduplicate distinct confirmed invited friends by email/phone/id (matches backend Rule 1)
  const seenEmails = new Set();
  const seenPhones = new Set();
  const seenIds = new Set();
  let distinctConfirmedCount = 0;

  const participantsValidation = invitedFriends.map((member) => {
    const resolvedPhone = (member.phone || getMemberPhone(activeTicket.id, member) || '').trim();
    const resolvedEmail = (member.email || '').trim();
    const resolvedName = (member.name || '').trim();
    const isConfirmed = Boolean(member.confirmed || member.role === 'co_organizer');

    const missingFields = [];
    if (!resolvedName) missingFields.push('Name');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resolvedEmail)) missingFields.push('Email');
    if (resolvedPhone.replace(/\D/g, '').length < 7) missingFields.push('WhatsApp Phone');

    if (isConfirmed) {
      const eKey = resolvedEmail.toLowerCase();
      const pKey = resolvedPhone.replace(/\D/g, '').slice(-10);
      const idKey = String(member.id || resolvedName);
      const alreadyCounted =
        (eKey && seenEmails.has(eKey)) ||
        (pKey && seenPhones.has(pKey)) ||
        (!eKey && !pKey && seenIds.has(idKey));
      if (!alreadyCounted) {
        if (eKey) seenEmails.add(eKey);
        if (pKey) seenPhones.add(pKey);
        seenIds.add(idKey);
        distinctConfirmedCount += 1;
      }
    }

    return {
      member,
      resolvedName,
      resolvedEmail,
      resolvedPhone,
      isConfirmed,
      missingFields,
      isComplete: missingFields.length === 0,
    };
  });

  const confirmedFriendsCount = Math.max(
    distinctConfirmedCount,
    Number(activeTicket.confirmedFriendsCount) || 0
  );

  // Rule 1 Path B: >= 48 hours after ticket creation with >= 2 distinct proof bills (receipt/SMS/statement) from different dates/merchants
  const createdMs = activeTicket.createdAt ? new Date(activeTicket.createdAt).getTime() : NaN;
  const computedHoursSince = Number.isFinite(createdMs)
    ? Math.max(0, (Date.now() - createdMs) / 3600000)
    : Number(activeTicket.hoursSinceCreated) || 0;
  const proofBills = activeExpenses.filter((exp) => {
    const src = String(exp?.verifiedSource || 'manual').toLowerCase();
    return (
      (src === 'receipt_photo' || src === 'upi_sms' || src === 'bank_statement') &&
      (Number(exp?.amount) || 0) > 0
    );
  });
  const distinctDates = new Set();
  const distinctMerchants = new Set();
  proofBills.forEach((b) => {
    const dStr = String(b.date || b.createdAt || '').slice(0, 10);
    const mStr = String(b.merchantName || b.title || '').trim().toLowerCase();
    if (dStr) distinctDates.add(dStr);
    if (mStr) distinctMerchants.add(mStr);
  });
  const distinctBillsQualified =
    Boolean(activeTicket.distinctProofBillsQualified) ||
    (proofBills.length >= 2 && (distinctDates.size >= 2 || distinctMerchants.size >= 2));
  const fallback48hPassed =
    Boolean(activeTicket.fallback48hEligible) ||
    (computedHoursSince >= 48 && distinctBillsQualified);
  const hoursLeft = Math.max(0, Math.ceil((48 - computedHoursSince) * 10) / 10);
  const rule1Passed =
    Boolean(activeTicket.rule1Passed) || confirmedFriendsCount >= 2 || fallback48hPassed;

  const rule2Passed = Boolean(planPdfDownloadedByTicket[ticketKey]);

  // Rule 3 Breakdown: Bills + Venue Selfie (capped ₹3,000) + 20% Manual Cash Allowance
  const BILL_SOURCES = new Set(['receipt_photo', 'upi_sms', 'bank_statement']);
  const computedBillProofSpend = activeExpenses.reduce((sum, exp) => {
    const src = String(exp?.verifiedSource || 'manual').toLowerCase();
    return BILL_SOURCES.has(src) ? sum + (Number(exp?.amount) || 0) : sum;
  }, 0);
  const computedVenueRawSpend = activeExpenses.reduce((sum, exp) => {
    const src = String(exp?.verifiedSource || 'manual').toLowerCase();
    return src === 'venue_photo' ? sum + (Number(exp?.amount) || 0) : sum;
  }, 0);
  const computedManualRawSpend = activeExpenses.reduce((sum, exp) => {
    const src = String(exp?.verifiedSource || 'manual').toLowerCase();
    return src === 'manual' ? sum + (Number(exp?.amount) || 0) : sum;
  }, 0);

  const billProofSpend =
    activeExpenses.length > 0
      ? Math.round(computedBillProofSpend * 100) / 100
      : Number(activeTicket.billProofSpend) || 0;
  const venueRawSpend =
    activeExpenses.length > 0
      ? Math.round(computedVenueRawSpend * 100) / 100
      : Number(activeTicket.venueRawSpend) || 0;
  const venueEligibleSpend = Math.min(venueRawSpend, 3000);
  const coreVerifiedSpend = Math.round((billProofSpend + venueEligibleSpend) * 100) / 100;
  const manualOutlay =
    activeExpenses.length > 0
      ? Math.round(computedManualRawSpend * 100) / 100
      : Number(activeTicket.manualOutlay) || 0;
  const maxManualAllowance = Math.round(coreVerifiedSpend * 0.2 * 100) / 100;
  const manualCashAllowance =
    coreVerifiedSpend > 0 ? Math.min(manualOutlay, maxManualAllowance) : 0;
  const verifiedOutlay = Math.round((coreVerifiedSpend + manualCashAllowance) * 100) / 100;

  const rule3Passed = verifiedOutlay >= 2000;
  const eligibleSlabs = rule3Passed ? Math.floor(verifiedOutlay / 500) : 0;
  const totalEligibleReward = eligibleSlabs * 10;

  const existingClaim = tripRewardClaimsByTicket[ticketKey] || {
    claimedAmount: 0,
    claimedSlabs: 0,
  };
  const alreadyClaimedReward = Number(existingClaim.claimedAmount) || 0;
  const rawClaimableReward = Math.max(0, totalEligibleReward - alreadyClaimedReward);

  const activePlanTier = tripRewardMeta?.planTier || getActiveTripPlanTier();
  const planTierLabel = activePlanTier.charAt(0).toUpperCase() + activePlanTier.slice(1);
  const isInstantTier = activePlanTier === 'gold' || activePlanTier === 'elite';
  const monthlyCap =
    Number(tripRewardMeta?.monthlyCap) ||
    TRIP_REWARD_MONTHLY_CAPS[activePlanTier] ||
    TRIP_REWARD_MONTHLY_CAPS.free;
  const monthlyUsedPoints = Number(tripRewardMeta?.monthlyUsedPoints) || 0;
  const monthlyRemaining = Math.max(0, monthlyCap - monthlyUsedPoints);
  const claimableReward = Math.min(rawClaimableReward, monthlyRemaining);
  const immediateReleaseEstimate = isInstantTier
    ? claimableReward
    : Math.round(claimableReward * 0.3);
  const heldReleaseEstimate = Math.max(0, claimableReward - immediateReleaseEstimate);

  const allRulesPassed = rule1Passed && rule2Passed && rule3Passed;
  const canClaim = allRulesPassed && claimableReward > 0 && !isClaimingTripReward;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
      <div className="bg-[#1f1f1f] rounded-3xl border border-white/10 shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto p-6 space-y-5 relative">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FDF9EC] dark:bg-[#FEF08A]/15 border border-[#E8D296] dark:border-[#FDE047]/30 flex items-center justify-center text-amber-700 dark:text-[#FEF08A]">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">Trip Reward Rules &amp; Claim</h3>
              <p className="text-xs text-[#A3A3A3]">
                Complete all 3 rules for &quot;{activeTicket.title}&quot; to earn ₹10 per ₹500 eligible spend
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-[#A3A3A3] hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Trip Reward Wallet, Pending Hold & Monthly Cap Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-[#242424] border border-white/10 p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#A3A3A3]">
              Available Trip Points
            </p>
            <p className="text-xl font-black text-[#FEF08A] mt-0.5 font-mono">
              ₹{tripRewardWalletBalance.toLocaleString('en-IN')}
            </p>
            <p className="text-[10px] text-emerald-400 mt-0.5">
              {isInstantTier ? '100% instant on Gold/Elite' : '30% instant on Free/Silver'}
            </p>
          </div>

          <div className="rounded-2xl bg-[#242424] border border-amber-500/30 p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>Pending (7-Day Hold)</span>
            </p>
            <p className="text-xl font-black text-amber-300 mt-0.5 font-mono">
              ₹{tripRewardPendingPoints.toLocaleString('en-IN')}
            </p>
            <p className="text-[10px] text-[#A3A3A3] mt-0.5">
              {isInstantTier ? 'Bypassed on Gold/Elite' : '70% unlocks +7d & settled'}
            </p>
          </div>

          <div className="rounded-2xl bg-[#242424] border border-white/10 p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#A3A3A3]">
              Monthly Cap ({planTierLabel})
            </p>
            <p className="text-xl font-black text-white mt-0.5 font-mono">
              {monthlyUsedPoints}/{monthlyCap}
            </p>
            <p className="text-[10px] text-[#A3A3A3] mt-0.5">
              {monthlyRemaining} pts left this month
            </p>
          </div>

          <div className="rounded-2xl bg-[#242424] border border-[#a66bff]/30 p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#a66bff]">
              Claimable Now
            </p>
            <p className="text-xl font-black text-emerald-400 mt-0.5 font-mono">
              ₹{claimableReward.toLocaleString('en-IN')}
            </p>
            <p className="text-[10px] text-[#A3A3A3] mt-0.5">
              {alreadyClaimedReward > 0
                ? `Claimed: ₹${alreadyClaimedReward.toLocaleString('en-IN')}`
                : rule3Passed
                  ? `${eligibleSlabs} × ₹500 verified slabs`
                  : 'Eligible ₹2,000+ needed'}
            </p>
          </div>
        </div>

        {tripRewardFeedback && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{tripRewardFeedback}</span>
          </div>
        )}

        {tripRewardError && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{tripRewardError}</span>
          </div>
        )}

        {/* 3 Mandatory Rules Checklist */}
        <div className="space-y-3">
          {/* Rule 1: 2-Path Friend Confirmation OR 48h + 2 Distinct Bills */}
          <div
            className={`rounded-2xl border p-4 space-y-3 ${
              rule1Passed
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : 'bg-[#242424] border-amber-500/30'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                {rule1Passed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                )}
                <div>
                  <h4 className="text-sm font-bold text-white">
                    Rule 1 — 2 Friends Confirmed OR 48h + 2 Distinct Bills
                  </h4>
                  <p className="text-xs text-[#A3A3A3] mt-0.5">
                    Path A: ≥2 distinct friends confirm via WhatsApp/Email ({confirmedFriendsCount}/2) •
                    Path B: After 48h ({hoursLeft > 0 ? `${hoursLeft}h left` : '48h+ elapsed'}) with ≥2 distinct proof bills across different dates/merchants ({proofBills.length}/2).
                  </p>
                </div>
              </div>
              <span
                className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full shrink-0 ${
                  rule1Passed
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {confirmedFriendsCount >= 2
                  ? 'Passed (2+ Friends)'
                  : fallback48hPassed
                    ? 'Passed (48h + 2 Bills)'
                    : `${confirmedFriendsCount}/2 Confirmed`}
              </span>
            </div>

            {participantsValidation.length === 0 ? (
              <p className="text-xs text-amber-300 bg-[#171717] border border-white/10 rounded-xl p-3">
                Add at least 2 friends with valid email / WhatsApp numbers and send their trip confirmation invite.
              </p>
            ) : (
              <div className="space-y-2 pt-1">
                {participantsValidation.map((item, idx) => {
                  const draftKey = String(item.member.id || item.member.name || idx);
                  const draft = rewardParticipantDrafts[draftKey] || {};
                  const showEditFields = !item.isComplete || !item.isConfirmed;
                  return (
                    <div
                      key={draftKey}
                      className="rounded-xl bg-[#171717] border border-white/10 p-3 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white">
                            {item.member.name || 'Unnamed Friend'}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              item.isConfirmed
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                            }`}
                          >
                            {item.isConfirmed ? 'Confirmed' : 'Awaiting Confirmation'}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSendWhatsAppInvite(item.member)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${
                            item.isConfirmed
                              ? 'bg-[#a66bff]/15 hover:bg-[#a66bff]/25 text-[#a66bff] border-[#a66bff]/40'
                              : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/40'
                          }`}
                        >
                          <WhatsAppBadgeIcon className="w-3 h-3" />
                          <span>
                            {item.isConfirmed ? 'Resend WhatsApp Invite' : 'Nudge on WhatsApp'}
                          </span>
                        </button>
                      </div>

                      {!item.isComplete && showEditFields && (
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                          <input
                            type="text"
                            value={draft.name ?? item.resolvedName}
                            onChange={(e) =>
                              setRewardParticipantDrafts((prev) => ({
                                ...prev,
                                [draftKey]: { ...prev[draftKey], name: e.target.value },
                              }))
                            }
                            placeholder="Full Name"
                            className="sm:col-span-3 bg-[#242424] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-1 focus:ring-[#a66bff]"
                          />
                          <input
                            type="email"
                            value={draft.email ?? item.resolvedEmail}
                            onChange={(e) =>
                              setRewardParticipantDrafts((prev) => ({
                                ...prev,
                                [draftKey]: { ...prev[draftKey], email: e.target.value },
                              }))
                            }
                            placeholder="Email address"
                            className="sm:col-span-4 bg-[#242424] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-1 focus:ring-[#a66bff]"
                          />
                          <input
                            type="tel"
                            value={draft.phone ?? item.resolvedPhone}
                            onChange={(e) =>
                              setRewardParticipantDrafts((prev) => ({
                                ...prev,
                                [draftKey]: { ...prev[draftKey], phone: e.target.value },
                              }))
                            }
                            placeholder="WhatsApp Phone"
                            className="sm:col-span-3 bg-[#242424] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-1 focus:ring-[#a66bff]"
                          />
                          <button
                            type="button"
                            onClick={() => onSaveInlineParticipantDetail(item.member, idx)}
                            className="sm:col-span-2 py-1.5 px-2.5 rounded-lg bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] text-xs font-bold transition cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Rule 2: Trip Plan PDF Downloaded */}
          <div
            className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              rule2Passed
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : 'bg-[#242424] border-amber-500/30'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {rule2Passed ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              )}
              <div>
                <h4 className="text-sm font-bold text-white">
                  Rule 2 — Trip Plan PDF Downloaded
                </h4>
                <p className="text-xs text-[#A3A3A3] mt-0.5">
                  {rule2Passed
                    ? 'Trip Plan PDF has been downloaded for this split ticket.'
                    : 'Download the Trip Plan PDF for this split ticket to satisfy Rule 2.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onDownloadTripPlanPdf}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] text-xs font-bold shadow-xs transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{rule2Passed ? 'Download Again' : 'Download Plan PDF'}</span>
              </button>
              <span
                className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                  rule2Passed
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {rule2Passed ? 'Passed' : 'Required'}
              </span>
            </div>
          </div>

          {/* Rule 3: Verified Trip Expenses + Venue Selfie + 20% Cash Allowance >= ₹2,000 */}
          <div
            className={`rounded-2xl border p-4 flex items-start justify-between gap-3 ${
              rule3Passed
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : 'bg-[#242424] border-amber-500/30'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {rule3Passed ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              )}
              <div>
                <h4 className="text-sm font-bold text-white">
                  Rule 3 — Eligible Spend Crosses ₹2,000
                </h4>
                <p className="text-xs text-[#A3A3A3] mt-0.5">
                  Reward-Eligible Spend:{' '}
                  <span className="font-bold text-emerald-400 font-mono">
                    {formatCurrency(verifiedOutlay, activeTicket.currency)}
                  </span>{' '}
                  (Bills {formatCurrency(billProofSpend, activeTicket.currency)}
                  {venueRawSpend > 0
                    ? ` + Venue Selfie ${formatCurrency(venueEligibleSpend, activeTicket.currency)}/${formatCurrency(3000, activeTicket.currency)}`
                    : ''}
                  {manualCashAllowance > 0
                    ? ` + 20% Cash ${formatCurrency(manualCashAllowance, activeTicket.currency)}`
                    : ''}
                  )
                </p>
                {manualOutlay > 0 && (
                  <p className="text-[11px] text-[#737373] mt-0.5">
                    Unbilled Manual Cash: {formatCurrency(manualOutlay, activeTicket.currency)}{' '}
                    {coreVerifiedSpend > 0
                      ? `(up to 20% = ${formatCurrency(maxManualAllowance, activeTicket.currency)} eligible)`
                      : '(0 pts until verified bill or venue selfie is logged)'}
                  </p>
                )}
                <p className="text-[11px] text-[#A3A3A3] mt-0.5">
                  {rule3Passed
                    ? `Formula: Math.floor(${Math.floor(verifiedOutlay)} / 500) × ₹10 = ₹${totalEligibleReward} (Total group outlay: ${formatCurrency(totalOutlay, activeTicket.currency)})`
                    : `Log ₹${Math.max(0, 2000 - verifiedOutlay).toLocaleString('en-IN')} more in verified bills or Venue Selfie (≤₹3,000) to unlock ₹10 per ₹500 slab.`}
                </p>
              </div>
            </div>

            <span
              className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full shrink-0 ${
                rule3Passed
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              {rule3Passed ? 'Passed' : 'Below ₹2,000'}
            </span>
          </div>
        </div>

        {/* Claim Action Footer */}
        <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#A3A3A3]">
            {allRulesPassed
              ? claimableReward > 0
                ? isInstantTier
                  ? `${planTierLabel} Perk: 100% (₹${claimableReward}) releases immediately to Available Trip Points.`
                  : `Split Release (${planTierLabel}): ₹${immediateReleaseEstimate} (30%) releases immediately + ₹${heldReleaseEstimate} (70%) in 7-Day Settlement Hold.`
                : monthlyRemaining <= 0 && rawClaimableReward > 0
                  ? `Monthly Trip Reward cap (${monthlyCap} pts for ${planTierLabel}) reached.`
                  : 'All eligible verified ₹500 slabs have been claimed. Upload more receipt-verified bills to earn more.'
              : 'Complete all 3 rules above to enable claiming.'}
          </p>

          <button
            type="button"
            onClick={() =>
              onClaimTripReward({
                planTier: activePlanTier,
                planPdfDownloaded: rule2Passed,
              })
            }
            disabled={!canClaim}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] disabled:opacity-50 disabled:cursor-not-allowed text-[#1E293B] text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer shrink-0"
          >
            <Gift className="w-4 h-4" />
            <span>
              {isClaimingTripReward
                ? 'Claiming...'
                : claimableReward > 0
                  ? `Claim ₹${claimableReward} to Trip Reward Wallet`
                  : alreadyClaimedReward > 0
                    ? `Claimed (₹${alreadyClaimedReward})`
                    : 'Claim to Trip Reward Wallet'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function OverlapCoOrganizerModal({
  overlapPrompt,
  isMergingOverlap,
  onJoinAsCoOrganizer,
  onCreateSeparateTicket,
  onCancel,
}) {
  if (!overlapPrompt) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn"
      onClick={onCancel}
    >
      <div
        className="bg-[#1f1f1f] rounded-2xl border border-[#a66bff]/40 shadow-2xl w-full max-w-md p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#a66bff]/15 border border-[#a66bff]/30 text-[#a66bff] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">Co-Organizer Overlap Guard</h3>
              <p className="text-xs text-[#FEF08A] font-semibold mt-0.5">
                Overlapping trip found by {overlapPrompt.organizerName || 'Organizer'} — Join as Co-Organizer?
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isMergingOverlap}
            className="p-1 rounded-lg text-[#A3A3A3] hover:text-white transition cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-xl bg-[#242424] border border-white/10 p-3.5 space-y-1.5 text-xs">
          <p className="font-bold text-white">
            Existing Ticket: {overlapPrompt.existingTicketTitle || 'Trip Split'}
          </p>
          {overlapPrompt.location && (
            <p className="text-[#A3A3A3]">Destination: {overlapPrompt.location}</p>
          )}
          {Array.isArray(overlapPrompt.overlappingMembers) &&
            overlapPrompt.overlappingMembers.length > 0 && (
              <p className="text-[#A3A3A3]">
                Matching members: {overlapPrompt.overlappingMembers.join(', ')}
              </p>
            )}
          <p className="text-[11px] text-[#737373] pt-1">
            Joining merges both organizers onto one shared ledger so the same trip isn&apos;t split twice for duplicate reward claims.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={onCreateSeparateTicket}
            disabled={isMergingOverlap}
            className="px-4 py-2 rounded-xl border border-white/10 bg-[#242424] text-[#A3A3A3] hover:text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
          >
            Create Separate Ticket
          </button>
          <button
            type="button"
            onClick={onJoinAsCoOrganizer}
            disabled={isMergingOverlap}
            className="px-4 py-2 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] text-xs font-bold transition shadow-sm cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
          >
            {isMergingOverlap ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            <span>{isMergingOverlap ? 'Merging...' : 'Join as Co-Organizer'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function ReceiptPreviewModal({ expense, onClose, formatCurrency, currency }) {
  if (!expense) return null;
  const isVenue = String(expense.verifiedSource || '').toLowerCase() === 'venue_photo';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-[#1f1f1f] rounded-2xl border border-white/10 shadow-2xl w-full max-w-lg p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-2 border-b border-white/10">
          <div>
            <h3 className="text-sm font-black text-white">{expense.title}</h3>
            <p className="text-xs text-[#A3A3A3]">
              {expense.merchantName || (isVenue ? 'Group Venue Selfie' : 'Receipt Proof')} •{' '}
              {formatCurrency(expense.amount, currency)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#A3A3A3] hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {expense.receiptImageUrl ? (
          <div className="rounded-xl overflow-hidden bg-black/40 border border-white/10 flex items-center justify-center max-h-[60vh]">
            <img
              src={expense.receiptImageUrl}
              alt={expense.title || 'Proof'}
              className="max-h-[58vh] w-auto object-contain"
            />
          </div>
        ) : (
          <div className="rounded-xl bg-[#242424] border border-white/10 p-6 text-center text-xs text-[#A3A3A3]">
            Raw proof image auto-purged 30 days after trip settlement. SHA-256 verification hash remains permanently on record.
          </div>
        )}

        <div className="flex items-center justify-between text-[11px] text-[#A3A3A3]">
          <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            {isVenue ? 'Verified Venue Selfie Proof' : 'Verified Receipt Proof'}
          </span>
          {expense.receiptHash && (
            <span className="font-mono text-[#737373]">
              SHA-256: {String(expense.receiptHash).slice(0, 16)}…
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function TripDateInputs({
  ticketStartDate,
  setTicketStartDate,
  ticketEndDate,
  setTicketEndDate,
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
      <div>
        <label className="block text-xs font-bold uppercase text-[#A3A3A3] mb-1 flex items-center gap-1">
          <Calendar className="w-3.5 h-3.5 text-[#a66bff]" />
          <span>Trip Start Date (Optional)</span>
        </label>
        <input
          type="date"
          value={ticketStartDate}
          onChange={(e) => setTicketStartDate(e.target.value)}
          className="w-full bg-[#242424] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#a66bff] transition"
        />
      </div>
      <div>
        <label className="block text-xs font-bold uppercase text-[#A3A3A3] mb-1 flex items-center gap-1">
          <Calendar className="w-3.5 h-3.5 text-[#a66bff]" />
          <span>Trip End Date (Optional)</span>
        </label>
        <input
          type="date"
          value={ticketEndDate}
          min={ticketStartDate || undefined}
          onChange={(e) => setTicketEndDate(e.target.value)}
          className="w-full bg-[#242424] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#a66bff] transition"
        />
      </div>
    </div>
  );
}
