import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { useLanguage, LANGUAGES } from '../context/LanguageContext';

export const LANGUAGES_LIST = [
  // Indian regional tongues (6)
  { code: 'en', label: 'English', display: 'English', short: 'English' },
  { code: 'ta', label: 'Tamil', display: 'தமிழ் (Tamil)', short: 'தமிழ்' },
  { code: 'hi', label: 'Hindi', display: 'हिन्दी (Hindi)', short: 'हिन्दी' },
  { code: 'te', label: 'Telugu', display: 'తెలుగు (Telugu)', short: 'తెలుగు' },
  { code: 'kn', label: 'Kannada', display: 'ಕನ್ನಡ (Kannada)', short: 'ಕನ್ನಡ' },
  { code: 'ml', label: 'Malayalam', display: 'മലയാളം (Malayalam)', short: 'മലയാളം' },
];

export default function LanguageDropdown({ variant = 'dark', className = '' }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const { language, setLanguage } = useLanguage();

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close on Escape key
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') setIsOpen(false);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Current active language object
  const currentLangObj = useMemo(() => {
    return (
      LANGUAGES_LIST.find((l) => l.code === language) ||
      LANGUAGES_LIST[0]
    );
  }, [language]);

  // Handle selecting a language
  const handleSelectLanguage = (code) => {
    setLanguage(code);
    setIsOpen(false);
  };

  const isDark = variant === 'dark';
  const isHeader = variant === 'header' || variant === 'dark';

  return (
    <div className={`relative inline-block ${className}`} ref={dropdownRef}>
      {/* Trigger Button: [ 🌐 English ▾ ] */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex items-center space-x-1.5 rounded-xl transition-all font-semibold select-none cursor-pointer ${
          isHeader
            ? 'px-2.5 sm:px-3 py-1.5 bg-white dark:bg-[#1f1f1f] hover:bg-[#FDF9EC] dark:hover:bg-[#242424] border border-[#F3E8C8] dark:border-white/10 hover:border-[#E8C973] dark:hover:border-[#a66bff]/60 text-slate-800 dark:text-white shadow-xs text-xs'
            : isDark
            ? 'px-2.5 sm:px-3 py-1.5 bg-[#1f1f1f] border border-white/10 text-white hover:border-[#a66bff]/60 shadow-inner text-xs'
            : 'px-3 py-2 bg-white dark:bg-[#1f1f1f] hover:bg-[#FDF9EC] dark:hover:bg-[#242424] border border-[#F3E8C8] dark:border-white/10 text-slate-800 dark:text-white shadow-sm text-xs sm:text-sm'
        }`}
        aria-label="Select Language"
        aria-expanded={isOpen}
      >
        <Globe
          className={`flex-shrink-0 ${
            isHeader
              ? 'w-3.5 h-3.5 text-[#9A7318] dark:text-[#a66bff]'
              : isDark
              ? 'w-3.5 h-3.5 text-[#a66bff]'
              : 'w-4 h-4 text-[#9A7318] dark:text-[#a66bff]'
          }`}
        />
        <span className="whitespace-nowrap font-bold tracking-tight">
          {currentLangObj.short || currentLangObj.label}
        </span>
        <ChevronDown
          className={`transition-transform duration-200 ${
            isHeader
              ? 'w-3 h-3 text-slate-500 dark:text-[#A3A3A3]'
              : isDark
              ? 'w-3 h-3 text-[#A3A3A3]'
              : 'w-3.5 h-3.5 text-slate-500 dark:text-[#A3A3A3]'
          } ${isOpen ? 'rotate-180 text-[#9A7318] dark:text-[#FEF08A]' : ''}`}
        />
      </button>

      {/* Floating Dropdown Card with Upward Arrow */}
      {isOpen && (
        <div className="absolute right-0 mt-2.5 w-72 sm:w-80 rounded-2xl bg-white dark:bg-[#1f1f1f] border border-[#F3E8C8] dark:border-white/10 shadow-2xl z-50 animate-fadeIn">
          {/* Arrow pointing up */}
          <div className="absolute -top-1.5 right-6 w-3 h-3 bg-white dark:bg-[#1f1f1f] border-t border-l border-[#F3E8C8] dark:border-white/10 rotate-45" />

          {/* Card Header */}
          <div className="relative z-10 px-4 pt-3.5 pb-2.5 border-b border-[#F3E8C8] dark:border-white/10 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Globe className="w-3.5 h-3.5 text-[#9A7318] dark:text-[#a66bff]" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A3A3A3]">
                Select Language
              </span>
            </div>
            <span className="text-[10px] font-semibold text-[#6B4F12] dark:text-[#a66bff] bg-[#FAF3DC] dark:bg-[#a66bff]/15 px-2 py-0.5 rounded-full border border-[#E8D296] dark:border-[#a66bff]/30">
              Active: {currentLangObj.short || currentLangObj.label}
            </span>
          </div>

          {/* Structured Grid */}
          <div className="relative z-10 grid grid-cols-2 gap-x-4 gap-y-2 p-3 max-h-[380px] overflow-y-auto">
            {LANGUAGES_LIST.map((lang) => {
              const isSelected = language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => handleSelectLanguage(lang.code)}
                  className={`flex items-center justify-between text-left py-2 px-2.5 rounded-xl transition text-xs font-medium cursor-pointer ${
                    isSelected
                      ? 'bg-[linear-gradient(135deg,#FBF0C9_0%,#F5E1A4_100%)] hover:brightness-95 dark:bg-none dark:bg-[#FEF08A] dark:hover:bg-[#FDE047] text-[#1E293B] font-semibold border border-[#E8C973] dark:border-[#FDE047] shadow-xs'
                      : 'text-slate-700 dark:text-[#A3A3A3] hover:text-slate-900 dark:hover:text-white hover:bg-[#FAF3DC] dark:hover:bg-[#242424] border border-transparent hover:border-[#E8D296] dark:hover:border-[#a66bff]/40'
                  }`}
                >
                  <span className="truncate pr-1">{lang.display}</span>
                  {isSelected && (
                    <Check className="w-3.5 h-3.5 text-[#1E293B] stroke-[2.5] flex-shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
