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
import {
  localizeLocationName,
  localizeMeal,
  localizeTiming,
  localizeAreaText,
  localizePlaceName,
  localizeFoodSpot,
  localizeFoodDish,
  localizeBudgetTier,
  localizeRegionalTier,
  formatLocalizedDate,
} from '../utils/travelTranslations';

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
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

function formatPdfCurrency(value) {
  const num = Number(value) || 0;
  return `Rs. ${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function getTravellerLabel(count, t) {
  if (count <= 1) {
    return typeof t === 'function' ? t('tt_individual', 'Individual (1)') : 'Individual (1)';
  }
  const membersWord = typeof t === 'function' ? t('tt_members', 'Members') : 'Members';
  return `${count} ${membersWord}`;
}

function buildInitialCustomEditorText(destination, memberCount, daysWithBudget, totals, t, language = 'en') {
  const tr = typeof t === 'function' ? t : (_, fb) => fb;
  const groupLabel = getTravellerLabel(memberCount, tr);
  const lines = [
    `### ${destination} ${tr('tt_notes_heading_suffix', 'Trip Notes & Custom Checklist')} (${groupLabel})`,
    `- **${tr('tt_total_est_budget', 'Total Estimated Budget:')}** ${formatINR(totals.totalBudget)} (${formatINR(totals.perPersonBudget)} ${tr('tt_per_person_word', 'per person')})`,
    `- ${tr('tt_carry_id_tip', 'Carry valid Government Photo ID, UPI/Cash backup, power bank & comfortable walking shoes.')}`,
    '',
  ];
  daysWithBudget.forEach((d) => {
    const dayArea = localizeAreaText(d.area, language);
    const topPlaces = (d.places || [])
      .map((p) => localizePlaceName(p.name, language))
      .slice(0, 2)
      .join(', ');
    const firstSpot = d.food?.[0]?.spot
      ? localizeFoodSpot(d.food[0].spot, language)
      : tr('tt_default_local_breakfast', 'Local Breakfast');
    lines.push(
      `- **${tr('tt_day', 'Day')} ${d.dayNumber} (${dayArea}):** ${topPlaces} | ${tr('tt_must_try', 'Must-try:')} ${firstSpot}`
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
  const { t, language } = useLanguage();
  const editorRef = useRef(null);
  const manualEditorSessionsRef = useRef(new Set());

  const [sessionStore, setSessionStore] = useState(loadInitialSessionStore);
  const [editingDayNumber, setEditingDayNumber] = useState(null);
  const [isEditingCustomNotes, setIsEditingCustomNotes] = useState(false);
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

  const displayActiveCountry = localizeLocationName(activeCountry, language);
  const displayActiveState = localizeLocationName(activeState, language);
  const displayActiveDistrict = localizeLocationName(activeDistrict, language);
  const displayRegionalTierLabel = localizeRegionalTier(
    regionalTier.id,
    regionalTier.label,
    language,
    t
  );
  const displayTierLabel = localizeBudgetTier(
    tierObj.id,
    tierObj.label,
    language,
    t
  );

  // Keep Custom Itinerary & Notes synced with active trip parameters & language unless manually edited
  useEffect(() => {
    if (manualEditorSessionsRef.current.has(activeSession.id)) return;
    const syncedText = buildInitialCustomEditorText(
      `${displayActiveDistrict}, ${displayActiveState}`,
      memberCount,
      daysWithBudget,
      budgetTotals,
      t,
      language
    );
    if (syncedText !== customEditorText) {
      updateActiveSession({ customEditorText: syncedText });
    }
  }, [
    activeSession.id,
    displayActiveDistrict,
    displayActiveState,
    memberCount,
    budgetTier,
    daysWithBudget,
    budgetTotals,
    language,
    t,
  ]);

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
    manualEditorSessionsRef.current.delete(activeSession.id);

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
      `${localizeLocationName(displayDistrict, language)}, ${localizeLocationName(displayState, language)}`,
      memberCount,
      previewDays,
      {
        perPersonBudget,
        totalBudget: perPersonBudget * memberCount,
      },
      t,
      language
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
        `${t('tt_predicted_toast', 'Predicted itinerary & budget for')} ${localizeLocationName(displayDistrict, language)}, ${localizeLocationName(displayState, language)} (${targetDays} ${targetDays === 1 ? t('tt_day', 'Day') : t('tt_days', 'Days')})`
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
      const inner = selected || t('tt_important_note', 'Important Note');
      replacement = `**${inner}**`;
      cursorOffset = replacement.length;
    } else if (type === 'italic') {
      const inner = selected || t('tt_highlight', 'Highlight');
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
      replacement = `${prefix}### ${t('tt_day', 'Day')} ${nextDayNum} — ${t('tt_custom_stop_heading', 'Custom Stop & Dining Plan')}\n- ${t('tt_morning_spot_label', 'Morning Spot & Breakfast:')} `;
      cursorOffset = replacement.length;
    } else if (type === 'budget') {
      const prefix = start > 0 && currentText[start - 1] !== '\n' ? '\n\n' : '';
      replacement = `${prefix}### ${t('tt_budget_summary_heading', 'Budget Summary')} (${getTravellerLabel(memberCount, t)})\n- **${t('tt_total_trip_budget', 'Total Trip Budget')}:** ${formatINR(budgetTotals.totalBudget)}\n- **${t('tt_per_person_share', 'Per-Person Share')}:** ${formatINR(budgetTotals.perPersonBudget)}\n- ${t('tt_stay', 'STAY')}: ${formatINR(budgetTotals.stayGroup)} | ${t('tt_food', 'FOOD')}: ${formatINR(budgetTotals.foodGroup)} | ${t('tt_local_travel', 'LOCAL TRAVEL')}: ${formatINR(budgetTotals.travelGroup)} | ${t('tt_entry_activities', 'ENTRY / ACTIVITIES')}: ${formatINR(budgetTotals.sightseeingGroup)}`;
      cursorOffset = replacement.length;
    }

    const updated =
      currentText.slice(0, start) + replacement + currentText.slice(end);
    manualEditorSessionsRef.current.add(activeSession.id);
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
    manualEditorSessionsRef.current.delete(activeSession.id);
    setCustomEditorText(
      buildInitialCustomEditorText(
        `${displayActiveDistrict}, ${displayActiveState}`,
        memberCount,
        daysWithBudget,
        budgetTotals,
        t,
        language
      )
    );
  };

  // Multi-page jsPDF generator with automatic page-break management
  const handleDownloadPdf = () => {
    if (isExportingPdf) return;
    if (language !== 'en') {
      // Built-in jsPDF Helvetica cannot render Indic glyphs (Tamil, Hindi, Telugu, Kannada, Malayalam);
      // browser print-to-PDF preserves crisp native fonts directly from the localized Live PDF Preview.
      setPdfFeedback(
        t('tt_print_dialog_toast', 'Opening print-to-PDF dialog for crisp native script rendering...')
      );
      window.print();
      setTimeout(() => setPdfFeedback(''), 4000);
      return;
    }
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
      doc.text(`STS FINTECH - ${t('tt_pdf_plan_title', 'Tourist & Travel Budget Plan')}`, margin + 5, y + 9);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(209, 250, 229);
      doc.text(
        `${displayActiveDistrict}, ${displayActiveState}, ${displayActiveCountry}  |  ${daysWithBudget.length}D  |  ${getTravellerLabel(memberCount, t)}  |  ${displayTierLabel}`,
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
        `${t('tt_total_trip_budget', 'Total Trip Budget')} (${getTravellerLabel(memberCount, t)}): ${formatPdfCurrency(budgetTotals.totalBudget)}`,
        margin + 5,
        y + 8
      );
      doc.text(
        `${t('tt_per_person_share', 'Per-Person Share')}: ${formatPdfCurrency(budgetTotals.perPersonBudget)}`,
        pageWidth - margin - 5,
        y + 8,
        { align: 'right' }
      );

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      doc.text(
        `${t('tt_stay', 'STAY')}: ${formatPdfCurrency(budgetTotals.stayGroup)}   |   ${t('tt_food', 'FOOD')}: ${formatPdfCurrency(budgetTotals.foodGroup)}   |   ${t('tt_local_travel', 'LOCAL TRAVEL')}: ${formatPdfCurrency(budgetTotals.travelGroup)}   |   ${t('tt_entry_activities', 'ENTRY / ACTIVITIES')}: ${formatPdfCurrency(budgetTotals.sightseeingGroup)}`,
        margin + 5,
        y + 16
      );
      doc.text(
        `${t('tt_per_person_col', 'Per Person')} -> ${t('tt_stay', 'STAY')}: ${formatPdfCurrency(budgetTotals.stayPP)} | ${t('tt_food', 'FOOD')}: ${formatPdfCurrency(budgetTotals.foodPP)} | ${t('tt_local_travel', 'LOCAL TRAVEL')}: ${formatPdfCurrency(budgetTotals.travelPP)} | ${t('tt_entry_activities', 'ENTRY / ACTIVITIES')}: ${formatPdfCurrency(budgetTotals.sightseeingPP)}`,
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
        doc.text(`${t('tt_day_upper', 'DAY')} ${day.dayNumber}: ${day.area}`, margin + 4, y + 6.7);

        doc.setFontSize(9);
        doc.text(
          `${t('tt_group_prefix', 'Group:')} ${formatPdfCurrency(day.scaledGroup.total)} (${formatPdfCurrency(day.scaledPerPerson.total)} ${t('tt_per_person', '/ person')})`,
          pageWidth - margin - 4,
          y + 6.7,
          { align: 'right' }
        );
        y += 14;

        // Famous Places
        addWrappedText(`${t('tt_famous_places_to_visit', 'FAMOUS PLACES TO VISIT')}:`, margin + 2, 5, 9.5, 'bold', [15, 23, 42]);
        day.places.forEach((p) => {
          const feeLabel = p.cost > 0 ? formatPdfCurrency(p.cost) : t('tt_free_entry', 'Free Entry');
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
        addWrappedText(`${t('tt_famous_local_food_spots', 'FAMOUS LOCAL FOOD & SPOTS')}:`, margin + 2, 5, 9.5, 'bold', [15, 23, 42]);
        day.food.forEach((f) => {
          addWrappedText(
            `- ${f.meal}: ${f.spot} - ${f.dish} (~${formatPdfCurrency(f.cost)}${t('tt_pp_short', '/pp')})`,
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
          `${t('tt_day', 'Day')} ${day.dayNumber} (${getTravellerLabel(memberCount, t)}): ${t('tt_stay', 'STAY')} ${formatPdfCurrency(day.scaledGroup.stay)} | ${t('tt_food', 'FOOD')} ${formatPdfCurrency(day.scaledGroup.food)} | ${t('tt_local_travel', 'LOCAL TRAVEL')} ${formatPdfCurrency(day.scaledGroup.travel)} | ${t('tt_entry_activities', 'ENTRY / ACTIVITIES')} ${formatPdfCurrency(day.scaledGroup.sightseeing)}`,
          margin + 2,
          4.8,
          8.5,
          'bold',
          [6, 95, 70]
        );

        if (day.customDayNote && day.customDayNote.trim()) {
          addWrappedText(
            `${t('tt_day', 'Day')} ${day.dayNumber} ${t('tt_note_prefix', 'Note:')} ${day.customDayNote.trim()}`,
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
          t('tt_custom_notes_pdf_title', 'Custom Itinerary & Travel Notes'),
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
          `${t('tt_pdf_footer_brand', 'STS FINTECH • Travel Budget Studio')}  •  ${displayActiveDistrict}, ${displayActiveState}, ${displayActiveCountry}`,
          margin,
          pageHeight - 8
        );
        doc.text(`${t('tt_page_of', 'Page')} ${p} / ${totalPages}`, pageWidth - margin, pageHeight - 8, {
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

      setPdfFeedback(`${t('tt_downloaded_toast', 'Downloaded')} ${pdfFileName}`);
      setTimeout(() => setPdfFeedback(''), 4000);
    } catch (err) {
      console.error('PDF generation fallback to print:', err);
      setPdfFeedback(
        t('tt_print_dialog_toast', 'Opening print-to-PDF dialog for crisp native script rendering...')
      );
      window.print();
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Feedback Toast */}
      {pdfFeedback && (
        <div className="p-3.5 rounded-xl bg-[#1f1f1f] border border-[#FDE047]/40 text-white text-xs font-semibold flex items-center justify-between shadow-sm animate-fadeIn">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-[#FEF08A] shrink-0" />
            <span>{pdfFeedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setPdfFeedback('')}
            className="text-xs font-bold text-[#A3A3A3] hover:text-white cursor-pointer"
          >
            {t('tt_dismiss', 'Dismiss')}
          </button>
        </div>
      )}

      {/* Your Trip Sessions Switcher Bar (Auto-synced from Split & Collect + Custom Trips) */}
      <section className="bg-[#1f1f1f] border border-white/10 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="p-2 rounded-xl bg-[#242424] border border-white/10 text-[#a66bff]">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-extrabold text-white tracking-tight">
                  {t('tt_trip_sessions', 'Your Trip Sessions')}
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30">
                  {allSessionsList.length} {allSessionsList.length === 1 ? t('tt_session', 'Session') : t('tt_sessions', 'Sessions')}
                </span>
              </div>
              <p className="text-[11px] text-[#A3A3A3]">
                {t('tt_sessions_subtitle', 'Auto-synced with Split & Collect groups and your custom trip plans — click any session to open immediately.')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {activeSession?.source === 'split' && typeof onBackToSplitCollect === 'function' && (
              <button
                type="button"
                onClick={handleReturnToSplitGroup}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#242424] hover:bg-white/10 border border-white/10 text-white text-xs font-bold transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t('tt_back_to_split', 'Back to Split & Collect')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCreateCustomTrip}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#a66bff]/15 hover:bg-[#a66bff]/25 text-[#a66bff] border border-[#a66bff]/30 text-xs font-bold transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('tt_new_custom_trip', 'New Custom Trip')}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allSessionsList.map((sess) => {
            const isActive = sess.id === activeSession.id;
            const mCount = Math.max(1, Number(sess.memberCount) || 1);
            const mLabel = `${mCount} ${mCount === 1 ? t('tt_member', 'Member') : t('tt_members', 'Members')}`;
            const sessDistrict = localizeLocationName(
              sess.activeDistrict || sess.activeDestination || 'Puducherry',
              language
            );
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
                    ? 'bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] border-[#FDE047] shadow-sm'
                    : 'bg-[#242424] hover:bg-white/10 text-white border-white/10 hover:border-[#a66bff]/40'
                }`}
              >
                <span
                  className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded font-extrabold ${
                    isActive
                      ? 'bg-[#1E293B]/15 text-[#1E293B]'
                      : sess.source === 'split'
                      ? 'bg-[#a66bff]/15 text-[#a66bff]'
                      : 'bg-white/10 text-[#A3A3A3]'
                  }`}
                >
                  {sess.source === 'split' ? t('tt_split_group', 'Split Group') : t('tt_custom', 'Custom')}
                </span>
                <span className="truncate max-w-[260px] sm:max-w-none">{labelText}</span>
                {sess.source !== 'split' && allSessionsList.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => handleDeleteCustomSession(e, sess.id)}
                    title={t('tt_remove_session', 'Remove custom trip session')}
                    className={`p-0.5 rounded-full transition cursor-pointer ${
                      isActive
                        ? 'hover:bg-[#1E293B]/15 text-[#1E293B]/70 hover:text-[#1E293B]'
                        : 'hover:bg-white/10 text-[#A3A3A3] hover:text-white'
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
      <section className="bg-[#1f1f1f] border border-white/10 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-white/10">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="p-3 rounded-xl bg-[#242424] border border-white/10 text-[#FEF08A] shrink-0">
              <Plane className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  {t('tourist_travel_budget', 'Tourist & Travel Budget')}
                </h1>
                <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30 tracking-wider">
                  {t('tt_badge_planner', 'TRIP PLANNER & PDF STUDIO')}
                </span>
                {activeSession?.source === 'split' && activeSession?.groupTitle && (
                  <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-[#FEF08A] border border-[#FDE047] text-[#1E293B] tracking-wider">
                    {t('tt_synced', 'Synced:')} {activeSession.groupTitle}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-[#A3A3A3] mt-1">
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#242424] hover:bg-white/10 border border-white/10 text-white text-xs font-bold transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{t('tt_print_sheet', 'Print Sheet')}</span>
            </button>
            <button
              type="button"
              disabled={isExportingPdf}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer active:scale-[0.99] disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>{isExportingPdf ? t('tt_generating_pdf', 'Generating PDF...') : t('tt_download_pdf', 'Download PDF')}</span>
            </button>
          </div>
        </div>

        {/* Trip Configuration Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 7 cols: Cascading Country -> State -> District Predictors + Quick-Pick Chips + Days + Tier */}
          <div className="lg:col-span-7 space-y-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#FEF08A]" />
                  <span>{t('tt_location_predictor', 'Location Predictor (Country → State → District)')}</span>
                </label>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30">
                  {displayRegionalTierLabel}
                </span>
              </div>

              {/* 3-Column Cascading Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* 1. Country */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-[#A3A3A3]">
                      {t('tt_country', 'Country')}
                    </label>
                    {customCountryInputMode && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomCountryInputMode(false);
                          handleCountryChange('India');
                        }}
                        className="text-[10px] font-bold text-[#a66bff] hover:underline cursor-pointer"
                      >
                        {t('tt_use_list', 'Use List')}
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
                      placeholder={t('tt_type_country', 'Type country...')}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#242424] border border-white/10 text-xs sm:text-sm font-semibold text-white placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#a66bff]"
                    />
                  ) : (
                    <select
                      value={COUNTRY_OPTIONS.includes(countryInput) ? countryInput : '__custom__'}
                      onChange={(e) => handleCountryChange(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#242424] border border-white/10 text-xs sm:text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#a66bff] cursor-pointer"
                    >
                      {COUNTRY_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {localizeLocationName(c, language)}
                        </option>
                      ))}
                      <option value="__custom__">{t('tt_custom_country_opt', '+ Custom Country...')}</option>
                    </select>
                  )}
                </div>

                {/* 2. State */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-[#A3A3A3]">
                      {t('tt_state_region', 'State / Region')}
                    </label>
                    {customStateInputMode && availableStates.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomStateInputMode(false);
                          handleStateChange(availableStates[0]);
                        }}
                        className="text-[10px] font-bold text-[#a66bff] hover:underline cursor-pointer"
                      >
                        {t('tt_use_list', 'Use List')}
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
                      placeholder={t('tt_type_state', 'Type state...')}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#242424] border border-white/10 text-xs sm:text-sm font-semibold text-white placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#a66bff]"
                    />
                  ) : (
                    <select
                      value={availableStates.includes(stateInput) ? stateInput : '__custom__'}
                      onChange={(e) => handleStateChange(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#242424] border border-white/10 text-xs sm:text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#a66bff] cursor-pointer"
                    >
                      {availableStates.map((st) => (
                        <option key={st} value={st}>
                          {localizeLocationName(st, language)}
                        </option>
                      ))}
                      <option value="__custom__">{t('tt_custom_state_opt', '+ Custom State...')}</option>
                    </select>
                  )}
                </div>

                {/* 3. District */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-[#A3A3A3]">
                      {t('tt_district_city', 'District / City')}
                    </label>
                    {customDistrictInputMode && availableDistricts.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomDistrictInputMode(false);
                          handleDistrictChange(availableDistricts[0]);
                        }}
                        className="text-[10px] font-bold text-[#a66bff] hover:underline cursor-pointer"
                      >
                        {t('tt_use_list', 'Use List')}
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
                      placeholder={t('tt_type_district', 'Type district or city...')}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#242424] border border-white/10 text-xs sm:text-sm font-semibold text-white placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#a66bff]"
                    />
                  ) : (
                    <select
                      value={availableDistricts.includes(districtInput) ? districtInput : '__custom__'}
                      onChange={(e) => handleDistrictChange(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#242424] border border-white/10 text-xs sm:text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#a66bff] cursor-pointer"
                    >
                      {availableDistricts.map((dist) => (
                        <option key={dist} value={dist}>
                          {localizeLocationName(dist, language)}
                        </option>
                      ))}
                      <option value="__custom__">{t('tt_custom_district_opt', '+ Custom District...')}</option>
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
                            ? 'bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] border-[#FDE047] shadow-xs font-bold'
                            : 'bg-[#242424] text-[#A3A3A3] border-white/10 hover:border-[#a66bff]/50 hover:text-white'
                        }`}
                      >
                        {localizeLocationName(city, language)}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleGeneratePlan}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] text-xs font-bold shadow-sm transition cursor-pointer active:scale-[0.99] shrink-0"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{t('tt_generate_plan', 'Generate Day-Wise Plan & Budget')}</span>
                </button>
              </div>
            </div>

            {/* Duration & Budget Tier Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {/* Number of Days Stepper */}
              <div className="rounded-xl bg-[#242424] border border-white/10 p-3.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3] flex items-center gap-1.5 mb-2">
                  <Calendar className="w-3.5 h-3.5 text-[#a66bff]" />
                  <span>{t('tt_trip_duration', 'Trip Duration (1–14 Days)')}</span>
                </label>
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleDaysCountChange(daysCount - 1)}
                    disabled={daysCount <= 1}
                    className="w-9 h-9 rounded-xl bg-[#1f1f1f] border border-white/10 flex items-center justify-center text-white hover:bg-white/10 disabled:opacity-40 cursor-pointer transition"
                    aria-label="Decrease days"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <div className="text-center">
                    <span className="text-lg font-black text-white tabular-nums">
                      {daysCount}
                    </span>
                    <span className="text-xs font-semibold text-[#A3A3A3] ml-1">
                      {daysCount === 1 ? t('tt_day', 'Day') : t('tt_days', 'Days')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDaysCountChange(daysCount + 1)}
                    disabled={daysCount >= 14}
                    className="w-9 h-9 rounded-xl bg-[#1f1f1f] border border-white/10 flex items-center justify-center text-white hover:bg-white/10 disabled:opacity-40 cursor-pointer transition"
                    aria-label="Increase days"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Budget Tier Selector */}
              <div className="rounded-xl bg-[#242424] border border-white/10 p-3.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#A3A3A3] flex items-center gap-1.5 mb-2">
                  <Wallet className="w-3.5 h-3.5 text-[#a66bff]" />
                  <span>{t('tt_budget_tier', 'Budget Tier')}</span>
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
                            ? 'bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] border-[#FDE047] shadow-xs'
                            : 'bg-[#1f1f1f] text-[#A3A3A3] border-white/10 hover:border-[#a66bff]/50 hover:text-white'
                        }`}
                      >
                        {localizeBudgetTier(tier.id, tier.label, language, t)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Right 5 cols: Traveller / Group Size Selector + Total & Per-Person KPI */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl bg-[#242424] border border-white/10 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#FEF08A]" />
                  <span>{t('tt_travellers_group', 'Travellers / Group Size')}</span>
                </label>
                <span className="text-xs font-extrabold text-[#a66bff] bg-[#a66bff]/15 border border-[#a66bff]/30 px-2.5 py-0.5 rounded-full">
                  {getTravellerLabel(memberCount, t)}
                </span>
              </div>

              {/* Quick-select pills: Individual (1), 2 Members, 3 Members, 4+ Members */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {[
                  { label: t('tt_individual', 'Individual (1)'), count: 1 },
                  { label: `2 ${t('tt_members', 'Members')}`, count: 2 },
                  { label: `3 ${t('tt_members', 'Members')}`, count: 3 },
                ].map((opt) => {
                  const active = memberCount === opt.count;
                  return (
                    <button
                      key={opt.count}
                      type="button"
                      onClick={() => setMemberCount(opt.count)}
                      className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                        active
                          ? 'bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] border-[#FDE047] shadow-xs'
                          : 'bg-[#1f1f1f] text-[#A3A3A3] border-white/10 hover:border-[#a66bff]/50 hover:text-white'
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
                      ? 'bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] border-[#FDE047] shadow-xs'
                      : 'bg-[#1f1f1f] text-[#A3A3A3] border-white/10 hover:border-[#a66bff]/50 hover:text-white'
                  }`}
                >
                  {t('tt_members_4_plus', '4+ Members')}
                </button>
              </div>

              {/* Interactive +/- Stepper for Custom Group Size */}
              <div className="flex items-center justify-between gap-3 pt-1 px-3 py-2 rounded-xl bg-[#1f1f1f] border border-white/10">
                <span className="text-xs font-semibold text-[#A3A3A3]">
                  {t('tt_custom_member_count', 'Custom Member Count:')}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMemberCount((prev) => Math.max(1, prev - 1))}
                    disabled={memberCount <= 1}
                    className="w-7 h-7 rounded-lg bg-[#242424] hover:bg-white/10 border border-white/10 flex items-center justify-center text-white disabled:opacity-40 cursor-pointer transition"
                    aria-label="Decrease member count"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-black text-white tabular-nums">
                    {memberCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMemberCount((prev) => Math.min(50, prev + 1))}
                    className="w-7 h-7 rounded-lg bg-[#242424] hover:bg-white/10 border border-white/10 flex items-center justify-center text-white cursor-pointer transition"
                    aria-label="Increase member count"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Dual Total & Per-Person Budget Cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#FEF08A] border border-[#FDE047] text-[#1E293B] p-4 shadow-sm">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#713F12]">
                  {t('tt_total_trip_budget', 'Total Trip Budget')}
                </span>
                <div className="text-xl sm:text-2xl font-black mt-1 tabular-nums text-[#1E293B]">
                  {formatINR(budgetTotals.totalBudget)}
                </div>
                <p className="text-[11px] font-semibold text-[#713F12] mt-1">
                  {t('tt_for', 'For')} {getTravellerLabel(memberCount, t)} • {daysWithBudget.length}D
                </p>
              </div>

              <div className="rounded-2xl bg-[#242424] border border-[#a66bff]/30 p-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#A3A3A3]">
                  {t('tt_per_person_share', 'Per-Person Share')}
                </span>
                <div className="text-xl sm:text-2xl font-black text-[#a66bff] mt-1 tabular-nums">
                  {formatINR(budgetTotals.perPersonBudget)}
                </div>
                <p className="text-[11px] text-[#A3A3A3] mt-1 truncate">
                  {displayTierLabel} {t('tt_tier', 'Tier')} • {t('tt_all_inclusive', 'All-Inclusive')}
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
                <div className="p-2 rounded-xl bg-[#a66bff]/15 border border-[#a66bff]/30 text-[#a66bff]">
                  <Compass className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white">
                    {t('tt_itinerary_heading', 'Day-by-Day Area, Famous Places & Local Food Plan')}
                  </h2>
                  <p className="text-xs text-[#A3A3A3]">
                    {displayActiveDistrict}, {displayActiveState}, {displayActiveCountry} • {displayRegionalTierLabel} • {t('tt_scaled_for', 'Scaled for')} {getTravellerLabel(memberCount, t)} ({displayTierLabel} {t('tt_tier', 'Tier')})
                  </p>
                </div>
              </div>
            </div>

            {daysWithBudget.map((day) => {
              const isEditingThisDay = editingDayNumber === day.dayNumber;
              const localizedArea = localizeAreaText(day.area, language);
              return (
                <div
                  key={day.dayNumber}
                  className="bg-[#1f1f1f] border border-white/10 rounded-2xl p-5 shadow-sm space-y-4"
                >
                  {/* Day Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="px-3 py-1 rounded-xl bg-[#FEF08A] border border-[#FDE047] text-[#1E293B] text-xs font-black tracking-wide shrink-0">
                        {t('tt_day_upper', 'DAY')} {day.dayNumber}
                      </span>
                      {isEditingThisDay ? (
                        <input
                          type="text"
                          value={day.area}
                          onChange={(e) =>
                            handleUpdateDayField(day.dayNumber, 'area', e.target.value)
                          }
                          className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-[#242424] border border-[#a66bff] text-sm font-bold text-white focus:outline-none"
                        />
                      ) : (
                        <h3 className="text-sm sm:text-base font-extrabold text-white truncate">
                          {localizedArea}
                        </h3>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-[#242424] border border-white/10 text-[#FEF08A] tabular-nums">
                        {formatINR(day.scaledGroup.total)} {t('tt_total', 'total')}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingDayNumber(isEditingThisDay ? null : day.dayNumber)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#242424] hover:bg-white/10 border border-white/10 text-xs font-semibold text-white cursor-pointer transition"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>{isEditingThisDay ? t('tt_done', 'Done') : t('tt_edit_day', 'Edit Day')}</span>
                      </button>
                    </div>
                  </div>

                  {/* Famous Places & Famous Food Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Famous Places */}
                    <div className="rounded-xl bg-[#242424] border border-white/10 p-3.5 space-y-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FEF08A]">
                        <Camera className="w-3.5 h-3.5" />
                        <span>{t('tt_famous_places_to_visit', 'FAMOUS PLACES TO VISIT')}</span>
                      </div>
                      <div className="space-y-2">
                        {day.places.map((place, pIdx) => (
                          <div
                            key={pIdx}
                            className="p-2.5 rounded-lg bg-[#1f1f1f] border border-white/10 flex items-start justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white leading-snug">
                                {localizePlaceName(place.name, language)}
                              </p>
                              <p className="text-[10px] text-[#A3A3A3] flex items-center gap-1 mt-0.5">
                                <Clock className="w-2.5 h-2.5" />
                                <span>{localizeTiming(place.timing, language)}</span>
                              </p>
                            </div>
                            <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30 tabular-nums">
                              {place.cost > 0 ? formatINR(place.cost) : t('tt_free', 'Free')}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Famous Local Food */}
                    <div className="rounded-xl bg-[#242424] border border-white/10 p-3.5 space-y-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#a66bff]">
                        <Utensils className="w-3.5 h-3.5" />
                        <span>{t('tt_famous_local_food_spots', 'FAMOUS LOCAL FOOD & SPOTS')}</span>
                      </div>
                      <div className="space-y-2">
                        {day.food.map((item, fIdx) => (
                          <div
                            key={fIdx}
                            className="p-2.5 rounded-lg bg-[#1f1f1f] border border-white/10 flex items-start justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-[#FEF08A]/15 text-[#FEF08A] border border-[#FDE047]/40">
                                  {localizeMeal(item.meal, language)}
                                </span>
                                <p className="text-xs font-bold text-white truncate">
                                  {localizeFoodSpot(item.spot, language)}
                                </p>
                              </div>
                              <p className="text-[11px] text-[#A3A3A3] mt-0.5 leading-snug">
                                {localizeFoodDish(item.dish, language)}
                              </p>
                            </div>
                            <span className="shrink-0 text-[10px] font-bold text-white tabular-nums">
                              ~{formatINR(item.cost)}{t('tt_pp_short', '/pp')}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Inline Day Custom Note Editor (when Edit Day is active or note exists) */}
                  {(isEditingThisDay || (day.customDayNote && day.customDayNote.trim())) && (
                    <div className="rounded-xl bg-[#242424] border border-white/10 p-3">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[#a66bff] mb-1">
                        {t('tt_day', 'Day')} {day.dayNumber} {t('tt_custom_note_label', 'Custom Note (Included in Live Preview & PDF)')}
                      </label>
                      {isEditingThisDay ? (
                        <textarea
                          rows={2}
                          value={day.customDayNote || ''}
                          onChange={(e) =>
                            handleUpdateDayField(day.dayNumber, 'customDayNote', e.target.value)
                          }
                          placeholder={`${t('tt_custom_note_placeholder', 'Add custom timings, hotel booking name, or reminders for Day')} ${day.dayNumber}...`}
                          className="w-full rounded-lg bg-[#171717] border border-[#a66bff]/50 px-3 py-2 text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#a66bff] resize-none"
                        />
                      ) : (
                        <p className="text-xs italic text-[#A3A3A3]">
                          {day.customDayNote}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Day-Wise Budget Breakdown Bar */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    {[
                      { label: t('tt_stay', 'STAY'), groupVal: day.scaledGroup.stay, ppVal: day.scaledPerPerson.stay },
                      { label: t('tt_food', 'FOOD'), groupVal: day.scaledGroup.food, ppVal: day.scaledPerPerson.food },
                      { label: t('tt_local_travel', 'LOCAL TRAVEL'), groupVal: day.scaledGroup.travel, ppVal: day.scaledPerPerson.travel },
                      { label: t('tt_entry_activities', 'ENTRY / ACTIVITIES'), groupVal: day.scaledGroup.sightseeing, ppVal: day.scaledPerPerson.sightseeing },
                    ].map((cat) => (
                      <div
                        key={cat.label}
                        className="px-3 py-2 rounded-xl bg-[#242424] border border-white/10"
                      >
                        <p className="text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider">
                          {cat.label}
                        </p>
                        <p className="text-xs font-black text-white tabular-nums mt-0.5">
                          {formatINR(cat.groupVal)}
                        </p>
                        <p className="text-[10px] text-[#a66bff] tabular-nums">
                          {formatINR(cat.ppVal)} {t('tt_per_person', '/ person')}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </section>

          {/* Built-In Custom Itinerary & Notes Text Editor */}
          <section className="bg-[#1f1f1f] border border-white/10 rounded-2xl p-5 shadow-sm space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[#a66bff]/15 text-[#a66bff]">
                  <ClipboardList className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">
                    {t('tt_editor_title', 'Custom Itinerary & Notes Text Editor')}
                  </h2>
                  <p className="text-xs text-[#A3A3A3]">
                    {t('tt_editor_subtitle', 'Freely edit your trip notes, packing checklist, or Day-by-Day changes before downloading PDF')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setIsEditingCustomNotes((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] text-xs font-bold cursor-pointer transition"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>{isEditingCustomNotes ? t('tt_done_editing', 'Done Editing') : t('tt_edit_notes', 'Edit Notes')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetEditorToPlan}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#242424] hover:bg-white/10 border border-white/10 text-xs font-semibold text-white cursor-pointer transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('tt_sync_current_plan', 'Sync Current Plan')}</span>
                </button>
              </div>
            </div>

            {isEditingCustomNotes ? (
              <>
                {/* Formatting Toolbar */}
                <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-[#242424] border border-white/10">
                  <button
                    type="button"
                    onClick={() => applyEditorFormatting('bold')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1f1f1f] hover:bg-white/10 border border-white/10 text-xs font-bold text-white cursor-pointer transition"
                    title={t('tt_bold', 'Bold')}
                  >
                    <Bold className="w-3.5 h-3.5" />
                    <span>{t('tt_bold', 'Bold')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => applyEditorFormatting('italic')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1f1f1f] hover:bg-white/10 border border-white/10 text-xs font-semibold text-white cursor-pointer transition"
                    title={t('tt_italic', 'Italic')}
                  >
                    <Italic className="w-3.5 h-3.5" />
                    <span>{t('tt_italic', 'Italic')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => applyEditorFormatting('bullet')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1f1f1f] hover:bg-white/10 border border-white/10 text-xs font-semibold text-white cursor-pointer transition"
                    title={t('tt_bullet_list', 'Bullet List')}
                  >
                    <List className="w-3.5 h-3.5" />
                    <span>{t('tt_bullet_list', 'Bullet List')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => applyEditorFormatting('heading')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1f1f1f] hover:bg-white/10 border border-white/10 text-xs font-semibold text-white cursor-pointer transition"
                    title={t('tt_add_day_heading', 'Add Day Heading')}
                  >
                    <Heading className="w-3.5 h-3.5" />
                    <span>{t('tt_add_day_heading', 'Add Day Heading')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => applyEditorFormatting('budget')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] text-xs font-bold cursor-pointer transition ml-auto"
                    title={t('tt_insert_budget_summary', 'Insert Budget Summary')}
                  >
                    <IndianRupee className="w-3.5 h-3.5" />
                    <span>{t('tt_insert_budget_summary', 'Insert Budget Summary')}</span>
                  </button>
                </div>

                <textarea
                  ref={editorRef}
                  rows={9}
                  value={customEditorText}
                  onChange={(e) => {
                    manualEditorSessionsRef.current.add(activeSession.id);
                    setCustomEditorText(e.target.value);
                  }}
                  placeholder={t('tt_editor_placeholder', 'Write custom trip timings, hotel confirmations, packing checklist, or Day 1/Day 2 edits here...')}
                  className="w-full rounded-xl bg-[#171717] border border-white/10 p-4 text-xs sm:text-sm font-mono text-white placeholder-[#737373] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#a66bff]"
                />
              </>
            ) : (
              <div className="rounded-xl bg-white text-slate-900 border border-white/20 p-4 space-y-1.5">
                {customEditorText && customEditorText.trim() ? (
                  customEditorText
                    .split('\n')
                    .map((line, idx) => renderFormattedLine(line, idx))
                ) : (
                  <p className="text-xs text-slate-500">
                    {t('tt_no_custom_notes', 'No custom notes yet. Click "Edit Notes" to add trip reminders or checklists.')}
                  </p>
                )}
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN (5 cols): Live On-Screen A4 PDF Preview Sheet */}
        <div className="xl:col-span-5 xl:sticky xl:top-4 space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#FEF08A]" />
              <h2 className="text-sm font-black uppercase tracking-wider text-white">
                {t('tt_live_pdf_preview', 'LIVE PDF DOCUMENT PREVIEW')}
              </h2>
            </div>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] text-xs font-bold shadow-xs cursor-pointer transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('tt_download_pdf', 'Download PDF')}</span>
            </button>
          </div>

          {/* Crisp A4-Styled White Preview Sheet */}
          <div className="bg-white text-slate-900 border border-white/20 rounded-2xl shadow-lg overflow-hidden">
            {/* Document Emerald Header */}
            <div className="bg-[#0d5236] text-white px-5 py-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-200">
                    STS FINTECH PRIVATE LIMITED
                  </p>
                  <h3 className="text-base font-black tracking-tight mt-0.5">
                    {t('tt_pdf_plan_title', 'Tourist & Travel Budget Plan')}
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-white/15 text-[10px] font-bold uppercase tracking-wider">
                  {displayTierLabel} {t('tt_tier', 'Tier')}
                </span>
              </div>

              <div className="mt-3 pt-2.5 border-t border-white/15 grid grid-cols-12 gap-2 text-[11px]">
                <div className="col-span-6">
                  <span className="text-emerald-200 block text-[9px] uppercase">
                    {t('tt_location_header', 'LOCATION (DISTRICT, STATE, COUNTRY)')}
                  </span>
                  <span className="font-bold leading-snug block">
                    {displayActiveDistrict}, {displayActiveState}, {displayActiveCountry}
                  </span>
                </div>
                <div className="col-span-3">
                  <span className="text-emerald-200 block text-[9px] uppercase">
                    {t('tt_group_size', 'GROUP SIZE')}
                  </span>
                  <span className="font-bold">{getTravellerLabel(memberCount, t)}</span>
                </div>
                <div className="col-span-3">
                  <span className="text-emerald-200 block text-[9px] uppercase">
                    {t('tt_duration', 'DURATION')}
                  </span>
                  <span className="font-bold">{daysWithBudget.length} {daysWithBudget.length === 1 ? t('tt_day', 'Day') : t('tt_days', 'Days')}</span>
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
                      {t('tt_total_trip_budget', 'Total Trip Budget')} ({getTravellerLabel(memberCount, t)})
                    </span>
                    <span className="text-lg font-black text-slate-900 tabular-nums">
                      {formatINR(budgetTotals.totalBudget)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold uppercase text-emerald-800 block">
                      {t('tt_per_person_share', 'Per-Person Share')}
                    </span>
                    <span className="text-base font-black text-emerald-800 tabular-nums">
                      {formatINR(budgetTotals.perPersonBudget)}
                    </span>
                  </div>
                </div>

                <table className="w-full text-[11px]">
                  <thead>
                    <tr className="text-left text-slate-500 border-b border-emerald-200/60">
                      <th className="py-1 font-semibold">{t('tt_category', 'Category')}</th>
                      <th className="py-1 font-semibold text-right">{t('tt_per_person_col', 'Per Person')}</th>
                      <th className="py-1 font-semibold text-right">{t('tt_group_total_col', 'Group Total')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-100">
                    <tr>
                      <td className="py-1 font-medium text-slate-700">{t('tt_stay_acc', 'Stay / Accommodation')}</td>
                      <td className="py-1 text-right tabular-nums">{formatINR(budgetTotals.stayPP)}</td>
                      <td className="py-1 text-right font-bold tabular-nums">{formatINR(budgetTotals.stayGroup)}</td>
                    </tr>
                    <tr>
                      <td className="py-1 font-medium text-slate-700">{t('tt_food_dining', 'Food & Local Dining')}</td>
                      <td className="py-1 text-right tabular-nums">{formatINR(budgetTotals.foodPP)}</td>
                      <td className="py-1 text-right font-bold tabular-nums">{formatINR(budgetTotals.foodGroup)}</td>
                    </tr>
                    <tr>
                      <td className="py-1 font-medium text-slate-700">{t('tt_local_transport', 'Local Transport')}</td>
                      <td className="py-1 text-right tabular-nums">{formatINR(budgetTotals.travelPP)}</td>
                      <td className="py-1 text-right font-bold tabular-nums">{formatINR(budgetTotals.travelGroup)}</td>
                    </tr>
                    <tr>
                      <td className="py-1 font-medium text-slate-700">{t('tt_sightseeing_entry', 'Sightseeing & Entry')}</td>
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
                        {t('tt_day', 'Day')} {day.dayNumber} — {localizeAreaText(day.area, language)}
                      </h4>
                      <span className="text-[11px] font-bold text-emerald-700 tabular-nums shrink-0">
                        {formatINR(day.scaledGroup.total)}
                      </span>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {t('tt_famous_places', 'FAMOUS PLACES')}
                      </p>
                      <ul className="mt-0.5 space-y-0.5 text-[11px] text-slate-700">
                        {day.places.map((p, idx) => (
                          <li key={idx} className="flex items-center justify-between gap-2">
                            <span className="truncate">• {localizePlaceName(p.name, language)}</span>
                            <span className="text-[10px] text-slate-500 shrink-0 tabular-nums">
                              {p.cost > 0 ? formatINR(p.cost) : t('tt_free', 'Free')}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {t('tt_famous_local_food', 'FAMOUS LOCAL FOOD')}
                      </p>
                      <ul className="mt-0.5 space-y-0.5 text-[11px] text-slate-700">
                        {day.food.map((f, idx) => (
                          <li key={idx} className="truncate">
                            • <strong className="font-semibold">{localizeMeal(f.meal, language)}:</strong> {localizeFoodSpot(f.spot, language)} ({localizeFoodDish(f.dish, language)})
                          </li>
                        ))}
                      </ul>
                    </div>

                    {day.customDayNote && day.customDayNote.trim() && (
                      <p className="text-[11px] italic text-emerald-800 bg-[#F2FBF7] rounded-lg px-2.5 py-1.5">
                        {t('tt_note_prefix', 'Note:')} {day.customDayNote.trim()}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {/* Live Rendered Custom Editor Notes */}
              {customEditorText && customEditorText.trim() && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    {t('tt_custom_edited_notes', 'Custom Edited Notes & Checklist')}
                  </p>
                  {customEditorText.split('\n').map((line, i) => renderFormattedLine(line, i))}
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                <span>{t('tt_pdf_footer_brand', 'STS FINTECH • Travel Budget Studio')}</span>
                <span>{formatLocalizedDate(new Date(), language)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
