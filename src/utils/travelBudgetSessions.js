export const SPLIT_SESSIONS_STORAGE_KEY = 'sts_split_trip_sessions_v1';
export const TRAVEL_SESSIONS_STORAGE_KEY = 'sts_tourist_travel_budget_sessions_v1';
export const ACTIVE_TRAVEL_SESSION_KEY = 'sts_active_travel_budget_session_v1';
export const REOPEN_SPLIT_GROUP_KEY = 'sts_reopen_split_group_id_v1';
export const LEGACY_TRAVEL_STORAGE_KEY = 'sts_tourist_travel_budget_v1';

const KNOWN_DESTINATION_NAMES = {
  goa: 'Goa',
  puducherry: 'Puducherry',
  pondicherry: 'Puducherry',
  pondy: 'Puducherry',
  chennai: 'Chennai',
  ooty: 'Ooty',
  udhagamandalam: 'Ooty',
  munnar: 'Munnar',
  bengaluru: 'Bengaluru',
  bangalore: 'Bengaluru',
  blr: 'Bengaluru',
  kodaikanal: 'Kodaikanal',
  kodai: 'Kodaikanal',
  madurai: 'Madurai',
  mumbai: 'Mumbai',
  bombay: 'Mumbai',
  delhi: 'Delhi',
  'new delhi': 'Delhi',
  jaipur: 'Jaipur',
  manali: 'Manali',
  kochi: 'Kochi',
  hyderabad: 'Hyderabad',
};

export function resolveSplitSessionDestination(ticket) {
  if (!ticket) return 'Puducherry';
  if (ticket.location && String(ticket.location).trim()) {
    return String(ticket.location).trim();
  }
  const titleLower = String(ticket.title || '').toLowerCase();
  for (const [key, canonical] of Object.entries(KNOWN_DESTINATION_NAMES)) {
    if (new RegExp(`\\b${key}\\b`, 'i').test(titleLower)) {
      return canonical;
    }
  }
  return String(ticket.title || '').trim() || 'Puducherry';
}

export function buildSplitSessionSummary(ticket) {
  if (!ticket || ticket.id == null) return null;
  const participants = Array.isArray(ticket.participants) ? ticket.participants : [];
  const memberCount = Math.max(1, participants.length || 1);
  return {
    id: `split-${ticket.id}`,
    source: 'split',
    splitGroupId: ticket.id,
    groupTitle: String(ticket.title || 'Group Trip').trim() || 'Group Trip',
    destination: resolveSplitSessionDestination(ticket),
    memberCount,
    participants: participants.map((p) => p?.name).filter(Boolean),
    currency: ticket.currency || 'INR (₹)',
    updatedAt: Date.now(),
  };
}

export function readSplitSessionSummaries() {
  try {
    const raw = localStorage.getItem(SPLIT_SESSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('Unable to read split trip session summaries:', err);
    return [];
  }
}

export function syncSplitGroupsToTravelSessions(ticketsList = []) {
  try {
    const summaries = (Array.isArray(ticketsList) ? ticketsList : [])
      .map(buildSplitSessionSummary)
      .filter(Boolean);
    localStorage.setItem(SPLIT_SESSIONS_STORAGE_KEY, JSON.stringify(summaries));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sts_travel_sessions_updated'));
    }
    return summaries;
  } catch (err) {
    console.warn('Unable to sync split groups to travel sessions:', err);
    return [];
  }
}

export function setActiveTravelSessionTarget(sessionId, summary = null) {
  try {
    localStorage.setItem(
      ACTIVE_TRAVEL_SESSION_KEY,
      JSON.stringify({
        sessionId,
        summary,
        requestedAt: Date.now(),
      })
    );
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('sts_open_tourist_budget_session', {
          detail: { sessionId, summary },
        })
      );
    }
  } catch (err) {
    console.warn('Unable to set active travel session target:', err);
  }
}

export function consumeActiveTravelSessionTarget() {
  try {
    const raw = localStorage.getItem(ACTIVE_TRAVEL_SESSION_KEY);
    if (!raw) return null;
    localStorage.removeItem(ACTIVE_TRAVEL_SESSION_KEY);
    const parsed = JSON.parse(raw);
    return parsed && parsed.sessionId ? parsed : null;
  } catch (err) {
    console.warn('Unable to read active travel session target:', err);
    return null;
  }
}
