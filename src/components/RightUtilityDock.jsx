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
      className="flex flex-col items-center fixed top-16 bottom-0 right-0 w-14 h-[calc(100vh-4rem)] border-l border-white/10 bg-[#171717] flex-shrink-0 z-40 transition-colors duration-200 select-none shadow-lg py-4 space-y-3"
      aria-label="Right Utility Dock"
    >
      {/* 1. Calendar: Electric yellow active, vivid violet hover */}
      <button
        type="button"
        onClick={() => onOpenTab('calendar')}
        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95 group ${
          isDrawerOpen && activeDrawerTab === 'calendar'
            ? 'bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] border-2 border-[#FDE047] ring-2 ring-[#FDE047]/30'
            : 'bg-[#1f1f1f] text-[#FEF08A] border border-white/10 hover:bg-[#242424] hover:border-[#a66bff]/60'
        }`}
        title="Calendar & Scheduled Reminders"
        aria-label="Open Calendar"
      >
        <CalendarIcon className="w-5 h-5 group-hover:scale-110 transition-transform" />
      </button>

      {/* 2. Calculator: Soft pastel yellow active, vivid violet tint */}
      <button
        type="button"
        onClick={() => onOpenTab('calc')}
        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95 group ${
          isDrawerOpen && (activeDrawerTab === 'calc' || activeDrawerTab === 'calculator')
            ? 'bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] border-2 border-[#FDE047] ring-2 ring-[#FDE047]/30'
            : 'bg-[#1f1f1f] text-[#a66bff] border border-white/10 hover:bg-[#242424] hover:border-[#a66bff]/60'
        }`}
        title="Calculator & Tape Ledger"
        aria-label="Open Calculator"
      >
        <CalculatorIcon className="w-5 h-5 group-hover:scale-110 transition-transform" />
      </button>

      {/* 3. Notes: Soft pastel yellow active, vivid violet hover */}
      <button
        type="button"
        onClick={() => onOpenTab('notes')}
        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95 group ${
          isDrawerOpen && activeDrawerTab === 'notes'
            ? 'bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] border-2 border-[#FDE047] ring-2 ring-[#FDE047]/30'
            : 'bg-[#1f1f1f] text-white border border-white/10 hover:bg-[#242424] hover:border-[#a66bff]/60'
        }`}
        title="Quick Notes & Scratchpad"
        aria-label="Open Notes"
      >
        <StickyNote className="w-5 h-5 group-hover:scale-110 transition-transform" />
      </button>
    </aside>
  );
}
