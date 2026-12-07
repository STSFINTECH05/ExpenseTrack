import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Wallet,
  Plus,
  Search,
  Users,
  X,
  ArrowLeft,
  ArrowRight,
  Receipt,
  Share2,
  Download,
  CheckCircle2,
  User,
  Trash2,
  Check,
  ChevronDown,
  ChevronUp,
  MapPin,
  Compass,
  ExternalLink,
  Navigation,
  Mic,
  MicOff,
  Bot,
  Sparkles,
  Volume2,
  VolumeX,
  Radio,
  Loader2,
  Pencil,
  Plane,
  Users as UsersIcon,
  Percent,
  AlertTriangle,
  ArrowLeftRight,
} from 'lucide-react';
import apiClient from '../apiClient';
import { useLanguage } from '../context/LanguageContext';
import {
  VOICE_LANGUAGES,
  VoiceLanguageSelector,
  VoiceMicButton,
  VoiceStatusBanner,
} from './VoiceMicControls';
import {
  buildSplitSessionSummary,
  syncSplitGroupsToTravelSessions,
  setActiveTravelSessionTarget,
  REOPEN_SPLIT_GROUP_KEY,
} from '../utils/travelBudgetSessions';
import WhatsAppReminderModal from './WhatsAppReminderModal';

const WhatsAppIcon = ({ className = 'w-3.5 h-3.5' }) => (
  <svg
    className={className}
    fill="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

// LocalStorage helpers for participant phone numbers (isolated client fallback)
const getStoredPhones = () => {
  try {
    const raw = localStorage.getItem('sts_participant_phones');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const saveStoredPhone = (ticketId, memberIdentifier, phone) => {
  if (!memberIdentifier) return;
  try {
    const current = getStoredPhones();
    const cleanId = ticketId || 'global';
    const key = `${cleanId}_${String(memberIdentifier).trim().toLowerCase()}`;
    if (phone) {
      current[key] = String(phone).trim();
    } else {
      delete current[key];
    }
    localStorage.setItem('sts_participant_phones', JSON.stringify(current));
  } catch (e) {
    console.error('Error saving stored phone:', e);
  }
};

const getMemberPhone = (ticketId, participant) => {
  if (!participant) return '';
  if (participant.phone) return String(participant.phone).trim();
  try {
    const store = getStoredPhones();
    const idKey = ticketId ? `${ticketId}_${String(participant.name || '').trim().toLowerCase()}` : '';
    const emailKey = ticketId && participant.email ? `${ticketId}_${String(participant.email || '').trim().toLowerCase()}` : '';
    const fallbackNameKey = `global_${String(participant.name || '').trim().toLowerCase()}`;
    return (idKey && store[idKey]) || (emailKey && store[emailKey]) || store[fallbackNameKey] || '';
  } catch {
    return '';
  }
};

const saveTicketParticipantsPhones = (ticketId, participantsList) => {
  if (!participantsList || !Array.isArray(participantsList)) return;
  participantsList.forEach((p) => {
    if (p.phone) {
      saveStoredPhone(ticketId, p.name, p.phone);
      if (p.email) saveStoredPhone(ticketId, p.email, p.phone);
      saveStoredPhone('global', p.name, p.phone);
    }
  });
};

const QUICK_SPLIT_CURRENCIES = [
  { code: 'INR', symbol: '₹', label: 'INR ₹', fxToInr: 1 },
  { code: 'USD', symbol: '$', label: 'USD $', fxToInr: 84.5 },
  { code: 'EUR', symbol: '€', label: 'EUR €', fxToInr: 91.2 },
  { code: 'GBP', symbol: '£', label: 'GBP £', fxToInr: 107.4 },
  { code: 'AED', symbol: 'د.إ', label: 'AED د.إ', fxToInr: 23.01 },
  { code: 'SGD', symbol: 'S$', label: 'SGD S$', fxToInr: 63.1 },
  { code: 'JPY', symbol: '¥', label: 'JPY ¥', fxToInr: 0.56 },
  { code: 'AUD', symbol: 'A$', label: 'AUD A$', fxToInr: 55.2 },
];

const extractCurrencyCode = (currencyStr = 'INR (₹)') => {
  const upper = String(currencyStr || 'INR').toUpperCase();
  const match = QUICK_SPLIT_CURRENCIES.find(
    (c) => upper.includes(c.code) || String(currencyStr).includes(c.symbol)
  );
  return match ? match.code : 'INR';
};

const getCurrencyMeta = (codeOrStr = 'INR') => {
  const code = extractCurrencyCode(codeOrStr);
  return (
    QUICK_SPLIT_CURRENCIES.find((c) => c.code === code) || QUICK_SPLIT_CURRENCIES[0]
  );
};

const getDefaultFxRate = (fromCode, toCode) => {
  if (!fromCode || !toCode || fromCode === toCode) return 1;
  const fromMeta = getCurrencyMeta(fromCode);
  const toMeta = getCurrencyMeta(toCode);
  const ratio = (fromMeta.fxToInr || 1) / (toMeta.fxToInr || 1);
  if (ratio >= 1) return Math.round(ratio * 100) / 100;
  return Math.round(ratio * 10000) / 10000;
};

const formatMoneyWithCurrency = (val, codeOrStr = 'INR') => {
  const meta = getCurrencyMeta(codeOrStr);
  const num = Number(val) || 0;
  return `${meta.symbol}${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const distributeEqualPercentages = (membersList) => {
  const n = membersList.length;
  if (n === 0) return [];
  const base = Math.floor(10000 / n);
  const remainder = 10000 - base * n;
  return membersList.map((m, idx) => {
    const basisPoints = base + (idx === n - 1 ? remainder : 0);
    const pctStr =
      basisPoints % 100 === 0
        ? String(basisPoints / 100)
        : (basisPoints / 100).toFixed(2);
    return { ...m, percentage: pctStr };
  });
};

// Verified high-resolution destination & culinary photography URLs
const PLACE_PHOTOS = {
  goaBeach: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80',
  sunsetBeach: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
  goodBeach: 'https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=800&q=80',
  palmBeach: 'https://images.unsplash.com/photo-1473116763249-2faaef81ccda?auto=format&fit=crop&w=800&q=80',
  vegFood: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
  southIndianFood: 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=800&q=80',
  nonVegFood: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
  biryaniFood: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=800&q=80',
  fineDining: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
  cafeDining: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=800&q=80',
  nightShack: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=800&q=80',
  coffeeSnacks: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80',
  indianSnacks: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80',
  bakerySnacks: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80',
  chennaiHeritage: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=800&q=80',
  bengaluruHeritage: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=800&q=80',
  mumbaiHeritage: 'https://images.unsplash.com/photo-1567157577867-05ccb1388e66?auto=format&fit=crop&w=800&q=80',
  delhiHeritage: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=800&q=80',
  keralaBackwaters: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80',
  hillsLandscape: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=800&q=80',
  valleyView: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80',
  teaHills: 'https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=800&q=80',
  resortBeach: 'https://images.unsplash.com/photo-1590523741831-ab7e8b8f9c7f?auto=format&fit=crop&w=800&q=80',
};

const buildPlaceFallbackImage = (placeName = 'Destination', city = '', category = 'Sightseeing') => {
  const safeName = String(placeName).replace(/[<>&"']/g, '');
  const safeCity = String(city).replace(/[<>&"']/g, '');
  const safeCategory = String(category).replace(/[<>&"']/g, '').toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 320" width="800" height="320">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#064e3b"/>
        <stop offset="55%" stop-color="#0d5236"/>
        <stop offset="100%" stop-color="#0f172a"/>
      </linearGradient>
    </defs>
    <rect width="800" height="320" fill="url(#g)"/>
    <circle cx="700" cy="60" r="110" fill="#10b981" fill-opacity="0.14"/>
    <circle cx="110" cy="280" r="95" fill="#34d399" fill-opacity="0.1"/>
    <text x="40" y="110" fill="#6ee7b7" font-family="Inter, sans-serif" font-size="18" font-weight="700" letter-spacing="2">${safeCategory}</text>
    <text x="40" y="165" fill="#ffffff" font-family="Inter, sans-serif" font-size="34" font-weight="800">${safeName.slice(0, 34)}</text>
    <text x="40" y="210" fill="#cbd5e1" font-family="Inter, sans-serif" font-size="20" font-weight="500">${safeCity}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const DESTINATION_CATEGORIES = [
  { id: 'All', label: 'All', emoji: '' },
  { id: 'Food', label: 'Food', emoji: '🍽️' },
  { id: 'Beach', label: 'Beach', emoji: '🏖️' },
  { id: 'Snacks', label: 'Snacks', emoji: '🥨' },
  { id: 'Sightseeing', label: 'Sightseeing', emoji: '🏛️' },
  { id: 'TouristBudget', label: 'Tourist & Travel Budget', emoji: '🧳' },
];

const DESTINATION_SUBTAGS = {
  Food: [
    'All Food',
    'Veg Good Hotel',
    'Non-Veg Good Hotel',
    'Morning',
    'Afternoon',
    'Evening',
    '12 Hours',
    '24 Hours',
  ],
  Beach: ['All Beaches', 'Good Beach', 'Sunset Beach'],
  Snacks: [
    'All Snacks',
    'Morning',
    'Afternoon',
    'Evening',
    '12 Hours',
    '24 Hours',
  ],
};

// Curated database of famous places for popular destinations with category & timing tags
const FAMOUS_DESTINATIONS = {
  goa: [
    {
      name: 'Baga Beach',
      categories: ['Beach'],
      subTags: ['Good Beach', 'Sunset Beach'],
      badge: 'GOOD BEACH • SUNSET BEACH',
      desc: 'Lively North Goa coastline known for watersports, golden sunsets, and beach shacks.',
      image: PLACE_PHOTOS.goaBeach,
    },
    {
      name: 'Anjuna Beach',
      categories: ['Beach'],
      subTags: ['Sunset Beach'],
      badge: 'SUNSET BEACH',
      desc: 'Scenic rocky shoreline famous for dramatic Arabian Sea sunsets and cliffside views.',
      image: PLACE_PHOTOS.sunsetBeach,
    },
    {
      name: 'Navtara Veg Restaurant',
      categories: ['Food'],
      subTags: ['Veg Good Hotel', 'Morning', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'VEG GOOD HOTEL • MORNING / AFTERNOON • 12 HOURS',
      desc: 'Trusted pure-veg family kitchen serving South & North Indian thalis, dosas, and breakfast.',
      image: PLACE_PHOTOS.vegFood,
    },
    {
      name: 'Ritz Classic',
      categories: ['Food'],
      subTags: ['Non-Veg Good Hotel', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'NON-VEG GOOD HOTEL • AFTERNOON / EVENING • 12 HOURS',
      desc: 'Iconic Panjim seafood dining spot famed for Goan fish thali and coastal curries.',
      image: PLACE_PHOTOS.nonVegFood,
    },
    {
      name: 'Infantaria Cafe & Bakery',
      categories: ['Snacks', 'Food'],
      subTags: ['Veg Good Hotel', 'Non-Veg Good Hotel', 'Morning', 'Evening', '12 Hours'],
      badge: 'SNACKS • MORNING / EVENING • 12 HOURS',
      desc: 'Classic Calangute bakery and cafe serving bebinca, patties, coffee, and all-day bites.',
      image: PLACE_PHOTOS.bakerySnacks,
    },
    {
      name: '24x7 Midnight Shack / Cafe',
      categories: ['Food', 'Snacks'],
      subTags: ['Non-Veg Good Hotel', 'Veg Good Hotel', 'Evening', '24 Hours'],
      badge: 'FOOD & SNACKS • EVENING • 24 HOURS',
      desc: 'Round-the-clock coastal cafe offering late-night grills, rolls, chai, and quick snacks.',
      image: PLACE_PHOTOS.nightShack,
    },
    {
      name: 'Basilica of Bom Jesus',
      categories: ['Sightseeing'],
      subTags: [],
      badge: 'UNESCO HERITAGE • SIGHTSEEING',
      desc: 'Historic 16th-century baroque church architecture in Old Goa.',
      image: PLACE_PHOTOS.resortBeach,
    },
    {
      name: 'Aguada Fort',
      categories: ['Sightseeing'],
      subTags: [],
      badge: 'HISTORIC LIGHTHOUSE • SIGHTSEEING',
      desc: '17th-century Portuguese sea fort and lighthouse overlooking Sinquerim Beach.',
      image: PLACE_PHOTOS.goodBeach,
    },
  ],
  puducherry: [
    {
      name: 'Promenade Beach',
      categories: ['Beach'],
      subTags: ['Good Beach', 'Sunset Beach'],
      badge: 'GOOD BEACH • SUNSET BEACH',
      desc: 'Peaceful traffic-free seafront boardwalk along Goubert Avenue ideal for evening walks.',
      image: PLACE_PHOTOS.palmBeach,
    },
    {
      name: 'Paradise Beach',
      categories: ['Beach'],
      subTags: ['Good Beach'],
      badge: 'GOOD BEACH',
      desc: 'Clean golden-sand island shoreline accessible via scenic Chunnambar backwater ferry.',
      image: PLACE_PHOTOS.goodBeach,
    },
    {
      name: 'Serenity Beach',
      categories: ['Beach'],
      subTags: ['Sunset Beach', 'Good Beach'],
      badge: 'SUNSET BEACH • GOOD BEACH',
      desc: 'Quiet surf-friendly cove framed by palms and rocky piers for twilight views.',
      image: PLACE_PHOTOS.sunsetBeach,
    },
    {
      name: 'Surguru Veg Restaurant',
      categories: ['Food'],
      subTags: ['Veg Good Hotel', 'Morning', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'VEG GOOD HOTEL • MORNING / AFTERNOON • 12 HOURS',
      desc: 'Popular Heritage Town vegetarian restaurant famous for tiffin, filter coffee, and meals.',
      image: PLACE_PHOTOS.southIndianFood,
    },
    {
      name: 'Villa Shanti',
      categories: ['Food'],
      subTags: ['Non-Veg Good Hotel', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'NON-VEG GOOD HOTEL • AFTERNOON / EVENING • 12 HOURS',
      desc: 'Acclaimed White Town courtyard restaurant blending Franco-Tamil seafood and grills.',
      image: PLACE_PHOTOS.fineDining,
    },
    {
      name: 'Baker Street French Bakery',
      categories: ['Snacks', 'Food'],
      subTags: ['Veg Good Hotel', 'Morning', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'SNACKS • MORNING / EVENING • 12 HOURS',
      desc: 'Artisanal French boulangerie serving fresh croissants, quiches, tarts, and espresso.',
      image: PLACE_PHOTOS.coffeeSnacks,
    },
    {
      name: 'Le Cafe (Seafront 24x7)',
      categories: ['Food', 'Snacks'],
      subTags: ['Veg Good Hotel', 'Non-Veg Good Hotel', 'Morning', 'Evening', '24 Hours'],
      badge: 'FOOD & SNACKS • 24 HOURS',
      desc: '24-hour sea-facing cafe right on Promenade Beach for coffee, sandwiches, and midnight snacks.',
      image: PLACE_PHOTOS.nightShack,
    },
    {
      name: 'White Town / French Quarter',
      categories: ['Sightseeing'],
      subTags: [],
      badge: 'HERITAGE STREETS • SIGHTSEEING',
      desc: 'Pastel colonial villas, boutique galleries, and bougainvillea-lined avenues.',
      image: PLACE_PHOTOS.keralaBackwaters,
    },
  ],
  chennai: [
    {
      name: 'Marina Beach',
      categories: ['Beach'],
      subTags: ['Good Beach', 'Sunset Beach'],
      badge: 'GOOD BEACH • SUNSET BEACH',
      desc: 'Iconic expansive urban coastline with lighthouse views and breezy evening promenade.',
      image: PLACE_PHOTOS.goodBeach,
    },
    {
      name: "Elliot's Beach (Besant Nagar)",
      categories: ['Beach'],
      subTags: ['Sunset Beach', 'Good Beach'],
      badge: 'SUNSET BEACH • GOOD BEACH',
      desc: 'Relaxed South Chennai beach dotted with seafront cafes and Karl Schmidt Memorial.',
      image: PLACE_PHOTOS.sunsetBeach,
    },
    {
      name: 'Sangeetha Veg Restaurant',
      categories: ['Food'],
      subTags: ['Veg Good Hotel', 'Morning', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'VEG GOOD HOTEL • MORNING / AFTERNOON • 12 HOURS',
      desc: 'Renowned pure-veg dining chain known for ghee roast dosa, mini tiffin, and South Indian meals.',
      image: PLACE_PHOTOS.southIndianFood,
    },
    {
      name: 'Buhari Hotel (Mount Road)',
      categories: ['Food'],
      subTags: ['Non-Veg Good Hotel', 'Afternoon', 'Evening', '24 Hours'],
      badge: 'NON-VEG GOOD HOTEL • EVENING • 24 HOURS',
      desc: 'Legendary Chennai culinary landmark famous for Chicken 65, biryani, and late-night dining.',
      image: PLACE_PHOTOS.biryaniFood,
    },
    {
      name: 'Murugan Idli Shop',
      categories: ['Snacks', 'Food'],
      subTags: ['Veg Good Hotel', 'Morning', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'SNACKS • MORNING / EVENING • 12 HOURS',
      desc: 'Beloved tiffin & snack spot celebrated for fluffy idlis, jigarthanda, and four signature chutneys.',
      image: PLACE_PHOTOS.indianSnacks,
    },
    {
      name: 'Besant Nagar Beach Sundal & Bajji Hub',
      categories: ['Snacks'],
      subTags: ['Afternoon', 'Evening', '12 Hours'],
      badge: 'SNACKS • EVENING • 12 HOURS',
      desc: 'Vibrant coastal street snack stalls serving crispy chilli bajji, beach sundal, and masala corn.',
      image: PLACE_PHOTOS.bakerySnacks,
    },
    {
      name: 'Kapaleeshwarar Temple',
      categories: ['Sightseeing'],
      subTags: [],
      badge: 'DRAVIDIAN ARCHITECTURE • SIGHTSEEING',
      desc: 'Historic 7th-century Mylapore temple featuring a towering colorful gopuram.',
      image: PLACE_PHOTOS.chennaiHeritage,
    },
    {
      name: 'Fort St. George',
      categories: ['Sightseeing'],
      subTags: [],
      badge: 'COLONIAL HERITAGE • SIGHTSEEING',
      desc: 'Historic 1644 coastal fortress housing museum archives and heritage galleries.',
      image: PLACE_PHOTOS.delhiHeritage,
    },
  ],
  ooty: [
    {
      name: 'Adyar Ananda Bhavan (Ooty)',
      categories: ['Food', 'Snacks'],
      subTags: ['Veg Good Hotel', 'Morning', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'VEG GOOD HOTEL • MORNING / AFTERNOON • 12 HOURS',
      desc: 'Reliable hill-station pure-veg restaurant serving hot South Indian breakfast, sweets, and thalis.',
      image: PLACE_PHOTOS.southIndianFood,
    },
    {
      name: "Earl's Secret",
      categories: ['Food'],
      subTags: ['Non-Veg Good Hotel', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'NON-VEG GOOD HOTEL • AFTERNOON / EVENING • 12 HOURS',
      desc: 'Heritage glasshouse dining room serving wood-fired Nilgiri specialties and continental grills.',
      image: PLACE_PHOTOS.fineDining,
    },
    {
      name: 'Nahar Sidewalk Cafe',
      categories: ['Snacks', 'Food'],
      subTags: ['Veg Good Hotel', 'Morning', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'SNACKS • MORNING / EVENING • 12 HOURS',
      desc: 'Cozy Charring Cross cafe known for wood-fired pizzas, hot Nilgiri tea, and warm pastries.',
      image: PLACE_PHOTOS.coffeeSnacks,
    },
    {
      name: "Moddy's Chocolates & Tea Point",
      categories: ['Snacks'],
      subTags: ['Morning', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'SNACKS • AFTERNOON / EVENING • 12 HOURS',
      desc: 'Signature Ooty artisanal fudge, handmade chocolates, and spiced mountain tea.',
      image: PLACE_PHOTOS.bakerySnacks,
    },
    {
      name: '24x7 Nilgiri Night Tea & Snack Stall',
      categories: ['Snacks', 'Food'],
      subTags: ['Veg Good Hotel', 'Evening', '24 Hours'],
      badge: 'FOOD & SNACKS • 24 HOURS',
      desc: 'All-night hill-station stop for steaming ginger chai, bun butter jam, and hot snacks.',
      image: PLACE_PHOTOS.nightShack,
    },
    {
      name: 'Ooty Botanical Gardens',
      categories: ['Sightseeing'],
      subTags: [],
      badge: 'BOTANICAL HERITAGE • SIGHTSEEING',
      desc: '55-acre terraced garden showcasing exotic flora, fern houses, and ancient fossilized trees.',
      image: PLACE_PHOTOS.teaHills,
    },
    {
      name: 'Doddabetta Peak',
      categories: ['Sightseeing'],
      subTags: [],
      badge: 'MOUNTAIN VIEWPOINT • SIGHTSEEING',
      desc: 'Highest peak in the Nilgiris offering sweeping misty valley panoramas.',
      image: PLACE_PHOTOS.hillsLandscape,
    },
  ],
  munnar: [
    {
      name: 'Saravana Bhavan (Munnar)',
      categories: ['Food'],
      subTags: ['Veg Good Hotel', 'Morning', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'VEG GOOD HOTEL • MORNING / AFTERNOON • 12 HOURS',
      desc: 'Clean vegetarian dining favorite for crisp dosas, appam, and hot South Indian meals.',
      image: PLACE_PHOTOS.southIndianFood,
    },
    {
      name: 'Rapsy Restaurant',
      categories: ['Food'],
      subTags: ['Non-Veg Good Hotel', 'Morning', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'NON-VEG GOOD HOTEL • AFTERNOON / EVENING • 12 HOURS',
      desc: 'Beloved Munnar kitchen serving Kerala parotta, pepper chicken, and freshly grilled specials.',
      image: PLACE_PHOTOS.nonVegFood,
    },
    {
      name: 'Tea Tales Cafe & Bakery',
      categories: ['Snacks', 'Food'],
      subTags: ['Morning', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'SNACKS • MORNING / EVENING • 12 HOURS',
      desc: 'Hilltop cafe offering single-estate Munnar tea, banana fritters, and baked snacks.',
      image: PLACE_PHOTOS.coffeeSnacks,
    },
    {
      name: '24x7 High Range Tea & Night Cafe',
      categories: ['Snacks', 'Food'],
      subTags: ['Evening', '24 Hours'],
      badge: 'FOOD & SNACKS • 24 HOURS',
      desc: 'Round-the-clock stop for hot cardamom tea, pazham pori, and late-night snacks.',
      image: PLACE_PHOTOS.nightShack,
    },
    {
      name: 'Eravikulam National Park',
      categories: ['Sightseeing'],
      subTags: [],
      badge: 'WILDLIFE & HILLS • SIGHTSEEING',
      desc: 'Lush shola grasslands home to the Nilgiri Tahr and misty Western Ghats ridges.',
      image: PLACE_PHOTOS.teaHills,
    },
    {
      name: 'Top Station Viewpoint',
      categories: ['Sightseeing'],
      subTags: [],
      badge: 'CLOUD-LINE LOOKOUT • SIGHTSEEING',
      desc: 'Scenic high-altitude ridge overlooking emerald tea plantations and Tamil Nadu valleys.',
      image: PLACE_PHOTOS.valleyView,
    },
  ],
  bengaluru: [
    {
      name: 'MTR (Mavalli Tiffin Rooms)',
      categories: ['Food', 'Snacks'],
      subTags: ['Veg Good Hotel', 'Morning', 'Afternoon', '12 Hours'],
      badge: 'VEG GOOD HOTEL • MORNING / AFTERNOON • 12 HOURS',
      desc: 'Iconic 1924 heritage restaurant famed for rava idli, masala dosa, and filter coffee.',
      image: PLACE_PHOTOS.southIndianFood,
    },
    {
      name: 'Empire Restaurant (Church Street)',
      categories: ['Food'],
      subTags: ['Non-Veg Good Hotel', 'Afternoon', 'Evening', '24 Hours'],
      badge: 'NON-VEG GOOD HOTEL • EVENING • 24 HOURS',
      desc: 'Famous late-night Bengaluru dining spot serving ghee rice, kebabs, and coin parotta.',
      image: PLACE_PHOTOS.biryaniFood,
    },
    {
      name: 'VV Puram Food Street (Thindi Beedi)',
      categories: ['Snacks', 'Food'],
      subTags: ['Veg Good Hotel', 'Evening', '12 Hours'],
      badge: 'SNACKS • EVENING • 12 HOURS',
      desc: 'Bustling evening food lane featuring holige, paddu, bath masala dosa, and local chaats.',
      image: PLACE_PHOTOS.indianSnacks,
    },
    {
      name: 'Third Wave Coffee (Indiranagar)',
      categories: ['Snacks'],
      subTags: ['Morning', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'SNACKS • MORNING / EVENING • 12 HOURS',
      desc: 'Specialty roastery cafe ideal for team catch-ups, cold brews, and artisanal sandwiches.',
      image: PLACE_PHOTOS.coffeeSnacks,
    },
    {
      name: 'Cubbon Park',
      categories: ['Sightseeing'],
      subTags: [],
      badge: 'BOTANICAL GARDEN • SIGHTSEEING',
      desc: '300-acre lush green lung in the heart of Bengaluru with heritage avenues.',
      image: PLACE_PHOTOS.bengaluruHeritage,
    },
    {
      name: 'Bangalore Palace',
      categories: ['Sightseeing'],
      subTags: [],
      badge: 'HERITAGE PALACE • SIGHTSEEING',
      desc: 'Tudor-style royal estate inspired by Windsor Castle with landscaped grounds.',
      image: PLACE_PHOTOS.valleyView,
    },
  ],
  kodaikanal: [
    {
      name: 'Astoria Veg Restaurant',
      categories: ['Food'],
      subTags: ['Veg Good Hotel', 'Morning', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'VEG GOOD HOTEL • MORNING / AFTERNOON • 12 HOURS',
      desc: 'Popular town-center pure-veg hotel serving piping hot dosas, meals, and mountain coffee.',
      image: PLACE_PHOTOS.southIndianFood,
    },
    {
      name: 'Cloud Street',
      categories: ['Food', 'Snacks'],
      subTags: ['Non-Veg Good Hotel', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'NON-VEG GOOD HOTEL • AFTERNOON / EVENING • 12 HOURS',
      desc: 'Warm hill-town bistro famous for wood-fired pizzas, steaks, and cozy valley views.',
      image: PLACE_PHOTOS.cafeDining,
    },
    {
      name: 'Pastry Corner & Chocolate Shop',
      categories: ['Snacks'],
      subTags: ['Morning', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'SNACKS • MORNING / EVENING • 12 HOURS',
      desc: 'Classic Kodai bakery offering homemade chocolates, plum cakes, and hot cocoa.',
      image: PLACE_PHOTOS.bakerySnacks,
    },
    {
      name: 'Kodai 24x7 Night Chai & Snack Point',
      categories: ['Snacks', 'Food'],
      subTags: ['Evening', '24 Hours'],
      badge: 'FOOD & SNACKS • 24 HOURS',
      desc: 'Late-night hill stop for hot masala chai, momos, and warm quick bites.',
      image: PLACE_PHOTOS.nightShack,
    },
    {
      name: "Coaker's Walk",
      categories: ['Sightseeing'],
      subTags: [],
      badge: 'CLIFFSIDE PROMENADE • SIGHTSEEING',
      desc: '1 km paved hillside footpath offering sweeping misty views over the Palani valleys.',
      image: PLACE_PHOTOS.hillsLandscape,
    },
    {
      name: 'Pillar Rocks & Pine Forest',
      categories: ['Sightseeing'],
      subTags: [],
      badge: 'SCENIC LANDMARK • SIGHTSEEING',
      desc: 'Towering vertical granite cliffs surrounded by fragrant pine woods and gardens.',
      image: PLACE_PHOTOS.valleyView,
    },
  ],
  mumbai: [
    {
      name: 'Shree Thaker Bhojanalay',
      categories: ['Food'],
      subTags: ['Veg Good Hotel', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'VEG GOOD HOTEL • AFTERNOON / EVENING • 12 HOURS',
      desc: 'Iconic South Mumbai pure-veg thali dining institution with authentic regional delicacies.',
      image: PLACE_PHOTOS.vegFood,
    },
    {
      name: 'Bademiya (Colaba)',
      categories: ['Food', 'Snacks'],
      subTags: ['Non-Veg Good Hotel', 'Evening', '24 Hours'],
      badge: 'NON-VEG GOOD HOTEL • EVENING • 24 HOURS',
      desc: 'Famous late-night Colaba kebab and roll counter open until the early hours.',
      image: PLACE_PHOTOS.nonVegFood,
    },
    {
      name: 'Juhu Beach',
      categories: ['Beach'],
      subTags: ['Good Beach', 'Sunset Beach'],
      badge: 'GOOD BEACH • SUNSET BEACH',
      desc: 'Bustling Mumbai shoreline celebrated for golden sunsets and famous pav bhaji stalls.',
      image: PLACE_PHOTOS.sunsetBeach,
    },
    {
      name: 'Kyani & Co. Irani Bakery',
      categories: ['Snacks'],
      subTags: ['Morning', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'SNACKS • MORNING / EVENING • 12 HOURS',
      desc: 'Century-old heritage Irani cafe serving bun maska, Irani chai, and mawa cake.',
      image: PLACE_PHOTOS.coffeeSnacks,
    },
    {
      name: 'Gateway of India',
      categories: ['Sightseeing'],
      subTags: [],
      badge: 'HISTORIC ARCH • SIGHTSEEING',
      desc: 'Iconic 20th-century basalt monument overlooking the Arabian Sea harbour.',
      image: PLACE_PHOTOS.mumbaiHeritage,
    },
  ],
  delhi: [
    {
      name: 'Saravana Bhavan (Connaught Place)',
      categories: ['Food'],
      subTags: ['Veg Good Hotel', 'Morning', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'VEG GOOD HOTEL • MORNING / AFTERNOON • 12 HOURS',
      desc: 'Popular CP vegetarian restaurant serving dosas, idlis, and classic Indian meals.',
      image: PLACE_PHOTOS.southIndianFood,
    },
    {
      name: "Karim's (Jama Masjid)",
      categories: ['Food'],
      subTags: ['Non-Veg Good Hotel', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'NON-VEG GOOD HOTEL • AFTERNOON / EVENING • 12 HOURS',
      desc: 'Historic Old Delhi culinary institution famous for Mughlai kebabs and nihari.',
      image: PLACE_PHOTOS.biryaniFood,
    },
    {
      name: 'Chandni Chowk Street Snacks',
      categories: ['Snacks'],
      subTags: ['Morning', 'Afternoon', 'Evening', '12 Hours'],
      badge: 'SNACKS • MORNING / EVENING • 12 HOURS',
      desc: 'Iconic Old Delhi snack trails for hot jalebis, parathas, and chaat.',
      image: PLACE_PHOTOS.indianSnacks,
    },
    {
      name: '24x7 Comesum / Aerocity Diner',
      categories: ['Food', 'Snacks'],
      subTags: ['Veg Good Hotel', 'Non-Veg Good Hotel', 'Evening', '24 Hours'],
      badge: 'FOOD & SNACKS • 24 HOURS',
      desc: 'Round-the-clock dining hub ideal for late-night arrivals and team meals.',
      image: PLACE_PHOTOS.nightShack,
    },
    {
      name: 'India Gate',
      categories: ['Sightseeing'],
      subTags: [],
      badge: 'WAR MEMORIAL • SIGHTSEEING',
      desc: 'Monumental sandstone triumphal arch along Kartavya Path.',
      image: PLACE_PHOTOS.delhiHeritage,
    },
  ],
};

const DESTINATION_ALIASES = {
  pondicherry: 'puducherry',
  pondy: 'puducherry',
  bangalore: 'bengaluru',
  blr: 'bengaluru',
  udhagamandalam: 'ooty',
  kodai: 'kodaikanal',
  bombay: 'mumbai',
  newdelhi: 'delhi',
};

const KNOWN_DESTINATION_NAMES = {
  goa: 'Goa',
  puducherry: 'Puducherry',
  pondicherry: 'Puducherry',
  chennai: 'Chennai',
  ooty: 'Ooty',
  munnar: 'Munnar',
  bengaluru: 'Bengaluru',
  bangalore: 'Bengaluru',
  kodaikanal: 'Kodaikanal',
  mumbai: 'Mumbai',
  delhi: 'Delhi',
};

const resolveActiveDestination = (ticket) => {
  if (!ticket) return '';
  if (ticket.location && String(ticket.location).trim()) {
    return String(ticket.location).trim();
  }
  const titleLower = String(ticket.title || '').toLowerCase();
  for (const [key, canonical] of Object.entries(KNOWN_DESTINATION_NAMES)) {
    if (new RegExp(`\\b${key}\\b`, 'i').test(titleLower)) {
      return canonical;
    }
  }
  return '';
};

// =========================================================================
// AI Voice Command Parser & Natural Language Understanding
// =========================================================================
const parseVoiceTicketCommand = (text) => {
  if (!text) return null;
  const raw = text.trim();
  const lower = raw.toLowerCase();

  // Location detection: popular cities and tourist destinations
  const cityMap = {
    goa: 'Goa',
    chennai: 'Chennai',
    bengaluru: 'Bengaluru',
    bangalore: 'Bengaluru',
    mumbai: 'Mumbai',
    bombay: 'Mumbai',
    puducherry: 'Puducherry',
    pondicherry: 'Puducherry',
    delhi: 'Delhi',
    'new delhi': 'Delhi',
    hyderabad: 'Hyderabad',
    kolkata: 'Kolkata',
    kerala: 'Kerala',
    jaipur: 'Jaipur',
    manali: 'Manali',
    agra: 'Agra',
    ooty: 'Ooty',
    shimla: 'Shimla',
  };

  let detectedLocation = '';
  for (const [key, val] of Object.entries(cityMap)) {
    if (new RegExp(`\\b${key}\\b`, 'i').test(lower)) {
      detectedLocation = val;
      break;
    }
  }

  // Participants detection: "with [name] and [name]" or "with [name], [name]"
  const detectedParticipants = [];
  const withMatch = raw.match(/with\s+([^,.\n]+)/i);
  if (withMatch && withMatch[1]) {
    const rawNames = withMatch[1]
      .replace(/\s+for\s+.*$/i, '')
      .replace(/\s+in\s+.*$/i, '')
      .split(/\s+and\s+|,\s*|\s*&\s*/i);

    rawNames.forEach((n) => {
      const clean = n.trim().replace(/^the\s+/i, '').replace(/[^a-zA-Z0-9\s]/g, '');
      if (
        clean &&
        !['team', 'friends', 'colleagues', 'everyone', 'us', 'all', 'office', 'group'].includes(
          clean.toLowerCase()
        )
      ) {
        detectedParticipants.push(clean.charAt(0).toUpperCase() + clean.slice(1));
      }
    });
  }

  // Currency detection
  let detectedCurrency = 'INR (₹)';
  if (lower.includes('dollar') || lower.includes('usd') || lower.includes('$')) {
    detectedCurrency = 'USD ($)';
  } else if (lower.includes('euro') || lower.includes('€')) {
    detectedCurrency = 'EUR (€)';
  } else if (lower.includes('pound') || lower.includes('gbp') || lower.includes('£')) {
    detectedCurrency = 'GBP (£)';
  } else if (lower.includes('rupee') || lower.includes('inr') || lower.includes('₹')) {
    detectedCurrency = 'INR (₹)';
  }

  // Budget / amount detection
  let detectedBudget = '';
  const amountMatch = raw.match(/(?:for|amount|budget|cost|of)\s+(?:rs\.?|inr|\$|€|£)?\s*([0-9,]+)/i);
  if (amountMatch && amountMatch[1]) {
    detectedBudget = amountMatch[1].replace(/,/g, '');
  }

  // Clean Title extraction
  let cleanTitle = raw
    .replace(/^create\s+(?:a\s+|an\s+)?/i, '')
    .replace(/^start\s+(?:a\s+|an\s+)?/i, '')
    .replace(/^make\s+(?:a\s+|an\s+)?/i, '')
    .replace(/^new\s+/i, '')
    .replace(/\s+split\s+ticket/i, ' Split')
    .replace(/\s+ticket/i, '');

  // If title still has "with ...", trim it off title for cleaner title name
  const withIdx = cleanTitle.search(/\s+with\s+/i);
  if (withIdx !== -1) {
    cleanTitle = cleanTitle.substring(0, withIdx).trim();
  }

  // Capitalize words in title
  cleanTitle = cleanTitle
    .split(' ')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
    .trim();

  if (!cleanTitle) {
    cleanTitle = raw.charAt(0).toUpperCase() + raw.slice(1);
  }

  return {
    title: cleanTitle,
    location: detectedLocation,
    currency: detectedCurrency,
    participants: detectedParticipants,
    budget: detectedBudget,
    rawText: raw,
  };
};

const getSpeechRecognition = () => {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
};

export default function SplitAndCollectPlaceholder({ onOpenTouristBudget }) {
  const { t } = useLanguage();
  // =========================================================================
  // Core Component State & Backend Integration
  // =========================================================================
  const [ticketsList, setTicketsList] = useState([]);
  const [activeTicket, setActiveTicket] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Destination Guide interactive filter states
  const [guideCategory, setGuideCategory] = useState('All');
  const [guideSubTag, setGuideSubTag] = useState('All');
  const [selectedGuidePlace, setSelectedGuidePlace] = useState(null);
  const [whatsAppReminderTarget, setWhatsAppReminderTarget] = useState(null);

  useEffect(() => {
    setGuideCategory('All');
    setGuideSubTag('All');
    setSelectedGuidePlace(null);
    setWhatsAppReminderTarget(null);
  }, [activeTicket?.id, activeTicket?.location]);

  // Fetch detailed group data (members, expenses, settlements)
  const fetchTicketDetails = useCallback(async (ticketId) => {
    try {
      const res = await apiClient.get(`/api/splits/groups/${ticketId}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          const group = json.data;
          const enriched = {
            ...group,
            expenses: Array.isArray(group.expenses) ? group.expenses : [],
            participants: (Array.isArray(group.participants) ? group.participants : []).map((p) => ({
              ...p,
              phone: p.phone || getMemberPhone(group.id, p) || '',
            })),
          };
          setActiveTicket(enriched);
        }
      }
    } catch (err) {
      console.warn('Failed to load group details:', err);
    }
  }, []);

  // Fetch all split groups accessible to authenticated user
  const fetchTickets = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const res = await apiClient.get('/api/splits/groups');
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          const enriched = json.data.map((t) => ({
            ...t,
            expenses: Array.isArray(t.expenses) ? t.expenses : [],
            participants: (Array.isArray(t.participants) ? t.participants : []).map((p) => ({
              ...p,
              phone: p.phone || getMemberPhone(t.id, p) || '',
            })),
          }));
          setTicketsList(enriched);
        }
      }
    } catch (err) {
      console.warn('Failed to load split groups:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTickets();
    const handleUpdate = () => fetchTickets(true);
    window.addEventListener('sts_data_updated', handleUpdate);
    return () => window.removeEventListener('sts_data_updated', handleUpdate);
  }, [fetchTickets]);

  const handleOpenTicket = async (ticket) => {
    setActiveTicket({
      ...ticket,
      expenses: Array.isArray(ticket?.expenses) ? ticket.expenses : [],
      participants: Array.isArray(ticket?.participants) ? ticket.participants : [],
    });
    await fetchTicketDetails(ticket.id);
  };

  // Auto-sync Split & Collect groups into Tourist & Travel Budget sessions
  useEffect(() => {
    const mergedList = activeTicket
      ? ticketsList.map((item) => (item.id === activeTicket.id ? activeTicket : item))
      : ticketsList;
    if (activeTicket && !mergedList.some((item) => item.id === activeTicket.id)) {
      mergedList.unshift(activeTicket);
    }
    if (mergedList.length > 0) {
      syncSplitGroupsToTravelSessions(mergedList);
    }
  }, [ticketsList, activeTicket]);

  // Reopen the previous split group if navigating back from Tourist & Travel Budget
  useEffect(() => {
    if (!Array.isArray(ticketsList) || ticketsList.length === 0) return;
    try {
      const reopenId = localStorage.getItem(REOPEN_SPLIT_GROUP_KEY);
      if (!reopenId) return;
      localStorage.removeItem(REOPEN_SPLIT_GROUP_KEY);
      const match = ticketsList.find((item) => String(item.id) === String(reopenId));
      if (match) {
        handleOpenTicket(match);
      }
    } catch (e) {
      console.warn('Unable to restore split group selection:', e);
    }
  }, [ticketsList]);

  // Modal State: Create / Edit Ticket
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingTicketId, setEditingTicketId] = useState(null);
  const [ticketTitle, setTicketTitle] = useState('');
  const [ticketLocation, setTicketLocation] = useState('');
  const [ticketCurrency, setTicketCurrency] = useState('INR (₹)');
  const [ticketDescription, setTicketDescription] = useState('');
  const [participantName, setParticipantName] = useState('');
  const [participantEmail, setParticipantEmail] = useState('');
  const [participantPhone, setParticipantPhone] = useState('');
  const [participants, setParticipants] = useState([
    { id: 'user-you', name: 'You', email: '', phone: '', isSelf: true },
  ]);
  const [editingInlinePhoneMemberId, setEditingInlinePhoneMemberId] = useState(null);
  const [inlinePhoneInput, setInlinePhoneInput] = useState('');

  // Voice Assistant & AI Voice Recognition Bot States
  const [isListeningTitle, setIsListeningTitle] = useState(false);
  const [isBotListening, setIsBotListening] = useState(false);
  const [isBotSpeaking, setIsBotSpeaking] = useState(false);
  const [isBotMuted, setIsBotMuted] = useState(false);
  const [botTranscript, setBotTranscript] = useState('');
  const [botResponse, setBotResponse] = useState('');
  const [botStatus, setBotStatus] = useState('idle'); // 'idle' | 'listening' | 'processing' | 'speaking'
  const [showAiBot, setShowAiBot] = useState(true);
  const [voiceError, setVoiceError] = useState('');

  // Multilingual Voice Recognition States (en-IN | ta-IN | hi-IN)
  const [voiceLang, setVoiceLang] = useState(() => {
    try {
      return localStorage.getItem('sts_voice_language') || 'en-IN';
    } catch (e) {
      return 'en-IN';
    }
  });
  const [activeVoiceField, setActiveVoiceField] = useState(null);
  const [voiceStatus, setVoiceStatus] = useState('idle'); // 'idle' | 'listening' | 'processing' | 'success' | 'error'
  const [voiceStatusMessage, setVoiceStatusMessage] = useState('');
  const activeRecognitionRef = useRef(null);
  const voiceTimerRef = useRef(null);

  const handleVoiceLangChange = (langCode) => {
    setVoiceLang(langCode);
    try {
      localStorage.setItem('sts_voice_language', langCode);
    } catch (e) {}
  };

  const titleRecognitionRef = useRef(null);
  const botRecognitionRef = useRef(null);
  const transcriptRef = useRef('');

  // Stop all active voice operations (Recognition & SpeechSynthesis)
  const stopAllVoice = () => {
    if (activeRecognitionRef.current) {
      try {
        activeRecognitionRef.current.stop();
      } catch (e) {}
      activeRecognitionRef.current = null;
    }
    if (titleRecognitionRef.current) {
      try {
        titleRecognitionRef.current.stop();
      } catch (e) {}
      titleRecognitionRef.current = null;
    }
    if (botRecognitionRef.current) {
      try {
        botRecognitionRef.current.stop();
      } catch (e) {}
      botRecognitionRef.current = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}
    }
    if (voiceTimerRef.current) {
      clearTimeout(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
    setIsListeningTitle(false);
    setActiveVoiceField(null);
    setIsBotListening(false);
    setIsBotSpeaking(false);
    setBotStatus('idle');
    setVoiceStatus('idle');
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAllVoice();
    };
  }, []);

  // Text-to-speech for AI Bot voice replies
  const speakBotResponse = (text) => {
    if (isBotMuted || typeof window === 'undefined' || !window.speechSynthesis) {
      setBotStatus('idle');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.05;
      utterance.onstart = () => {
        setIsBotSpeaking(true);
        setBotStatus('speaking');
      };
      utterance.onend = () => {
        setIsBotSpeaking(false);
        setBotStatus('idle');
      };
      utterance.onerror = () => {
        setIsBotSpeaking(false);
        setBotStatus('idle');
      };
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('Speech synthesis error:', err);
      setIsBotSpeaking(false);
      setBotStatus('idle');
    }
  };

  // Apply parsed voice command to the ticket form
  const applyVoiceCommand = (parsed) => {
    if (!parsed) return;

    if (parsed.title) {
      setTicketTitle(parsed.title);
    }

    if (parsed.location) {
      setTicketLocation(parsed.location);
    }

    if (parsed.currency) {
      setTicketCurrency(parsed.currency);
    }

    if (parsed.budget) {
      setTicketDescription(`Budget: ${parsed.currency.split(' ')[0]} ${parsed.budget}`);
    }

    if (parsed.participants && parsed.participants.length > 0) {
      setParticipants((prev) => {
        const existingNames = new Set(prev.map((p) => p.name.toLowerCase()));
        const toAdd = parsed.participants
          .filter((name) => !existingNames.has(name.toLowerCase()))
          .map((name) => ({
            id: `part-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            name,
            email: `${name.toLowerCase().replace(/\s+/g, '')}@stsfintech.com`,
            isSelf: false,
          }));
        return [...prev, ...toAdd];
      });
    }

    // Friendly speech feedback
    const parts = [];
    parts.push(`Ticket title set to "${parsed.title}".`);
    if (parsed.location) parts.push(`Location set to ${parsed.location}.`);
    if (parsed.participants && parsed.participants.length > 0) {
      parts.push(`Added ${parsed.participants.join(' and ')} to participants.`);
    }
    if (parsed.budget) {
      parts.push(`Budget noted as ${parsed.currency.split(' ')[0]} ${parsed.budget}.`);
    }

    const responseMsg = `Got it! ${parts.join(' ')}`;
    setBotResponse(responseMsg);
    speakBotResponse(responseMsg);
  };

  // Multilingual Voice Recognition for Any Input Field (Milestone 1)
  const toggleFieldVoice = (fieldId, setterFn) => {
    setVoiceError('');
    if (voiceTimerRef.current) {
      clearTimeout(voiceTimerRef.current);
    }

    // Toggle off if currently listening to this exact field
    if (activeVoiceField === fieldId) {
      stopAllVoice();
      return;
    }

    // Stop any existing voice sessions
    stopAllVoice();

    const SpeechRec = getSpeechRecognition();
    if (!SpeechRec) {
      setVoiceStatus('error');
      setVoiceStatusMessage('Speech recognition unavailable');
      setVoiceError(
        'Speech recognition is not supported in this browser. Please use Google Chrome, Microsoft Edge, or Safari.'
      );
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = voiceLang; // 'en-IN', 'ta-IN', or 'hi-IN'

      recognition.onstart = () => {
        setActiveVoiceField(fieldId);
        if (fieldId === 'ticketTitle') setIsListeningTitle(true);
        setVoiceStatus('listening');
        const langObj = VOICE_LANGUAGES.find((l) => l.code === voiceLang) || VOICE_LANGUAGES[0];
        setVoiceStatusMessage(`Listening in ${langObj.nativeLabel || langObj.label}... Speak now`);
      };

      recognition.onresult = (event) => {
        setVoiceStatus('processing');
        setVoiceStatusMessage('Processing speech...');

        const transcript = Array.from(event.results)
          .map((result) => result[0].transcript)
          .join('');

        if (transcript.trim()) {
          let text = transcript.trim();
          if (voiceLang === 'en-IN' || voiceLang === 'en-US') {
            text = text
              .split(' ')
              .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
              .join(' ');
          }
          // Preserve native Unicode for Tamil (ta-IN) & Hindi (hi-IN) without translation
          setterFn(text);
        }
      };

      recognition.onerror = (event) => {
        console.warn('Voice recognition error for', fieldId, event.error);
        setActiveVoiceField(null);
        setIsListeningTitle(false);

        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceStatus('error');
          setVoiceStatusMessage('Microphone permission required');
          setVoiceError('Microphone permission required. Please allow microphone access in your browser or device settings.');
        } else if (event.error === 'no-speech') {
          setVoiceStatus('error');
          setVoiceStatusMessage('Unable to recognize speech. Please try again.');
          setVoiceError('Unable to recognize speech. Please try again.');
        } else if (event.error === 'audio-capture') {
          setVoiceStatus('error');
          setVoiceStatusMessage('Microphone not detected');
          setVoiceError('No microphone detected. Please check your audio input hardware.');
        } else if (event.error !== 'aborted') {
          setVoiceStatus('error');
          setVoiceStatusMessage(`Voice error: ${event.error}`);
          setVoiceError(`Voice error: ${event.error}`);
        }
      };

      recognition.onend = () => {
        setActiveVoiceField(null);
        setIsListeningTitle(false);
        activeRecognitionRef.current = null;
        setVoiceStatus('success');
        setVoiceStatusMessage('Speech recognized successfully');
        voiceTimerRef.current = setTimeout(() => {
          setVoiceStatus('idle');
          setVoiceStatusMessage('');
        }, 3000);
      };

      activeRecognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.warn('Failed to start voice recognition on', fieldId, err);
      setActiveVoiceField(null);
      setIsListeningTitle(false);
      setVoiceStatus('error');
      setVoiceStatusMessage('Microphone permission required');
      setVoiceError('Could not start microphone. Please check browser permissions.');
    }
  };

  // Toggle Direct Voice Recognition for Ticket Title (Backwards compatibility)
  const handleToggleTitleVoice = () => {
    toggleFieldVoice('ticketTitle', setTicketTitle);
  };

  // Toggle AI Voice Recognition Bot
  const handleToggleBotVoice = () => {
    setVoiceError('');
    if (isBotListening) {
      stopAllVoice();
      return;
    }

    stopAllVoice();
    const SpeechRec = getSpeechRecognition();
    if (!SpeechRec) {
      setVoiceError(
        'Speech recognition is not supported in this browser. Please use Google Chrome, Microsoft Edge, or Safari.'
      );
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = voiceLang; // Use selected voiceLang (en-IN, ta-IN, hi-IN)
      transcriptRef.current = '';

      recognition.onstart = () => {
        setIsBotListening(true);
        setBotStatus('listening');
        setBotTranscript('');
        const langObj = VOICE_LANGUAGES.find((l) => l.code === voiceLang) || VOICE_LANGUAGES[0];
        setBotResponse(`Listening in ${langObj.nativeLabel || langObj.label}... Speak now!`);
      };

      recognition.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map((result) => result[0].transcript)
          .join('');
        transcriptRef.current = transcript;
        setBotTranscript(transcript);
      };

      recognition.onerror = (event) => {
        console.warn('Bot voice error:', event.error);
        if (event.error === 'not-allowed') {
          setVoiceError('Microphone permission was denied. Please allow microphone access in your browser.');
        } else if (event.error !== 'no-speech') {
          setVoiceError(`Voice error: ${event.error}`);
        }
        setIsBotListening(false);
        setBotStatus('idle');
      };

      recognition.onend = () => {
        setIsBotListening(false);
        const finalSpoken = transcriptRef.current.trim();
        if (finalSpoken) {
          setBotStatus('processing');
          const parsed = parseVoiceTicketCommand(finalSpoken);
          applyVoiceCommand(parsed);
        } else {
          setBotStatus('idle');
        }
      };

      titleRecognitionRef.current = null;
      botRecognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.warn('Failed to start AI voice bot:', err);
      setVoiceError('Could not activate AI voice bot.');
      setIsBotListening(false);
      setBotStatus('idle');
    }
  };

  // Run quick prompt or simulated voice command through AI Voice Bot
  const handleRunBotCommand = (text) => {
    stopAllVoice();
    setBotTranscript(text);
    setBotStatus('processing');
    const parsed = parseVoiceTicketCommand(text);
    applyVoiceCommand(parsed);
  };

  // Modal State: Add Expense (in Active Ticket Detail View)
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [expenseTitle, setExpenseTitle] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expensePaidBy, setExpensePaidBy] = useState('You');
  const [expenseSearchQuery, setExpenseSearchQuery] = useState('');

  // Modal State: Quick Split (in Active Ticket Detail View - Frontend State Only)
  const [showQuickSplitModal, setShowQuickSplitModal] = useState(false);
  const [quickSplitTitle, setQuickSplitTitle] = useState('');
  const [quickSplitPaidBy, setQuickSplitPaidBy] = useState('You');
  const [quickSplitCurrency, setQuickSplitCurrency] = useState('INR');
  const [quickSplitAmount, setQuickSplitAmount] = useState('');
  const [quickSplitFxRate, setQuickSplitFxRate] = useState('1');
  const [quickSplitMembers, setQuickSplitMembers] = useState([]);
  const [quickSplitEqually, setQuickSplitEqually] = useState(true);
  const [showAddQuickMemberForm, setShowAddQuickMemberForm] = useState(false);
  const [quickNewMemberName, setQuickNewMemberName] = useState('');
  const [quickNewMemberPhone, setQuickNewMemberPhone] = useState('');
  const [quickNewMemberEmail, setQuickNewMemberEmail] = useState('');

  // =========================================================================
  // Handlers for Creating & Editing Split Tickets
  // =========================================================================
  const handleOpenCreateTicket = () => {
    setEditingTicketId(null);
    setTicketTitle('');
    setTicketLocation('');
    setTicketCurrency('INR (₹)');
    setTicketDescription('');
    setParticipantName('');
    setParticipantEmail('');
    setParticipantPhone('');
    setParticipants([{ id: 'user-you', name: 'You', email: '', phone: '', isSelf: true }]);
    setShowCreateModal(true);
  };

  const handleOpenEditTicket = (ticket) => {
    setEditingTicketId(ticket.id);
    setTicketTitle(ticket.title || '');
    setTicketLocation(ticket.location || '');
    setTicketCurrency(ticket.currency || 'INR (₹)');
    setTicketDescription(ticket.description || '');

    const ticketParticipants = (ticket.participants && ticket.participants.length > 0)
      ? ticket.participants.map((p, idx) => ({
          id: p.id || `part-${idx}-${Date.now()}`,
          name: p.name,
          email: p.email || '',
          phone: p.phone || getMemberPhone(ticket.id, p) || '',
          isSelf: p.isSelf || p.name.toLowerCase() === 'you',
        }))
      : [{ id: 'user-you', name: 'You', email: '', phone: '', isSelf: true }];

    if (!ticketParticipants.some((p) => p.isSelf || p.name.toLowerCase() === 'you')) {
      ticketParticipants.unshift({ id: 'user-you', name: 'You', email: '', phone: '', isSelf: true });
    }

    setParticipants(ticketParticipants);
    setParticipantName('');
    setParticipantEmail('');
    setParticipantPhone('');
    setShowCreateModal(true);
  };

  const handleAddParticipant = () => {
    if (!participantName.trim()) return;

    const newParticipant = {
      id: `part-${Date.now()}`,
      name: participantName.trim(),
      email: participantEmail.trim() || `${participantName.toLowerCase().replace(/\s+/g, '')}@stsfintech.com`,
      phone: participantPhone.trim() || '',
      isSelf: false,
    };

    setParticipants([...participants, newParticipant]);
    if (participantPhone.trim()) {
      if (editingTicketId) {
        saveStoredPhone(editingTicketId, newParticipant.name, participantPhone.trim());
        if (newParticipant.email) saveStoredPhone(editingTicketId, newParticipant.email, participantPhone.trim());
      }
      saveStoredPhone('global', newParticipant.name, participantPhone.trim());
    }
    setParticipantName('');
    setParticipantEmail('');
    setParticipantPhone('');
  };

  const handleRemoveParticipant = (idToRemove) => {
    setParticipants(participants.filter((p) => p.id !== idToRemove || p.isSelf));
  };

  const saveInlinePhone = (member, phoneVal) => {
    const clean = String(phoneVal || '').trim();
    if (activeTicket?.id) {
      saveStoredPhone(activeTicket.id, member.name, clean);
      if (member.email) saveStoredPhone(activeTicket.id, member.email, clean);
    }
    saveStoredPhone('global', member.name, clean);

    if (activeTicket) {
      setActiveTicket((prev) => ({
        ...prev,
        participants: (prev.participants || []).map((p) => {
          if (p.id === member.id || p.name === member.name) {
            return { ...p, phone: clean };
          }
          return p;
        }),
      }));
    }

    setTicketsList((prev) =>
      prev.map((t) => {
        if (t.id === activeTicket?.id) {
          return {
            ...t,
            participants: (t.participants || []).map((p) => {
              if (p.id === member.id || p.name === member.name) {
                return { ...p, phone: clean };
              }
              return p;
            }),
          };
        }
        return t;
      })
    );

    setEditingInlinePhoneMemberId(null);
    setInlinePhoneInput('');
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!ticketTitle.trim()) return;

    stopAllVoice();

    if (editingTicketId) {
      saveTicketParticipantsPhones(editingTicketId, participants);

      const updatedTicketData = {
        title: ticketTitle.trim(),
        location: ticketLocation.trim(),
        currency: ticketCurrency,
        description: ticketDescription.trim() || 'Team collaborative split ledger',
        participants: participants.map((p) => ({
          ...p,
          phone: p.phone || getMemberPhone(editingTicketId, p) || '',
        })),
      };

      try {
        await apiClient.put(`/api/splits/groups/${editingTicketId}`, {
          title: ticketTitle.trim(),
          location: ticketLocation.trim(),
          currency: ticketCurrency,
          description: ticketDescription.trim() || 'Team collaborative split ledger',
        });

        const existingTicket = ticketsList.find((t) => t.id === editingTicketId) || activeTicket;
        const existingNames = new Set((existingTicket?.participants || []).map((p) => p.name.toLowerCase()));
        const newMembers = participants.filter(
          (p) => !p.isSelf && p.name.toLowerCase() !== 'you' && !existingNames.has(p.name.toLowerCase())
        );
        for (const mem of newMembers) {
          try {
            await apiClient.post(`/api/splits/groups/${editingTicketId}/members`, {
              name: mem.name,
              email: mem.email,
            });
          } catch (err) {
            console.warn('Could not add member to backend:', mem.name, err);
          }
        }
      } catch (err) {
        console.warn('Backend update failed or offline, updating locally:', err);
      }

      setTicketsList((prev) =>
        prev.map((t) => {
          if (t.id === editingTicketId) {
            return {
              ...t,
              ...updatedTicketData,
            };
          }
          return t;
        })
      );

      if (activeTicket && activeTicket.id === editingTicketId) {
        setActiveTicket((prev) => ({
          ...prev,
          ...updatedTicketData,
        }));
      }

      setShowCreateModal(false);
      setEditingTicketId(null);

      // Reset form
      setTicketTitle('');
      setTicketLocation('');
      setTicketDescription('');
      setTicketCurrency('INR (₹)');
      setParticipantName('');
      setParticipantEmail('');
      setParticipantPhone('');
      setParticipants([{ id: 'user-you', name: 'You', email: '', phone: '', isSelf: true }]);

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('sts_data_updated'));
      }
      return;
    }

    try {
      const payload = {
        title: ticketTitle.trim(),
        location: ticketLocation.trim(),
        currency: ticketCurrency,
        description: ticketDescription.trim() || 'Team collaborative split ledger',
        participants: participants
          .filter((p) => !p.isSelf && p.name.toLowerCase() !== 'you')
          .map((p) => ({
            name: p.name,
            email: p.email,
          })),
      };

      const res = await apiClient.post('/api/splits/groups', payload);
      const json = await res.json();

      if (!res.ok || !json.success) {
        alert(json.message || 'Failed to create split group.');
        return;
      }

      const created = {
        ...json.data,
        expenses: Array.isArray(json.data?.expenses) ? json.data.expenses : [],
        participants: Array.isArray(json.data?.participants)
          ? json.data.participants.map((p) => ({
              ...p,
              phone: getMemberPhone(json.data.id, p) || '',
            }))
          : [],
      };
      saveTicketParticipantsPhones(created.id, participants);

      setTicketsList((prev) => [created, ...prev]);
      setActiveTicket(created);
      setShowCreateModal(false);

      // Reset form
      setTicketTitle('');
      setTicketLocation('');
      setTicketDescription('');
      setTicketCurrency('INR (₹)');
      setParticipantName('');
      setParticipantEmail('');
      setParticipantPhone('');
      setParticipants([{ id: 'user-you', name: 'You', email: '', phone: '', isSelf: true }]);

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('sts_data_updated'));
      }
    } catch (err) {
      console.error('Error creating ticket:', err);
      alert('Unable to connect to split service.');
    }
  };

  // =========================================================================
  // Handlers for Adding Expense to Active Ticket
  // =========================================================================
  const handleAddExpense = async (e) => {
    e.preventDefault();
    const amountNum = parseFloat(expenseAmount);
    if (!expenseTitle.trim() || isNaN(amountNum) || amountNum <= 0) return;
    if (!activeTicket) return;

    try {
      const payload = {
        title: expenseTitle.trim(),
        amount: amountNum,
        paid_by_name: expensePaidBy,
        split_with: (Array.isArray(activeTicket?.participants) ? activeTicket.participants : []).map((p) => p.name),
      };

      const res = await apiClient.post(`/api/splits/groups/${activeTicket.id}/expenses`, payload);
      const json = await res.json();

      if (!res.ok || !json.success) {
        alert(json.message || 'Failed to save group expense.');
        return;
      }

      await fetchTicketDetails(activeTicket.id);
      await fetchTickets(true);

      setExpenseTitle('');
      setExpenseAmount('');
      setExpensePaidBy('You');
      setShowAddExpenseModal(false);

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('sts_data_updated'));
      }
    } catch (err) {
      console.error('Error saving group expense:', err);
      alert('Error saving expense to group.');
    }
  };

  // =========================================================================
  // Settlement Handler for Debts
  // =========================================================================
  const handleSettleDebt = async (debtId) => {
    if (!activeTicket) return;
    const currentSettled = activeTicket.settledDebtIds || [];
    if (currentSettled.includes(debtId)) return;

    const debts = calculateSimplifiedDebts(activeTicket);
    const targetDebt = debts.find((d) => d.id === debtId);

    try {
      const payload = {
        from_name: targetDebt ? targetDebt.from : debtId.split('-')[1]?.replace(/_/g, ' ') || 'Member',
        to_name: targetDebt ? targetDebt.to : debtId.split('-')[2]?.replace(/_/g, ' ') || 'Member',
        amount: targetDebt ? targetDebt.amount : parseFloat(debtId.split('-')[3]) || 0,
        debt_key: debtId,
        notes: 'Settled via Split & Collect',
      };

      const res = await apiClient.post(`/api/splits/groups/${activeTicket.id}/settlements`, payload);
      const json = await res.json();

      if (!res.ok || !json.success) {
        alert(json.message || 'Failed to settle debt.');
        return;
      }

      await fetchTicketDetails(activeTicket.id);
      await fetchTickets(true);

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('sts_data_updated'));
      }
    } catch (err) {
      console.error('Error settling debt:', err);
      alert('Error settling debt.');
    }
  };

  // =========================================================================
  // WhatsApp Reminder Helpers
  // =========================================================================
  const getUserUpiId = () => {
    try {
      const savedUpi = localStorage.getItem('sts_user_upi_id');
      if (savedUpi && savedUpi.trim()) {
        return savedUpi.trim();
      }
      const stored = localStorage.getItem('sts_user');
      if (stored) {
        const u = JSON.parse(stored);
        if (u?.upi_id || u?.upiId || u?.upi) {
          return u.upi_id || u.upiId || u.upi;
        }
      }
    } catch {
      // fallback
    }
    return 'gokul@upi';
  };

  const getUserPayeeName = () => {
    try {
      const stored = localStorage.getItem('sts_user');
      if (stored) {
        const u = JSON.parse(stored);
        if (u?.name || u?.full_name || u?.username) {
          return u.name || u.full_name || u.username;
        }
      }
    } catch {
      // fallback
    }
    return 'STS FINTECH User';
  };

  const getWhatsAppReminderMessage = (memberName, amount) => {
    const userUpi = getUserUpiId();
    const splitTitle = activeTicket?.title || 'Group';
    const formattedAmount = Number(amount).toLocaleString('en-IN', {
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
    });
    return `Hey ${memberName}, a gentle reminder to settle ₹${formattedAmount} for the '${splitTitle}' split on STS FINTECH. Scan the attached UPI QR code or pay via UPI ID: ${userUpi}. Thanks!`;
  };

  const handleSendWhatsAppReminder = (memberName, amount, phone, payeeName) => {
    setWhatsAppReminderTarget({
      memberName,
      amount: Number(amount) || 0,
      phone: phone || '',
      payeeName: payeeName || getUserPayeeName(),
      groupName: activeTicket?.title || 'Group Split',
      initialUpiId: getUserUpiId(),
    });
  };

  // =========================================================================
  // Calculation Helpers
  // =========================================================================
  const calculateTotalOutlay = (ticket) => {
    if (!ticket) return 0;
    if (ticket.total_outlay !== undefined) return Number(ticket.total_outlay) || 0;
    if (ticket.expenses && Array.isArray(ticket.expenses)) {
      return ticket.expenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    }
    return 0;
  };

  const formatCurrency = (val, currencyStr = 'INR (₹)') => {
    const meta = getCurrencyMeta(currencyStr);
    return `${meta.symbol}${Number(val || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  // =========================================================================
  // Quick Split Modal Handlers (Frontend State Only - No Backend/DB Changes)
  // =========================================================================
  const handleOpenQuickSplit = () => {
    if (!activeTicket) return;
    const baseCode = extractCurrencyCode(activeTicket.currency);
    const currentParticipants = Array.isArray(activeTicket.participants)
      ? activeTicket.participants
      : [];
    const baseMembers =
      currentParticipants.length > 0
        ? currentParticipants.map((p, idx) => ({
            id: p.id || `qmem-${idx}-${Date.now()}`,
            name: p.name || `Member ${idx + 1}`,
            phone: p.phone || getMemberPhone(activeTicket.id, p) || '',
            email: p.email || '',
            isSelf: Boolean(p.isSelf || String(p.name || '').toLowerCase() === 'you'),
            isAdHoc: false,
          }))
        : [
            {
              id: 'user-you',
              name: 'You',
              phone: '',
              email: '',
              isSelf: true,
              isAdHoc: false,
            },
          ];

    const selfMember = baseMembers.find((m) => m.isSelf) || baseMembers[0];
    setQuickSplitTitle('');
    setQuickSplitPaidBy(selfMember?.name || 'You');
    setQuickSplitCurrency(baseCode);
    setQuickSplitAmount('');
    setQuickSplitFxRate('1');
    setQuickSplitMembers(distributeEqualPercentages(baseMembers));
    setQuickSplitEqually(true);
    setShowAddQuickMemberForm(false);
    setQuickNewMemberName('');
    setQuickNewMemberPhone('');
    setQuickNewMemberEmail('');
    setShowQuickSplitModal(true);
  };

  const handleQuickSplitCurrencyChange = (nextCode) => {
    const baseCode = extractCurrencyCode(activeTicket?.currency);
    setQuickSplitCurrency(nextCode);
    const defaultRate = getDefaultFxRate(nextCode, baseCode);
    setQuickSplitFxRate(String(defaultRate));
  };

  const handleToggleSplitEqually = () => {
    setQuickSplitEqually(true);
    setQuickSplitMembers((prev) => distributeEqualPercentages(prev));
  };

  const handleQuickMemberPercentageChange = (memberId, nextVal) => {
    setQuickSplitEqually(false);
    setQuickSplitMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, percentage: nextVal } : m))
    );
  };

  const handleQuickMemberFieldChange = (memberId, field, nextVal) => {
    setQuickSplitMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, [field]: nextVal } : m))
    );
  };

  const handleAddQuickSplitMember = () => {
    const cleanName = quickNewMemberName.trim();
    if (!cleanName) return;
    const newMember = {
      id: `adhoc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      phone: quickNewMemberPhone.trim(),
      email:
        quickNewMemberEmail.trim() ||
        `${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '')}@stsfintech.com`,
      isSelf: false,
      isAdHoc: true,
      percentage: '0',
    };

    setQuickSplitMembers((prev) => {
      const nextList = [...prev, newMember];
      if (quickSplitEqually) {
        return distributeEqualPercentages(nextList);
      }
      const existingTotal = prev.reduce(
        (sum, m) => sum + (parseFloat(m.percentage) || 0),
        0
      );
      const remaining = Math.max(0, Math.round((100 - existingTotal) * 100) / 100);
      return [
        ...prev,
        {
          ...newMember,
          percentage: remaining > 0 ? String(remaining) : '0',
        },
      ];
    });

    setQuickNewMemberName('');
    setQuickNewMemberPhone('');
    setQuickNewMemberEmail('');
    setShowAddQuickMemberForm(false);
  };

  const handleRemoveQuickSplitMember = (memberId) => {
    setQuickSplitMembers((prev) => {
      const filtered = prev.filter((m) => m.id !== memberId || !m.isAdHoc);
      if (quickSplitEqually) {
        return distributeEqualPercentages(filtered);
      }
      return filtered;
    });
  };

  const handleSaveQuickSplit = (e) => {
    e.preventDefault();
    if (!activeTicket) return;

    const baseCode = extractCurrencyCode(activeTicket.currency);
    const isForeign = quickSplitCurrency !== baseCode;
    const rawAmount = Math.max(0, parseFloat(quickSplitAmount) || 0);
    const fxRate = isForeign ? Math.max(0, parseFloat(quickSplitFxRate) || 0) : 1;
    const convertedBaseTotal = Math.round(rawAmount * fxRate * 100) / 100;

    const totalPct = quickSplitMembers.reduce(
      (sum, m) => sum + (parseFloat(m.percentage) || 0),
      0
    );

    if (
      !quickSplitTitle.trim() ||
      rawAmount <= 0 ||
      fxRate <= 0 ||
      quickSplitMembers.length === 0 ||
      Math.abs(totalPct - 100) > 0.02
    ) {
      return;
    }

    const existingParticipants = Array.isArray(activeTicket.participants)
      ? activeTicket.participants
      : [];
    const existingNames = existingParticipants.map((p) => p.name);
    const existingNameSet = new Set(existingNames.map((n) => n.toLowerCase()));

    const normalizedQuickMembers = quickSplitMembers
      .filter((m) => m.name && m.name.trim())
      .map((m, idx) => ({
        id: m.id || `qmem-${Date.now()}-${idx}`,
        name: m.name.trim(),
        phone: (m.phone || '').trim(),
        email: (m.email || '').trim(),
        isSelf: Boolean(m.isSelf),
        percentage: Math.max(0, parseFloat(m.percentage) || 0),
      }));

    const newAdHocParticipants = normalizedQuickMembers
      .filter((m) => !existingNameSet.has(m.name.toLowerCase()))
      .map((m) => ({
        id: m.id,
        name: m.name,
        phone: m.phone,
        email: m.email,
        isSelf: false,
      }));

    const mergedParticipants = [...existingParticipants, ...newAdHocParticipants];
    saveTicketParticipantsPhones(activeTicket.id, mergedParticipants);

    // Ensure exact sum of shares equals convertedBaseTotal
    const customShares = {};
    let runningBase = 0;
    const nonZeroIndices = normalizedQuickMembers
      .map((m, i) => (m.percentage > 0 ? i : -1))
      .filter((i) => i !== -1);
    const lastNonZeroIdx =
      nonZeroIndices.length > 0 ? nonZeroIndices[nonZeroIndices.length - 1] : 0;

    const splitPercentages = normalizedQuickMembers.map((m, idx) => {
      let baseShare = 0;
      if (idx === lastNonZeroIdx && m.percentage > 0) {
        baseShare = Math.round((convertedBaseTotal - runningBase) * 100) / 100;
      } else {
        baseShare = Math.round(((convertedBaseTotal * m.percentage) / 100) * 100) / 100;
        runningBase += baseShare;
      }
      customShares[m.name] = (customShares[m.name] || 0) + baseShare;
      return {
        name: m.name,
        percentage: Math.round(m.percentage * 100) / 100,
        baseAmount: baseShare,
      };
    });

    // Preserve historical equal-split participant list if ad-hoc members were added
    const existingExpenses = Array.isArray(activeTicket.expenses)
      ? activeTicket.expenses
      : [];
    const snapshottedExpenses =
      newAdHocParticipants.length > 0
        ? existingExpenses.map((exp) =>
            exp.customShares || (Array.isArray(exp.splitWithNames) && exp.splitWithNames.length > 0)
              ? exp
              : { ...exp, splitWithNames: existingNames }
          )
        : existingExpenses;

    const fxSubtitle = isForeign
      ? `${formatMoneyWithCurrency(rawAmount, quickSplitCurrency)} ${quickSplitCurrency} → ${formatMoneyWithCurrency(convertedBaseTotal, baseCode)} ${baseCode}`
      : null;

    const newExpense = {
      id: `qsplit-${Date.now()}`,
      title: quickSplitTitle.trim(),
      amount: convertedBaseTotal,
      paidBy: quickSplitPaidBy || 'You',
      createdAt: new Date().toISOString(),
      isQuickSplit: true,
      originalCurrency: quickSplitCurrency,
      originalAmount: rawAmount,
      baseCurrency: baseCode,
      exchangeRate: fxRate,
      splitSubtitle: fxSubtitle,
      customShares,
      splitPercentages,
    };

    const nextExpenses = [newExpense, ...snapshottedExpenses];
    const nextOutlay =
      Math.round((calculateTotalOutlay(activeTicket) + convertedBaseTotal) * 100) / 100;

    const updatedTicket = {
      ...activeTicket,
      participants: mergedParticipants,
      expenses: nextExpenses,
      total_outlay: nextOutlay,
    };

    setActiveTicket(updatedTicket);
    setTicketsList((prev) =>
      prev.map((t) => (t.id === updatedTicket.id ? updatedTicket : t))
    );
    setShowQuickSplitModal(false);
  };

  // Resolve attractions based on ticket destination
  const getPlacesForLocation = (loc) => {
    if (!loc) return [];
    const normalized = loc.toLowerCase().replace(/[^a-z]/g, '');
    const aliasKey = DESTINATION_ALIASES[normalized];
    if (aliasKey && FAMOUS_DESTINATIONS[aliasKey]) {
      return FAMOUS_DESTINATIONS[aliasKey];
    }
    for (const key in FAMOUS_DESTINATIONS) {
      if (normalized.includes(key) || key.includes(normalized)) {
        return FAMOUS_DESTINATIONS[key];
      }
    }
    // Rich dynamic fallback for any custom destination entered
    return [
      {
        name: `${loc} Heritage Veg Bhavan`,
        categories: ['Food'],
        subTags: ['Veg Good Hotel', 'Morning', 'Afternoon', 'Evening', '12 Hours'],
        badge: 'VEG GOOD HOTEL • MORNING / AFTERNOON • 12 HOURS',
        desc: `Popular local vegetarian restaurant in ${loc} known for fresh meals and breakfast.`,
        image: PLACE_PHOTOS.vegFood,
      },
      {
        name: `${loc} Spice & Grill Kitchen`,
        categories: ['Food'],
        subTags: ['Non-Veg Good Hotel', 'Afternoon', 'Evening', '12 Hours'],
        badge: 'NON-VEG GOOD HOTEL • AFTERNOON / EVENING • 12 HOURS',
        desc: `Top-rated regional dining hub in ${loc} serving authentic curries and grills.`,
        image: PLACE_PHOTOS.nonVegFood,
      },
      {
        name: `${loc} Bakery & Chai Lounge`,
        categories: ['Snacks', 'Food'],
        subTags: ['Morning', 'Afternoon', 'Evening', '12 Hours'],
        badge: 'SNACKS • MORNING / EVENING • 12 HOURS',
        desc: `Cozy local bakery and tea lounge in ${loc} ideal for evening snacks and coffee.`,
        image: PLACE_PHOTOS.coffeeSnacks,
      },
      {
        name: `${loc} 24x7 Night Cafe & Bites`,
        categories: ['Food', 'Snacks'],
        subTags: ['Evening', '24 Hours'],
        badge: 'FOOD & SNACKS • 24 HOURS',
        desc: `Round-the-clock eatery in ${loc} for late-night meals, tea, and quick snacks.`,
        image: PLACE_PHOTOS.nightShack,
      },
      {
        name: `${loc} Waterfront / Promenade`,
        categories: ['Beach', 'Sightseeing'],
        subTags: ['Good Beach', 'Sunset Beach'],
        badge: 'GOOD BEACH • SUNSET SPOT',
        desc: `Scenic coastal or waterfront promenade in ${loc} ideal for sunset team walks.`,
        image: PLACE_PHOTOS.sunsetBeach,
      },
      {
        name: `${loc} City Center & Viewpoint`,
        categories: ['Sightseeing'],
        subTags: [],
        badge: 'LOCAL LANDMARK • SIGHTSEEING',
        desc: `Central exploration hub, heritage streets, and panoramic viewpoint in ${loc}.`,
        image: PLACE_PHOTOS.valleyView,
      },
    ];
  };

  // Compute per-member totalPaid, totalOwed, and net balance respecting custom Quick Split shares
  const computeRawMemberBalances = (ticket) => {
    const ticketParticipants = Array.isArray(ticket?.participants) ? ticket.participants : [];
    const ticketExpenses = Array.isArray(ticket?.expenses) ? ticket.expenses : [];
    if (!ticket || ticketParticipants.length === 0) return [];

    const paidByName = {};
    const owedByName = {};
    ticketParticipants.forEach((p) => {
      paidByName[p.name] = 0;
      owedByName[p.name] = 0;
    });

    ticketExpenses.forEach((exp) => {
      const expAmount = Number(exp.amount) || 0;
      if (exp.paidBy) {
        paidByName[exp.paidBy] = (paidByName[exp.paidBy] || 0) + expAmount;
      }

      if (exp.customShares && typeof exp.customShares === 'object') {
        Object.entries(exp.customShares).forEach(([memberName, shareVal]) => {
          owedByName[memberName] = (owedByName[memberName] || 0) + (Number(shareVal) || 0);
        });
      } else {
        const targetNames =
          Array.isArray(exp.splitWithNames) && exp.splitWithNames.length > 0
            ? exp.splitWithNames
            : ticketParticipants.map((p) => p.name);
        const perPerson = targetNames.length > 0 ? expAmount / targetNames.length : 0;
        targetNames.forEach((name) => {
          owedByName[name] = (owedByName[name] || 0) + perPerson;
        });
      }
    });

    return ticketParticipants.map((p) => {
      const totalPaid = paidByName[p.name] || 0;
      const totalOwed = owedByName[p.name] || 0;
      const net = Math.round((totalPaid - totalOwed) * 100) / 100;
      return {
        name: p.name,
        totalPaid,
        totalOwed,
        net,
      };
    });
  };

  // Compute simplified debt transactions minimizing payments
  const calculateSimplifiedDebts = (ticket) => {
    const ticketParticipants = Array.isArray(ticket?.participants) ? ticket.participants : [];
    const ticketExpenses = Array.isArray(ticket?.expenses) ? ticket.expenses : [];
    if (!ticket || ticketParticipants.length === 0 || ticketExpenses.length === 0) {
      return [];
    }

    const rawBalances = computeRawMemberBalances(ticket);

    const debtors = [];
    const creditors = [];

    rawBalances.forEach((p) => {
      if (p.net < -0.01) {
        debtors.push({ name: p.name, amount: Math.abs(p.net) });
      } else if (p.net > 0.01) {
        creditors.push({ name: p.name, amount: p.net });
      }
    });

    debtors.sort((a, b) => b.amount - a.amount);
    creditors.sort((a, b) => b.amount - a.amount);

    const transactions = [];
    let dIdx = 0;
    let cIdx = 0;
    const settledIds = ticket.settledDebtIds || [];

    while (dIdx < debtors.length && cIdx < creditors.length) {
      const debtor = debtors[dIdx];
      const creditor = creditors[cIdx];

      const settleAmount = Math.min(debtor.amount, creditor.amount);
      const roundedAmount = Math.round(settleAmount * 100) / 100;

      if (roundedAmount > 0.01) {
        const debtId = `debt-${debtor.name.replace(/\s+/g, '_')}-${creditor.name.replace(/\s+/g, '_')}-${roundedAmount}`;
        transactions.push({
          id: debtId,
          from: debtor.name,
          to: creditor.name,
          amount: roundedAmount,
          isSettled: settledIds.includes(debtId),
        });
      }

      debtor.amount = Math.round((debtor.amount - settleAmount) * 100) / 100;
      creditor.amount = Math.round((creditor.amount - settleAmount) * 100) / 100;

      if (debtor.amount < 0.01) dIdx++;
      if (creditor.amount < 0.01) cIdx++;
    }

    return transactions;
  };

  const computeParticipantBalances = (ticket, simplifiedDebts = []) => {
    const ticketParticipants = Array.isArray(ticket?.participants) ? ticket.participants : [];
    if (!ticket || ticketParticipants.length === 0) return [];

    const rawBalanceList = computeRawMemberBalances(ticket);
    const rawMap = {};
    rawBalanceList.forEach((b) => {
      rawMap[b.name] = b;
    });

    const adjustments = {};
    ticketParticipants.forEach((p) => {
      adjustments[p.name] = 0;
    });

    (Array.isArray(simplifiedDebts) ? simplifiedDebts : []).forEach((debt) => {
      if (debt.isSettled) {
        if (adjustments[debt.from] !== undefined) {
          adjustments[debt.from] += debt.amount;
        }
        if (adjustments[debt.to] !== undefined) {
          adjustments[debt.to] -= debt.amount;
        }
      }
    });

    return ticketParticipants.map((participant) => {
      const phone = participant.phone || getMemberPhone(ticket.id, participant) || '';
      const entry = rawMap[participant.name] || { totalPaid: 0, net: 0 };
      const netBalance =
        Math.round((entry.net + (adjustments[participant.name] || 0)) * 100) / 100;

      return {
        ...participant,
        phone,
        totalPaid: entry.totalPaid,
        netBalance: Math.abs(netBalance) < 0.01 ? 0 : netBalance,
      };
    });
  };

  const filteredTickets = (Array.isArray(ticketsList) ? ticketsList : []).filter((ticket) =>
    (ticket?.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (ticket?.location && ticket.location.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (ticket?.description || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeExpenses = Array.isArray(activeTicket?.expenses) ? activeTicket.expenses : [];
  const activeParticipants = Array.isArray(activeTicket?.participants) ? activeTicket.participants : [];

  const filteredExpenses = activeExpenses.filter((exp) =>
    (exp?.title || '').toLowerCase().includes(expenseSearchQuery.toLowerCase()) ||
    (exp?.paidBy || '').toLowerCase().includes(expenseSearchQuery.toLowerCase())
  );

  // =========================================================================
  // STATE 3: Active Split Ticket Detail Page
  // =========================================================================
  if (activeTicket) {
    const totalOutlay = calculateTotalOutlay(activeTicket);
    const simplifiedDebts = calculateSimplifiedDebts(activeTicket);
    const participantBalances = computeParticipantBalances(activeTicket, simplifiedDebts);
    const currencyTag = activeTicket.currency?.split(' ')[0] || 'INR';
    const allDebtsSettled = simplifiedDebts.length > 0 && simplifiedDebts.every((d) => d.isSettled);
    const activeDestination = resolveActiveDestination(activeTicket);
    const allDestinationPlaces = activeDestination ? getPlacesForLocation(activeDestination) : [];
    const availableSubTags = DESTINATION_SUBTAGS[guideCategory] || [];

    const filteredPlaces = allDestinationPlaces.filter((place) => {
      const placeCats = Array.isArray(place.categories) ? place.categories : [place.type || 'Sightseeing'];
      const placeSubTags = Array.isArray(place.subTags) ? place.subTags : [];
      if (guideCategory !== 'All' && !placeCats.includes(guideCategory)) {
        return false;
      }
      if (
        guideCategory !== 'All' &&
        guideSubTag &&
        !guideSubTag.startsWith('All') &&
        !placeSubTags.includes(guideSubTag)
      ) {
        return false;
      }
      return true;
    });

    const handleLaunchTouristBudget = () => {
      const mergedList = ticketsList.map((item) =>
        item.id === activeTicket.id ? activeTicket : item
      );
      if (!mergedList.some((item) => item.id === activeTicket.id)) {
        mergedList.unshift(activeTicket);
      }
      syncSplitGroupsToTravelSessions(mergedList);

      const summary = buildSplitSessionSummary({
        ...activeTicket,
        location: activeDestination || activeTicket.location,
        participants: activeParticipants,
      });

      if (summary) {
        try {
          localStorage.setItem(REOPEN_SPLIT_GROUP_KEY, String(activeTicket.id));
        } catch (e) {
          console.warn('Unable to store reopen group id:', e);
        }
        setActiveTravelSessionTarget(summary.id, summary);
      }

      if (typeof onOpenTouristBudget === 'function') {
        onOpenTouristBudget(summary);
      } else if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sts_navigate_to_tourist_budget'));
      }
    };

    const handleSelectGuideCategory = (categoryId) => {
      if (categoryId === 'TouristBudget') {
        handleLaunchTouristBudget();
        return;
      }
      setGuideCategory(categoryId);
      setSelectedGuidePlace(null);
      if (categoryId === 'Food') setGuideSubTag('All Food');
      else if (categoryId === 'Beach') setGuideSubTag('All Beaches');
      else if (categoryId === 'Snacks') setGuideSubTag('All Snacks');
      else setGuideSubTag('All');
    };

    const handleSelectGuideSubTag = (subTag) => {
      setGuideSubTag(subTag);
      setSelectedGuidePlace(null);
    };

    const computeGuideMapQuery = () => {
      if (!activeDestination) return '';
      if (selectedGuidePlace) {
        return `${selectedGuidePlace.name}, ${activeDestination}`;
      }
      if (guideCategory === 'All') {
        return activeDestination;
      }
      if (guideSubTag && !guideSubTag.startsWith('All')) {
        return `${guideSubTag} ${guideCategory.toLowerCase()} in ${activeDestination}`;
      }
      if (guideCategory === 'Food') return `best restaurants in ${activeDestination}`;
      if (guideCategory === 'Beach') return `beaches in ${activeDestination}`;
      if (guideCategory === 'Snacks') return `cafes bakery snacks in ${activeDestination}`;
      return `famous tourist places in ${activeDestination}`;
    };

    const guideMapQuery = computeGuideMapQuery();

    return (
      <div className="space-y-6 animate-fadeIn pb-12">
        {/* Top Bar Navigation */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-200">
          <button
            onClick={() => setActiveTicket(null)}
            className="inline-flex items-center space-x-1.5 text-sm font-semibold text-slate-600 hover:text-[#0d5236] transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to all tickets</span>
          </button>

          <button
            onClick={() => setShowAddExpenseModal(true)}
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-[#0d5236] hover:bg-[#093d28] text-white text-xs sm:text-sm font-semibold shadow-sm transition active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add Expense</span>
          </button>
        </div>

        {/* Ticket Summary Banner */}
        <div className="rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 transition-colors">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/60 text-[#0d5236] dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                {currencyTag} GROUP
              </span>

              {activeTicket.location && (
                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  <MapPin className="w-3 h-3 text-red-500" />
                  <span>{activeTicket.location}</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight capitalize">
                {activeTicket.title}
              </h2>
              <button
                type="button"
                onClick={() => handleOpenEditTicket(activeTicket)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-400 transition cursor-pointer"
                title="Edit Split Ticket"
              >
                <Pencil className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeTicket.description} • Created by You on{' '}
              {new Date(activeTicket.createdAt).toLocaleDateString('en-IN', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center md:justify-end gap-4">
            <div className="md:text-right p-4 rounded-xl bg-slate-50 dark:bg-[#080d19] border border-slate-200 dark:border-slate-800 md:bg-transparent md:border-0 md:p-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                TOTAL GROUP OUTLAY
              </p>
              <p className="text-2xl sm:text-3xl font-black text-[#0d5236] dark:text-emerald-400 mt-0.5">
                {formatCurrency(totalOutlay, activeTicket.currency)}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                {activeParticipants.length} active participant
                {activeParticipants.length > 1 ? 's' : ''}
              </p>
            </div>

            <button
              type="button"
              onClick={handleOpenQuickSplit}
              className="inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-[#166534] hover:bg-[#14532d] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold shadow-sm transition active:scale-95 cursor-pointer shrink-0 self-start sm:self-center"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Quick Split</span>
            </button>
          </div>
        </div>

        {/* Split 2-Column Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: LOGGED EXPENSES */}
          <div className="lg:col-span-7 bg-white dark:bg-[#0c1322] rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4 transition-colors">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <h3 className="text-xs font-black tracking-wider uppercase text-slate-700 dark:text-slate-300">
                  LOGGED EXPENSES
                </h3>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {activeExpenses.length} Sessions
                </span>
              </div>

              {/* Action Icons */}
              <div className="flex items-center space-x-1.5 text-slate-400">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={expenseSearchQuery}
                    onChange={(e) => setExpenseSearchQuery(e.target.value)}
                    placeholder="Filter..."
                    className="pl-7 pr-7 py-1 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-[#0d5236] w-28 sm:w-36"
                  />
                  <div className="absolute right-1 top-1/2 -translate-y-1/2">
                    <VoiceMicButton
                      size="sm"
                      isListening={activeVoiceField === 'expenseSearchQuery'}
                      onClick={() => toggleFieldVoice('expenseSearchQuery', setExpenseSearchQuery)}
                      title="Voice search expenses"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  title="Share breakdown"
                  onClick={() => alert(`Share link copied for ${activeTicket.title}`)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  title="Download CSV"
                  onClick={() => alert('Exporting split ledger to CSV...')}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Expenses List or Empty State */}
            {filteredExpenses.length === 0 ? (
              <div className="py-12 px-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 text-slate-400 mx-auto flex items-center justify-center shadow-sm">
                  <Receipt className="w-6 h-6 stroke-[1.5]" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-800">No Expenses Found</h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                    Click &apos;+ Add Expense&apos; to record dinners, travel costs, or team bills in this split ticket.
                  </p>
                </div>
                <button
                  onClick={() => setShowAddExpenseModal(true)}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#0d5236] text-white text-xs font-semibold hover:bg-[#093d28] transition shadow-sm cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Record First Expense</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredExpenses.map((exp) => (
                  <div
                    key={exp.id}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#080d19] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 hover:bg-slate-100/70 dark:hover:bg-slate-900/60 transition"
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-emerald-100/70 dark:bg-emerald-950/70 text-[#0d5236] dark:text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">
                        <Receipt className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                            {exp.title}
                          </p>
                          {exp.isQuickSplit && (
                            <span className="text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-[#166534] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                              Quick Split
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Paid by <span className="font-semibold text-slate-700 dark:text-slate-300">{exp.paidBy}</span> •{' '}
                          {exp.isQuickSplit && Array.isArray(exp.splitPercentages)
                            ? `Split across ${exp.splitPercentages.filter((s) => s.percentage > 0).length || exp.splitPercentages.length} (${exp.splitPercentages
                                .filter((s) => s.percentage > 0)
                                .slice(0, 3)
                                .map((s) => `${s.name} ${s.percentage}%`)
                                .join(', ')}${exp.splitPercentages.filter((s) => s.percentage > 0).length > 3 ? '…' : ''})`
                            : `Split equally across ${
                                Array.isArray(exp.splitWithNames) && exp.splitWithNames.length > 0
                                  ? exp.splitWithNames.length
                                  : activeParticipants.length
                              }`}
                        </p>
                        {exp.splitSubtitle && (
                          <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5 font-mono">
                            {exp.splitSubtitle}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-black font-mono text-[#0d5236] dark:text-emerald-400">
                        {formatCurrency(exp.amount, activeTicket.currency)}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {new Date(exp.createdAt).toLocaleDateString('en-IN', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: BALANCES & SETTLEMENTS */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white dark:bg-[#0c1322] rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4 transition-colors">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-xs font-black tracking-wider uppercase text-slate-700 dark:text-slate-300">
                  Group Splits &amp; Pending Balances ({currencyTag})
                </h3>
                <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                  REAL-TIME LEDGER
                </span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {participantBalances.map((member) => {
                  const isSettled = Math.abs(member.netBalance) < 0.01;
                  const isPositive = member.netBalance > 0.01;
                  const unpaidAmount = Math.abs(member.netBalance);
                  const reminderMsg = getWhatsAppReminderMessage(member.name, unpaidAmount);

                  return (
                    <div key={member.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center font-bold text-xs flex-shrink-0">
                          {member.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center space-x-1.5 truncate">
                            <span className="truncate">{member.name}</span>
                            {member.isSelf && (
                              <span className="text-[9px] font-semibold text-slate-400 flex-shrink-0">(You)</span>
                            )}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate">{member.email}</p>

                          {/* Saved Phone Number with quick inline edit */}
                          {editingInlinePhoneMemberId === member.id ? (
                            <div className="flex items-center gap-1 mt-1">
                              <input
                                type="tel"
                                value={inlinePhoneInput}
                                onChange={(e) => setInlinePhoneInput(e.target.value)}
                                placeholder="enter phone number"
                                className="w-36 bg-slate-50 dark:bg-[#080d19] border border-emerald-500 rounded px-2 py-0.5 text-[10px] text-slate-900 dark:text-white focus:outline-none ring-1 ring-emerald-500"
                                autoFocus
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    saveInlinePhone(member, inlinePhoneInput);
                                  } else if (e.key === 'Escape') {
                                    setEditingInlinePhoneMemberId(null);
                                  }
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => saveInlinePhone(member, inlinePhoneInput)}
                                className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold transition cursor-pointer"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingInlinePhoneMemberId(null)}
                                className="p-0.5 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ) : member.phone ? (
                            <div className="flex items-center gap-1 mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                              <span className="font-mono text-emerald-700 dark:text-emerald-400 font-medium">📞 {member.phone}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingInlinePhoneMemberId(member.id);
                                  setInlinePhoneInput(member.phone);
                                }}
                                className="text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer p-0.5"
                                title="Edit phone number"
                              >
                                <Pencil className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingInlinePhoneMemberId(member.id);
                                setInlinePhoneInput('');
                              }}
                              className="mt-0.5 text-[10px] text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-0.5 cursor-pointer font-medium"
                            >
                              <span>+ Add phone</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end space-x-2 flex-wrap gap-y-1.5">
                        {isSettled ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-[#0d5236] dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            Settled
                          </span>
                        ) : isPositive ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            Gets {formatCurrency(member.netBalance, activeTicket.currency)}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                            Owes {formatCurrency(unpaidAmount, activeTicket.currency)}
                          </span>
                        )}

                        <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300 min-w-[50px] text-right">
                          {isSettled
                            ? formatCurrency(0, activeTicket.currency)
                            : isPositive
                              ? `+${formatCurrency(member.netBalance, activeTicket.currency)}`
                              : `-${formatCurrency(unpaidAmount, activeTicket.currency)}`}
                        </span>

                        {/* Remind on WhatsApp button for unpaid members */}
                        {!isSettled && !isPositive && (
                          <div className="relative group/wa inline-block">
                            <button
                              type="button"
                              onClick={() => {
                                const topCreditor = [...participantBalances]
                                  .sort((a, b) => b.netBalance - a.netBalance)
                                  .find((p) => p.netBalance > 0.01);
                                handleSendWhatsAppReminder(
                                  member.name,
                                  unpaidAmount,
                                  member.phone,
                                  topCreditor?.name || getUserPayeeName()
                                );
                              }}
                              className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-sm transition-all cursor-pointer active:scale-95"
                              title={`Ready to Send: "${reminderMsg}"`}
                            >
                              <WhatsAppIcon className="w-3.5 h-3.5" />
                              <span className="whitespace-nowrap">Remind on WhatsApp</span>
                            </button>

                            {/* Hover/Focus Tooltip Preview Popover */}
                            <div className="absolute right-0 bottom-full mb-2 hidden group-hover/wa:flex group-focus-within/wa:flex flex-col w-64 sm:w-72 p-2.5 bg-slate-900 text-white text-[11px] rounded-xl shadow-xl z-50 border border-slate-700 pointer-events-none animate-fadeIn">
                              <span className="font-bold text-emerald-400 text-[10px] uppercase tracking-wider mb-1">
                                Ready to Send:
                              </span>
                              <p className="text-slate-200 line-clamp-3 leading-relaxed">
                                &ldquo;{reminderMsg}&rdquo;
                              </p>
                              <div className="mt-1.5 flex items-center justify-between text-[9px] text-slate-400">
                                <span>Click for QR &amp; WhatsApp</span>
                                <span className="text-emerald-400 font-mono">UPI QR + wa.me</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Simplified Debts Card */}
            <div className="rounded-2xl bg-[#0c1322] border border-slate-800 p-5 text-white shadow-md space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Simplified Debts</span>
                </span>
                <span className="text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded">
                  Optimized
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Automated debt simplification minimizes total transactions required to balance accounts among all group members.
              </p>

              {allDebtsSettled && (
                <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center space-x-2 animate-fadeIn shadow-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>All debts are fully settled! ✓</span>
                </div>
              )}

              {simplifiedDebts.length === 0 ? (
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-slate-300 flex items-center space-x-2">
                  <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                  <span>
                    {activeExpenses.length === 0
                      ? 'No outstanding balances. All accounts are settled at ₹0.00.'
                      : 'All accounts are balanced.'}
                  </span>
                </div>
              ) : (
                <div className="space-y-2 pt-1">
                  {simplifiedDebts.map((debt) => (
                    <div
                      key={debt.id}
                      className={`p-3 rounded-xl border transition flex items-center justify-between gap-3 ${debt.isSettled
                          ? 'bg-slate-900/60 border-emerald-500/20 opacity-80'
                          : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                        }`}
                    >
                      <div className="flex items-center space-x-2 min-w-0 flex-1">
                        <span className="font-semibold text-xs text-slate-100 truncate">
                          {debt.from}
                        </span>
                        <span className="text-[11px] text-slate-400 font-normal">pays</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span className="font-semibold text-xs text-slate-100 truncate">
                          {debt.to}
                        </span>
                      </div>

                      <div className="flex items-center space-x-3 flex-shrink-0">
                        <span className="font-mono text-xs font-black text-emerald-400">
                          {formatCurrency(debt.amount, activeTicket.currency)}
                        </span>

                        {debt.isSettled ? (
                          <button
                            disabled
                            className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-500/40 opacity-90 cursor-not-allowed"
                          >
                            <Check className="w-3 h-3 stroke-[3]" />
                            <span>Settled ✓</span>
                          </button>
                        ) : (
                          <div className="flex items-center space-x-1.5">
                            <div className="relative group/wa-debt inline-block">
                              <button
                                type="button"
                                onClick={() => {
                                  const memberObj = activeTicket?.participants?.find((p) => p.name === debt.from);
                                  const phone = memberObj?.phone || getMemberPhone(activeTicket?.id, memberObj || { name: debt.from });
                                  handleSendWhatsAppReminder(debt.from, debt.amount, phone, debt.to);
                                }}
                                className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-sm transition-all cursor-pointer active:scale-95"
                                title={`Ready to Send: "${getWhatsAppReminderMessage(debt.from, debt.amount)}"`}
                              >
                                <WhatsAppIcon className="w-3 h-3" />
                                <span className="whitespace-nowrap">Remind on WhatsApp</span>
                              </button>

                              {/* Hover/Focus Tooltip Preview */}
                              <div className="absolute right-0 bottom-full mb-2 hidden group-hover/wa-debt:flex group-focus-within/wa-debt:flex flex-col w-64 sm:w-72 p-2.5 bg-slate-900 text-white text-[11px] rounded-xl shadow-xl z-50 border border-slate-700 pointer-events-none animate-fadeIn">
                                <span className="font-bold text-emerald-400 text-[10px] uppercase tracking-wider mb-1">
                                  Ready to Send:
                                </span>
                                <p className="text-slate-200 line-clamp-3 leading-relaxed">
                                  &ldquo;{getWhatsAppReminderMessage(debt.from, debt.amount)}&rdquo;
                                </p>
                              </div>
                            </div>

                            <button
                              onClick={() => handleSettleDebt(debt.id)}
                              className="inline-flex items-center space-x-1 px-3 py-1 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition shadow-sm active:scale-95 cursor-pointer"
                            >
                              <span>Settle</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* =============================================================== */}
        {/* FAMOUS PLACES & MAP ACCORDING TO DESTINATION                    */}
        {/* =============================================================== */}
        {activeDestination && (
          <div className="rounded-3xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-[#0d5236] dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Compass className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white capitalize flex flex-wrap items-center gap-2">
                    <span>Famous Places In {activeDestination}</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                      Destination Guide
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Recommended spots and places to explore for your team while in {activeDestination}.
                  </p>
                </div>
              </div>

              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(guideMapQuery || activeDestination)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition self-start sm:self-auto cursor-pointer shrink-0"
              >
                <Navigation className="w-3.5 h-3.5 text-emerald-600" />
                <span>Open in Google Maps</span>
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
            </div>

            {/* Two-Tier Interactive Filter Tag Bar */}
            <div className="space-y-2.5">
              {/* Primary Category Pills */}
              <div className="flex flex-wrap items-center gap-2">
                {DESTINATION_CATEGORIES.map((cat) => {
                  const isActive = guideCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectGuideCategory(cat.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                        isActive
                          ? 'bg-[#0d5236] dark:bg-emerald-600 text-white border-[#0d5236] dark:border-emerald-500 shadow-sm'
                          : 'bg-[#F2FBF7] dark:bg-slate-800/80 hover:bg-emerald-100/70 dark:hover:bg-slate-800 text-emerald-900 dark:text-slate-200 border-emerald-200 dark:border-slate-700'
                      }`}
                    >
                      {cat.emoji && <span>{cat.emoji}</span>}
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Contextual Sub-Tag Pills (shown dynamically when Food, Beach, or Snacks is selected) */}
              {availableSubTags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {availableSubTags.map((subTag) => {
                    const isSubActive = guideSubTag === subTag;
                    return (
                      <button
                        key={subTag}
                        type="button"
                        onClick={() => handleSelectGuideSubTag(subTag)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                          isSubActive
                            ? 'bg-emerald-600 dark:bg-emerald-500 text-white border-emerald-600 dark:border-emerald-400 shadow-xs'
                            : 'bg-white dark:bg-[#080d19] hover:bg-emerald-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700/80'
                        }`}
                      >
                        {subTag}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Left Column: Destination Place Cards with Real Photos */}
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5 content-start">
                {filteredPlaces.length === 0 ? (
                  <div className="sm:col-span-2 p-6 rounded-2xl bg-[#F2FBF7] dark:bg-[#080d19] border border-emerald-200/80 dark:border-slate-800 text-center space-y-2.5">
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                      No curated {guideSubTag && !guideSubTag.startsWith('All') ? guideSubTag : guideCategory} spots listed for {activeDestination}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      You can still explore live results on the Google Map or view all spots in {activeDestination}.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleSelectGuideCategory('All')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#0d5236] hover:bg-[#093d28] text-white transition cursor-pointer"
                    >
                      Show All Places
                    </button>
                  </div>
                ) : (
                  filteredPlaces.map((place, idx) => {
                    const isFocusedOnMap = selectedGuidePlace?.name === place.name;
                    const primaryCategory = Array.isArray(place.categories) ? place.categories[0] : 'Sightseeing';
                    const fallbackSrc = buildPlaceFallbackImage(place.name, activeDestination, primaryCategory);
                    const mapsDirectionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.name} ${activeDestination}`)}`;

                    return (
                      <div
                        key={`${place.name}-${idx}`}
                        onClick={() => setSelectedGuidePlace(place)}
                        className={`rounded-2xl bg-slate-50 dark:bg-[#080d19] border transition flex flex-col justify-between overflow-hidden group cursor-pointer ${
                          isFocusedOnMap
                            ? 'border-emerald-500 ring-1 ring-emerald-500/30 dark:border-emerald-500'
                            : 'border-slate-200 dark:border-slate-800/80 hover:border-emerald-500/40'
                        }`}
                      >
                        <div>
                          {/* Top Place Photo Banner */}
                          <div className="relative h-32 w-full overflow-hidden rounded-t-xl bg-emerald-950/10 dark:bg-slate-900">
                            <img
                              src={place.image || fallbackSrc}
                              alt={`${place.name} in ${activeDestination}`}
                              loading="lazy"
                              onError={(e) => {
                                if (e.currentTarget.dataset.fallbackApplied) return;
                                e.currentTarget.dataset.fallbackApplied = 'true';
                                e.currentTarget.src = fallbackSrc;
                              }}
                              className="h-32 w-full object-cover rounded-t-xl group-hover:scale-105 transition-transform duration-300"
                            />
                            <a
                              href={mapsDirectionsUrl}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              title="View on Google Maps"
                              className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 opacity-0 group-hover:opacity-100 transition shadow-sm hover:text-emerald-600"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>

                          {/* Card Content */}
                          <div className="p-4 pb-2 space-y-2">
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950 text-[#0d5236] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70 leading-snug">
                                {place.badge || place.type}
                              </span>
                            </div>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                              {place.name}
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                              {place.desc}
                            </p>
                          </div>
                        </div>

                        <div className="px-4 pb-4 pt-2 flex items-center justify-between">
                          <a
                            href={mapsDirectionsUrl}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-[11px] font-bold text-[#0d5236] dark:text-emerald-400 hover:underline flex items-center gap-1"
                          >
                            <MapPin className="w-3 h-3 text-red-500" />
                            <span>Directions</span>
                          </a>
                          <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                            {isFocusedOnMap ? 'Pinned on map' : 'Tap to preview'}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}

                {/* Tourist & Travel Budget Summary Preview Card (shown in All tab) */}
                {guideCategory === 'All' && (
                  <div
                    onClick={handleLaunchTouristBudget}
                    className="sm:col-span-2 rounded-2xl bg-[#F2FBF7] dark:bg-emerald-950/30 border border-emerald-200/90 dark:border-emerald-800/70 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition hover:border-emerald-400 dark:hover:border-emerald-600 shadow-xs cursor-pointer group"
                  >
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-white dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 text-[#0d5236] dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-xs">
                        <Plane className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/70 text-[#0d5236] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            🧳 Synced Trip Session
                          </span>
                          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                            {activeTicket.title}
                          </span>
                        </div>
                        <h4 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                          Tourist &amp; Travel Budget Plan for {activeDestination} • {Math.max(1, activeParticipants.length)}{' '}
                          {Math.max(1, activeParticipants.length) === 1 ? 'Member' : 'Members'}
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          Auto-scaled Day 1–N area spots, famous local food, custom notes editor, live A4 preview &amp; downloadable PDF.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleLaunchTouristBudget();
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0d5236] hover:bg-[#093d28] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-sm transition active:scale-[0.98] shrink-0 cursor-pointer"
                    >
                      <span>Open Trip Budget &amp; Day Plan</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>
                )}
              </div>

              {/* Right Column: Embedded Interactive Google Map */}
              <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 min-h-[280px] relative shadow-inner flex flex-col">
                <iframe
                  title={`Map of ${guideMapQuery || activeDestination}`}
                  width="100%"
                  height="100%"
                  className="w-full h-full min-h-[280px] border-0 flex-1"
                  loading="lazy"
                  allowFullScreen
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(guideMapQuery || activeDestination)}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
                />
              </div>
            </div>
          </div>
        )}

        {/* Modal: Add Expense */}
        {showAddExpenseModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto p-6 space-y-5 relative">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-lg font-black text-slate-900">Record New Expense</h3>
                  <p className="text-xs text-slate-500">Add an expense to &quot;{activeTicket.title}&quot;</p>
                </div>
                <button
                  onClick={() => setShowAddExpenseModal(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Multilingual Voice Recognition Language Selector */}
              <VoiceLanguageSelector
                selectedLang={voiceLang}
                onSelectLang={handleVoiceLangChange}
              />

              <form onSubmit={handleAddExpense} className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold uppercase text-slate-600">
                      Expense Title
                    </label>
                    <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                      <Mic className="w-3 h-3" /> Voice Dictation
                    </span>
                  </div>
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      required
                      value={expenseTitle}
                      onChange={(e) => setExpenseTitle(e.target.value)}
                      placeholder="e.g. Seafood Dinner, Airport Taxi"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-4 pr-12 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0d5236]/40 focus:bg-white"
                    />
                    <div className="absolute right-2 flex items-center">
                      <VoiceMicButton
                        isListening={activeVoiceField === 'expenseTitle'}
                        onClick={() => toggleFieldVoice('expenseTitle', setExpenseTitle)}
                        title="Voice dictation for Expense Title"
                      />
                    </div>
                  </div>
                  <VoiceStatusBanner
                    activeField={activeVoiceField}
                    targetField="expenseTitle"
                    status={voiceStatus}
                    message={voiceStatusMessage}
                    onStop={stopAllVoice}
                    onDismiss={() => {
                      setVoiceStatus('idle');
                      setVoiceStatusMessage('');
                    }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                      Amount ({currencyTag})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={expenseAmount}
                      onChange={(e) => setExpenseAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-[#0d5236]/40 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                      Paid By
                    </label>
                    <select
                      value={expensePaidBy}
                      onChange={(e) => setExpensePaidBy(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0d5236]/40 focus:bg-white"
                    >
                      {activeParticipants.map((p) => (
                        <option key={p.id} value={p.name}>
                          {p.name} {p.isSelf ? '(You)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                  <span className="font-bold text-slate-800">Split Method:</span> Split equally between all{' '}
                  <span className="font-semibold text-[#0d5236]">
                    {activeParticipants.length} members
                  </span>
                  .
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-[#0d5236] hover:bg-[#093d28] text-white font-bold text-sm shadow-md transition cursor-pointer active:scale-95"
                >
                  Save Expense
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Quick Split (Currency Converter + Percentage Allocation + Ad-hoc Members) */}
        {showQuickSplitModal && (() => {
          const baseCurrencyCode = extractCurrencyCode(activeTicket.currency);
          const isForeign = quickSplitCurrency !== baseCurrencyCode;
          const numericAmount = Math.max(0, parseFloat(quickSplitAmount) || 0);
          const numericRate = isForeign ? Math.max(0, parseFloat(quickSplitFxRate) || 0) : 1;
          const convertedBaseTotal = Math.round(numericAmount * numericRate * 100) / 100;

          const totalAllocatedPct = quickSplitMembers.reduce(
            (sum, m) => sum + (parseFloat(m.percentage) || 0),
            0
          );
          const roundedTotalPct = Math.round(totalAllocatedPct * 100) / 100;
          const remainingPct = Math.round((100 - roundedTotalPct) * 100) / 100;
          const isPctValid =
            quickSplitMembers.length > 0 && Math.abs(roundedTotalPct - 100) <= 0.02;
          const canSubmitQuickSplit =
            quickSplitTitle.trim().length > 0 &&
            numericAmount > 0 &&
            (!isForeign || numericRate > 0) &&
            isPctValid &&
            quickSplitMembers.every((m) => m.name && m.name.trim().length > 0);

          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/55 backdrop-blur-sm animate-fadeIn">
              <div className="bg-white dark:bg-[#0c1322] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
                {/* Modal Header */}
                <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-[#F2FBF7]/60 dark:bg-[#080d19]">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#166534] text-white flex items-center justify-center shadow-xs">
                      <Percent className="w-4 h-4 stroke-[2.5]" />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                        Quick Split Expense
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Split &ldquo;{activeTicket.title}&rdquo; by custom % or equal shares ({baseCurrencyCode} ledger)
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowQuickSplitModal(false)}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Scrollable Body */}
                <form
                  id="quick-split-form"
                  onSubmit={handleSaveQuickSplit}
                  className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5"
                >
                  {/* Row 1: Split Title & Paid By */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-8">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                        Split Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={quickSplitTitle}
                        onChange={(e) => setQuickSplitTitle(e.target.value)}
                        placeholder='e.g., "Dinner Bill", "Cab Fare", "Hotel Stay"'
                        className="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#166534]/40 focus:bg-white dark:focus:bg-[#0c1322]"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                        Paid By
                      </label>
                      <select
                        value={quickSplitPaidBy}
                        onChange={(e) => setQuickSplitPaidBy(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#166534]/40"
                      >
                        {quickSplitMembers
                          .filter((m) => m.name && m.name.trim())
                          .map((m) => (
                            <option key={m.id} value={m.name.trim()}>
                              {m.name.trim()} {m.isSelf ? '(You)' : ''}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>

                  {/* Row 2: Currency Selector + Total Amount + Live FX Conversion Helper */}
                  <div className="rounded-2xl bg-[#F2FBF7]/70 dark:bg-[#080d19] border border-emerald-200/80 dark:border-slate-800 p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                          Currency
                        </label>
                        <select
                          value={quickSplitCurrency}
                          onChange={(e) => handleQuickSplitCurrencyChange(e.target.value)}
                          className="w-full bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#166534]/40"
                        >
                          {QUICK_SPLIT_CURRENCIES.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-8">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                          Total Amount ({quickSplitCurrency}) *
                        </label>
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500 dark:text-slate-400">
                            {getCurrencyMeta(quickSplitCurrency).symbol}
                          </span>
                          <input
                            type="number"
                            min="0.01"
                            step="any"
                            required
                            value={quickSplitAmount}
                            onChange={(e) => setQuickSplitAmount(e.target.value)}
                            placeholder="1000"
                            className="w-full bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-4 py-2.5 text-sm font-mono font-bold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#166534]/40"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Live Currency Conversion Helper when foreign currency is selected */}
                    {isForeign && (
                      <div className="rounded-xl bg-white dark:bg-[#0c1322] border border-emerald-300 dark:border-emerald-700/60 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950/70 text-[#166534] dark:text-emerald-400 flex items-center justify-center shrink-0">
                            <ArrowLeftRight className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                              Live Currency Conversion ({quickSplitCurrency} → {baseCurrencyCode})
                            </p>
                            <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white font-mono">
                              ≈ {formatMoneyWithCurrency(convertedBaseTotal, baseCurrencyCode)} {baseCurrencyCode}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs shrink-0">
                          <span className="text-slate-500 dark:text-slate-400 font-semibold">
                            1 {quickSplitCurrency} =
                          </span>
                          <input
                            type="number"
                            min="0.0001"
                            step="any"
                            value={quickSplitFxRate}
                            onChange={(e) => setQuickSplitFxRate(e.target.value)}
                            aria-label="Exchange rate"
                            className="w-24 bg-slate-50 dark:bg-[#080d19] border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#166534]"
                          />
                          <span className="text-slate-600 dark:text-slate-300 font-bold">
                            {baseCurrencyCode}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Row 3: Members & Percentage Allocation List */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                          Members &amp; Percentage Allocation ({quickSplitMembers.length})
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Edit percentages or split equally; owed amounts update in real time.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleToggleSplitEqually}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
                            quickSplitEqually
                              ? 'bg-[#166534] text-white border-[#166534]'
                              : 'bg-emerald-50 dark:bg-emerald-950/60 text-[#166534] dark:text-emerald-300 border-emerald-200 dark:border-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>Split Equally</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowAddQuickMemberForm((v) => !v)}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-[#080d19] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition cursor-pointer flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5 text-[#166534] dark:text-emerald-400" />
                          <span>Add Member</span>
                        </button>
                      </div>
                    </div>

                    {/* Inline Ad-hoc Member Add Form */}
                    {showAddQuickMemberForm && (
                      <div className="rounded-2xl bg-emerald-50/50 dark:bg-[#080d19] border border-emerald-200 dark:border-emerald-800/70 p-3.5 space-y-2.5 animate-fadeIn">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#166534] dark:text-emerald-400">
                            Add Ad-Hoc Member
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowAddQuickMemberForm(false)}
                            className="text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={quickNewMemberName}
                            onChange={(e) => setQuickNewMemberName(e.target.value)}
                            placeholder="Name *"
                            className="bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#166534]"
                          />
                          <input
                            type="tel"
                            value={quickNewMemberPhone}
                            onChange={(e) => setQuickNewMemberPhone(e.target.value)}
                            placeholder="Phone Number"
                            className="bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#166534]"
                          />
                          <input
                            type="email"
                            value={quickNewMemberEmail}
                            onChange={(e) => setQuickNewMemberEmail(e.target.value)}
                            placeholder="Email"
                            className="bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#166534]"
                          />
                        </div>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={handleAddQuickSplitMember}
                            disabled={!quickNewMemberName.trim()}
                            className="px-3.5 py-1.5 rounded-xl bg-[#166534] hover:bg-[#14532d] disabled:opacity-50 text-white text-xs font-bold cursor-pointer transition"
                          >
                            Add to Split List
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Members Rows */}
                    <div className="space-y-2">
                      {quickSplitMembers.map((member) => {
                        const pct = Math.max(0, parseFloat(member.percentage) || 0);
                        const shareOriginal = Math.round(((numericAmount * pct) / 100) * 100) / 100;
                        const shareBase = Math.round(((convertedBaseTotal * pct) / 100) * 100) / 100;

                        return (
                          <div
                            key={member.id}
                            className="rounded-2xl bg-slate-50 dark:bg-[#080d19] border border-slate-200 dark:border-slate-800 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="flex items-start gap-2.5 min-w-0 flex-1">
                              <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/70 text-[#166534] dark:text-emerald-300 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                                {(member.name || '?').slice(0, 2).toUpperCase()}
                              </div>
                              <div className="min-w-0 flex-1">
                                {member.isAdHoc ? (
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                                    <input
                                      type="text"
                                      value={member.name}
                                      onChange={(e) =>
                                        handleQuickMemberFieldChange(member.id, 'name', e.target.value)
                                      }
                                      placeholder="Name *"
                                      className="bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-xs font-bold text-slate-900 dark:text-white"
                                    />
                                    <input
                                      type="tel"
                                      value={member.phone}
                                      onChange={(e) =>
                                        handleQuickMemberFieldChange(member.id, 'phone', e.target.value)
                                      }
                                      placeholder="Phone Number"
                                      className="bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-700 dark:text-slate-300"
                                    />
                                    <input
                                      type="email"
                                      value={member.email}
                                      onChange={(e) =>
                                        handleQuickMemberFieldChange(member.id, 'email', e.target.value)
                                      }
                                      placeholder="Email"
                                      className="bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-700 dark:text-slate-300"
                                    />
                                  </div>
                                ) : (
                                  <>
                                    <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                                      <span className="truncate">{member.name}</span>
                                      {member.isSelf && (
                                        <span className="text-[10px] font-semibold text-slate-400">
                                          (You)
                                        </span>
                                      )}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                                      {member.phone && <span>📞 {member.phone}</span>}
                                      {member.email && <span className="truncate">{member.email}</span>}
                                    </div>
                                  </>
                                )}
                              </div>
                            </div>

                            {/* Percentage Input + Real-Time Share Display */}
                            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                              <div className="relative w-24">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  step="0.01"
                                  value={member.percentage}
                                  onChange={(e) =>
                                    handleQuickMemberPercentageChange(member.id, e.target.value)
                                  }
                                  aria-label={`${member.name} percentage`}
                                  className="w-full bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-700 rounded-xl pl-2.5 pr-6 py-1.5 text-xs font-mono font-bold text-right text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#166534]/40"
                                />
                                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400">
                                  %
                                </span>
                              </div>

                              <div className="text-right min-w-[105px]">
                                <p className="text-xs font-black font-mono text-[#166534] dark:text-emerald-400">
                                  {formatMoneyWithCurrency(shareOriginal, quickSplitCurrency)} {quickSplitCurrency}
                                </p>
                                {isForeign && (
                                  <p className="text-[10px] font-semibold font-mono text-slate-500 dark:text-slate-400">
                                    ≈ {formatMoneyWithCurrency(shareBase, baseCurrencyCode)} {baseCurrencyCode}
                                  </p>
                                )}
                              </div>

                              {member.isAdHoc && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveQuickSplitMember(member.id)}
                                  title="Remove ad-hoc member"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Allocation Validation Indicator Bar */}
                    <div
                      className={`rounded-2xl px-4 py-3 border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-bold ${
                        isPctValid
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                          : 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {isPctValid ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        )}
                        <span>
                          Total Allocated: {roundedTotalPct}% / 100%
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="font-mono">
                          Remaining: {remainingPct}%
                        </span>
                        {!isPctValid && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                            Must equal 100%
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </form>

                {/* Modal Footer */}
                <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080d19] flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowQuickSplitModal(false)}
                    className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#0c1322] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    form="quick-split-form"
                    disabled={!canSubmitQuickSplit}
                    className="px-5 py-2.5 rounded-xl bg-[#166534] hover:bg-[#14532d] dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer active:scale-98 flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Save &amp; Apply Quick Split</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        <WhatsAppReminderModal
          isOpen={Boolean(whatsAppReminderTarget)}
          onClose={() => setWhatsAppReminderTarget(null)}
          reminderTarget={whatsAppReminderTarget}
        />
      </div>
    );
  }

  // =========================================================================
  // STATE 1 & STATE 2: Tickets List View (Default) + Create Ticket Modal
  // =========================================================================
  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-[#0d5236] flex items-center justify-center shadow-sm">
              <Wallet className="w-5 h-5 stroke-[2.2]" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              {t('split_collect', 'Split & Collect')}
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Divide collaborative bills, track expenses, and simplify balances with team members.
          </p>
        </div>

        {/* Top Right Button: + New Split Ticket */}
        <button
          onClick={handleOpenCreateTicket}
          className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-[#0d5236] hover:bg-[#093d28] text-white text-xs sm:text-sm font-semibold shadow-sm transition active:scale-95 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>New Split Ticket</span>
        </button>
      </div>

      {/* Search Input Bar with Voice Search */}
      <div className="space-y-1.5 max-w-md">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search split tickets by title or location..."
            className="w-full bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 rounded-xl pl-10 pr-10 py-2.5 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0d5236]/30 focus:border-[#0d5236] transition shadow-sm"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2">
            <VoiceMicButton
              size="sm"
              isListening={activeVoiceField === 'searchQuery'}
              onClick={() => toggleFieldVoice('searchQuery', setSearchQuery)}
              title="Voice search for split tickets"
            />
          </div>
        </div>
        <VoiceStatusBanner
          activeField={activeVoiceField}
          targetField="searchQuery"
          status={voiceStatus}
          message={voiceStatusMessage}
          onStop={stopAllVoice}
          onDismiss={() => {
            setVoiceStatus('idle');
            setVoiceStatusMessage('');
          }}
        />
      </div>

      {/* Tickets List OR Empty State Display */}
      {filteredTickets.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 p-12 sm:p-16 text-center max-w-xl mx-auto shadow-sm space-y-5 my-8 transition-colors">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 mx-auto flex items-center justify-center">
            <Users className="w-8 h-8 stroke-[1.5]" />
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              No Active Split Tickets
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
              Create a new split ticket to begin tracking collaborative expenses with your co-workers.
            </p>
          </div>

          <button
            onClick={handleOpenCreateTicket}
            className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-[#0d5236] hover:bg-[#093d28] text-white text-xs font-bold transition shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create First Ticket</span>
          </button>
        </div>
      ) : (
        /* Grid of Tickets when tickets exist */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTickets.map((ticket) => {
            const outlay = calculateTotalOutlay(ticket);
            return (
              <div
                key={ticket.id}
                onClick={() => handleOpenTicket(ticket)}
                className="p-5 rounded-2xl bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-[#0d5236]/40 transition cursor-pointer space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-[#0d5236] dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 uppercase">
                        {ticket.currency?.split(' ')[0]} GROUP
                      </span>
                      {ticket.location && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-red-500" />
                          <span>{ticket.location}</span>
                        </span>
                      )}
                    </div>
                    <h4 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-1 capitalize">
                      {ticket.title}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{ticket.description}</p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenEditTicket(ticket);
                    }}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-400 transition cursor-pointer ml-2 flex-shrink-0"
                    title="Edit Split Ticket"
                    aria-label="Edit Split Ticket"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-1.5 text-slate-500 dark:text-slate-400">
                    <Users className="w-3.5 h-3.5" />
                    <span>{ticket.participants?.length || ticket.member_count || 1} members</span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-sm text-[#0d5236] dark:text-emerald-400">
                      {formatCurrency(outlay, ticket.currency)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* STATE 2: "Create Split Ticket" Modal Popup                                 */}
      {/* ========================================================================= */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-[#0c1322] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6 relative">
            {/* Modal Header & Close Button */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-[#0d5236] dark:text-emerald-400 flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-slate-100">
                    {editingTicketId ? 'Edit Split Ticket' : 'Create Split Ticket'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {editingTicketId
                      ? 'Update split ticket details and group participants'
                      : 'Start a group ledger for collaborative expenses'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopAllVoice();
                  setShowCreateModal(false);
                  setEditingTicketId(null);
                }}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* ========================================================================= */}
            {/* AI VOICE RECOGNITION BOT ASSISTANT WIDGET                                 */}
            {/* ========================================================================= */}
            <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-50/70 via-white to-teal-50/50 dark:from-[#091b15] dark:via-[#0c1624] dark:to-[#071714] p-3.5 sm:p-4 shadow-sm relative overflow-hidden transition-all">
              {/* Subtle decorative glow */}
              <div className="absolute -top-10 -right-10 w-28 h-28 bg-emerald-400/10 rounded-full blur-2xl pointer-events-none" />

              {/* Header: Bot Identity & Controls */}
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`relative w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
                      isBotListening
                        ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/40 ring-4 ring-rose-400/30 animate-pulse'
                        : isBotSpeaking
                        ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/40 ring-4 ring-cyan-400/30'
                        : 'bg-[#0d5236] text-white shadow-md'
                    }`}
                  >
                    <Bot className="w-4 h-4" />
                    {(isBotListening || isBotSpeaking) && (
                      <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-black tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-1">
                        STS AI Voice Assistant Bot
                      </span>
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold tracking-wide uppercase bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        <Sparkles className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400" />
                        AI Voice
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      Voice recognition &amp; smart auto-split assistant
                    </p>
                  </div>
                </div>

                {/* Voice Bot Top Action Controls */}
                <div className="flex items-center gap-1">
                  {/* Sound Mute/Unmute */}
                  <button
                    type="button"
                    onClick={() => {
                      if (isBotSpeaking) {
                        window.speechSynthesis?.cancel();
                        setIsBotSpeaking(false);
                      }
                      setIsBotMuted(!isBotMuted);
                    }}
                    className={`p-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                      isBotMuted
                        ? 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 bg-slate-100 dark:bg-slate-800'
                        : 'text-emerald-700 dark:text-emerald-400 bg-emerald-100/70 dark:bg-emerald-950/60 hover:bg-emerald-200/60'
                    }`}
                    title={isBotMuted ? 'Unmute AI Voice responses' : 'Mute AI Voice responses'}
                  >
                    {isBotMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>

                  {/* Expand/Collapse Toggle */}
                  <button
                    type="button"
                    onClick={() => setShowAiBot(!showAiBot)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                    title={showAiBot ? 'Collapse AI Bot' : 'Expand AI Bot'}
                  >
                    {showAiBot ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Voice Bot Body */}
              {showAiBot && (
                <div className="space-y-3 pt-1 border-t border-emerald-500/10 dark:border-emerald-900/30">
                  {/* Main Voice Activation Button & Audio Waveform Visualizer */}
                  <div className="flex flex-col sm:flex-row items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleToggleBotVoice}
                      className={`w-full sm:w-auto flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs tracking-wide transition-all shadow-sm cursor-pointer ${
                        isBotListening
                          ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/30 animate-pulse'
                          : 'bg-[#0d5236] hover:bg-[#093d28] text-white shadow-emerald-900/20 active:scale-98'
                      }`}
                    >
                      {isBotListening ? (
                        <>
                          <MicOff className="w-4 h-4 text-white" />
                          <span>Stop Listening</span>
                        </>
                      ) : (
                        <>
                          <Mic className="w-4 h-4 text-emerald-200" />
                          <span>Talk to AI Voice Bot</span>
                        </>
                      )}

                      {/* Equalizer Wave bars inside button when active */}
                      {(isBotListening || isBotSpeaking) && (
                        <div className="flex items-center gap-0.5 ml-1 h-4">
                          <span className="w-0.5 bg-white rounded-full animate-voice-wave-1"></span>
                          <span className="w-0.5 bg-white rounded-full animate-voice-wave-2"></span>
                          <span className="w-0.5 bg-white rounded-full animate-voice-wave-3"></span>
                          <span className="w-0.5 bg-white rounded-full animate-voice-wave-4"></span>
                          <span className="w-0.5 bg-white rounded-full animate-voice-wave-5"></span>
                        </div>
                      )}
                    </button>

                    {/* Status Badge */}
                    <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/80 dark:bg-[#080d19]/80 border border-slate-200/80 dark:border-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-300 w-full sm:w-auto justify-center">
                      {isBotListening ? (
                        <span className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                          <Radio className="w-3.5 h-3.5 animate-spin" />
                          <span>Listening to voice...</span>
                        </span>
                      ) : isBotSpeaking ? (
                        <span className="flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400">
                          <Volume2 className="w-3.5 h-3.5 animate-bounce" />
                          <span>AI Speaking...</span>
                        </span>
                      ) : botStatus === 'processing' ? (
                        <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>AI Processing...</span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
                          <span>AI Ready to Listen</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Voice Error notice if any */}
                  {voiceError && (
                    <div className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs flex items-center justify-between gap-2">
                      <span>{voiceError}</span>
                      <button
                        type="button"
                        onClick={() => setVoiceError('')}
                        className="text-amber-600 hover:text-amber-900 font-bold"
                      >
                        ✕
                      </button>
                    </div>
                  )}

                  {/* Live Voice Transcript & Bot Response Bubble */}
                  {(botTranscript || botResponse) && (
                    <div className="space-y-2 p-2.5 rounded-xl bg-white/90 dark:bg-[#080d19]/90 border border-slate-200/70 dark:border-slate-800/80 text-xs">
                      {botTranscript && (
                        <div className="flex items-start gap-1.5 text-slate-600 dark:text-slate-300">
                          <span className="font-bold text-slate-900 dark:text-slate-100 shrink-0">🗣️ You said:</span>
                          <span className="italic break-words">"{botTranscript}"</span>
                        </div>
                      )}
                      {botResponse && (
                        <div className="flex items-start gap-1.5 text-emerald-700 dark:text-emerald-400 pt-1 border-t border-slate-100 dark:border-slate-800/60 font-medium">
                          <span className="font-bold shrink-0">🤖 STS Bot:</span>
                          <span className="break-words">{botResponse}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Suggestion Prompt Chips */}
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5 flex items-center gap-1">
                      <Sparkles className="w-2.5 h-2.5" />
                      <span>Tap to Test Voice Command / Quick Fill:</span>
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        'Goa Beach Trip with Alex & Sarah',
                        'Office Lunch in Chennai with Rahul',
                        'Bengaluru Tech Summit with Team',
                        'Mumbai Weekend Getaway',
                      ].map((prompt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleRunBotCommand(prompt)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 border border-emerald-200/60 dark:border-emerald-800/60 text-[11px] text-[#0d5236] dark:text-emerald-300 font-medium transition cursor-pointer flex items-center gap-1 active:scale-95"
                        >
                          <Mic className="w-3 h-3 opacity-70" />
                          <span>{prompt}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Multilingual Voice Recognition Language Selector (Milestone 1) */}
            <VoiceLanguageSelector
              selectedLang={voiceLang}
              onSelectLang={handleVoiceLangChange}
            />

            <form onSubmit={handleCreateTicket} className="space-y-4">
              {/* Field 1: Ticket Title (with integrated Multilingual Voice Recognition) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300">
                    Ticket Title
                  </label>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                    <Mic className="w-3 h-3" /> Voice Dictation Enabled
                  </span>
                </div>

                <div className="relative flex items-center">
                  <input
                    type="text"
                    required
                    value={ticketTitle}
                    onChange={(e) => setTicketTitle(e.target.value)}
                    placeholder="e.g. Goa Trip, Office lunch split"
                    className={`w-full bg-slate-50 dark:bg-[#080d19] border rounded-xl pl-4 pr-20 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 transition ${
                      activeVoiceField === 'ticketTitle' || isListeningTitle
                        ? 'border-rose-500 ring-2 ring-rose-400/40 shadow-sm'
                        : 'border-slate-200 dark:border-slate-800 focus:ring-[#0d5236]/40 focus:bg-white dark:focus:bg-[#080d19]'
                    }`}
                  />

                  {/* Voice Recognition Controls directly inside Ticket Title */}
                  <div className="absolute right-2 flex items-center gap-1">
                    {ticketTitle && (
                      <button
                        type="button"
                        onClick={() => setTicketTitle('')}
                        className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition rounded-lg"
                        title="Clear title"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <VoiceMicButton
                      isListening={activeVoiceField === 'ticketTitle' || isListeningTitle}
                      onClick={handleToggleTitleVoice}
                      title="Voice dictation for Ticket Title"
                    />
                  </div>
                </div>

                {/* Status banner for Ticket Title */}
                <VoiceStatusBanner
                  activeField={activeVoiceField || (isListeningTitle ? 'ticketTitle' : null)}
                  targetField="ticketTitle"
                  status={voiceStatus}
                  message={voiceStatusMessage}
                  onStop={stopAllVoice}
                  onDismiss={() => {
                    setVoiceStatus('idle');
                    setVoiceStatusMessage('');
                  }}
                />
              </div>

              {/* Field 2: Location (Added directly below Ticket Title) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-red-500" />
                    <span>Trip / Venue Location</span>
                  </label>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                    <Mic className="w-3 h-3" /> Voice Dictation
                  </span>
                </div>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={ticketLocation}
                    onChange={(e) => setTicketLocation(e.target.value)}
                    placeholder="e.g. Goa, Chennai, Bengaluru, Mumbai, Puducherry..."
                    className={`w-full bg-slate-50 dark:bg-[#080d19] border rounded-xl pl-9 pr-20 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 transition ${
                      activeVoiceField === 'ticketLocation'
                        ? 'border-rose-500 ring-2 ring-rose-400/40 shadow-sm'
                        : 'border-slate-200 dark:border-slate-800 focus:ring-[#0d5236]/40 focus:bg-white dark:focus:bg-[#080d19]'
                    }`}
                  />
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <div className="absolute right-2 flex items-center gap-1">
                    {ticketLocation && (
                      <button
                        type="button"
                        onClick={() => setTicketLocation('')}
                        className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition rounded-lg"
                        title="Clear location"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <VoiceMicButton
                      isListening={activeVoiceField === 'ticketLocation'}
                      onClick={() => toggleFieldVoice('ticketLocation', setTicketLocation)}
                      title="Voice dictation for Location"
                    />
                  </div>
                </div>
                <VoiceStatusBanner
                  activeField={activeVoiceField}
                  targetField="ticketLocation"
                  status={voiceStatus}
                  message={voiceStatusMessage}
                  onStop={stopAllVoice}
                  onDismiss={() => {
                    setVoiceStatus('idle');
                    setVoiceStatusMessage('');
                  }}
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Enter a city name to automatically load famous tourist places and map navigation.
                </p>
              </div>

              {/* Field 3: Group Currency & Description */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300 mb-1">
                    Group Currency
                  </label>
                  <select
                    value={ticketCurrency}
                    onChange={(e) => setTicketCurrency(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0d5236]/40 focus:bg-white transition cursor-pointer"
                  >
                    <option value="INR (₹)">INR (₹)</option>
                    <option value="USD ($)">USD ($)</option>
                    <option value="EUR (€)">EUR (€)</option>
                    <option value="GBP (£)">GBP (£)</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300">
                      Description
                    </label>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                      <Mic className="w-3 h-3" /> Voice
                    </span>
                  </div>
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      value={ticketDescription}
                      onChange={(e) => setTicketDescription(e.target.value)}
                      placeholder="Optional details"
                      className={`w-full bg-slate-50 dark:bg-[#080d19] border rounded-xl pl-4 pr-12 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 transition ${
                        activeVoiceField === 'ticketDescription'
                          ? 'border-rose-500 ring-2 ring-rose-400/40 shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 focus:ring-[#0d5236]/40 focus:bg-white transition'
                      }`}
                    />
                    <div className="absolute right-2 flex items-center">
                      <VoiceMicButton
                        isListening={activeVoiceField === 'ticketDescription'}
                        onClick={() => toggleFieldVoice('ticketDescription', setTicketDescription)}
                        title="Voice dictation for Description"
                      />
                    </div>
                  </div>
                  <VoiceStatusBanner
                    activeField={activeVoiceField}
                    targetField="ticketDescription"
                    status={voiceStatus}
                    message={voiceStatusMessage}
                    onStop={stopAllVoice}
                    onDismiss={() => {
                      setVoiceStatus('idle');
                      setVoiceStatusMessage('');
                    }}
                  />
                </div>
              </div>

              {/* Field 4: Participants List */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300">
                    Participants List
                  </label>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                    <Mic className="w-3 h-3" /> Voice Input
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <div className="sm:col-span-4 relative flex items-center">
                    <input
                      type="text"
                      value={participantName}
                      onChange={(e) => setParticipantName(e.target.value)}
                      placeholder="Add participant name..."
                      className={`w-full bg-slate-50 dark:bg-[#080d19] border rounded-xl pl-3 pr-10 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 ${
                        activeVoiceField === 'participantName'
                          ? 'border-rose-500 ring-2 ring-rose-400/40'
                          : 'border-slate-200 dark:border-slate-800 focus:ring-[#0d5236]/40 focus:bg-white'
                      }`}
                    />
                    <div className="absolute right-1.5 flex items-center">
                      <VoiceMicButton
                        size="sm"
                        isListening={activeVoiceField === 'participantName'}
                        onClick={() => toggleFieldVoice('participantName', setParticipantName)}
                        title="Voice dictation for Participant Name"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="email"
                      value={participantEmail}
                      onChange={(e) => setParticipantEmail(e.target.value)}
                      placeholder="enter mail"
                      className="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0d5236]/40 focus:bg-white"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="tel"
                      value={participantPhone}
                      onChange={(e) => setParticipantPhone(e.target.value)}
                      placeholder="enter phone number"
                      className="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0d5236]/40 focus:bg-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="button"
                      onClick={handleAddParticipant}
                      className="w-full h-full py-2 px-3 rounded-xl bg-[#0d5236] hover:bg-[#093d28] text-white text-xs font-bold transition shadow-sm flex items-center justify-center cursor-pointer active:scale-95"
                    >
                      + Add
                    </button>
                  </div>
                </div>

                <VoiceStatusBanner
                  activeField={activeVoiceField}
                  targetField="participantName"
                  status={voiceStatus}
                  message={voiceStatusMessage}
                  onStop={stopAllVoice}
                  onDismiss={() => {
                    setVoiceStatus('idle');
                    setVoiceStatusMessage('');
                  }}
                />

                <div className="flex flex-wrap gap-2 pt-2">
                  {participants.map((p) => (
                    <span
                      key={p.id}
                      className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-medium border ${p.isSelf
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-[#0d5236] dark:text-emerald-400 border-emerald-300 font-bold'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                        }`}
                    >
                      <span>{p.name}</span>
                      {p.phone && <span className="text-[10px] opacity-75 font-mono">({p.phone})</span>}
                      {!p.isSelf && (
                        <button
                          type="button"
                          onClick={() => handleRemoveParticipant(p.id)}
                          className="hover:text-rose-600 transition ml-0.5 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-[#0d5236] hover:bg-[#093d28] text-white font-bold text-sm shadow-md transition cursor-pointer active:scale-95"
              >
                {editingTicketId ? 'Save Changes' : 'Create Ticket'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}