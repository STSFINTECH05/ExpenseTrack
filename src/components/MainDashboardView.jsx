import React from 'react';
import { LayoutDashboard } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function MainDashboardView() {
  let t = (key, fallback) => fallback || key;
  try {
    const lang = useLanguage();
    if (lang && typeof lang.t === 'function') {
      t = lang.t;
    }
  } catch (err) {
    console.warn('MainDashboardView LanguageContext fallback:', err);
  }

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Header bar */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {t('dashboard', 'Dashboard')}
          </h1>
          <p className="text-xs text-[#A3A3A3] mt-1">
            Overview and real-time activity metrics
          </p>
        </div>
      </div>

      {/* Blank / Empty container placeholder ready for new widgets */}
      <div className="rounded-2xl bg-[#1f1f1f] border border-white/10 p-8 sm:p-12 shadow-sm text-center flex flex-col items-center justify-center min-h-[420px] transition-all">
        <div className="p-4 rounded-2xl bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30 mb-4">
          <LayoutDashboard className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-bold text-white">
          {t('dashboard', 'Dashboard')}
        </h3>
        <p className="text-xs sm:text-sm text-[#A3A3A3] max-w-md mt-1.5">
          Welcome to your new Dashboard. This workspace is ready for upcoming widgets, charts, and summary reports.
        </p>
      </div>
    </div>
  );
}
