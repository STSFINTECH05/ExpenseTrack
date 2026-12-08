import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  StickyNote,
  Plus,
  Trash2,
  Search,
  Calendar,
  Tag,
  Check,
  X,
  FileText,
  AlertCircle,
} from 'lucide-react';

const CATEGORIES = [
  { id: 'General', label: 'General', color: 'bg-[#242424] text-[#A3A3A3] border-white/10' },
  { id: 'Finance', label: 'Finance', color: 'bg-[#FEF08A]/15 text-[#FEF08A] border-[#FDE047]/30' },
  { id: 'Todo', label: 'Todo', color: 'bg-[#a66bff]/15 text-[#a66bff] border-[#a66bff]/30' },
  { id: 'Important', label: 'Important', color: 'bg-rose-500/15 text-rose-300 border-rose-500/30' },
  { id: 'Personal', label: 'Personal', color: 'bg-[#a66bff]/15 text-[#a66bff] border-[#a66bff]/30' },
];

const DEFAULT_NOTES = [
  {
    id: 'note_1',
    title: 'Monthly Ledger Review',
    content: 'Review department base payroll and overhead utility bills before the 10th of every month.',
    category: 'Finance',
    timestamp: '2026-11-04 10:30 AM',
  },
  {
    id: 'note_2',
    title: 'GST & Invoice Filing',
    content: 'Gather vendor vouchers and credit receipts for Q3 GST reconciliation.',
    category: 'Todo',
    timestamp: '2026-11-05 09:15 AM',
  },
];

export default function NotesModal({ isOpen, onClose }) {
  const [notes, setNotes] = useState(() => {
    try {
      const stored = localStorage.getItem('sts_user_notes');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn('Error reading sts_user_notes:', e);
    }
    return DEFAULT_NOTES;
  });

  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('General');
  const [searchQuery, setSearchQuery] = useState('');
  const [formError, setFormError] = useState('');

  // Persist notes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('sts_user_notes', JSON.stringify(notes));
    } catch (e) {
      console.warn('Failed to save sts_user_notes:', e);
    }
  }, [notes]);

  // Handle ESC key to close modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Please enter a note title.');
      return;
    }
    if (!content.trim()) {
      setFormError('Please enter some note content.');
      return;
    }

    const now = new Date();
    const formattedDate = now.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    const formattedTime = now.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const newNote = {
      id: `note_${Date.now()}`,
      title: title.trim(),
      content: content.trim(),
      category,
      timestamp: `${formattedDate} ${formattedTime}`,
    };

    setNotes((prev) => [newNote, ...prev]);
    setTitle('');
    setContent('');
    setCategory('General');
    setFormError('');
    setIsAdding(false);
  };

  const handleDeleteNote = (id) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.category.toLowerCase().includes(q)
    );
  }, [notes, searchQuery]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg mx-auto max-h-[90vh] overflow-hidden bg-[#1f1f1f] border border-white/10 rounded-3xl p-5 sm:p-6 shadow-2xl animate-fadeIn text-white flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-[#FEF08A]/15 text-[#FEF08A] border border-[#FDE047]/30">
              <StickyNote className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white leading-tight">Notes & Records</h3>
              <p className="text-[11px] text-[#A3A3A3]">Quick thoughts, memos & financial reminders</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full text-[#A3A3A3] hover:text-white hover:bg-[#242424] transition cursor-pointer text-sm leading-none flex items-center justify-center w-7 h-7"
            title="Close"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Action Bar (Search & Add Button) */}
        <div className="flex items-center space-x-2 mb-4">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[#A3A3A3] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes by title, content, or tag..."
              className="w-full pl-8 pr-7 py-2 bg-[#242424] border border-white/10 rounded-xl text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-1 focus:ring-[#a66bff]/50 focus:border-[#a66bff]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#A3A3A3] hover:text-white text-xs"
              >
                ✕
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setIsAdding((prev) => !prev);
              setFormError('');
            }}
            className={`flex items-center space-x-1 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer shadow-xs active:scale-95 ${
              isAdding
                ? 'bg-[#242424] border border-white/10 text-[#A3A3A3] hover:text-white'
                : 'bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] font-bold shadow-[#FEF08A]/15'
            }`}
          >
            {isAdding ? (
              <>
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>Add Note</span>
              </>
            )}
          </button>
        </div>

        {/* Add Note Form (Collapsible) */}
        {isAdding && (
          <form
            onSubmit={handleAddNote}
            className="mb-4 p-3.5 bg-[#242424] border border-white/10 rounded-2xl space-y-3 animate-fadeIn"
          >
            {formError && (
              <div className="flex items-center space-x-1.5 text-rose-400 text-xs">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="Note Title (e.g. GST Filing Deadline)"
                className="w-full px-3 py-2 bg-[#171717] border border-white/10 rounded-xl text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-1 focus:ring-[#a66bff]/50 focus:border-[#a66bff] font-semibold"
                autoFocus
              />
            </div>

            <div>
              <textarea
                rows={3}
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="Write your note or quick thoughts here..."
                className="w-full px-3 py-2 bg-[#171717] border border-white/10 rounded-xl text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-1 focus:ring-[#a66bff]/50 focus:border-[#a66bff] resize-none"
              />
            </div>

            {/* Category selection & submit */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border transition cursor-pointer ${
                      category === cat.id
                        ? `${cat.color} ring-1 ring-[#a66bff]/40`
                        : 'bg-[#171717] text-[#A3A3A3] border-white/10 hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                className="flex items-center space-x-1 px-3.5 py-1.5 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] text-xs font-bold transition shadow-xs cursor-pointer ml-auto"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Note</span>
              </button>
            </div>
          </form>
        )}

        {/* Notes List / Grid View */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 max-h-[50vh] sm:max-h-[55vh]">
          {filteredNotes.length === 0 ? (
            <div className="py-12 px-4 text-center text-[#A3A3A3] flex flex-col items-center justify-center space-y-2">
              <FileText className="w-8 h-8 text-[#737373] stroke-[1.5]" />
              <p className="text-xs font-medium text-[#A3A3A3]">
                {searchQuery
                  ? 'No notes match your search.'
                  : 'No notes created yet. Click "+ Add Note" to create one.'}
              </p>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs text-[#a66bff] hover:underline"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            filteredNotes.map((note) => {
              const catObj = CATEGORIES.find((c) => c.id === note.category) || CATEGORIES[0];
              return (
                <div
                  key={note.id}
                  className="p-3.5 rounded-2xl bg-[#242424] border border-white/10 hover:border-[#a66bff]/50 transition group relative"
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center space-x-2">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold border ${catObj.color}`}
                        >
                          {note.category || 'General'}
                        </span>
                        <h4 className="text-xs font-bold text-white truncate">{note.title}</h4>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteNote(note.id)}
                      className="p-1 rounded-lg text-[#A3A3A3] hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer flex-shrink-0"
                      title="Delete note"
                      aria-label="Delete note"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-xs text-[#A3A3A3] whitespace-pre-wrap leading-relaxed break-words font-sans">
                    {note.content}
                  </p>

                  <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between text-[10px] text-[#737373] font-mono">
                    <span className="flex items-center space-x-1">
                      <Calendar className="w-2.5 h-2.5 text-[#737373]" />
                      <span>{note.timestamp}</span>
                    </span>
                    <span>#{note.id.replace('note_', '')}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info strip */}
        <div className="pt-3 mt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-[#A3A3A3]">
          <span>{notes.length} {notes.length === 1 ? 'note' : 'notes'} saved</span>
          <span className="text-[#FEF08A] font-medium">Auto-saved locally</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
