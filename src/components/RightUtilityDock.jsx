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
      className="flex flex-col items-center fixed top-16 bottom-0 right-0 w-14 h-[calc(100vh-4rem)] border-l border-[#F3E8C8] dark:border-white/10 bg-white dark:bg-[#171717] flex-shrink-0 z-40 transition-colors duration-200 select-none shadow-lg py-4 space-y-3"
      aria-label="Right Utility Dock"
    >
      {/* 1. Calendar */}
      <button
        type="button"
        onClick={() => onOpenTab('calendar')}
        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95 group ${
          isDrawerOpen && activeDrawerTab === 'calendar'
            ? 'bg-[linear-gradient(135deg,#FBF0C9_0%,#F5E1A4_100%)] text-[#1E293B] border-2 border-[#E8C973] ring-2 ring-[#E8C973]/30 dark:bg-none dark:bg-[#FEF08A] dark:border-[#FDE047]'
            : 'bg-[#FAF9F5] dark:bg-[#1f1f1f] text-[#9A7318] dark:text-[#FEF08A] border border-[#F3E8C8] dark:border-white/10 hover:bg-[#FDF9EC] dark:hover:bg-[#242424] hover:border-[#EAD18A] dark:hover:border-[#a66bff]/60'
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
            ? 'bg-[linear-gradient(135deg,#FBF0C9_0%,#F5E1A4_100%)] text-[#1E293B] border-2 border-[#E8C973] ring-2 ring-[#E8C973]/30 dark:bg-none dark:bg-[#FEF08A] dark:border-[#FDE047]'
            : 'bg-[#FAF9F5] dark:bg-[#1f1f1f] text-[#9A7318] dark:text-[#a66bff] border border-[#F3E8C8] dark:border-white/10 hover:bg-[#FDF9EC] dark:hover:bg-[#242424] hover:border-[#EAD18A] dark:hover:border-[#a66bff]/60'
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
            ? 'bg-[linear-gradient(135deg,#FBF0C9_0%,#F5E1A4_100%)] text-[#1E293B] border-2 border-[#E8C973] ring-2 ring-[#E8C973]/30 dark:bg-none dark:bg-[#FEF08A] dark:border-[#FDE047]'
            : 'bg-[#FAF9F5] dark:bg-[#1f1f1f] text-[#9A7318] dark:text-white border border-[#F3E8C8] dark:border-white/10 hover:bg-[#FDF9EC] dark:hover:bg-[#242424] hover:border-[#EAD18A] dark:hover:border-[#a66bff]/60'
        }`}
        title="Quick Notes & Scratchpad"
        aria-label="Open Notes"
      >
        <StickyNote className="w-5 h-5 group-hover:scale-110 transition-transform" />
      </button>
    </aside>
  );
}
