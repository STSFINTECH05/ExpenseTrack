import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowRight,
  Play,
  Pause,
  RotateCcw,
  TrendingUp,
  ShieldCheck,
  PieChart,
  Users2,
  SkipForward,
  SkipBack,
} from 'lucide-react';
import stsLogo from '../assets/sts-fintech-logo.png';
import LanguageDropdown from './LanguageDropdown';
import { useLanguage } from '../context/LanguageContext';
import apiClient from '../apiClient';

const escapeXml = (str) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const WALKTHROUGH_CHAPTERS = [
  {
    id: 'outflow',
    durationSec: 8,
    icon: PieChart,
    badge: 'STEP 01 • DAILY OUTFLOW TRACKING',
    title: 'Capture Every Rupee Effortlessly',
    summary:
      'Log UPI payments, bank statements, and cash spends in seconds so small everyday leaks never slip through the cracks.',
    metricLabel: 'Daily Outflow Tracked',
    metricValue: '₹1,450.00',
    accent: 'text-[#FEF08A]',
    chip: '100% Categorised & Verified',
  },
  {
    id: 'segregation',
    durationSec: 8,
    icon: ShieldCheck,
    badge: 'STEP 02 • INCOME & EXPENSE BALANCE',
    title: 'Separate Fixed Needs From Variable Wants',
    summary:
      'Keep home rent, EMIs, and groceries clearly separated from discretionary spending with automatic monthly cycle views.',
    metricLabel: 'Net Monthly Surplus',
    metricValue: '+₹24,800.00',
    accent: 'text-emerald-300',
    chip: '32% Hidden Leaks Eliminated',
  },
  {
    id: 'splits',
    durationSec: 8,
    icon: Users2,
    badge: 'STEP 03 • COLLABORATIVE SPLITS',
    title: 'Settle Group Trips & Bills Without Awkwardness',
    summary:
      'Split rent, dinners, or family vacations transparently with instant per-person settlement balances.',
    metricLabel: 'Shared Group Tabs',
    metricValue: '₹6,400.00',
    accent: 'text-[#a66bff]',
    chip: 'Instant Fair Settlement',
  },
  {
    id: 'wealth',
    durationSec: 8,
    icon: TrendingUp,
    badge: 'STEP 04 • LONG-TERM WEALTH',
    title: 'Turn Everyday Discipline Into Lasting Savings',
    summary:
      'Channel monthly surplus into dedicated goal vaults and watch your net worth grow consistently over time.',
    metricLabel: 'Goal Target Progress',
    metricValue: '84.50%',
    accent: 'text-[#FEF08A]',
    chip: 'Zero Circular Debt',
  },
];

export default function LandingPage({ onNavigateToAuth, onNavigateToAbout }) {
  const [hasStarted, setHasStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [chapterIndex, setChapterIndex] = useState(0);
  const [elapsedInChapter, setElapsedInChapter] = useState(0);
  const { t } = useLanguage();

  useEffect(() => {
    apiClient.warmUpBackend();
  }, []);

  const totalDurationSec = useMemo(
    () => WALKTHROUGH_CHAPTERS.reduce((sum, ch) => sum + ch.durationSec, 0),
    []
  );

  const currentChapter = WALKTHROUGH_CHAPTERS[chapterIndex] || WALKTHROUGH_CHAPTERS[0];

  useEffect(() => {
    if (!hasStarted || !isPlaying) return undefined;

    const timer = setInterval(() => {
      setElapsedInChapter((prev) => {
        const next = prev + 0.1;
        if (next >= currentChapter.durationSec) {
          if (chapterIndex < WALKTHROUGH_CHAPTERS.length - 1) {
            setChapterIndex((idx) => idx + 1);
            return 0;
          }
          setIsPlaying(false);
          return currentChapter.durationSec;
        }
        return next;
      });
    }, 100);

    return () => clearInterval(timer);
  }, [hasStarted, isPlaying, chapterIndex, currentChapter.durationSec]);

  const totalElapsedSec = useMemo(() => {
    const prior = WALKTHROUGH_CHAPTERS.slice(0, chapterIndex).reduce(
      (sum, ch) => sum + ch.durationSec,
      0
    );
    return Math.min(totalDurationSec, prior + elapsedInChapter);
  }, [chapterIndex, elapsedInChapter, totalDurationSec]);

  const progressPct = totalDurationSec > 0 ? (totalElapsedSec / totalDurationSec) * 100 : 0;

  const formatTimer = (sec) => {
    const whole = Math.max(0, Math.floor(sec));
    const m = String(Math.floor(whole / 60)).padStart(2, '0');
    const s = String(whole % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleTogglePlay = () => {
    if (!hasStarted) {
      setHasStarted(true);
      setChapterIndex(0);
      setElapsedInChapter(0);
      setIsPlaying(true);
      return;
    }
    if (totalElapsedSec >= totalDurationSec) {
      setChapterIndex(0);
      setElapsedInChapter(0);
      setIsPlaying(true);
      return;
    }
    setIsPlaying((p) => !p);
  };

  const handleSelectChapter = (idx) => {
    setHasStarted(true);
    setChapterIndex(idx);
    setElapsedInChapter(0);
    setIsPlaying(true);
  };

  const handleReplay = () => {
    setHasStarted(true);
    setChapterIndex(0);
    setElapsedInChapter(0);
    setIsPlaying(true);
  };

  // Curved Arch Calculations for "STS FINTECH" (10 letters)
  const letters = [
    { char: 'S', word: 1, idx: 0, y: 12, rot: -6.5 },
    { char: 'T', word: 1, idx: 1, y: 7, rot: -4.8 },
    { char: 'S', word: 1, idx: 2, y: 3, rot: -3.0 },
    { char: 'F', word: 2, idx: 3, y: 1, rot: -1.8 },
    { char: 'I', word: 2, idx: 4, y: 0, rot: -0.6 },
    { char: 'N', word: 2, idx: 5, y: 0, rot: 0.6 },
    { char: 'T', word: 2, idx: 6, y: 1, rot: 1.8 },
    { char: 'E', word: 2, idx: 7, y: 3, rot: 3.0 },
    { char: 'C', word: 2, idx: 8, y: 7, rot: 4.8 },
    { char: 'H', word: 2, idx: 9, y: 12, rot: 6.5 },
  ];

  const word1 = letters.filter((l) => l.word === 1);
  const word2 = letters.filter((l) => l.word === 2);

  // High-Resolution SVG Poster for "How Everyday Expense Tracking Empowers the Common Man"
  const posterSvg = `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#171717"/>
          <stop offset="60%" stop-color="#1f1f1f"/>
          <stop offset="100%" stop-color="#242424"/>
        </linearGradient>
        <linearGradient id="emeraldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#FEF08A"/>
          <stop offset="100%" stop-color="#a66bff"/>
        </linearGradient>
        <linearGradient id="chartGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#FEF08A" stop-opacity="0.30"/>
          <stop offset="100%" stop-color="#FEF08A" stop-opacity="0.0"/>
        </linearGradient>
      </defs>
      
      <rect width="1280" height="720" fill="url(#bg)"/>
      
      <g stroke="#ffffff" stroke-opacity="0.1" stroke-dasharray="4 6" stroke-width="1">
        <line x1="80" y1="180" x2="1200" y2="180" />
        <line x1="80" y1="280" x2="1200" y2="280" />
        <line x1="80" y1="380" x2="1200" y2="380" />
        <line x1="80" y1="480" x2="1200" y2="480" />
      </g>

      <path d="M 100 520 Q 320 480 500 370 T 850 290 T 1180 160 L 1180 560 L 100 560 Z" fill="url(#chartGrad)"/>
      <path d="M 100 520 Q 320 480 500 370 T 850 290 T 1180 160" fill="none" stroke="#FEF08A" stroke-width="4"/>

      <rect x="110" y="220" width="290" height="130" rx="16" fill="#242424" fill-opacity="0.92" stroke="#ffffff" stroke-opacity="0.18" stroke-width="1.5"/>
      <text x="135" y="255" fill="#D4D4D4" font-family="Inter, sans-serif" font-size="14" font-weight="600">${escapeXml(t('landing_poster_outflow_label', 'Daily Outflow Tracking'))}</text>
      <text x="135" y="295" fill="#ffffff" font-family="Inter, sans-serif" font-size="32" font-weight="800">₹1,450.00</text>
      <text x="135" y="325" fill="#FEF08A" font-family="Inter, sans-serif" font-size="13" font-weight="600">${escapeXml(t('landing_poster_outflow_badge', '✓ 100% Accounted & Dedicated'))}</text>

      <rect x="880" y="220" width="290" height="130" rx="16" fill="#242424" fill-opacity="0.92" stroke="#ffffff" stroke-opacity="0.18" stroke-width="1.5"/>
      <text x="905" y="255" fill="#D4D4D4" font-family="Inter, sans-serif" font-size="14" font-weight="600">${escapeXml(t('landing_poster_savings_label', 'Net Monthly Savings'))}</text>
      <text x="905" y="295" fill="#FEF08A" font-family="Inter, sans-serif" font-size="32" font-weight="800">+₹24,800.00</text>
      <text x="905" y="325" fill="#c084fc" font-family="Inter, sans-serif" font-size="13" font-weight="600">${escapeXml(t('landing_poster_savings_badge', '↑ 32% Hidden Leaks Eliminated'))}</text>

      <g transform="translate(640, 255)" text-anchor="middle">
        <rect x="-180" y="-35" width="360" height="34" rx="17" fill="#242424" stroke="#a66bff" stroke-opacity="0.65" stroke-width="1.5"/>
        <text y="-13" fill="#c084fc" font-family="Inter, sans-serif" font-size="13" font-weight="700" letter-spacing="1.5">${escapeXml(t('landing_video_badge', 'FINANCIAL LITERACY MASTERCLASS'))}</text>
        
        <text y="45" fill="#ffffff" font-family="Inter, sans-serif" font-size="34" font-weight="900" letter-spacing="-0.5">${escapeXml(t('landing_video_title_line1', 'How Everyday Expense Tracking'))}</text>
        <text y="92" fill="url(#emeraldGrad)" font-family="Inter, sans-serif" font-size="34" font-weight="900" letter-spacing="-0.5">${escapeXml(t('landing_video_title_line2', 'Empowers the Common Man'))}</text>
        <text y="132" fill="#D4D4D4" font-family="Inter, sans-serif" font-size="16" font-weight="500">${escapeXml(t('landing_video_subtitle', 'Simple Day-to-Day Budgeting • Zero Circular Debt • Financial Freedom'))}</text>
      </g>
    </svg>
  `)}`;

  const ChapterIcon = currentChapter.icon;

  return (
    <div className="min-h-screen bg-[#171717] text-white font-sans selection:bg-[#FEF08A] selection:text-[#1E293B] flex flex-col relative overflow-x-hidden">
      {/* ========================================================= */}
      {/* 1. CONTEXTUAL MONEY TRACKING THEME WATERMARK BACKGROUND   */}
      {/* ========================================================= */}
      <div
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden flex items-center justify-center opacity-25 select-none"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1440 900"
          className="w-full h-full object-cover"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="wmTrend" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="50%" stopColor="#a66bff" />
              <stop offset="100%" stopColor="#FEF08A" />
            </linearGradient>
            <linearGradient id="wmArea" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#a66bff" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#a66bff" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          <g stroke="#ffffff" strokeWidth="1.5" strokeDasharray="6 8" opacity="0.15" className="animate-fintech-grid">
            <line x1="80" y1="180" x2="1360" y2="180" />
            <line x1="80" y1="320" x2="1360" y2="320" />
            <line x1="80" y1="460" x2="1360" y2="460" />
            <line x1="80" y1="600" x2="1360" y2="600" />
            <line x1="200" y1="80" x2="200" y2="820" />
            <line x1="480" y1="80" x2="480" y2="820" />
            <line x1="720" y1="80" x2="720" y2="820" />
            <line x1="960" y1="80" x2="960" y2="820" />
            <line x1="1240" y1="80" x2="1240" y2="820" />
          </g>

          <text
            x="720"
            y="330"
            textAnchor="middle"
            fontSize="310"
            fontWeight="900"
            fill="#FEF08A"
            fillOpacity="0.08"
            stroke="#FEF08A"
            strokeWidth="3"
            fontFamily="Inter, sans-serif"
            className="animate-fintech-float-1"
          >
            ₹
          </text>

          <text x="210" y="230" fontSize="120" fontWeight="800" fill="#a66bff" fillOpacity="0.14" stroke="#a66bff" strokeWidth="3" fontFamily="Inter, sans-serif" className="animate-fintech-float-1">₹</text>
          <text x="1230" y="230" fontSize="120" fontWeight="800" fill="#a66bff" fillOpacity="0.14" stroke="#a66bff" strokeWidth="3" fontFamily="Inter, sans-serif" className="animate-fintech-float-2">₹</text>
          <text x="320" y="380" fontSize="85" fontWeight="800" fill="#FEF08A" fillOpacity="0.14" stroke="#FEF08A" strokeWidth="2.5" fontFamily="Inter, sans-serif" className="animate-fintech-float-3">₹</text>
          <text x="1120" y="380" fontSize="85" fontWeight="800" fill="#FEF08A" fillOpacity="0.14" stroke="#FEF08A" strokeWidth="2.5" fontFamily="Inter, sans-serif" className="animate-fintech-float-1">₹</text>
          <text x="150" y="520" fontSize="95" fontWeight="800" fill="#a66bff" fillOpacity="0.14" stroke="#a66bff" strokeWidth="2.5" fontFamily="Inter, sans-serif" className="animate-fintech-float-2">₹</text>
          <text x="1280" y="520" fontSize="95" fontWeight="800" fill="#a66bff" fillOpacity="0.14" stroke="#a66bff" strokeWidth="2.5" fontFamily="Inter, sans-serif" className="animate-fintech-float-3">₹</text>

          <g className="animate-fintech-trend">
            <path d="M 80 500 Q 360 450 620 310 T 1060 210 T 1380 90 L 1380 620 L 80 620 Z" fill="url(#wmArea)" />
            <path d="M 80 500 Q 360 450 620 310 T 1060 210 T 1380 90" fill="none" stroke="url(#wmTrend)" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M 60 430 C 320 400 480 260 720 230 S 1120 180 1380 130" fill="none" stroke="#A3A3A3" strokeWidth="3" strokeDasharray="10 8" strokeLinecap="round" opacity="0.35" />
            <circle cx="360" cy="425" r="7" fill="#FEF08A" stroke="#a66bff" strokeWidth="3.5" />
            <circle cx="620" cy="310" r="8" fill="#FEF08A" stroke="#a66bff" strokeWidth="4" />
            <circle cx="860" cy="245" r="7" fill="#FEF08A" stroke="#a66bff" strokeWidth="3.5" />
            <circle cx="1060" cy="210" r="8" fill="#FEF08A" stroke="#a66bff" strokeWidth="4" />
            <circle cx="1280" cy="135" r="7" fill="#FEF08A" stroke="#a66bff" strokeWidth="3.5" />
          </g>

          <g className="animate-fintech-candlesticks-left">
            <line x1="220" y1="360" x2="220" y2="460" stroke="#FEF08A" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="209" y="380" width="22" height="50" rx="3" fill="#FEF08A" fillOpacity="0.35" stroke="#FEF08A" strokeWidth="3.5" />
            <line x1="260" y1="320" x2="260" y2="430" stroke="#a66bff" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="249" y="340" width="22" height="60" rx="3" fill="#a66bff" fillOpacity="0.35" stroke="#a66bff" strokeWidth="3.5" />
            <line x1="300" y1="280" x2="300" y2="400" stroke="#FEF08A" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="289" y="300" width="22" height="70" rx="3" fill="#FEF08A" fillOpacity="0.35" stroke="#FEF08A" strokeWidth="3.5" />
          </g>

          <g className="animate-fintech-candlesticks-right">
            <line x1="1140" y1="280" x2="1140" y2="400" stroke="#a66bff" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="1129" y="300" width="22" height="70" rx="3" fill="#a66bff" fillOpacity="0.35" stroke="#a66bff" strokeWidth="3.5" />
            <line x1="1180" y1="240" x2="1180" y2="360" stroke="#FEF08A" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="1169" y="260" width="22" height="65" rx="3" fill="#FEF08A" fillOpacity="0.35" stroke="#FEF08A" strokeWidth="3.5" />
            <line x1="1220" y1="190" x2="1220" y2="320" stroke="#a66bff" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="1209" y="210" width="22" height="75" rx="3" fill="#a66bff" fillOpacity="0.35" stroke="#a66bff" strokeWidth="3.5" />
          </g>
        </svg>
      </div>

      {/* ========================================================= */}
      {/* 2. TOP NAVBAR (Responsive Wrapping, High Contrast)        */}
      {/* ========================================================= */}
      <header className="sticky top-0 left-0 right-0 z-50 w-full bg-[#171717]/95 backdrop-blur-md border-b border-white/10 shadow-xs">
        <div className="w-full px-3 sm:px-6 lg:px-8 py-3 min-h-[72px] flex flex-wrap items-center justify-between gap-2">
          {/* Left: Brand Logo & Title */}
          <div
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center space-x-2.5 sm:space-x-3 flex-shrink-0 cursor-pointer group"
          >
            <div className="h-9 w-9 sm:h-11 sm:w-11 rounded-xl overflow-hidden shadow-xs border border-[#FDE047]/40 bg-[#1f1f1f] p-0.5 group-hover:scale-105 group-hover:border-[#FDE047] transition-all flex items-center justify-center">
              <img
                src={stsLogo}
                alt="STS FINTECH Logo"
                className="h-full w-full object-cover rounded-lg"
              />
            </div>
            <span className="text-sm sm:text-lg font-black tracking-tight text-white group-hover:text-[#FEF08A] transition-colors">
              STS FINTECH
            </span>
          </div>

          {/* Right Action Buttons */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-3 flex-shrink-0">
            <button
              type="button"
              onClick={onNavigateToAbout}
              className="text-xs sm:text-sm font-semibold text-neutral-200 hover:text-white px-2 sm:px-2.5 py-1.5 rounded-lg hover:bg-[#242424] transition cursor-pointer"
            >
              {t('landing_about', 'About')}
            </button>

            <LanguageDropdown variant="dark" />

            <button
              type="button"
              onClick={() => onNavigateToAuth('signin')}
              className="text-xs sm:text-sm font-semibold text-neutral-200 hover:text-[#FEF08A] px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg hover:bg-[#242424] transition cursor-pointer"
            >
              {t('landing_sign_in', 'Sign In')}
            </button>
            <button
              type="button"
              onClick={() => onNavigateToAuth('signup')}
              className="relative inline-flex items-center justify-center px-3 py-1.5 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-bold text-[#1E293B] bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] rounded-xl shadow-md shadow-[#FEF08A]/15 transition-all transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer whitespace-nowrap"
            >
              <span>{t('landing_get_started', 'Get Started')}</span>
              <ArrowRight className="w-4 h-4 ml-1.5 hidden sm:inline" />
            </button>
          </div>
        </div>
      </header>

      {/* ========================================================= */}
      {/* 3. MAIN BODY CONTENT                                      */}
      {/* ========================================================= */}
      <main className="relative z-10 flex-1 w-full flex flex-col items-center justify-start px-3 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-16">
        {/* CURVED ARCH TITLE: "STS FINTECH" */}
        <div className="text-center select-none pt-2 pb-2 w-full max-w-full overflow-hidden">
          <h1
            style={{
              fontFamily: "'Syne', 'Plus Jakarta Sans', sans-serif",
              fontSize: 'clamp(2.25rem, 8.2vw, 8.25rem)',
            }}
            className="font-black tracking-tight uppercase flex items-center justify-center flex-wrap gap-x-3 sm:gap-x-6 md:gap-x-10 leading-none py-2 max-w-full px-2"
          >
            {/* Word 1: STS */}
            <span className="inline-flex items-baseline">
              {word1.map((item) => {
                const isT = item.char === 'T';
                return (
                  <span
                    key={`sts-${item.idx}`}
                    className="inline-block"
                    style={{
                      transform: `translateY(${item.y}px) rotate(${item.rot}deg)`,
                    }}
                  >
                    {isT ? (
                      <span className="inline-block scale-[1.2] sm:scale-[1.28] origin-bottom mx-0.5">
                        <span className="arch-3d-letter inline-block transform hover:scale-[1.15] hover:-translate-y-2 cursor-default select-none">
                          {item.char}
                        </span>
                      </span>
                    ) : (
                      <span className="arch-3d-letter inline-block transform hover:scale-[1.15] hover:-translate-y-2 cursor-default select-none">
                        {item.char}
                      </span>
                    )}
                  </span>
                );
              })}
            </span>

            {/* Word 2: FINTECH */}
            <span className="inline-flex items-baseline">
              {word2.map((item) => {
                const isT = item.char === 'T';
                return (
                  <span
                    key={`fintech-${item.idx}`}
                    className="inline-block"
                    style={{
                      transform: `translateY(${item.y}px) rotate(${item.rot}deg)`,
                    }}
                  >
                    {isT ? (
                      <span className="inline-block scale-[1.2] sm:scale-[1.28] origin-bottom mx-0.5">
                        <span className="arch-3d-letter inline-block transform hover:scale-[1.15] hover:-translate-y-2 cursor-default select-none">
                          {item.char}
                        </span>
                      </span>
                    ) : (
                      <span className="arch-3d-letter inline-block transform hover:scale-[1.15] hover:-translate-y-2 cursor-default select-none">
                        {item.char}
                      </span>
                    )}
                  </span>
                );
              })}
            </span>
          </h1>

          {/* Tagline */}
          <p className="text-sm sm:text-base md:text-lg font-medium text-neutral-300 tracking-wide mt-4 sm:mt-6 text-center max-w-xl mx-auto px-2">
            {t('landing_tagline', 'Smart tracking. Collaborative splits. Effortless wealth.')}
          </p>
        </div>

        {/* ========================================================= */}
        {/* 4. INTERACTIVE WALKTHROUGH PLAYER CONTAINER               */}
        {/* ========================================================= */}
        <section
          aria-label={t('landing_video_title', 'How Everyday Expense Tracking Empowers the Common Man')}
          className="w-full max-w-3xl mx-auto mt-6 sm:mt-8"
        >
          <div className="relative rounded-2xl sm:rounded-3xl border border-white/15 shadow-xl overflow-hidden bg-[#1f1f1f] aspect-video flex flex-col justify-between">
            {!hasStarted ? (
              /* Clean Poster State (No duplicate floating corner title badge) */
              <button
                type="button"
                onClick={handleTogglePlay}
                className="relative w-full h-full group cursor-pointer focus:outline-none text-left"
                aria-label="Play walkthrough preview"
              >
                <img
                  src={posterSvg}
                  alt={t('landing_video_title', 'How Everyday Expense Tracking Empowers the Common Man')}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/15 group-hover:bg-black/5 transition-colors flex items-end justify-center pb-8 sm:pb-12">
                  <div className="flex items-center space-x-2.5 px-5 py-2.5 rounded-full bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] font-bold text-xs sm:text-sm shadow-xl transform group-hover:scale-105 transition-transform">
                    <Play className="w-4 h-4 fill-current" />
                    <span>Watch Interactive Guide (0:32)</span>
                  </div>
                </div>
              </button>
            ) : (
              /* Active Interactive Chapter Player */
              <div className="relative w-full h-full flex flex-col justify-between bg-gradient-to-br from-[#171717] via-[#1f1f1f] to-[#242424] p-4 sm:p-7">
                {/* Chapter Header */}
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#a66bff]/20 border border-[#a66bff]/40 text-purple-200 text-[10px] sm:text-xs font-bold tracking-wider">
                    <ChapterIcon className="w-3.5 h-3.5 text-[#FEF08A]" />
                    <span>{currentChapter.badge}</span>
                  </span>
                  <span className="text-[11px] font-mono text-neutral-300">
                    {chapterIndex + 1} / {WALKTHROUGH_CHAPTERS.length}
                  </span>
                </div>

                {/* Chapter Visual Stage */}
                <div className="my-auto grid grid-cols-1 sm:grid-cols-12 gap-4 items-center py-2">
                  <div className="sm:col-span-7 space-y-2">
                    <h3 className="text-lg sm:text-2xl font-black text-white leading-snug">
                      {currentChapter.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                      {currentChapter.summary}
                    </p>
                  </div>

                  <div className="sm:col-span-5 rounded-2xl bg-[#242424] border border-white/15 p-4 space-y-1.5 shadow-inner">
                    <p className="text-[10px] uppercase tracking-wider font-bold text-neutral-400">
                      {currentChapter.metricLabel}
                    </p>
                    <p className={`text-xl sm:text-2xl font-black font-mono ${currentChapter.accent}`}>
                      {currentChapter.metricValue}
                    </p>
                    <p className="text-[11px] font-semibold text-neutral-200">
                      ✓ {currentChapter.chip}
                    </p>
                  </div>
                </div>

                {/* Controls & Chapter Stepper */}
                <div className="space-y-2.5 pt-2 border-t border-white/10">
                  {/* Chapter Pills */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {WALKTHROUGH_CHAPTERS.map((ch, idx) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => handleSelectChapter(idx)}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          idx < chapterIndex
                            ? 'bg-[#FEF08A]'
                            : idx === chapterIndex
                            ? 'bg-[#a66bff]'
                            : 'bg-white/15 hover:bg-white/30'
                        }`}
                        title={ch.title}
                        aria-label={`Jump to ${ch.title}`}
                      />
                    ))}
                  </div>

                  {/* Playback Bar */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={handleTogglePlay}
                        className="p-2 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] transition cursor-pointer"
                        aria-label={isPlaying ? 'Pause' : 'Play'}
                      >
                        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectChapter(Math.max(0, chapterIndex - 1))}
                        disabled={chapterIndex === 0}
                        className="p-1.5 rounded-lg bg-[#242424] text-neutral-200 hover:text-white disabled:opacity-40 cursor-pointer"
                        aria-label="Previous step"
                      >
                        <SkipBack className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleSelectChapter(Math.min(WALKTHROUGH_CHAPTERS.length - 1, chapterIndex + 1))
                        }
                        disabled={chapterIndex === WALKTHROUGH_CHAPTERS.length - 1}
                        className="p-1.5 rounded-lg bg-[#242424] text-neutral-200 hover:text-white disabled:opacity-40 cursor-pointer"
                        aria-label="Next step"
                      >
                        <SkipForward className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleReplay}
                        className="p-1.5 rounded-lg bg-[#242424] text-neutral-200 hover:text-white cursor-pointer"
                        title="Replay from start"
                        aria-label="Replay"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-[11px] font-mono text-neutral-300 tabular-nums ml-1">
                        {formatTimer(totalElapsedSec)} / {formatTimer(totalDurationSec)}
                      </span>
                    </div>

                    <div className="hidden sm:flex items-center space-x-2 text-[11px] text-neutral-300">
                      <span className="tabular-nums">{Math.round(progressPct)}%</span>
                      <button
                        type="button"
                        onClick={() => onNavigateToAuth('signup')}
                        className="px-3 py-1 rounded-lg bg-[#a66bff]/20 hover:bg-[#a66bff]/30 border border-[#a66bff]/40 text-purple-200 font-bold cursor-pointer"
                      >
                        Try Live →
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
