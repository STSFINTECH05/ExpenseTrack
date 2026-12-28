import React from 'react';
import {
  Calendar as CalendarIcon,
  Calculator as CalculatorIcon,
  StickyNote,
  MoreVertical,
} from 'lucide-react';

export default function RightUtilityDock({
  onOpenTab,
  activeDrawerTab,
  isDrawerOpen,
  onCloseAll,
}) {
  return (
    <aside
      className="flex flex-col items-center fixed top-16 bottom-0 right-0 w-14 h-[calc(100vh-4rem)] border-l border-gray-200 bg-white flex-shrink-0 z-40 transition-colors duration-200 select-none shadow-lg py-4 space-y-3"
      aria-label="Right Utility Dock"
    >
      {/* 1. Calendar */}
      <button
        type="button"
        onClick={() => onOpenTab('calendar')}
        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95 group ${
          isDrawerOpen && activeDrawerTab === 'calendar'
            ? 'bg-amber-50 text-[#D97706] border border-[#D97706] ring-2 ring-[#D97706]/20'
            : 'bg-gray-50 text-gray-500 border border-gray-200 hover:bg-gray-100 hover:text-gray-800 hover:border-gray-300'
        }`}
        title="Calendar & Scheduled Reminders"
        aria-label="Open Calendar"
      >
        <CalendarIcon className="w-5 h-5 group-hover:scale-110 transition-transform" />
      </button>

      {/* 2. Calculator */}
      <button
        type="button"
        onClick={() => onOpenTab('calc')}
        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95 group ${
          isDrawerOpen && (activeDrawerTab === 'calc' || activeDrawerTab === 'calculator')
            ? 'bg-amber-50 text-[#D97706] border border-[#D97706] ring-2 ring-[#D97706]/20'
            : 'bg-gray-50 text-gray-500 border border-gray-200 hover:bg-gray-100 hover:text-gray-800 hover:border-gray-300'
        }`}
        title="Calculator & Tape Ledger"
        aria-label="Open Calculator"
      >
        <CalculatorIcon className="w-5 h-5 group-hover:scale-110 transition-transform" />
      </button>

      {/* 3. Notes */}
      <button
        type="button"
        onClick={() => onOpenTab('notes')}
        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95 group ${
          isDrawerOpen && activeDrawerTab === 'notes'
            ? 'bg-amber-50 text-[#D97706] border border-[#D97706] ring-2 ring-[#D97706]/20'
            : 'bg-gray-50 text-gray-500 border border-gray-200 hover:bg-gray-100 hover:text-gray-800 hover:border-gray-300'
        }`}
        title="Quick Notes & Scratchpad"
        aria-label="Open Notes"
      >
        <StickyNote className="w-5 h-5 group-hover:scale-110 transition-transform" />
      </button>
    </aside>
  );
}
