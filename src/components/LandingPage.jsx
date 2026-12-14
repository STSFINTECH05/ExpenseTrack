import React, { useState, useEffect } from 'react';
import { ArrowRight, Play, TrendingUp, ShieldCheck, PieChart, IndianRupee } from 'lucide-react';
import stsLogo from '../assets/sts-fintech-logo.png';
import LanguageDropdown from './LanguageDropdown';
import { useLanguage } from '../context/LanguageContext';
import apiClient from '../apiClient';

const escapeXml = (str) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export default function LandingPage({ onNavigateToAuth, onLaunchDashboard, onNavigateToAbout }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    apiClient.warmUpBackend();
  }, []);

  // Curved Arch Calculations for "STS FINTECH" (10 letters)
  // Indices 0..2 ("STS"), Indices 3..9 ("FINTECH"), Midpoint = 4.5
  const letters = [
    { char: 'S', word: 1, idx: 0, y: 14, rot: -7.5 },
    { char: 'T', word: 1, idx: 1, y: 8,  rot: -5.5 },
    { char: 'S', word: 1, idx: 2, y: 3.5, rot: -3.5 },
    { char: 'F', word: 2, idx: 3, y: 1,   rot: -2 },
    { char: 'I', word: 2, idx: 4, y: 0,   rot: -0.7 },
    { char: 'N', word: 2, idx: 5, y: 0,   rot: 0.7 },
    { char: 'T', word: 2, idx: 6, y: 1,   rot: 2 },
    { char: 'E', word: 2, idx: 7, y: 3.5, rot: 3.5 },
    { char: 'C', word: 2, idx: 8, y: 8,   rot: 5.5 },
    { char: 'H', word: 2, idx: 9, y: 14, rot: 7.5 },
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
      
      <!-- Background -->
      <rect width="1280" height="720" fill="url(#bg)"/>
      
      <!-- Background Chart Grid Lines -->
      <g stroke="#ffffff" stroke-opacity="0.1" stroke-dasharray="4 6" stroke-width="1">
        <line x1="80" y1="180" x2="1200" y2="180" />
        <line x1="80" y1="280" x2="1200" y2="280" />
        <line x1="80" y1="380" x2="1200" y2="380" />
        <line x1="80" y1="480" x2="1200" y2="480" />
      </g>

      <!-- Financial Growth Area & Curve -->
      <path d="M 100 520 Q 320 480 500 370 T 850 290 T 1180 160 L 1180 560 L 100 560 Z" fill="url(#chartGrad)"/>
      <path d="M 100 520 Q 320 480 500 370 T 850 290 T 1180 160" fill="none" stroke="#FEF08A" stroke-width="4"/>

      <!-- Dashboard Preview Cards Overlay -->
      <rect x="120" y="220" width="280" height="130" rx="16" fill="#242424" fill-opacity="0.9" stroke="#ffffff" stroke-opacity="0.15" stroke-width="1.5"/>
      <text x="145" y="255" fill="#A3A3A3" font-family="Inter, sans-serif" font-size="14" font-weight="600" text-transform="uppercase">${escapeXml(t('landing_poster_outflow_label', 'Daily Outflow Tracking'))}</text>
      <text x="145" y="295" fill="#ffffff" font-family="Inter, sans-serif" font-size="32" font-weight="800">₹1,450.00</text>
      <text x="145" y="325" fill="#FEF08A" font-family="Inter, sans-serif" font-size="13" font-weight="600">${escapeXml(t('landing_poster_outflow_badge', '✓ 100% Accounted & Segregated'))}</text>

      <rect x="880" y="220" width="280" height="130" rx="16" fill="#242424" fill-opacity="0.9" stroke="#ffffff" stroke-opacity="0.15" stroke-width="1.5"/>
      <text x="905" y="255" fill="#A3A3A3" font-family="Inter, sans-serif" font-size="14" font-weight="600" text-transform="uppercase">${escapeXml(t('landing_poster_savings_label', 'Net Monthly Savings'))}</text>
      <text x="905" y="295" fill="#FEF08A" font-family="Inter, sans-serif" font-size="32" font-weight="800">+₹24,800.00</text>
      <text x="905" y="325" fill="#a66bff" font-family="Inter, sans-serif" font-size="13" font-weight="600">${escapeXml(t('landing_poster_savings_badge', '↑ 32% Hidden Leaks Eliminated'))}</text>

      <!-- Center Masterclass Badge & Title -->
      <g transform="translate(640, 260)" text-anchor="middle">
        <rect x="-170" y="-35" width="340" height="34" rx="17" fill="#242424" stroke="#a66bff" stroke-opacity="0.6" stroke-width="1.5"/>
        <text y="-13" fill="#a66bff" font-family="Inter, sans-serif" font-size="13" font-weight="700" letter-spacing="1.5">${escapeXml(t('landing_video_badge', 'FINANCIAL LITERACY MASTERCLASS'))}</text>
        
        <text y="45" fill="#ffffff" font-family="Inter, sans-serif" font-size="36" font-weight="900" letter-spacing="-0.5">${escapeXml(t('landing_video_title_line1', 'How Everyday Expense Tracking'))}</text>
        <text y="95" fill="url(#emeraldGrad)" font-family="Inter, sans-serif" font-size="36" font-weight="900" letter-spacing="-0.5">${escapeXml(t('landing_video_title_line2', 'Empowers the Common Man'))}</text>
        <text y="135" fill="#A3A3A3" font-family="Inter, sans-serif" font-size="16" font-weight="500">${escapeXml(t('landing_video_subtitle', 'Simple Day-to-Day Budgeting • Zero Circular Debt • Financial Freedom'))}</text>
      </g>

      <!-- Center Big Play Button -->
      <g transform="translate(640, 480)">
        <circle r="44" fill="#FEF08A" opacity="0.25"/>
        <circle r="36" fill="#FEF08A"/>
        <polygon points="-8,-14 -8,14 16,0" fill="#1E293B"/>
      </g>
    </svg>
  `)}`;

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

          {/* Reference Ledger Grid Lines */}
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

          {/* Giant Indian Rupee (₹) Symbol Behind Curved Arch Title */}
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

          {/* Distinct Floating Rupee Symbols Across Hero Area */}
          {/* Top-Left of Arch */}
          <text
            x="210"
            y="230"
            fontSize="120"
            fontWeight="800"
            fill="#a66bff"
            fillOpacity="0.14"
            stroke="#a66bff"
            strokeWidth="3"
            fontFamily="Inter, sans-serif"
            className="animate-fintech-float-1"
          >
            ₹
          </text>

          {/* Top-Right of Arch */}
          <text
            x="1230"
            y="230"
            fontSize="120"
            fontWeight="800"
            fill="#a66bff"
            fillOpacity="0.14"
            stroke="#a66bff"
            strokeWidth="3"
            fontFamily="Inter, sans-serif"
            className="animate-fintech-float-2"
          >
            ₹
          </text>

          {/* Mid-Left (Flanking Arch Title) */}
          <text
            x="320"
            y="380"
            fontSize="85"
            fontWeight="800"
            fill="#FEF08A"
            fillOpacity="0.14"
            stroke="#FEF08A"
            strokeWidth="2.5"
            fontFamily="Inter, sans-serif"
            className="animate-fintech-float-3"
          >
            ₹
          </text>

          {/* Mid-Right (Flanking Arch Title) */}
          <text
            x="1120"
            y="380"
            fontSize="85"
            fontWeight="800"
            fill="#FEF08A"
            fillOpacity="0.14"
            stroke="#FEF08A"
            strokeWidth="2.5"
            fontFamily="Inter, sans-serif"
            className="animate-fintech-float-1"
          >
            ₹
          </text>

          {/* Lower-Left (Framing Video Player Top) */}
          <text
            x="150"
            y="520"
            fontSize="95"
            fontWeight="800"
            fill="#a66bff"
            fillOpacity="0.14"
            stroke="#a66bff"
            strokeWidth="2.5"
            fontFamily="Inter, sans-serif"
            className="animate-fintech-float-2"
          >
            ₹
          </text>

          {/* Lower-Right (Framing Video Player Top) */}
          <text
            x="1280"
            y="520"
            fontSize="95"
            fontWeight="800"
            fill="#a66bff"
            fillOpacity="0.14"
            stroke="#a66bff"
            strokeWidth="2.5"
            fontFamily="Inter, sans-serif"
            className="animate-fintech-float-3"
          >
            ₹
          </text>

          {/* Financial Growth Area, Trendlines & Milestone Nodes Animated */}
          <g className="animate-fintech-trend">
            {/* Gradient Growth Area Fill Behind Primary Trend */}
            <path
              d="M 80 500 Q 360 450 620 310 T 1060 210 T 1380 90 L 1380 620 L 80 620 Z"
              fill="url(#wmArea)"
            />

            {/* Financial Upward Trendlines (Bold Distinct Strokes) */}
            {/* Main Growth Curve */}
            <path
              d="M 80 500 Q 360 450 620 310 T 1060 210 T 1380 90"
              fill="none"
              stroke="url(#wmTrend)"
              strokeWidth="4.5"
              strokeLinecap="round"
            />

            {/* Secondary Interlacing Ledger Flow Line */}
            <path
              d="M 60 430 C 320 400 480 260 720 230 S 1120 180 1380 130"
              fill="none"
              stroke="#A3A3A3"
              strokeWidth="3"
              strokeDasharray="10 8"
              strokeLinecap="round"
              opacity="0.35"
            />

            {/* Trend Milestone Data Nodes */}
            <circle cx="360" cy="425" r="7" fill="#FEF08A" stroke="#a66bff" strokeWidth="3.5" />
            <circle cx="620" cy="310" r="8" fill="#FEF08A" stroke="#a66bff" strokeWidth="4" />
            <circle cx="860" cy="245" r="7" fill="#FEF08A" stroke="#a66bff" strokeWidth="3.5" />
            <circle cx="1060" cy="210" r="8" fill="#FEF08A" stroke="#a66bff" strokeWidth="4" />
            <circle cx="1280" cy="135" r="7" fill="#FEF08A" stroke="#a66bff" strokeWidth="3.5" />
          </g>

          {/* Candlestick Chart Cluster Left (Flanking Title) */}
          <g className="animate-fintech-candlesticks-left">
            {/* Bar 1 */}
            <line x1="220" y1="360" x2="220" y2="460" stroke="#FEF08A" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="209" y="380" width="22" height="50" rx="3" fill="#FEF08A" fillOpacity="0.35" stroke="#FEF08A" strokeWidth="3.5" />
            
            {/* Bar 2 */}
            <line x1="260" y1="320" x2="260" y2="430" stroke="#a66bff" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="249" y="340" width="22" height="60" rx="3" fill="#a66bff" fillOpacity="0.35" stroke="#a66bff" strokeWidth="3.5" />

            {/* Bar 3 */}
            <line x1="300" y1="280" x2="300" y2="400" stroke="#FEF08A" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="289" y="300" width="22" height="70" rx="3" fill="#FEF08A" fillOpacity="0.35" stroke="#FEF08A" strokeWidth="3.5" />
          </g>

          {/* Candlestick Chart Cluster Right (Flanking Title) */}
          <g className="animate-fintech-candlesticks-right">
            {/* Bar 4 */}
            <line x1="1140" y1="280" x2="1140" y2="400" stroke="#a66bff" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="1129" y="300" width="22" height="70" rx="3" fill="#a66bff" fillOpacity="0.35" stroke="#a66bff" strokeWidth="3.5" />
            
            {/* Bar 5 */}
            <line x1="1180" y1="240" x2="1180" y2="360" stroke="#FEF08A" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="1169" y="260" width="22" height="65" rx="3" fill="#FEF08A" fillOpacity="0.35" stroke="#FEF08A" strokeWidth="3.5" />

            {/* Bar 6 */}
            <line x1="1220" y1="190" x2="1220" y2="320" stroke="#a66bff" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="1209" y="210" width="22" height="75" rx="3" fill="#a66bff" fillOpacity="0.35" stroke="#a66bff" strokeWidth="3.5" />
          </g>

          {/* Flow Arrows & Settlement Node Paths */}
          <g stroke="#a66bff" strokeWidth="3" strokeDasharray="8 6" opacity="0.6">
            <path d="M 380 260 C 500 190, 620 190, 720 220" />
            <path d="M 720 220 C 860 260, 980 260, 1080 200" />
          </g>

          {/* Financial Settlement Nodes */}
          <circle cx="380" cy="260" r="14" fill="#FEF08A" fillOpacity="0.25" stroke="#FEF08A" strokeWidth="3" />
          <circle cx="720" cy="220" r="16" fill="#a66bff" fillOpacity="0.25" stroke="#a66bff" strokeWidth="3" />
          <circle cx="1080" cy="200" r="14" fill="#FEF08A" fillOpacity="0.25" stroke="#FEF08A" strokeWidth="3" />
        </svg>
      </div>

      {/* ========================================================= */}
      {/* 2. TOP NAVBAR (Clean Full-Width, Edge-to-Edge)            */}
      {/* ========================================================= */}
      <header className="sticky top-0 left-0 right-0 z-50 w-full bg-[#171717]/90 backdrop-blur-md border-b border-white/10 shadow-xs">
        <div className="w-full px-6 sm:px-8 h-20 flex items-center justify-between">
          {/* Left: Brand Logo & Title Only (No Subtext) */}
          <div
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center space-x-3 flex-shrink-0 cursor-pointer group"
          >
            <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl overflow-hidden shadow-xs border border-[#FDE047]/40 bg-[#1f1f1f] p-0.5 group-hover:scale-105 group-hover:border-[#FDE047] transition-all flex items-center justify-center">
              <img
                src={stsLogo}
                alt="STS FINTECH Logo"
                className="h-full w-full object-cover rounded-lg"
              />
            </div>
            <span className="text-base sm:text-lg font-black tracking-tight text-white group-hover:text-[#FEF08A] transition-colors">
              STS FINTECH
            </span>
          </div>

          {/* Right Action Buttons (Flush to Top Right) */}
          <div className="flex items-center space-x-2 sm:space-x-3.5 flex-shrink-0">
            {/* "About" Navigation Link placed immediately to the left of LanguageDropdown */}
            <button
              onClick={onNavigateToAbout}
              className="text-xs sm:text-sm font-semibold text-[#A3A3A3] hover:text-white px-2 sm:px-2.5 py-1.5 rounded-lg hover:bg-[#242424] transition cursor-pointer"
            >
              {t('landing_about', 'About')}
            </button>

            {/* Global Language Selector Dropdown [ 🌐 English ▾ ] */}
            <LanguageDropdown variant="dark" />

            <button
              onClick={() => onNavigateToAuth('signin')}
              className="text-xs sm:text-sm font-semibold text-[#A3A3A3] hover:text-[#FEF08A] px-2.5 sm:px-3 py-2 rounded-lg transition cursor-pointer"
            >
              {t('landing_sign_in', 'Sign In')}
            </button>
            <button
              onClick={() => onNavigateToAuth('signup')}
              className="relative inline-flex items-center justify-center px-4 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-bold text-[#1E293B] bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] rounded-xl shadow-md shadow-[#FEF08A]/15 transition-all transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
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
      <main className="relative z-10 flex-1 w-full flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 pb-20">
        
        {/* CURVED ARCH TITLE: "STS FINTECH" */}
        <div className="text-center select-none pt-4 pb-2">
          <h1
            style={{ fontFamily: "'Syne', 'Plus Jakarta Sans', sans-serif" }}
            className="text-5xl sm:text-7xl md:text-8xl lg:text-9xl xl:text-[9.5rem] font-black tracking-tight uppercase flex items-center justify-center flex-wrap gap-x-4 sm:gap-x-8 md:gap-x-12 leading-none py-2"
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
                      <span className="inline-block scale-[1.28] sm:scale-[1.35] origin-bottom mx-0.5">
                        <span className="arch-3d-letter inline-block transform hover:scale-[1.30] hover:-translate-y-3 cursor-default select-none">
                          {item.char}
                        </span>
                      </span>
                    ) : (
                      <span className="arch-3d-letter inline-block transform hover:scale-[1.30] hover:-translate-y-3 cursor-default select-none">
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
                      <span className="inline-block scale-[1.28] sm:scale-[1.35] origin-bottom mx-0.5">
                        <span className="arch-3d-letter inline-block transform hover:scale-[1.30] hover:-translate-y-3 cursor-default select-none">
                          {item.char}
                        </span>
                      </span>
                    ) : (
                      <span className="arch-3d-letter inline-block transform hover:scale-[1.30] hover:-translate-y-3 cursor-default select-none">
                        {item.char}
                      </span>
                    )}
                  </span>
                );
              })}
            </span>
          </h1>

          {/* Tagline */}
          <p className="text-sm sm:text-base md:text-lg font-medium text-[#A3A3A3] tracking-wide mt-6 sm:mt-8 text-center max-w-xl mx-auto">
            {t('landing_tagline', 'Smart tracking. Collaborative splits. Effortless wealth.')}
          </p>
        </div>

        {/* ========================================================= */}
        {/* 4. EMBEDDED VIDEO PLAYER CONTAINER                        */}
        {/* (Directly Below Tagline, No Launch Button)                */}
        {/* ========================================================= */}
        <section
          aria-label={t('landing_video_title', 'How Everyday Expense Tracking Empowers the Common Man')}
          className="w-full max-w-3xl mx-auto mt-8 sm:mt-10"
        >
          {/* Video Outer Container: 16:9 Aspect Ratio, Rounded-3xl, Subtle Border, Soft Drop Shadow */}
          <div className="relative rounded-2xl sm:rounded-3xl border border-white/10 shadow-xl overflow-hidden bg-[#1f1f1f] aspect-video group">
            
            {/* HTML5 Video Player with Standard Controls and High-Definition Dashboard Poster */}
            <video
              controls
              playsInline
              preload="metadata"
              poster={posterSvg}
              className="w-full h-full object-cover rounded-2xl sm:rounded-3xl bg-[#1f1f1f] focus:outline-none"
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
            >
              <source src="/assets/common-man-expense-guide.mp4" type="video/mp4" />
              {t('landing_video_unsupported', 'Your browser does not support the video tag.')}
            </video>

            {/* Contextual Video Title Floating Badge Bar (Visible when not actively playing) */}
            {!isPlaying && (
              <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-10 pointer-events-none flex items-center space-x-2 bg-[#171717]/90 backdrop-blur-md border border-[#a66bff]/40 rounded-full px-3 py-1 text-[11px] font-semibold text-white shadow-lg">
                <span className="w-2 h-2 rounded-full bg-[#FEF08A] animate-pulse" />
                <span>{t('landing_video_title', 'How Everyday Expense Tracking Empowers the Common Man')}</span>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
