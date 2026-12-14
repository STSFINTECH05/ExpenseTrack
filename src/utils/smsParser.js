/**
 * Deterministic client-side SMS / UPI alert parser for Indian banking alerts.
 * - Uses Asia/Kolkata (IST) for default date/time (no UTC .toISOString() day-shift bugs).
 * - Extracts merchant names cleanly from slash-delimited UPI paths (e.g. UPI/DR/.../YESB0MCHUPI/MURUGAN/...).
 */

const MONTH_MAP = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

const TECHNICAL_UPI_TOKENS = new Set([
  'UPI', 'DR', 'CR', 'P2M', 'P2P', 'IMPS', 'NEFT', 'RTGS', 'ATM', 'POS',
  'BIL', 'INB', 'MMT', 'NACH', 'ACH', 'ECS', 'MB', 'IB', 'TXN', 'REF',
  'UTR', 'RRN', 'BANK', 'YESBANK', 'HDFCBANK', 'ICICIBANK', 'SBIN', 'SBI',
  'AXISBANK', 'KOTAKBANK', 'PAY', 'PAYMENT', 'TRANSFER', 'DEBIT', 'CREDIT',
  'YESPAY', 'YBL', 'OKAXIS', 'OKHDFCBANK', 'OKICICI', 'OKSBI', 'AXL', 'IBL',
]);

const ACRONYM_KEEP = new Set(['UPI', 'ATM', 'EMI', 'LIC', 'SIP', 'HP', 'IRCTC', 'DMART', 'KFC', 'PVR']);

export function toLocalYMD(dateObj = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(dateObj);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  if (map.year && map.month && map.day) {
    return `${map.year}-${map.month}-${map.day}`;
  }
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getIstCurrentTimeLabel(dateObj = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
      .format(dateObj)
      .toUpperCase();
  } catch {
    return dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  }
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function isValidYMD(year, month, day) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (year < 1990 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day;
}

export function parseSmsDateToYMD(text) {
  if (!text) return toLocalYMD();
  const str = String(text);

  // 1. YYYY-MM-DD
  const isoMatch = str.match(/\b(\d{4})[-/](\d{1,2})[-/](\d{1,2})\b/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (isValidYMD(y, m, d)) return `${y}-${pad2(m)}-${pad2(d)}`;
  }

  // 2. DD-MMM-YYYY or DD MMM YYYY or DD-MMM-YY
  const dmmMatch = str.match(/\b(\d{1,2})[-\s/]([A-Za-z]{3,9})[-\s/,]*(\d{2,4})\b/);
  if (dmmMatch) {
    const d = Number(dmmMatch[1]);
    const m = MONTH_MAP[dmmMatch[2].toLowerCase()];
    let y = Number(dmmMatch[3]);
    if (y < 100) y += 2000;
    if (m && isValidYMD(y, m, d)) return `${y}-${pad2(m)}-${pad2(d)}`;
  }

  // 3. DD/MM/YYYY or DD-MM-YYYY or DD-MM-YY (Indian DD-first convention)
  const dmyMatch = str.match(/\b(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})\b/);
  if (dmyMatch) {
    const d = Number(dmyMatch[1]);
    const m = Number(dmyMatch[2]);
    let y = Number(dmyMatch[3]);
    if (y < 100) y += 2000;
    if (isValidYMD(y, m, d)) return `${y}-${pad2(m)}-${pad2(d)}`;
  }

  return toLocalYMD();
}

function toTitleCaseMerchant(raw) {
  const cleaned = String(raw || '')
    .replace(/[_*]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  return cleaned
    .split(' ')
    .filter(Boolean)
    .map((word) => {
      const upper = word.toUpperCase();
      if (ACRONYM_KEEP.has(upper)) return upper;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ')
    .slice(0, 40);
}

function isTechnicalSegment(seg) {
  const trimmed = String(seg || '').trim();
  if (!trimmed) return true;
  const upper = trimmed.toUpperCase();
  if (TECHNICAL_UPI_TOKENS.has(upper)) return true;
  // IFSC or UPI gateway code like YESB0MCHUPI, HDFC0000123, SBIN0001234
  if (/^[A-Z]{4}0[A-Z0-9]{2,}$/i.test(trimmed)) return true;
  // Pure numeric reference or alphanumeric ref ID with many digits
  if (/^\d{3,}$/.test(trimmed)) return true;
  if (/^[A-Z0-9]*\d{5,}[A-Z0-9]*$/i.test(trimmed)) return true;
  // Masked account numbers like XX1234 or *1234
  if (/^(?:x+|\*+)\d+$/i.test(trimmed)) return true;
  return false;
}

export function extractMerchantFromSms(text) {
  if (!text || !String(text).trim()) return '';
  const str = String(text).trim();

  // 1. Slash-delimited UPI / IMPS / NEFT path (e.g. UPI/DR/123456/YESB0MCHUPI/MURUGAN/yespay...)
  const slashChainMatch = str.match(
    /(?:UPI|IMPS|NEFT|RTGS)?(?:\/[A-Za-z0-9._@-]+){2,}/i
  );
  if (slashChainMatch) {
    const segments = slashChainMatch[0]
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);
    const candidates = [];
    let vpaCandidate = '';

    for (const seg of segments) {
      if (seg.includes('@')) {
        const local = seg.split('@')[0].replace(/[\d._-]+$/, '').trim();
        if (local && local.length >= 2 && !isTechnicalSegment(local)) {
          vpaCandidate = vpaCandidate || local;
        }
        continue;
      }
      if (isTechnicalSegment(seg)) continue;
      // Must contain at least two letters
      if (!/[A-Za-z]{2,}/.test(seg)) continue;
      candidates.push(seg);
    }

    if (candidates.length > 0) {
      // Prefer meaningful merchant segment (ignore trailing generic gateway words if another exists)
      const preferred =
        candidates.find((c) => !/^(?:paytm|gpay|phonepe|bharatpe|razorpay|cashfree)$/i.test(c)) ||
        candidates[0];
      return toTitleCaseMerchant(preferred);
    }
    if (vpaCandidate) {
      return toTitleCaseMerchant(vpaCandidate);
    }
  }

  // 2. VPA / UPI handle (e.g., to VPA murugan@ybl or paid to zomato@okaxis)
  const vpaMatch = str.match(/\b([A-Za-z][A-Za-z0-9._-]{1,30})@[A-Za-z0-9]{2,}\b/);
  if (vpaMatch && vpaMatch[1]) {
    const local = vpaMatch[1].replace(/[._-]+/g, ' ').replace(/\d+$/g, '').trim();
    if (local.length >= 2 && !isTechnicalSegment(local)) {
      return toTitleCaseMerchant(local);
    }
  }

  // 3. Natural-language preposition phrase (to/at/merchant/towards/from)
  const phraseMatch = str.match(
    /(?:paid\s+to|sent\s+to|received\s+from|to\s+VPA|to|at|merchant|towards|from)\s+([A-Za-z][A-Za-z0-9\s&'.-]{1,40}?)(?=\s+(?:on|at|via|for|ref|utr|rrn|upi|a\/c|acct|account)\b|[.,;\n]|$)/i
  );
  if (phraseMatch && phraseMatch[1]) {
    const candidate = phraseMatch[1].trim().replace(/\s+/g, ' ');
    if (
      !/^(?:vpa|account|a\/c|bank|your|the|savings|current)\b/i.test(candidate) &&
      !isTechnicalSegment(candidate)
    ) {
      return toTitleCaseMerchant(candidate);
    }
  }

  return '';
}

export function parseSmsTransaction(text) {
  const defaultDate = toLocalYMD();
  const defaultTime = getIstCurrentTimeLabel();

  if (!text || !String(text).trim()) {
    return {
      amount: '',
      merchant: '',
      date: defaultDate,
      time: defaultTime,
      category: '🍔 Food & Dining',
      sourceType: 'Additional Source',
      entryType: 'Expense',
      schedule: 'One-Time',
      description: '',
      hasSignal: false,
    };
  }

  const raw = String(text);

  // 1. Amount matching
  let detectedAmount = '';
  const amtRegex1 = /(?:INR|₹|Rs\.?)\s*([\d,]+\.?\d*)/i;
  const amtRegex2 = /(?:debit(?:ed)?|credit(?:ed)?|spent|paid)\s*(?:by|of|for)?\s*(?:INR|₹|Rs\.?)?\s*([\d,]+\.?\d*)/i;
  const mAmt1 = raw.match(amtRegex1);
  const mAmt2 = raw.match(amtRegex2);
  if (mAmt1 && mAmt1[1]) {
    detectedAmount = mAmt1[1].replace(/,/g, '');
  } else if (mAmt2 && mAmt2[1]) {
    detectedAmount = mAmt2[1].replace(/,/g, '');
  }

  // 2. Merchant extraction
  const detectedMerchant = extractMerchantFromSms(raw);

  // 3. Date extraction (local IST YYYY-MM-DD)
  const detectedDate = parseSmsDateToYMD(raw);

  // 4. Category matching
  const lowerText = raw.toLowerCase();
  const lowerMerchant = detectedMerchant.toLowerCase();
  let detectedCategory = 'Miscellaneous';
  if (
    /zomato|swiggy|mcdonald|domino|restaurant|cafe|coffee|tea|bakery|hotel|biryani|food|dining/.test(
      `${lowerText} ${lowerMerchant}`
    )
  ) {
    detectedCategory = '🍔 Food & Dining';
  } else if (
    /uber|ola|rapido|metro|petrol|diesel|fuel|flight|irctc|train|bus|travel|toll|fastag/.test(
      `${lowerText} ${lowerMerchant}`
    )
  ) {
    detectedCategory = '🚗 Travel';
  } else if (
    /amazon|flipkart|myntra|ajio|meesho|nykaa|dmart|mart|shopping|store|mall/.test(
      `${lowerText} ${lowerMerchant}`
    )
  ) {
    detectedCategory = '🛍️ Shopping';
  }

  // 5. Entry Type detection
  let detectedEntryType = 'Expense';
  if (/\b(?:UPI\/CR|credit(?:ed)?|received|deposit(?:ed)?|refund(?:ed)?|cashback)\b/i.test(raw)) {
    detectedEntryType = 'Income';
  } else if (/\b(?:UPI\/DR|debit(?:ed)?|spent|paid|withdrawal|dr)\b/i.test(raw)) {
    detectedEntryType = 'Expense';
  }

  // 6. Source Group detection (strict word boundaries so "current" doesn't match "rent")
  let detectedSourceType = 'Additional Source';
  if (
    /\b(?:rent|emi|salary|payroll|subscription|sip|insurance|recurring|maintenance|electricity bill|water bill|broadband bill|gas bill|postpaid bill)\b/i.test(
      raw
    )
  ) {
    detectedSourceType = 'Fixed Source';
  }

  const detectedSchedule = detectedSourceType === 'Fixed Source' ? 'Monthly' : 'One-Time';

  // 7. Description
  const refRegex =
    /(?:upi\s*ref(?:\s*no\.?|erence)?|ref(?:\s*no\.?|erence)?|utr|txn(?:\s*id)?|rrn)[\s:#-]*([A-Za-z0-9]+)/i;
  const mRef = raw.match(refRegex);
  const catLabel = detectedCategory.replace(/^[^\w\s]+\s*/, '');
  let detectedDescription = '';
  if (mRef && mRef[1]) {
    detectedDescription = `${catLabel} • UPI Ref ${mRef[1]}`;
  } else if (detectedMerchant) {
    detectedDescription = `${catLabel} • ${detectedMerchant}`;
  } else {
    detectedDescription = `${catLabel} • SMS Parser`;
  }

  // 8. Time extraction or IST now
  const timeRegex = /\b(\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM|am|pm)?)\b/;
  const mTime = raw.match(timeRegex);
  const detectedTime = mTime ? mTime[1].trim().toUpperCase() : defaultTime;

  return {
    amount: detectedAmount,
    merchant: detectedMerchant,
    date: detectedDate,
    time: detectedTime,
    category: detectedCategory,
    sourceType: detectedSourceType,
    entryType: detectedEntryType,
    schedule: detectedSchedule,
    description: detectedDescription,
    hasSignal: Boolean(detectedAmount || detectedMerchant),
  };
}
