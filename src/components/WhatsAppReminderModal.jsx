import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import apiClient from '../apiClient';
import {
  X,
  Download,
  Share2,
  Copy,
  Check,
  ExternalLink,
  QrCode,
  MessageSquare,
  Sparkles,
  RotateCcw,
} from 'lucide-react';

const WhatsAppIcon = ({ className = 'w-4 h-4' }) => (
  <svg
    className={className}
    fill="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

const buildDefaultMessage = (memberName, amount, groupName, upiId) => {
  const formattedAmount = Number(amount || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  });
  return `Hey ${memberName}, a gentle reminder to settle ₹${formattedAmount} for the '${groupName}' split on STS FINTECH. Scan the attached UPI QR code or pay via UPI ID: ${upiId}. Thanks!`;
};

const drawRoundedRect = (ctx, x, y, width, height, radius) => {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
};

const cleanPhoneForWa = (phone) => {
  let clean = phone ? String(phone).replace(/[^0-9]/g, '') : '';
  if (clean.length === 10) {
    clean = `91${clean}`;
  }
  return clean.length >= 10 ? clean : '';
};

const readSavedUpiId = (fallbackUpi) => {
  try {
    const saved =
      localStorage.getItem('sts_saved_upi_id') ||
      localStorage.getItem('sts_user_upi_id');
    if (saved && saved.trim()) {
      return saved.trim();
    }
  } catch {}
  return fallbackUpi || 'gokul@upi';
};

export default function WhatsAppReminderModal({
  isOpen,
  onClose,
  reminderTarget,
}) {
  const canvasRef = useRef(null);
  const closeTimerRef = useRef(null);

  const memberName = reminderTarget?.memberName || 'Member';
  const numericAmount = Math.max(0, Number(reminderTarget?.amount) || 0);
  const phone = reminderTarget?.phone || '';
  const payeeName = reminderTarget?.payeeName || 'STS FINTECH User';
  const groupName = reminderTarget?.groupName || 'Group Split';
  const initialUpiId = reminderTarget?.initialUpiId || 'gokul@upi';

  const [upiId, setUpiId] = useState(() => readSavedUpiId(initialUpiId));
  const [customMessage, setCustomMessage] = useState('');
  const [isMessageManuallyEdited, setIsMessageManuallyEdited] = useState(false);
  const [qrPreviewUrl, setQrPreviewUrl] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [isSharing, setIsSharing] = useState(false);
  const [copiedUri, setCopiedUri] = useState(false);

  // Clear pending auto-close timer when modal closes or unmounts
  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, []);

  // Sync state whenever modal opens with a new target
  useEffect(() => {
    if (!isOpen || !reminderTarget) return;
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    const storedUpi = readSavedUpiId(initialUpiId);
    setUpiId(storedUpi);
    setCustomMessage(buildDefaultMessage(memberName, numericAmount, groupName, storedUpi));
    setIsMessageManuallyEdited(false);
    setToastMessage('');
    setIsSharing(false);
    setCopiedUri(false);
  }, [isOpen, reminderTarget, memberName, numericAmount, groupName, initialUpiId]);

  const activeUpi = upiId.trim() || 'gokul@upi';

  // Auto-sync UPI ID inside Custom WhatsApp Message unless manually overridden
  useEffect(() => {
    if (!isOpen || !reminderTarget || isMessageManuallyEdited) return;
    setCustomMessage(buildDefaultMessage(memberName, numericAmount, groupName, activeUpi));
  }, [isOpen, reminderTarget, activeUpi, memberName, numericAmount, groupName, isMessageManuallyEdited]);

  // Real-time QR Canvas & URI regeneration whenever upiId, amount, payeeName, or groupName changes
  useEffect(() => {
    if (!isOpen || !reminderTarget || !canvasRef.current) return;

    let cancelled = false;
    const nextActiveUpi = upiId.trim() || 'gokul@upi';
    const upiUri = `upi://pay?pa=${encodeURIComponent(nextActiveUpi)}&pn=${encodeURIComponent(
      payeeName
    )}&am=${Number(numericAmount).toFixed(2)}&cu=INR&tn=${encodeURIComponent(groupName)}`;

    const regenerateQrCard = async () => {
      // Generate scannable QR onto an offscreen canvas first so stale async calls never overwrite newer canvas state
      const offscreen = document.createElement('canvas');
      try {
        await QRCode.toCanvas(offscreen, upiUri, {
          width: 300,
          margin: 2,
          errorCorrectionLevel: 'M',
          color: {
            dark: '#0f172a',
            light: '#ffffff',
          },
        });
      } catch (err) {
        console.warn('QR generation error:', err);
        return;
      }

      if (cancelled || !canvasRef.current) return;

      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const width = 540;
      const height = 680;
      canvas.width = width;
      canvas.height = height;

      // White outer card background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      // Subtle rounded card frame
      drawRoundedRect(ctx, 12, 12, width - 24, height - 24, 28);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#a7f3d0';
      ctx.stroke();

      // Top branded STS FINTECH header band
      ctx.save();
      drawRoundedRect(ctx, 12, 12, width - 24, 98, 28);
      ctx.clip();
      ctx.fillStyle = '#0d5236';
      ctx.fillRect(12, 12, width - 24, 98);
      ctx.restore();

      // Square bottom edge of header band for clean seam
      ctx.fillStyle = '#0d5236';
      ctx.fillRect(12, 74, width - 24, 36);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 24px Inter, system-ui, -apple-system, sans-serif';
      ctx.fillText('STS FINTECH', width / 2, 54);

      ctx.fillStyle = '#a7f3d0';
      ctx.font = '700 12px Inter, system-ui, -apple-system, sans-serif';
      ctx.fillText('INSTANT UPI SCAN & PAY', width / 2, 82);

      // Amount & Payee line
      const formattedAmt = numericAmount.toLocaleString('en-IN', {
        minimumFractionDigits: numericAmount % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
      });
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 23px Inter, system-ui, -apple-system, sans-serif';
      const payLine = `Pay ₹${formattedAmt} to ${payeeName}`.slice(0, 34);
      ctx.fillText(payLine, width / 2, 152);

      ctx.fillStyle = '#475569';
      ctx.font = '600 14px Inter, system-ui, -apple-system, sans-serif';
      ctx.fillText(`Split: ${groupName}`.slice(0, 44), width / 2, 180);

      // QR inner frame
      const qrFrameSize = 336;
      const qrFrameX = (width - qrFrameSize) / 2;
      const qrFrameY = 204;
      drawRoundedRect(ctx, qrFrameX, qrFrameY, qrFrameSize, qrFrameSize, 22);
      ctx.fillStyle = '#f2fbf7';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#10b981';
      ctx.stroke();

      // Draw fresh scannable QR matrix
      ctx.drawImage(offscreen, qrFrameX + 18, qrFrameY + 18, 300, 300);

      // UPI ID pill below QR
      drawRoundedRect(ctx, 56, 562, width - 112, 46, 14);
      ctx.fillStyle = '#f2fbf7';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#a7f3d0';
      ctx.stroke();

      ctx.fillStyle = '#065f46';
      ctx.font = '700 16px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(`UPI ID: ${nextActiveUpi}`.slice(0, 38), width / 2, 591);

      // Footer instruction
      ctx.fillStyle = '#64748b';
      ctx.font = '600 12px Inter, system-ui, -apple-system, sans-serif';
      ctx.fillText(
        `Reminder for ${memberName} • GPay / PhonePe / Paytm / BHIM`.slice(0, 56),
        width / 2,
        638
      );

      try {
        const qrDataUrl = canvas.toDataURL('image/png');
        if (!cancelled) {
          setQrPreviewUrl(qrDataUrl);
        }
      } catch (err) {
        console.warn('Failed to export QR preview URL:', err);
      }
    };

    regenerateQrCard();

    return () => {
      cancelled = true;
    };
  }, [isOpen, reminderTarget, upiId, numericAmount, payeeName, groupName, memberName]);

  if (!isOpen || !reminderTarget) return null;

  const getCanvasPngBlob = () =>
    new Promise((resolve) => {
      if (!canvasRef.current) {
        resolve(null);
        return;
      }
      if (typeof canvasRef.current.toBlob === 'function') {
        canvasRef.current.toBlob((blob) => resolve(blob), 'image/png');
      } else {
        try {
          const dataUrl = canvasRef.current.toDataURL('image/png');
          const byteString = atob(dataUrl.split(',')[1]);
          const ab = new ArrayBuffer(byteString.length);
          const ia = new Uint8Array(ab);
          for (let i = 0; i < byteString.length; i += 1) {
            ia[i] = byteString.charCodeAt(i);
          }
          resolve(new Blob([ab], { type: 'image/png' }));
        } catch {
          resolve(null);
        }
      }
    });

  const cleanPhone = cleanPhoneForWa(phone);
  const upiUri = `upi://pay?pa=${encodeURIComponent(activeUpi)}&pn=${encodeURIComponent(
    payeeName
  )}&am=${Number(numericAmount).toFixed(2)}&cu=INR&tn=${encodeURIComponent(groupName)}`;
  const waUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(customMessage)}`
    : `https://wa.me/?text=${encodeURIComponent(customMessage)}`;

  const handleShareToWhatsApp = async () => {
    if (isSharing) return;
    setIsSharing(true);
    setToastMessage('');

    try {
      let qrDataUrl = qrPreviewUrl;
      if (canvasRef.current) {
        try {
          qrDataUrl = canvasRef.current.toDataURL('image/png') || qrPreviewUrl;
        } catch {}
      }

      // 1. Try direct WhatsApp Cloud API delivery via backend
      let sentViaCloudApi = false;
      try {
        const response = await apiClient.post('/api/whatsapp/send-qr', {
          phone: cleanPhone || phone || '',
          message: customMessage,
          qrImageBase64: qrDataUrl,
        });
        if (response.ok) {
          const data = await response.json();
          if (data?.sent === true) {
            sentViaCloudApi = true;
            setToastMessage('QR photo & reminder message sent directly to WhatsApp!');
            closeTimerRef.current = setTimeout(() => {
              onClose?.();
            }, 1500);
          }
        }
      } catch (apiErr) {
        console.warn('WhatsApp Cloud API request fell back to web share:', apiErr);
      }

      if (sentViaCloudApi) {
        return;
      }

      // 2. Web fallback: copy QR PNG to clipboard, include scannable QR link, and open WhatsApp
      const pngBlob = await getCanvasPngBlob();
      const qrImageLink = `https://quickchart.io/qr?size=300&text=${encodeURIComponent(upiUri)}`;
      const messageWithQrLink = customMessage.includes('quickchart.io/qr')
        ? customMessage
        : `${customMessage}\n\nScan UPI QR Code: ${qrImageLink}`;
      const fallbackWaUrl = cleanPhone
        ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageWithQrLink)}`
        : `https://wa.me/?text=${encodeURIComponent(messageWithQrLink)}`;

      let copiedImage = false;
      if (
        pngBlob &&
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof navigator.clipboard.write === 'function' &&
        typeof window.ClipboardItem !== 'undefined'
      ) {
        try {
          await navigator.clipboard.write([
            new window.ClipboardItem({ 'image/png': pngBlob }),
          ]);
          copiedImage = true;
        } catch (clipErr) {
          console.warn('Clipboard image write unavailable:', clipErr);
        }
      }

      const isMobile =
        typeof navigator !== 'undefined' &&
        /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');

      if (
        isMobile &&
        pngBlob &&
        typeof navigator !== 'undefined' &&
        typeof navigator.canShare === 'function' &&
        typeof navigator.share === 'function'
      ) {
        const qrFile = new File([pngBlob], 'sts-upi-qr.png', { type: 'image/png' });
        if (navigator.canShare({ files: [qrFile] })) {
          try {
            await navigator.share({
              files: [qrFile],
              text: messageWithQrLink,
              title: `STS FINTECH • Pay ₹${numericAmount.toFixed(2)}`,
            });
            setToastMessage('QR photo & message shared successfully!');
            return;
          } catch (shareErr) {
            if (shareErr?.name === 'AbortError') {
              return;
            }
          }
        }
      }

      window.open(fallbackWaUrl, '_blank', 'noopener,noreferrer');

      if (copiedImage) {
        setToastMessage(
          'WhatsApp opened with your message & QR link! Press Cmd+V (or Ctrl+V) in the chat to paste the QR photo.'
        );
      } else {
        setToastMessage(
          'WhatsApp opened with your message & scannable QR link!'
        );
      }
    } finally {
      setIsSharing(false);
    }
  };

  const handleDownloadQrPng = async () => {
    const blob = await getCanvasPngBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sts-upi-qr.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setToastMessage('Downloaded sts-upi-qr.png');
  };

  const handleCopyUpiId = async () => {
    try {
      await navigator.clipboard.writeText(activeUpi);
      setCopiedUri(true);
      setTimeout(() => setCopiedUri(false), 2000);
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white dark:bg-[#0c1322] border border-emerald-200 dark:border-zinc-800 rounded-3xl shadow-2xl w-full max-w-xl max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-4">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-xs shrink-0">
              <WhatsAppIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight">
                WhatsApp Payment QR &amp; Reminder
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Remind <span className="font-bold text-slate-700 dark:text-slate-200">{memberName}</span> to pay{' '}
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  ₹{numericAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer transition"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hidden HTML5 Canvas used for crisp PNG generation & sharing */}
        <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

        {/* Two-column body: Live QR Preview + Editable UPI/Message */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
          {/* Left: Branded QR Preview Card */}
          <div className="sm:col-span-5 rounded-2xl bg-[#F2FBF7] dark:bg-[#080d19] border border-emerald-200/80 dark:border-zinc-800 p-3 flex flex-col items-center space-y-2">
            <div className="w-full flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
              <span className="flex items-center gap-1">
                <QrCode className="w-3 h-3" />
                <span>Live QR Card</span>
              </span>
              <span>PNG</span>
            </div>

            {qrPreviewUrl ? (
              <img
                src={qrPreviewUrl}
                alt={`UPI QR code to pay ${payeeName}`}
                className="w-full max-w-[210px] rounded-xl border border-emerald-200 dark:border-zinc-700 shadow-sm bg-white"
              />
            ) : (
              <div className="w-full h-56 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center text-xs text-slate-400">
                Generating QR...
              </div>
            )}

            <button
              type="button"
              onClick={handleDownloadQrPng}
              className="w-full py-1.5 px-3 rounded-xl bg-white dark:bg-[#0c1322] hover:bg-emerald-50 dark:hover:bg-zinc-800 border border-emerald-200 dark:border-zinc-700 text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center justify-center gap-1.5 cursor-pointer transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download QR PNG</span>
            </button>
          </div>

          {/* Right: UPI ID Editor + Custom Message Textarea */}
          <div className="sm:col-span-7 space-y-3">
            {/* Editable UPI ID */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Your UPI ID (Scan &amp; Pay Target)
                </label>
                <button
                  type="button"
                  onClick={handleCopyUpiId}
                  className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  {copiedUri ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedUri ? 'Copied' : 'Copy UPI'}</span>
                </button>
              </div>
              <input
                type="text"
                value={upiId}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setUpiId(nextVal);
                  try {
                    const nextActiveUpi = nextVal.trim() || 'gokul@upi';
                    localStorage.setItem('sts_saved_upi_id', nextActiveUpi);
                    localStorage.setItem('sts_user_upi_id', nextActiveUpi);
                  } catch {}
                }}
                placeholder="gokul@upi"
                className="w-full bg-[#F2FBF7] dark:bg-[#080d19] border border-emerald-200/80 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs font-mono font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            {/* Editable Custom Message */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Custom WhatsApp Message</span>
                </label>
                {isMessageManuallyEdited && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMessageManuallyEdited(false);
                      setCustomMessage(
                        buildDefaultMessage(memberName, numericAmount, groupName, activeUpi)
                      );
                    }}
                    className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 hover:text-emerald-600 flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
              <textarea
                rows={5}
                value={customMessage}
                onChange={(e) => {
                  setIsMessageManuallyEdited(true);
                  setCustomMessage(e.target.value);
                }}
                className="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-200 dark:border-zinc-700 rounded-xl px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500/40 resize-none"
              />
              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                {cleanPhone
                  ? `Recipient WhatsApp: +${cleanPhone}`
                  : 'No phone saved — WhatsApp will let you pick the contact.'}
              </p>
            </div>
          </div>
        </div>

        {/* Toast Notification Banner */}
        {toastMessage && (
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-700 px-3.5 py-2.5 text-xs font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-2 animate-fadeIn">
            <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Primary & Secondary Actions */}
        <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Send Text Only</span>
          </a>

          <button
            type="button"
            disabled={isSharing}
            onClick={handleShareToWhatsApp}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold shadow-sm transition active:scale-98 cursor-pointer disabled:opacity-60"
          >
            <Share2 className="w-4 h-4" />
            <span>
              {isSharing
                ? 'Preparing QR...'
                : 'Share QR Photo & Message on WhatsApp'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
