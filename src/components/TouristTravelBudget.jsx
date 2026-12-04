import React, { useState, useEffect, useMemo, useRef } from 'react';
import { jsPDF } from 'jspdf';
import {
  Plane,
  MapPin,
  Users,
  Calendar,
  IndianRupee,
  Utensils,
  Camera,
  Sparkles,
  FileText,
  Download,
  Printer,
  Bold,
  Italic,
  List,
  Heading,
  ClipboardList,
  Plus,
  Minus,
  RotateCcw,
  Check,
  Clock,
  Wallet,
  Compass,
  Pencil,
  ArrowLeft,
  X,
  Layers,
  Globe,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import apiClient from '../apiClient';
import {
  TRAVEL_SESSIONS_STORAGE_KEY,
  LEGACY_TRAVEL_STORAGE_KEY,
  REOPEN_SPLIT_GROUP_KEY,
  readSplitSessionSummaries,
  syncSplitGroupsToTravelSessions,
  consumeActiveTravelSessionTarget,
} from '../utils/travelBudgetSessions';
import {
  COUNTRY_OPTIONS,
  STATES_BY_COUNTRY,
  DISTRICTS_BY_STATE,
  POPULAR_QUICK_PICKS,
  BUDGET_TIERS,
  resolveRegionalTier,
  resolveDestinationHierarchy,
  generateItineraryForLocation,
} from '../utils/travelLocationPredictor';

const STORAGE_KEY = 'sts_tourist_travel_budget_v1';

function generateItineraryDays(destinationOrLoc, daysCount) {
  const hierarchy =
    destinationOrLoc && typeof destinationOrLoc === 'object'
      ? destinationOrLoc
      : resolveDestinationHierarchy(destinationOrLoc || 'Puducherry');
  const result = generateItineraryForLocation({
    country: hierarchy.country,
    state: hierarchy.state,
    district: hierarchy.district,
    daysCount,
  });
  return {
    ...result,
    displayDestination: result.displayDistrict,
  };
}

function formatINR(value) {
  const num = Math.round(Number(value) || 0);
  return `₹${num.toLocaleString('en-IN')}`;
}

function formatPdfCurrency(value) {
  const num = Math.round(Number(value) || 0);
  return `Rs. ${num.toLocaleString('en-IN')}`;
}

function getTravellerLabel(count) {
  if (count <= 1) return 'Individual (1)';
  return `${count} Members`;
}

function buildInitialCustomEditorText(destination, memberCount, daysWithBudget, totals) {
  const groupLabel = getTravellerLabel(memberCount);
  const lines = [
    `### ${destination} Trip Notes & Custom Checklist (${groupLabel})`,
    `- **Total Estimated Budget:** ${formatINR(totals.totalBudget)} (${formatINR(totals.perPersonBudget)} per person)`,
    `- Carry valid Government Photo ID, UPI/Cash backup, power bank & comfortable walking shoes.`,
    '',
  ];
  daysWithBudget.forEach((d) => {
    lines.push(
      `- **Day ${d.dayNumber} (${d.area}):** ${d.places.map((p) => p.name).slice(0, 2).join(', ')} | Must-try: ${d.food[0]?.spot || 'Local Breakfast'}`
    );
  });
  return lines.join('\n');
}

function renderFormattedLine(line, idx) {
  const trimmed = line.trim();
  if (!trimmed) {
    return <div key={idx} className="h-2" />;
  }

  const renderInline = (text) => {
    const parts = [];
    let remaining = text;
    let keyIndex = 0;
    const regex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
    let lastIndex = 0;
    let match;
    while ((match = regex.exec(remaining)) !== null) {
      if (match.index > lastIndex) {
        parts.push(remaining.slice(lastIndex, match.index));
      }
      const token = match[0];
      if (token.startsWith('**') && token.endsWith('**')) {
        parts.push(
          <strong key={`b-${idx}-${keyIndex++}`} className="font-bold text-slate-900">
            {token.slice(2, -2)}
          </strong>
        );
      } else if (token.startsWith('*') && token.endsWith('*')) {
        parts.push(
          <em key={`i-${idx}-${keyIndex++}`} className="italic text-slate-700">
            {token.slice(1, -1)}
          </em>
        );
      }
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < remaining.length) {
      parts.push(remaining.slice(lastIndex));
    }
    return parts;
  };

  if (trimmed.startsWith('### ')) {
    return (
      <h4
        key={idx}
        className="text-xs font-extrabold text-emerald-900 uppercase tracking-wide pt-1.5 pb-0.5 border-b border-emerald-100"
      >
        {renderInline(trimmed.slice(4))}
      </h4>
    );
  }

  if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
    return (
      <div key={idx} className="flex items-start gap-2 text-[11px] text-slate-700 leading-relaxed pl-1">
        <span className="text-emerald-600 font-bold mt-0.5">•</span>
        <span>{renderInline(trimmed.slice(2))}</span>
      </div>
    );
  }

  return (
    <p key={idx} className="text-[11px] text-slate-700 leading-relaxed">
      {renderInline(trimmed)}
    </p>
  );
}

function createSessionRecord({
  id,
  source = 'custom',
  splitGroupId = null,
  groupTitle = 'Custom Trip',
  destination = 'Puducherry',
  country = null,
  state = null,
  district = null,
  memberCount = 2,
  daysCount = 2,
  budgetTier = 'standard',
  participants = [],
}) {
  const safeMembers = Math.max(1, Number(memberCount) || 1);
  const safeDays = Math.min(14, Math.max(1, Number(daysCount) || 2));
  const resolvedHierarchy =
    country && state && district
      ? { country, state, district }
      : resolveDestinationHierarchy(district || destination || 'Puducherry');

  const {
    displayCountry,
    displayState,
    displayDistrict,
    days,
  } = generateItineraryForLocation({
    country: resolvedHierarchy.country,
    state: resolvedHierarchy.state,
    district: resolvedHierarchy.district,
    daysCount: safeDays,
  });

  const tierMult =
    (BUDGET_TIERS.find((t) => t.id === budgetTier) || BUDGET_TIERS[1]).multiplier;

  const previewDays = days.map((d) => {
    const stay = Math.round(d.baseCostsPerPerson.stay * tierMult);
    const food = Math.round(d.baseCostsPerPerson.food * tierMult);
    const travel = Math.round(d.baseCostsPerPerson.travel * tierMult);
    const sightseeing = Math.round(d.baseCostsPerPerson.sightseeing * tierMult);
    return {
      ...d,
      scaledPerPerson: {
        stay,
        food,
        travel,
        sightseeing,
        total: stay + food + travel + sightseeing,
      },
    };
  });
  const perPersonBudget = previewDays.reduce((s, d) => s + d.scaledPerPerson.total, 0);

  return {
    id,
    source,
    splitGroupId,
    groupTitle: groupTitle || (source === 'split' ? 'Group Trip' : 'Custom Trip'),
    countryInput: displayCountry,
    stateInput: displayState,
    districtInput: displayDistrict,
    activeCountry: displayCountry,
    activeState: displayState,
    activeDistrict: displayDistrict,
    destinationInput: displayDistrict,
    activeDestination: displayDistrict,
    syncedDestination: destination || displayDistrict,
    memberCount: safeMembers,
    syncedMemberCount: safeMembers,
    daysCount: safeDays,
    budgetTier,
    participants: Array.isArray(participants) ? participants : [],
    itineraryDays: days,
    customEditorText: buildInitialCustomEditorText(
      `${displayDistrict}, ${displayState}`,
      safeMembers,
      previewDays,
      {
        perPersonBudget,
        totalBudget: perPersonBudget * safeMembers,
      }
    ),
    updatedAt: Date.now(),
  };
}

function mergeSplitSummariesIntoStore(prevStore, splitSummaries = [], requestedTarget = null) {
  const sessions = { ...(prevStore?.sessions || {}) };
  const validSplitIds = new Set();

  (Array.isArray(splitSummaries) ? splitSummaries : []).forEach((summary) => {
    if (!summary || !summary.id) return;
    validSplitIds.add(summary.id);
    const existing = sessions[summary.id];
    if (!existing) {
      sessions[summary.id] = createSessionRecord({
        id: summary.id,
        source: 'split',
        splitGroupId: summary.splitGroupId,
        groupTitle: summary.groupTitle,
        destination: summary.destination,
        memberCount: summary.memberCount,
        participants: summary.participants,
      });
    } else {
      const nextGroupTitle = summary.groupTitle || existing.groupTitle;
      const nextParticipants = Array.isArray(summary.participants)
        ? summary.participants
        : existing.participants;
      const destChanged =
        summary.destination &&
        existing.syncedDestination &&
        summary.destination.toLowerCase() !== existing.syncedDestination.toLowerCase();
      const memberCountChanged =
        typeof summary.memberCount === 'number' &&
        summary.memberCount !== existing.syncedMemberCount;

      if (destChanged || !existing.activeCountry || !existing.activeState || !existing.activeDistrict) {
        const targetDest = destChanged
          ? summary.destination
          : existing.activeDistrict || existing.activeDestination || summary.destination;
        const regenerated = createSessionRecord({
          id: summary.id,
          source: 'split',
          splitGroupId: summary.splitGroupId,
          groupTitle: nextGroupTitle,
          destination: targetDest,
          memberCount: memberCountChanged ? summary.memberCount : existing.memberCount,
          daysCount: existing.daysCount || 2,
          budgetTier: existing.budgetTier || 'standard',
          participants: nextParticipants,
        });
        sessions[summary.id] = destChanged
          ? regenerated
          : {
              ...regenerated,
              itineraryDays: existing.itineraryDays || regenerated.itineraryDays,
              customEditorText: existing.customEditorText || regenerated.customEditorText,
            };
      } else {
        sessions[summary.id] = {
          ...existing,
          source: 'split',
          splitGroupId: summary.splitGroupId,
          groupTitle: nextGroupTitle,
          participants: nextParticipants,
          memberCount: memberCountChanged ? summary.memberCount : existing.memberCount,
          syncedMemberCount: summary.memberCount ?? existing.syncedMemberCount,
          syncedDestination: summary.destination || existing.syncedDestination,
        };
      }
    }
  });

  // Remove stale split-* sessions that no longer exist in Split & Collect (unless currently requested)
  Object.keys(sessions).forEach((key) => {
    if (
      key.startsWith('split-') &&
      validSplitIds.size > 0 &&
      !validSplitIds.has(key) &&
      requestedTarget?.sessionId !== key
    ) {
      delete sessions[key];
    }
  });

  // If a specific session was requested (e.g., launched from Split & Collect), ensure it exists & focus it
  if (requestedTarget?.sessionId) {
    if (!sessions[requestedTarget.sessionId] && requestedTarget.summary) {
      const s = requestedTarget.summary;
      sessions[requestedTarget.sessionId] = createSessionRecord({
        id: requestedTarget.sessionId,
        source: s.source || 'split',
        splitGroupId: s.splitGroupId,
        groupTitle: s.groupTitle,
        destination: s.destination,
        memberCount: s.memberCount,
        participants: s.participants,
      });
    }
  }

  // Guarantee at least one custom session if no sessions exist
  if (Object.keys(sessions).length === 0) {
    sessions['custom-default'] = createSessionRecord({
      id: 'custom-default',
      source: 'custom',
      groupTitle: 'Custom Trip',
      country: 'India',
      state: 'Puducherry',
      district: 'Puducherry',
      memberCount: 2,
      daysCount: 2,
      budgetTier: 'standard',
    });
  }

  let nextActiveId = prevStore?.activeSessionId;
  if (requestedTarget?.sessionId && sessions[requestedTarget.sessionId]) {
    nextActiveId = requestedTarget.sessionId;
  } else if (!nextActiveId || !sessions[nextActiveId]) {
    const firstSplit = Object.keys(sessions).find((id) => id.startsWith('split-'));
    nextActiveId = firstSplit || Object.keys(sessions)[0];
  }

  return {
    activeSessionId: nextActiveId,
    sessions,
  };
}

function loadInitialSessionStore() {
  let baseStore = { activeSessionId: null, sessions: {} };

  try {
    const rawMulti = localStorage.getItem(TRAVEL_SESSIONS_STORAGE_KEY);
    if (rawMulti) {
      const parsed = JSON.parse(rawMulti);
      if (parsed && typeof parsed === 'object' && parsed.sessions && typeof parsed.sessions === 'object') {
        const hydrated = {};
        Object.entries(parsed.sessions).forEach(([k, sess]) => {
          if (!sess || typeof sess !== 'object') return;
          if (!sess.activeCountry || !sess.activeState || !sess.activeDistrict) {
            const h = resolveDestinationHierarchy(sess.activeDestination || sess.destinationInput || 'Puducherry');
            hydrated[k] = {
              ...sess,
              countryInput: sess.countryInput || h.country,
              stateInput: sess.stateInput || h.state,
              districtInput: sess.districtInput || h.district,
              activeCountry: sess.activeCountry || h.country,
              activeState: sess.activeState || h.state,
              activeDistrict: sess.activeDistrict || h.district,
            };
          } else {
            hydrated[k] = sess;
          }
        });
        baseStore = { ...parsed, sessions: hydrated };
      }
    } else {
      // Migrate legacy single-session draft if present
      const rawLegacy =
        localStorage.getItem(LEGACY_TRAVEL_STORAGE_KEY) || localStorage.getItem(STORAGE_KEY);
      if (rawLegacy) {
        const legacy = JSON.parse(rawLegacy);
        if (legacy && typeof legacy === 'object') {
          const h = resolveDestinationHierarchy(legacy.activeDestination || legacy.destinationInput || 'Puducherry');
          const fallbackDays = generateItineraryDays(
            h,
            Math.min(14, Math.max(1, Number(legacy.daysCount) || 2))
          ).days;
          baseStore = {
            activeSessionId: 'custom-default',
            sessions: {
              'custom-default': {
                id: 'custom-default',
                source: 'custom',
                splitGroupId: null,
                groupTitle: 'Custom Trip',
                countryInput: h.country,
                stateInput: h.state,
                districtInput: h.district,
                activeCountry: h.country,
                activeState: h.state,
                activeDistrict: h.district,
                destinationInput: h.district,
                activeDestination: h.district,
                syncedDestination: h.district,
                memberCount: Math.max(1, Number(legacy.memberCount) || 2),
                syncedMemberCount: Math.max(1, Number(legacy.memberCount) || 2),
                daysCount: Math.min(14, Math.max(1, Number(legacy.daysCount) || 2)),
                budgetTier: legacy.budgetTier || 'standard',
                participants: [],
                itineraryDays:
                  Array.isArray(legacy.itineraryDays) && legacy.itineraryDays.length > 0
                    ? legacy.itineraryDays
                    : fallbackDays,
                customEditorText:
                  typeof legacy.customEditorText === 'string' ? legacy.customEditorText : '',
                updatedAt: Date.now(),
              },
            },
          };
        }
      }
    }
  } catch (err) {
    console.warn('Unable to read saved Tourist & Travel Budget sessions:', err);
  }

  const splitSummaries = readSplitSessionSummaries();
  const requestedTarget = consumeActiveTravelSessionTarget();
  return mergeSplitSummariesIntoStore(baseStore, splitSummaries, requestedTarget);
}

export default function TouristTravelBudget({ onBackToSplitCollect }) {
  const { t } = useLanguage();
  const editorRef = useRef(null);

  const [sessionStore, setSessionStore] = useState(loadInitialSessionStore);
  const [editingDayNumber, setEditingDayNumber] = useState(null);
  const [pdfFeedback, setPdfFeedback] = useState('');
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const [customCountryInputMode, setCustomCountryInputMode] = useState(false);
  const [customStateInputMode, setCustomStateInputMode] = useState(false);
  const [customDistrictInputMode, setCustomDistrictInputMode] = useState(false);

  const activeSession = useMemo(() => {
    const map = sessionStore?.sessions || {};
    const current = map[sessionStore?.activeSessionId];
    if (current) return current;
    const firstKey = Object.keys(map)[0];
    if (firstKey) return map[firstKey];
    return createSessionRecord({
      id: 'custom-default',
      source: 'custom',
      groupTitle: 'Custom Trip',
      country: 'India',
      state: 'Puducherry',
      district: 'Puducherry',
      memberCount: 2,
    });
  }, [sessionStore]);

  const allSessionsList = useMemo(() => {
    const all = Object.values(sessionStore?.sessions || {});
    return all.sort((a, b) => {
      if (a.source === 'split' && b.source !== 'split') return -1;
      if (a.source !== 'split' && b.source === 'split') return 1;
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });
  }, [sessionStore]);

  const fallbackHierarchy = useMemo(
    () => resolveDestinationHierarchy(activeSession.activeDestination || activeSession.destinationInput || 'Puducherry'),
    [activeSession.activeDestination, activeSession.destinationInput]
  );

  const countryInput = activeSession.countryInput ?? activeSession.activeCountry ?? fallbackHierarchy.country;
  const stateInput = activeSession.stateInput ?? activeSession.activeState ?? fallbackHierarchy.state;
  const districtInput = activeSession.districtInput ?? activeSession.activeDistrict ?? fallbackHierarchy.district;

  const activeCountry = activeSession.activeCountry || fallbackHierarchy.country;
  const activeState = activeSession.activeState || fallbackHierarchy.state;
  const activeDistrict = activeSession.activeDistrict || fallbackHierarchy.district;
  const activeDestination = activeDistrict;

  const availableStates = useMemo(
    () => STATES_BY_COUNTRY[countryInput] || [],
    [countryInput]
  );
  const availableDistricts = useMemo(
    () => DISTRICTS_BY_STATE[stateInput] || [],
    [stateInput]
  );

  const regionalTier = useMemo(
    () => resolveRegionalTier(activeCountry, activeState, activeDistrict),
    [activeCountry, activeState, activeDistrict]
  );

  const memberCount = Math.max(1, Number(activeSession.memberCount) || 1);
  const daysCount = Math.min(14, Math.max(1, Number(activeSession.daysCount) || 2));
  const budgetTier = activeSession.budgetTier || 'standard';
  const itineraryDays = useMemo(() => {
    if (Array.isArray(activeSession.itineraryDays) && activeSession.itineraryDays.length > 0) {
      return activeSession.itineraryDays;
    }
    return generateItineraryForLocation({
      country: activeCountry,
      state: activeState,
      district: activeDistrict,
      daysCount,
    }).days;
  }, [activeSession.itineraryDays, activeCountry, activeState, activeDistrict, daysCount]);
  const customEditorText = activeSession.customEditorText || '';

  // Keep custom input modes aligned when switching sessions
  useEffect(() => {
    setCustomCountryInputMode(
      Boolean(countryInput) && !COUNTRY_OPTIONS.includes(countryInput)
    );
    setCustomStateInputMode(
      availableStates.length === 0 ||
        (Boolean(stateInput) && !availableStates.includes(stateInput))
    );
    setCustomDistrictInputMode(
      availableDistricts.length === 0 ||
        (Boolean(districtInput) && !availableDistricts.includes(districtInput))
    );
  }, [activeSession.id, countryInput, stateInput, districtInput, availableStates, availableDistricts]);

  const updateActiveSession = (updater) => {
    setSessionStore((prev) => {
      const targetId = prev.activeSessionId || activeSession.id;
      const current = prev.sessions?.[targetId] || activeSession;
      const patch = typeof updater === 'function' ? updater(current) : updater;
      return {
        ...prev,
        activeSessionId: targetId,
        sessions: {
          ...(prev.sessions || {}),
          [targetId]: {
            ...current,
            ...patch,
            updatedAt: Date.now(),
          },
        },
      };
    });
  };

  const setMemberCount = (valOrFn) => {
    updateActiveSession((cur) => {
      const next = typeof valOrFn === 'function' ? valOrFn(cur.memberCount) : valOrFn;
      return { memberCount: Math.max(1, Number(next) || 1) };
    });
  };

  const setBudgetTier = (valOrFn) => {
    updateActiveSession((cur) => ({
      budgetTier: typeof valOrFn === 'function' ? valOrFn(cur.budgetTier) : valOrFn,
    }));
  };

  const setCustomEditorText = (valOrFn) => {
    updateActiveSession((cur) => ({
      customEditorText: typeof valOrFn === 'function' ? valOrFn(cur.customEditorText) : valOrFn,
    }));
  };

  // Persist multi-session state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(TRAVEL_SESSIONS_STORAGE_KEY, JSON.stringify(sessionStore));
    } catch (err) {
      console.warn('Unable to persist Tourist & Travel Budget sessions:', err);
    }
  }, [sessionStore]);

  // Listen for session updates and direct launches from Split & Collect
  useEffect(() => {
    const handleSessionsUpdated = () => {
      const summaries = readSplitSessionSummaries();
      if (summaries.length === 0) return;
      setSessionStore((prev) => mergeSplitSummariesIntoStore(prev, summaries));
    };

    const handleOpenSessionEvent = (event) => {
      const detail = event?.detail || consumeActiveTravelSessionTarget();
      if (!detail?.sessionId) return;
      const summaries = readSplitSessionSummaries();
      setSessionStore((prev) => mergeSplitSummariesIntoStore(prev, summaries, detail));
      setEditingDayNumber(null);
      if (detail.summary?.destination) {
        const count = detail.summary.memberCount || 1;
        setPdfFeedback(
          `Loaded ${detail.summary.groupTitle || 'Trip'} session: ${detail.summary.destination} (${count} ${count === 1 ? 'Member' : 'Members'})`
        );
        setTimeout(() => setPdfFeedback(''), 3500);
      }
    };

    window.addEventListener('sts_travel_sessions_updated', handleSessionsUpdated);
    window.addEventListener('sts_open_tourist_budget_session', handleOpenSessionEvent);
    return () => {
      window.removeEventListener('sts_travel_sessions_updated', handleSessionsUpdated);
      window.removeEventListener('sts_open_tourist_budget_session', handleOpenSessionEvent);
    };
  }, []);

  // Silently discover all Split & Collect groups from existing backend endpoint on mount
  useEffect(() => {
    let cancelled = false;
    const syncGroupsFromApi = async () => {
      try {
        const res = await apiClient.get('/api/splits/groups');
        if (!res.ok || cancelled) return;
        const json = await res.json();
        if (json.success && Array.isArray(json.data) && !cancelled) {
          const summaries = syncSplitGroupsToTravelSessions(json.data);
          const pendingTarget = consumeActiveTravelSessionTarget();
          setSessionStore((prev) =>
            mergeSplitSummariesIntoStore(prev, summaries, pendingTarget)
          );
        }
      } catch (err) {
        // Offline or unauthenticated fallback gracefully uses cached localStorage sessions
      }
    };
    syncGroupsFromApi();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelectSession = (sessionId) => {
    setSessionStore((prev) => ({
      ...prev,
      activeSessionId: sessionId,
    }));
    setEditingDayNumber(null);
  };

  const handleCreateCustomTrip = () => {
    const existingDistricts = new Set(
      allSessionsList.map((s) => (s.activeDistrict || s.activeDestination || '').toLowerCase())
    );
    const nextSuggested =
      POPULAR_QUICK_PICKS.find((c) => {
        const h = resolveDestinationHierarchy(c);
        return !existingDistricts.has(h.district.toLowerCase());
      }) || 'Puducherry';
    const h = resolveDestinationHierarchy(nextSuggested);
    const newId = `custom-${Date.now()}`;
    const newRecord = createSessionRecord({
      id: newId,
      source: 'custom',
      groupTitle: 'Custom Trip',
      country: h.country,
      state: h.state,
      district: h.district,
      memberCount: 2,
      daysCount: 2,
      budgetTier: 'standard',
    });

    setSessionStore((prev) => ({
      activeSessionId: newId,
      sessions: {
        ...(prev.sessions || {}),
        [newId]: newRecord,
      },
    }));
    setEditingDayNumber(null);
    setPdfFeedback(`Created new custom trip session for ${h.district}, ${h.state}!`);
    setTimeout(() => setPdfFeedback(''), 3000);
  };

  const handleDeleteCustomSession = (e, sessionId) => {
    e.stopPropagation();
    if (allSessionsList.length <= 1) return;
    setSessionStore((prev) => {
      const nextSessions = { ...(prev.sessions || {}) };
      delete nextSessions[sessionId];
      const remainingIds = Object.keys(nextSessions);
      const nextActive =
        prev.activeSessionId === sessionId ? remainingIds[0] : prev.activeSessionId;
      return {
        activeSessionId: nextActive,
        sessions: nextSessions,
      };
    });
  };

  const handleReturnToSplitGroup = () => {
    if (activeSession?.source === 'split' && activeSession?.splitGroupId != null) {
      try {
        localStorage.setItem(REOPEN_SPLIT_GROUP_KEY, String(activeSession.splitGroupId));
      } catch (e) {
        console.warn(e);
      }
    }
    if (typeof onBackToSplitCollect === 'function') {
      onBackToSplitCollect();
    }
  };

  const tierObj = useMemo(
    () => BUDGET_TIERS.find((tier) => tier.id === budgetTier) || BUDGET_TIERS[1],
    [budgetTier]
  );

  // Compute scaled Day-wise and Overall budgets reactively whenever memberCount or budgetTier changes
  const { daysWithBudget, budgetTotals } = useMemo(() => {
    const mult = tierObj.multiplier;
    let stayPP = 0;
    let foodPP = 0;
    let travelPP = 0;
    let sightseeingPP = 0;

    const computedDays = itineraryDays.map((day) => {
      const stay = Math.round((day.baseCostsPerPerson?.stay || 1400) * mult);
      const food = Math.round((day.baseCostsPerPerson?.food || 800) * mult);
      const travel = Math.round((day.baseCostsPerPerson?.travel || 500) * mult);
      const sightseeing = Math.round((day.baseCostsPerPerson?.sightseeing || 150) * mult);
      const perPersonDayTotal = stay + food + travel + sightseeing;
      const groupDayTotal = perPersonDayTotal * memberCount;

      stayPP += stay;
      foodPP += food;
      travelPP += travel;
      sightseeingPP += sightseeing;

      return {
        ...day,
        scaledPerPerson: {
          stay,
          food,
          travel,
          sightseeing,
          total: perPersonDayTotal,
        },
        scaledGroup: {
          stay: stay * memberCount,
          food: food * memberCount,
          travel: travel * memberCount,
          sightseeing: sightseeing * memberCount,
          total: groupDayTotal,
        },
      };
    });

    const perPersonBudget = stayPP + foodPP + travelPP + sightseeingPP;
    const totalBudget = perPersonBudget * memberCount;

    return {
      daysWithBudget: computedDays,
      budgetTotals: {
        stayPP,
        foodPP,
        travelPP,
        sightseeingPP,
        perPersonBudget,
        stayGroup: stayPP * memberCount,
        foodGroup: foodPP * memberCount,
        travelGroup: travelPP * memberCount,
        sightseeingGroup: sightseeingPP * memberCount,
        totalBudget,
      },
    };
  }, [itineraryDays, memberCount, tierObj]);

  const applyLocationPrediction = ({
    nextCountry,
    nextState,
    nextDistrict,
    nextDaysCount = daysCount,
    showToast = true,
  }) => {
    const targetCountry = String(nextCountry || 'India').trim() || 'India';
    const targetState = String(nextState || '').trim() || targetCountry;
    const targetDistrict = String(nextDistrict || '').trim() || targetState;
    const targetDays = Math.min(14, Math.max(1, Number(nextDaysCount) || 2));

    const {
      displayCountry,
      displayState,
      displayDistrict,
      days,
    } = generateItineraryForLocation({
      country: targetCountry,
      state: targetState,
      district: targetDistrict,
      daysCount: targetDays,
    });
    setEditingDayNumber(null);

    const mult = tierObj.multiplier;
    const previewDays = days.map((d) => {
      const stay = Math.round(d.baseCostsPerPerson.stay * mult);
      const food = Math.round(d.baseCostsPerPerson.food * mult);
      const travel = Math.round(d.baseCostsPerPerson.travel * mult);
      const sightseeing = Math.round(d.baseCostsPerPerson.sightseeing * mult);
      return {
        ...d,
        scaledPerPerson: {
          stay,
          food,
          travel,
          sightseeing,
          total: stay + food + travel + sightseeing,
        },
      };
    });
    const perPersonBudget = previewDays.reduce((s, d) => s + d.scaledPerPerson.total, 0);
    const nextCustomText = buildInitialCustomEditorText(
      `${displayDistrict}, ${displayState}`,
      memberCount,
      previewDays,
      {
        perPersonBudget,
        totalBudget: perPersonBudget * memberCount,
      }
    );

    updateActiveSession({
      countryInput: displayCountry,
      stateInput: displayState,
      districtInput: displayDistrict,
      activeCountry: displayCountry,
      activeState: displayState,
      activeDistrict: displayDistrict,
      destinationInput: displayDistrict,
      activeDestination: displayDistrict,
      daysCount: targetDays,
      itineraryDays: days,
      customEditorText: nextCustomText,
    });

    if (showToast) {
      setPdfFeedback(
        `Predicted ${targetDays}-day itinerary & budget for ${displayDistrict}, ${displayState}!`
      );
      setTimeout(() => setPdfFeedback(''), 3500);
    }
  };

  const handleCountryChange = (val) => {
    if (val === '__custom__') {
      setCustomCountryInputMode(true);
      setCustomStateInputMode(true);
      setCustomDistrictInputMode(true);
      updateActiveSession({ countryInput: '', stateInput: '', districtInput: '' });
      return;
    }
    setCustomCountryInputMode(false);
    const nextStates = STATES_BY_COUNTRY[val] || [];
    const nextState = nextStates[0] || '';
    const nextDistricts = DISTRICTS_BY_STATE[nextState] || [];
    const nextDistrict = nextDistricts[0] || nextState || val;
    setCustomStateInputMode(nextStates.length === 0);
    setCustomDistrictInputMode(nextDistricts.length === 0);
    applyLocationPrediction({
      nextCountry: val,
      nextState: nextState || val,
      nextDistrict,
    });
  };

  const handleStateChange = (val) => {
    if (val === '__custom__') {
      setCustomStateInputMode(true);
      setCustomDistrictInputMode(true);
      updateActiveSession({ stateInput: '', districtInput: '' });
      return;
    }
    setCustomStateInputMode(false);
    const nextDistricts = DISTRICTS_BY_STATE[val] || [];
    const nextDistrict = nextDistricts[0] || val;
    setCustomDistrictInputMode(nextDistricts.length === 0);
    applyLocationPrediction({
      nextCountry: countryInput || 'India',
      nextState: val,
      nextDistrict,
    });
  };

  const handleDistrictChange = (val) => {
    if (val === '__custom__') {
      setCustomDistrictInputMode(true);
      updateActiveSession({ districtInput: '' });
      return;
    }
    setCustomDistrictInputMode(false);
    applyLocationPrediction({
      nextCountry: countryInput || 'India',
      nextState: stateInput || 'Tamil Nadu',
      nextDistrict: val,
    });
  };

  const handleQuickPick = (city) => {
    const h = resolveDestinationHierarchy(city);
    setCustomCountryInputMode(false);
    setCustomStateInputMode(false);
    setCustomDistrictInputMode(false);
    applyLocationPrediction({
      nextCountry: h.country,
      nextState: h.state,
      nextDistrict: h.district,
    });
  };

  const handleGeneratePlan = () => {
    applyLocationPrediction({
      nextCountry: countryInput || activeCountry || 'India',
      nextState: stateInput || activeState || 'Tamil Nadu',
      nextDistrict: districtInput || activeDistrict || 'Puducherry',
      nextDaysCount: daysCount,
    });
  };

  const handleDaysCountChange = (nextDays) => {
    const clamped = Math.min(14, Math.max(1, nextDays));
    const { days } = generateItineraryForLocation({
      country: activeCountry,
      state: activeState,
      district: activeDistrict,
      daysCount: clamped,
    });
    updateActiveSession((cur) => {
      const prevDays = Array.isArray(cur.itineraryDays) ? cur.itineraryDays : [];
      return {
        daysCount: clamped,
        itineraryDays: days.map((freshDay, idx) =>
          prevDays[idx] && prevDays[idx].dayNumber === freshDay.dayNumber
            ? {
                ...freshDay,
                area: prevDays[idx].area || freshDay.area,
                customDayNote: prevDays[idx].customDayNote || '',
              }
            : freshDay
        ),
      };
    });
  };

  const handleUpdateDayField = (dayNumber, field, value) => {
    updateActiveSession((cur) => {
      const prevDays = Array.isArray(cur.itineraryDays) ? cur.itineraryDays : [];
      return {
        itineraryDays: prevDays.map((d) =>
          d.dayNumber === dayNumber ? { ...d, [field]: value } : d
        ),
      };
    });
  };

  // Rich Custom Text Editor toolbar helpers
  const applyEditorFormatting = (type) => {
    const el = editorRef.current;
    const currentText = customEditorText || '';
    const start = el ? el.selectionStart : currentText.length;
    const end = el ? el.selectionEnd : currentText.length;
    const selected = currentText.slice(start, end);

    let replacement = '';
    let cursorOffset = 0;

    if (type === 'bold') {
      const inner = selected || 'Important Note';
      replacement = `**${inner}**`;
      cursorOffset = replacement.length;
    } else if (type === 'italic') {
      const inner = selected || 'Highlight';
      replacement = `*${inner}*`;
      cursorOffset = replacement.length;
    } else if (type === 'bullet') {
      if (selected) {
        replacement = selected
          .split('\n')
          .map((l) => (l.trim().startsWith('- ') ? l : `- ${l}`))
          .join('\n');
      } else {
        const prefix = start > 0 && currentText[start - 1] !== '\n' ? '\n' : '';
        replacement = `${prefix}- `;
      }
      cursorOffset = replacement.length;
    } else if (type === 'heading') {
      const nextDayNum = daysWithBudget.length + 1;
      const prefix = start > 0 && currentText[start - 1] !== '\n' ? '\n\n' : '';
      replacement = `${prefix}### Day ${nextDayNum} — Custom Stop & Dining Plan\n- Morning Spot & Breakfast: `;
      cursorOffset = replacement.length;
    } else if (type === 'budget') {
      const prefix = start > 0 && currentText[start - 1] !== '\n' ? '\n\n' : '';
      replacement = `${prefix}### Budget Summary (${getTravellerLabel(memberCount)})\n- **Total Trip Budget:** ${formatINR(budgetTotals.totalBudget)}\n- **Per-Person Share:** ${formatINR(budgetTotals.perPersonBudget)}\n- Stay: ${formatINR(budgetTotals.stayGroup)} | Food: ${formatINR(budgetTotals.foodGroup)} | Local Travel: ${formatINR(budgetTotals.travelGroup)} | Entry Fees: ${formatINR(budgetTotals.sightseeingGroup)}`;
      cursorOffset = replacement.length;
    }

    const updated =
      currentText.slice(0, start) + replacement + currentText.slice(end);
    setCustomEditorText(updated);

    requestAnimationFrame(() => {
      if (el) {
        el.focus();
        const nextPos = start + cursorOffset;
        el.setSelectionRange(nextPos, nextPos);
      }
    });
  };

  const handleResetEditorToPlan = () => {
    setCustomEditorText(
      buildInitialCustomEditorText(
        `${activeDistrict}, ${activeState}`,
        memberCount,
        daysWithBudget,
        budgetTotals
      )
    );
  };

  // Multi-page jsPDF generator with automatic page-break management
  const handleDownloadPdf = () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);

    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 14;
      const maxTextWidth = pageWidth - margin * 2;
      let y = 14;

      const ensureSpace = (neededMm = 12) => {
        if (y + neededMm > pageHeight - 16) {
          doc.addPage();
          y = 16;
        }
      };

      const addWrappedText = (text, x, lineHeight = 5, fontSize = 9.5, style = 'normal', color = [30, 41, 59]) => {
        doc.setFont('helvetica', style);
        doc.setFontSize(fontSize);
        doc.setTextColor(...color);
        const clean = String(text || '').replace(/₹/g, 'Rs. ');
        const lines = doc.splitTextToSize(clean, maxTextWidth - (x - margin));
        lines.forEach((line) => {
          ensureSpace(lineHeight + 2);
          doc.text(line, x, y);
          y += lineHeight;
        });
      };

      // Top Branded Emerald Banner
      doc.setFillColor(13, 82, 54);
      doc.roundedRect(margin, y, maxTextWidth, 24, 3, 3, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(255, 255, 255);
      doc.text('STS FINTECH - Tourist & Travel Budget Plan', margin + 5, y + 9);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(209, 250, 229);
      doc.text(
        `Location: ${activeDistrict}, ${activeState}, ${activeCountry}  |  ${daysWithBudget.length}D  |  ${getTravellerLabel(memberCount)}  |  ${tierObj.label}`,
        margin + 5,
        y + 17
      );
      y += 30;

      // Budget Summary Box
      doc.setFillColor(242, 251, 247);
      doc.setDrawColor(167, 243, 208);
      doc.roundedRect(margin, y, maxTextWidth, 26, 2.5, 2.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(6, 95, 70);
      doc.text(
        `Total Trip Budget (${getTravellerLabel(memberCount)}): ${formatPdfCurrency(budgetTotals.totalBudget)}`,
        margin + 5,
        y + 8
      );
      doc.text(
        `Per-Person Share: ${formatPdfCurrency(budgetTotals.perPersonBudget)}`,
        pageWidth - margin - 5,
        y + 8,
        { align: 'right' }
      );

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      doc.text(
        `Stay: ${formatPdfCurrency(budgetTotals.stayGroup)}   |   Food: ${formatPdfCurrency(budgetTotals.foodGroup)}   |   Local Travel: ${formatPdfCurrency(budgetTotals.travelGroup)}   |   Sightseeing/Entry: ${formatPdfCurrency(budgetTotals.sightseeingGroup)}`,
        margin + 5,
        y + 16
      );
      doc.text(
        `Per Person Breakdown -> Stay: ${formatPdfCurrency(budgetTotals.stayPP)} | Food: ${formatPdfCurrency(budgetTotals.foodPP)} | Travel: ${formatPdfCurrency(budgetTotals.travelPP)} | Entry: ${formatPdfCurrency(budgetTotals.sightseeingPP)}`,
        margin + 5,
        y + 22
      );
      y += 33;

      // Day-by-Day Itinerary Sections
      daysWithBudget.forEach((day) => {
        ensureSpace(34);

        doc.setFillColor(236, 253, 245);
        doc.setDrawColor(110, 231, 183);
        doc.roundedRect(margin, y, maxTextWidth, 10, 2, 2, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(6, 78, 59);
        doc.text(`DAY ${day.dayNumber}: ${day.area}`, margin + 4, y + 6.7);

        doc.setFontSize(9);
        doc.text(
          `Group: ${formatPdfCurrency(day.scaledGroup.total)} (${formatPdfCurrency(day.scaledPerPerson.total)}/person)`,
          pageWidth - margin - 4,
          y + 6.7,
          { align: 'right' }
        );
        y += 14;

        // Famous Places
        addWrappedText('Famous Places to Visit:', margin + 2, 5, 9.5, 'bold', [15, 23, 42]);
        day.places.forEach((p) => {
          const feeLabel = p.cost > 0 ? formatPdfCurrency(p.cost) : 'Free Entry';
          addWrappedText(
            `- ${p.name} (${p.timing}) - ${feeLabel}`,
            margin + 5,
            4.6,
            8.8,
            'normal',
            [51, 65, 85]
          );
        });
        y += 2;

        // Famous Local Food
        addWrappedText('Famous Local Food & Must-Try Spots:', margin + 2, 5, 9.5, 'bold', [15, 23, 42]);
        day.food.forEach((f) => {
          addWrappedText(
            `- ${f.meal}: ${f.spot} - ${f.dish} (~${formatPdfCurrency(f.cost)}/person)`,
            margin + 5,
            4.6,
            8.8,
            'normal',
            [51, 65, 85]
          );
        });
        y += 2;

        // Day-wise Budget Breakdown
        addWrappedText(
          `Day ${day.dayNumber} Budget (${getTravellerLabel(memberCount)}): Stay ${formatPdfCurrency(day.scaledGroup.stay)} | Food ${formatPdfCurrency(day.scaledGroup.food)} | Travel ${formatPdfCurrency(day.scaledGroup.travel)} | Entry Fees ${formatPdfCurrency(day.scaledGroup.sightseeing)}`,
          margin + 2,
          4.8,
          8.5,
          'bold',
          [6, 95, 70]
        );

        if (day.customDayNote && day.customDayNote.trim()) {
          addWrappedText(
            `Day ${day.dayNumber} Custom Note: ${day.customDayNote.trim()}`,
            margin + 2,
            4.8,
            8.6,
            'italic',
            [71, 85, 105]
          );
        }
        y += 5;
      });

      // Custom Itinerary & Notes Text Editor Content
      if (customEditorText && customEditorText.trim()) {
        ensureSpace(20);
        doc.setDrawColor(203, 213, 225);
        doc.line(margin, y, pageWidth - margin, y);
        y += 6;

        addWrappedText(
          'Custom Itinerary & Travel Notes',
          margin,
          6,
          11,
          'bold',
          [13, 82, 54]
        );
        y += 1;

        customEditorText.split('\n').forEach((rawLine) => {
          const trimmed = rawLine.trim();
          if (!trimmed) {
            y += 2.5;
            return;
          }
          const cleanMarkdown = trimmed.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1');
          if (cleanMarkdown.startsWith('### ')) {
            addWrappedText(cleanMarkdown.slice(4), margin, 5.2, 10, 'bold', [15, 23, 42]);
          } else {
            addWrappedText(cleanMarkdown, margin + 2, 4.8, 9, 'normal', [51, 65, 85]);
          }
        });
      }

      // Page Footers
      const totalPages = doc.getNumberOfPages();
      for (let p = 1; p <= totalPages; p += 1) {
        doc.setPage(p);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(
          `Generated by STS FINTECH ExpenseTrack  •  ${activeDistrict}, ${activeState}, ${activeCountry}`,
          margin,
          pageHeight - 8
        );
        doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 8, {
          align: 'right',
        });
      }

      const toSlug = (val, fallback) =>
        String(val || '')
          .trim()
          .replace(/[^a-zA-Z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || fallback;
      const districtSlug = toSlug(activeDistrict, 'Trip');
      const stateSlug = toSlug(activeState, activeCountry || 'Plan');
      const pdfFileName = `${districtSlug}-${stateSlug}-Travel-Budget-Plan.pdf`;
      doc.save(pdfFileName);

      setPdfFeedback(`Downloaded ${pdfFileName}!`);
      setTimeout(() => setPdfFeedback(''), 4000);
    } catch (err) {
      console.error('PDF generation fallback to print:', err);
      setPdfFeedback('Opening print-to-PDF dialog...');
      window.print();
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Feedback Toast */}
      {pdfFeedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-semibold flex items-center justify-between shadow-sm animate-fadeIn">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{pdfFeedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setPdfFeedback('')}
            className="text-xs font-bold opacity-70 hover:opacity-100 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Your Trip Sessions Switcher Bar (Auto-synced from Split & Collect + Custom Trips) */}
      <section className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="p-2 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-400">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Your Trip Sessions
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F2FBF7] dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  {allSessionsList.length} {allSessionsList.length === 1 ? 'Session' : 'Sessions'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Auto-synced with Split &amp; Collect groups and your custom trip plans — click any session to open immediately.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {activeSession?.source === 'split' && typeof onBackToSplitCollect === 'function' && (
              <button
                type="button"
                onClick={handleReturnToSplitGroup}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Split &amp; Collect</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCreateCustomTrip}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Custom Trip</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allSessionsList.map((sess) => {
            const isActive = sess.id === activeSession.id;
            const mCount = Math.max(1, Number(sess.memberCount) || 1);
            const mLabel = `${mCount} ${mCount === 1 ? 'Member' : 'Members'}`;
            const sessDistrict = sess.activeDistrict || sess.activeDestination || 'Puducherry';
            const labelText =
              sess.source === 'split'
                ? `${sess.groupTitle} — ${sessDistrict} (${mLabel})`
                : `${sessDistrict} (${mLabel})`;

            return (
              <div
                key={sess.id}
                onClick={() => handleSelectSession(sess.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectSession(sess.id);
                  }
                }}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  isActive
                    ? 'bg-[#0d5236] dark:bg-emerald-600 text-white border-[#0d5236] dark:border-emerald-500 shadow-sm'
                    : 'bg-[#F2FBF7] dark:bg-zinc-950 hover:bg-emerald-100/70 dark:hover:bg-zinc-800 text-slate-800 dark:text-slate-200 border-emerald-200/80 dark:border-zinc-800'
                }`}
              >
                <span
                  className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded font-extrabold ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : sess.source === 'split'
                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                      : 'bg-slate-200/80 dark:bg-zinc-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {sess.source === 'split' ? 'Split Group' : 'Custom'}
                </span>
                <span className="truncate max-w-[260px] sm:max-w-none">{labelText}</span>
                {sess.source !== 'split' && allSessionsList.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => handleDeleteCustomSession(e, sess.id)}
                    title="Remove custom trip session"
                    className={`p-0.5 rounded-full transition cursor-pointer ${
                      isActive
                        ? 'hover:bg-white/20 text-white/80 hover:text-white'
                        : 'hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                    }`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Top Page Header & Trip Configuration Control Card */}
      <section className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="p-3 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-400 shrink-0">
              <Plane className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {t('tourist_travel_budget', 'Tourist & Travel Budget')}
                </h1>
                <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-[#F2FBF7] dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 tracking-wider">
                  TRIP PLANNER &amp; PDF STUDIO
                </span>
                {activeSession?.source === 'split' && activeSession?.groupTitle && (
                  <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white tracking-wider">
                    Synced: {activeSession.groupTitle}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                {t(
                  'tourist_travel_budget_subtitle',
                  'Plan group trip budgets, Day 1 to Day N famous places & local food, customize your notes, preview live, and download a PDF.'
                )}
              </p>
            </div>
          </div>

          {/* Primary PDF Action Buttons */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Sheet</span>
            </button>
            <button
              type="button"
              disabled={isExportingPdf}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer active:scale-[0.99] disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>{isExportingPdf ? 'Generating PDF...' : 'Download PDF'}</span>
            </button>
          </div>
        </div>

        {/* Trip Configuration Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 7 cols: Cascading Country -> State -> District Predictors + Quick-Pick Chips + Days + Tier */}
          <div className="lg:col-span-7 space-y-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Location Predictor (Country → State → District)</span>
                </label>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#F2FBF7] dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  {regionalTier.label}
                </span>
              </div>

              {/* 3-Column Cascading Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* 1. Country */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      Country
                    </label>
                    {customCountryInputMode && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomCountryInputMode(false);
                          handleCountryChange('India');
                        }}
                        className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                      >
                        Use List
                      </button>
                    )}
                  </div>
                  {customCountryInputMode ? (
                    <input
                      type="text"
                      value={countryInput}
                      onChange={(e) =>
                        updateActiveSession({ countryInput: e.target.value })
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleGeneratePlan();
                        }
                      }}
                      placeholder="Type country..."
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F2FBF7] dark:bg-zinc-950 border border-emerald-200/80 dark:border-zinc-700 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                  ) : (
                    <select
                      value={COUNTRY_OPTIONS.includes(countryInput) ? countryInput : '__custom__'}
                      onChange={(e) => handleCountryChange(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F2FBF7] dark:bg-zinc-950 border border-emerald-200/80 dark:border-zinc-700 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40 cursor-pointer"
                    >
                      {COUNTRY_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                      <option value="__custom__">+ Custom Country...</option>
                    </select>
                  )}
                </div>

                {/* 2. State */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      State / Region
                    </label>
                    {customStateInputMode && availableStates.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomStateInputMode(false);
                          handleStateChange(availableStates[0]);
                        }}
                        className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                      >
                        Use List
                      </button>
                    )}
                  </div>
                  {customStateInputMode || availableStates.length === 0 ? (
                    <input
                      type="text"
                      value={stateInput}
                      onChange={(e) =>
                        updateActiveSession({ stateInput: e.target.value })
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleGeneratePlan();
                        }
                      }}
                      placeholder="Type state..."
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F2FBF7] dark:bg-zinc-950 border border-emerald-200/80 dark:border-zinc-700 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                  ) : (
                    <select
                      value={availableStates.includes(stateInput) ? stateInput : '__custom__'}
                      onChange={(e) => handleStateChange(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F2FBF7] dark:bg-zinc-950 border border-emerald-200/80 dark:border-zinc-700 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40 cursor-pointer"
                    >
                      {availableStates.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                      <option value="__custom__">+ Custom State...</option>
                    </select>
                  )}
                </div>

                {/* 3. District */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      District / City
                    </label>
                    {customDistrictInputMode && availableDistricts.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomDistrictInputMode(false);
                          handleDistrictChange(availableDistricts[0]);
                        }}
                        className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                      >
                        Use List
                      </button>
                    )}
                  </div>
                  {customDistrictInputMode || availableDistricts.length === 0 ? (
                    <input
                      type="text"
                      value={districtInput}
                      onChange={(e) =>
                        updateActiveSession({ districtInput: e.target.value })
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleGeneratePlan();
                        }
                      }}
                      placeholder="Type district or city..."
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F2FBF7] dark:bg-zinc-950 border border-emerald-200/80 dark:border-zinc-700 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                  ) : (
                    <select
                      value={availableDistricts.includes(districtInput) ? districtInput : '__custom__'}
                      onChange={(e) => handleDistrictChange(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#F2FBF7] dark:bg-zinc-950 border border-emerald-200/80 dark:border-zinc-700 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40 cursor-pointer"
                    >
                      {availableDistricts.map((dist) => (
                        <option key={dist} value={dist}>
                          {dist}
                        </option>
                      ))}
                      <option value="__custom__">+ Custom District...</option>
                    </select>
                  )}
                </div>
              </div>

              {/* Action CTA + Quick-Pick Chips */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-0.5">
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_QUICK_PICKS.map((city) => {
                    const chipHierarchy = resolveDestinationHierarchy(city);
                    const isSelected =
                      activeDistrict.toLowerCase() === chipHierarchy.district.toLowerCase();
                    return (
                      <button
                        key={city}
                        type="button"
                        onClick={() => handleQuickPick(city)}
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                            : 'bg-[#F2FBF7] dark:bg-zinc-950 text-emerald-900 dark:text-slate-300 border-emerald-200/80 dark:border-zinc-800 hover:border-emerald-400'
                        }`}
                      >
                        {city}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleGeneratePlan}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition cursor-pointer active:scale-[0.99] shrink-0"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Day-Wise Plan &amp; Budget</span>
                </button>
              </div>
            </div>

            {/* Duration & Budget Tier Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {/* Number of Days Stepper */}
              <div className="rounded-xl bg-slate-50/80 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-zinc-800 p-3.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-2">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Trip Duration (1–14 Days)</span>
                </label>
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleDaysCountChange(daysCount - 1)}
                    disabled={daysCount <= 1}
                    className="w-9 h-9 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer transition"
                    aria-label="Decrease days"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <div className="text-center">
                    <span className="text-lg font-black text-slate-900 dark:text-white tabular-nums">
                      {daysCount}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 ml-1">
                      {daysCount === 1 ? 'Day' : 'Days'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDaysCountChange(daysCount + 1)}
                    disabled={daysCount >= 14}
                    className="w-9 h-9 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer transition"
                    aria-label="Increase days"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Budget Tier Selector */}
              <div className="rounded-xl bg-slate-50/80 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-zinc-800 p-3.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-2">
                  <Wallet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Budget Tier</span>
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {BUDGET_TIERS.map((tier) => {
                    const active = budgetTier === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setBudgetTier(tier.id)}
                        className={`py-2 px-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                            : 'bg-white dark:bg-zinc-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-zinc-700 hover:border-emerald-400'
                        }`}
                      >
                        {tier.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Right 5 cols: Traveller / Group Size Selector + Total & Per-Person KPI */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl bg-[#F2FBF7]/80 dark:bg-zinc-950/70 border border-emerald-200/80 dark:border-zinc-800 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Travellers / Group Size</span>
                </label>
                <span className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/70 px-2.5 py-0.5 rounded-full">
                  {getTravellerLabel(memberCount)}
                </span>
              </div>

              {/* Quick-select pills: Individual (1), 2 Members, 3 Members, 4+ Members */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {[
                  { label: 'Individual (1)', count: 1 },
                  { label: '2 Members', count: 2 },
                  { label: '3 Members', count: 3 },
                ].map((opt) => {
                  const active = memberCount === opt.count;
                  return (
                    <button
                      key={opt.count}
                      type="button"
                      onClick={() => setMemberCount(opt.count)}
                      className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                        active
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-white dark:bg-zinc-900 text-slate-700 dark:text-slate-300 border-emerald-200/80 dark:border-zinc-700 hover:border-emerald-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setMemberCount((prev) => (prev >= 4 ? prev : 4))}
                  className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                    memberCount >= 4
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-white dark:bg-zinc-900 text-slate-700 dark:text-slate-300 border-emerald-200/80 dark:border-zinc-700 hover:border-emerald-400'
                  }`}
                >
                  4+ Members
                </button>
              </div>

              {/* Interactive +/- Stepper for Custom Group Size */}
              <div className="flex items-center justify-between gap-3 pt-1 px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-emerald-200/70 dark:border-zinc-800">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Custom Member Count:
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMemberCount((prev) => Math.max(1, prev - 1))}
                    disabled={memberCount <= 1}
                    className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-emerald-100 dark:hover:bg-zinc-700 flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer transition"
                    aria-label="Decrease member count"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-black text-slate-900 dark:text-white tabular-nums">
                    {memberCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMemberCount((prev) => Math.min(50, prev + 1))}
                    className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-emerald-100 dark:hover:bg-zinc-700 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer transition"
                    aria-label="Increase member count"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Dual Total & Per-Person Budget Cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#0d5236] text-white p-4 shadow-sm">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                  Total Trip Budget
                </span>
                <div className="text-xl sm:text-2xl font-black mt-1 tabular-nums">
                  {formatINR(budgetTotals.totalBudget)}
                </div>
                <p className="text-[11px] text-emerald-200/90 mt-1">
                  For {getTravellerLabel(memberCount)} • {daysWithBudget.length}D
                </p>
              </div>

              <div className="rounded-2xl bg-[#F2FBF7] dark:bg-zinc-950 border border-emerald-200 dark:border-zinc-800 p-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Per-Person Share
                </span>
                <div className="text-xl sm:text-2xl font-black text-emerald-800 dark:text-emerald-400 mt-1 tabular-nums">
                  {formatINR(budgetTotals.perPersonBudget)}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                  {tierObj.label} Tier • All-Inclusive
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Split Workspace: Left = Day-by-Day Planner + Custom Text Editor | Right = Live A4 Preview Sheet */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (7 cols): Day-by-Day Area, Famous Places & Food + Custom Text Editor */}
        <div className="xl:col-span-7 space-y-6">
          {/* Day-by-Day Itinerary Cards */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
                  <Compass className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    Day-by-Day Area, Famous Places &amp; Local Food Plan
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {activeDistrict}, {activeState}, {activeCountry} • {regionalTier.label} • Scaled for {getTravellerLabel(memberCount)} ({tierObj.label} Tier)
                  </p>
                </div>
              </div>
            </div>

            {daysWithBudget.map((day) => {
              const isEditingThisDay = editingDayNumber === day.dayNumber;
              return (
                <div
                  key={day.dayNumber}
                  className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-4"
                >
                  {/* Day Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-zinc-800">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="px-3 py-1 rounded-xl bg-emerald-600 text-white text-xs font-black tracking-wide shrink-0">
                        DAY {day.dayNumber}
                      </span>
                      {isEditingThisDay ? (
                        <input
                          type="text"
                          value={day.area}
                          onChange={(e) =>
                            handleUpdateDayField(day.dayNumber, 'area', e.target.value)
                          }
                          className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-[#F2FBF7] dark:bg-zinc-950 border border-emerald-400 text-sm font-bold text-slate-900 dark:text-white focus:outline-none"
                        />
                      ) : (
                        <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                          {day.area}
                        </h3>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-[#F2FBF7] dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 tabular-nums">
                        {formatINR(day.scaledGroup.total)} total
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingDayNumber(isEditingThisDay ? null : day.dayNumber)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-emerald-100 dark:hover:bg-zinc-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>{isEditingThisDay ? 'Done' : 'Edit Day'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Famous Places & Famous Food Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Famous Places */}
                    <div className="rounded-xl bg-slate-50/70 dark:bg-zinc-950/60 border border-slate-200/70 dark:border-zinc-800 p-3.5 space-y-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
                        <Camera className="w-3.5 h-3.5" />
                        <span>Famous Places to Visit</span>
                      </div>
                      <div className="space-y-2">
                        {day.places.map((place, pIdx) => (
                          <div
                            key={pIdx}
                            className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200/70 dark:border-zinc-800 flex items-start justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                                {place.name}
                              </p>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                                <Clock className="w-2.5 h-2.5" />
                                <span>{place.timing}</span>
                              </p>
                            </div>
                            <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F2FBF7] dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800 tabular-nums">
                              {place.cost > 0 ? formatINR(place.cost) : 'Free'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Famous Local Food */}
                    <div className="rounded-xl bg-[#F2FBF7]/60 dark:bg-zinc-950/60 border border-emerald-200/70 dark:border-zinc-800 p-3.5 space-y-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                        <Utensils className="w-3.5 h-3.5" />
                        <span>Famous Local Food &amp; Spots</span>
                      </div>
                      <div className="space-y-2">
                        {day.food.map((item, fIdx) => (
                          <div
                            key={fIdx}
                            className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-emerald-100 dark:border-zinc-800 flex items-start justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300">
                                  {item.meal}
                                </span>
                                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                  {item.spot}
                                </p>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                                {item.dish}
                              </p>
                            </div>
                            <span className="shrink-0 text-[10px] font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                              ~{formatINR(item.cost)}/pp
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Inline Day Custom Note Editor (when Edit Day is active or note exists) */}
                  {(isEditingThisDay || (day.customDayNote && day.customDayNote.trim())) && (
                    <div className="rounded-xl bg-[#F2FBF7] dark:bg-zinc-950 border border-emerald-200/80 dark:border-zinc-800 p-3">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400 mb-1">
                        Day {day.dayNumber} Custom Note (Included in Live Preview &amp; PDF)
                      </label>
                      {isEditingThisDay ? (
                        <textarea
                          rows={2}
                          value={day.customDayNote || ''}
                          onChange={(e) =>
                            handleUpdateDayField(day.dayNumber, 'customDayNote', e.target.value)
                          }
                          placeholder={`Add custom timings, hotel booking name, or reminders for Day ${day.dayNumber}...`}
                          className="w-full rounded-lg bg-white dark:bg-zinc-900 border border-emerald-300 dark:border-zinc-700 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none resize-none"
                        />
                      ) : (
                        <p className="text-xs italic text-slate-700 dark:text-slate-300">
                          {day.customDayNote}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Day-Wise Budget Breakdown Bar */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    {[
                      { label: 'Stay', groupVal: day.scaledGroup.stay, ppVal: day.scaledPerPerson.stay },
                      { label: 'Food', groupVal: day.scaledGroup.food, ppVal: day.scaledPerPerson.food },
                      { label: 'Local Travel', groupVal: day.scaledGroup.travel, ppVal: day.scaledPerPerson.travel },
                      { label: 'Entry / Activities', groupVal: day.scaledGroup.sightseeing, ppVal: day.scaledPerPerson.sightseeing },
                    ].map((cat) => (
                      <div
                        key={cat.label}
                        className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950/70 border border-slate-200/70 dark:border-zinc-800"
                      >
                        <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                          {cat.label}
                        </p>
                        <p className="text-xs font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
                          {formatINR(cat.groupVal)}
                        </p>
                        <p className="text-[10px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {formatINR(cat.ppVal)} / person
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </section>

          {/* Built-In Custom Itinerary & Notes Text Editor */}
          <section className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
                  <ClipboardList className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Custom Itinerary &amp; Notes Text Editor
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Freely edit your trip notes, packing checklist, or Day-by-Day changes before downloading PDF
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleResetEditorToPlan}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition self-start sm:self-auto"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Sync Current Plan</span>
              </button>
            </div>

            {/* Formatting Toolbar */}
            <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-[#F2FBF7] dark:bg-zinc-950 border border-emerald-200/80 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => applyEditorFormatting('bold')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 hover:bg-emerald-100 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer transition"
                title="Bold"
              >
                <Bold className="w-3.5 h-3.5" />
                <span>Bold</span>
              </button>
              <button
                type="button"
                onClick={() => applyEditorFormatting('italic')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 hover:bg-emerald-100 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition"
                title="Italic"
              >
                <Italic className="w-3.5 h-3.5" />
                <span>Italic</span>
              </button>
              <button
                type="button"
                onClick={() => applyEditorFormatting('bullet')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 hover:bg-emerald-100 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition"
                title="Bullet List"
              >
                <List className="w-3.5 h-3.5" />
                <span>Bullet List</span>
              </button>
              <button
                type="button"
                onClick={() => applyEditorFormatting('heading')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 hover:bg-emerald-100 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition"
                title="Add Day Heading"
              >
                <Heading className="w-3.5 h-3.5" />
                <span>Add Day Heading</span>
              </button>
              <button
                type="button"
                onClick={() => applyEditorFormatting('budget')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition ml-auto"
                title="Insert live budget summary"
              >
                <IndianRupee className="w-3.5 h-3.5" />
                <span>Insert Budget Summary</span>
              </button>
            </div>

            <textarea
              ref={editorRef}
              rows={9}
              value={customEditorText}
              onChange={(e) => setCustomEditorText(e.target.value)}
              placeholder="Write custom trip timings, hotel confirmations, packing checklist, or Day 1/Day 2 edits here..."
              className="w-full rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 p-4 text-xs sm:text-sm font-mono text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </section>
        </div>

        {/* RIGHT COLUMN (5 cols): Live On-Screen A4 PDF Preview Sheet */}
        <div className="xl:col-span-5 xl:sticky xl:top-4 space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <h2 className="text-sm font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Live PDF Document Preview
              </h2>
            </div>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>
          </div>

          {/* Crisp A4-Styled White Preview Sheet */}
          <div className="bg-white text-slate-900 border border-slate-200 dark:border-zinc-700 rounded-2xl shadow-lg overflow-hidden">
            {/* Document Emerald Header */}
            <div className="bg-[#0d5236] text-white px-5 py-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-200">
                    STS FINTECH PRIVATE LIMITED
                  </p>
                  <h3 className="text-base font-black tracking-tight mt-0.5">
                    Tourist &amp; Travel Budget Plan
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-white/15 text-[10px] font-bold uppercase tracking-wider">
                  {tierObj.label} Tier
                </span>
              </div>

              <div className="mt-3 pt-2.5 border-t border-white/15 grid grid-cols-12 gap-2 text-[11px]">
                <div className="col-span-6">
                  <span className="text-emerald-200 block text-[9px] uppercase">Location (District, State, Country)</span>
                  <span className="font-bold leading-snug block">
                    {activeDistrict}, {activeState}, {activeCountry}
                  </span>
                </div>
                <div className="col-span-3">
                  <span className="text-emerald-200 block text-[9px] uppercase">Group Size</span>
                  <span className="font-bold">{getTravellerLabel(memberCount)}</span>
                </div>
                <div className="col-span-3">
                  <span className="text-emerald-200 block text-[9px] uppercase">Duration</span>
                  <span className="font-bold">{daysWithBudget.length} Days</span>
                </div>
              </div>
            </div>

            {/* Document Body */}
            <div className="p-5 space-y-4 max-h-[78vh] overflow-y-auto">
              {/* Total & Per-Person Budget Table */}
              <div className="rounded-xl bg-[#F2FBF7] border border-emerald-200 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-emerald-200/80">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-emerald-800 block">
                      Total Trip Budget ({getTravellerLabel(memberCount)})
                    </span>
                    <span className="text-lg font-black text-slate-900 tabular-nums">
                      {formatINR(budgetTotals.totalBudget)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold uppercase text-emerald-800 block">
                      Per-Person Share
                    </span>
                    <span className="text-base font-black text-emerald-800 tabular-nums">
                      {formatINR(budgetTotals.perPersonBudget)}
                    </span>
                  </div>
                </div>

                <table className="w-full text-[11px]">
                  <thead>
                    <tr className="text-left text-slate-500 border-b border-emerald-200/60">
                      <th className="py-1 font-semibold">Category</th>
                      <th className="py-1 font-semibold text-right">Per Person</th>
                      <th className="py-1 font-semibold text-right">Group Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-100">
                    <tr>
                      <td className="py-1 font-medium text-slate-700">Stay / Accommodation</td>
                      <td className="py-1 text-right tabular-nums">{formatINR(budgetTotals.stayPP)}</td>
                      <td className="py-1 text-right font-bold tabular-nums">{formatINR(budgetTotals.stayGroup)}</td>
                    </tr>
                    <tr>
                      <td className="py-1 font-medium text-slate-700">Food &amp; Local Dining</td>
                      <td className="py-1 text-right tabular-nums">{formatINR(budgetTotals.foodPP)}</td>
                      <td className="py-1 text-right font-bold tabular-nums">{formatINR(budgetTotals.foodGroup)}</td>
                    </tr>
                    <tr>
                      <td className="py-1 font-medium text-slate-700">Local Transport</td>
                      <td className="py-1 text-right tabular-nums">{formatINR(budgetTotals.travelPP)}</td>
                      <td className="py-1 text-right font-bold tabular-nums">{formatINR(budgetTotals.travelGroup)}</td>
                    </tr>
                    <tr>
                      <td className="py-1 font-medium text-slate-700">Sightseeing &amp; Entry</td>
                      <td className="py-1 text-right tabular-nums">{formatINR(budgetTotals.sightseeingPP)}</td>
                      <td className="py-1 text-right font-bold tabular-nums">{formatINR(budgetTotals.sightseeingGroup)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Day 1..N Area, Places & Food Preview */}
              <div className="space-y-3">
                {daysWithBudget.map((day) => (
                  <div
                    key={day.dayNumber}
                    className="rounded-xl border border-slate-200 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
                      <h4 className="text-xs font-black text-emerald-900">
                        Day {day.dayNumber} — {day.area}
                      </h4>
                      <span className="text-[11px] font-bold text-emerald-700 tabular-nums shrink-0">
                        {formatINR(day.scaledGroup.total)}
                      </span>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Famous Places
                      </p>
                      <ul className="mt-0.5 space-y-0.5 text-[11px] text-slate-700">
                        {day.places.map((p, idx) => (
                          <li key={idx} className="flex items-center justify-between gap-2">
                            <span className="truncate">• {p.name}</span>
                            <span className="text-[10px] text-slate-500 shrink-0 tabular-nums">
                              {p.cost > 0 ? formatINR(p.cost) : 'Free'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Famous Local Food
                      </p>
                      <ul className="mt-0.5 space-y-0.5 text-[11px] text-slate-700">
                        {day.food.map((f, idx) => (
                          <li key={idx} className="truncate">
                            • <strong className="font-semibold">{f.meal}:</strong> {f.spot} ({f.dish})
                          </li>
                        ))}
                      </ul>
                    </div>

                    {day.customDayNote && day.customDayNote.trim() && (
                      <p className="text-[11px] italic text-emerald-800 bg-[#F2FBF7] rounded-lg px-2.5 py-1.5">
                        Note: {day.customDayNote.trim()}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {/* Live Rendered Custom Editor Notes */}
              {customEditorText && customEditorText.trim() && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Custom Edited Notes &amp; Checklist
                  </p>
                  {customEditorText.split('\n').map((line, i) => renderFormattedLine(line, i))}
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                <span>STS FINTECH • Travel Budget Studio</span>
                <span>{new Date().toLocaleDateString('en-IN')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
