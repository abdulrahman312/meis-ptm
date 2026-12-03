import {useEffect, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {AlertTriangle, ChevronDown, Plus, Trash2, X} from 'lucide-react';
import type {ChildProfile, DirectoryData} from '../types/ptm';

interface EditChildrenModalProps {
  open: boolean;
  directory: DirectoryData;
  currentChildren: ChildProfile[];
  onClose: () => void;
  onSave: (updatedChildren: ChildProfile[]) => void;
  onResetToSetup: () => void;
}

const MAX_CHILDREN = 10;

function createTempId(): string {
  return `child-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function EditChildrenModal({
  open,
  directory,
  currentChildren,
  onClose,
  onSave,
  onResetToSetup,
}: EditChildrenModalProps) {
  const [draft, setDraft] = useState<ChildProfile[]>(currentChildren);

  useEffect(() => {
    if (open) {
      setDraft(currentChildren.map((c) => ({...c})));
    }
  }, [open, currentChildren]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  const canSave = draft.length > 0 && draft.every((c) => c.className.trim().length > 0);

  const handleUpdate = (
    id: string,
    patch: Partial<Pick<ChildProfile, 'className' | 'studentName'>>,
  ) => {
    setDraft((prev) => prev.map((item) => (item.id === id ? {...item, ...patch} : item)));
  };

  const handleRemove = (id: string) => {
    if (draft.length <= 1) return;
    setDraft((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAdd = () => {
    if (draft.length >= MAX_CHILDREN) return;
    setDraft((prev) => [...prev, {id: createTempId(), className: '', studentName: ''}]);
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-children-title"
          className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
        >
          {/* Backdrop */}
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
          />

          {/* Modal Sheet */}
          <motion.div
            initial={{opacity: 0, y: 28, scale: 0.98}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: 20, scale: 0.98}}
            transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
            className="relative z-10 flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4">
              <div>
                <h2 id="edit-children-title" className="text-base font-bold text-slate-900 sm:text-lg">
                  Edit Children &amp; Classes
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Add, update, or remove children for this PTM session.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close edit children dialog"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-[#10069F]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {/* Warning Notice */}
              <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/90 p-3.5 text-xs leading-relaxed text-amber-950">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                <p>
                  <strong className="font-bold">Note:</strong> Removing a child or changing their class will clear their saved notes and visited statuses. Editing a student&apos;s name keeps all notes intact.
                </p>
              </div>

              {/* Draft Child Rows */}
              <div className="space-y-3">
                {draft.map((child, idx) => (
                  <div
                    key={child.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5"
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-700">
                        Child {idx + 1}
                      </span>
                      {draft.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemove(child.id)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="relative">
                        <select
                          aria-label={`Class for Child ${idx + 1}`}
                          value={child.className}
                          onChange={(e) => handleUpdate(child.id, {className: e.target.value})}
                          className="min-h-[46px] w-full appearance-none rounded-xl border border-slate-300 bg-white pl-3 pr-9 text-sm font-semibold text-slate-900 focus:border-[#10069F] focus:outline-none focus:ring-2 focus:ring-[#10069F]/20"
                        >
                          <option value="">Select Class...</option>
                          {directory.classGroups.map((group) => (
                            <optgroup key={group.label} label={group.label}>
                              {group.classes.map((cls) => (
                                <option key={cls} value={cls}>
                                  {cls}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                        <ChevronDown
                          aria-hidden="true"
                          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                        />
                      </div>

                      <input
                        type="text"
                        dir="auto"
                        aria-label={`Student Name for Child ${idx + 1}`}
                        value={child.studentName}
                        onChange={(e) => handleUpdate(child.id, {studentName: e.target.value})}
                        placeholder="Student Name (Optional)"
                        className="font-arabic min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-[#10069F] focus:outline-none focus:ring-2 focus:ring-[#10069F]/20"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {draft.length < MAX_CHILDREN && (
                <button
                  type="button"
                  onClick={handleAdd}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#10069F]/35 bg-blue-50/40 px-4 text-sm font-semibold text-[#10069F] transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-[#10069F]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add Another Child</span>
                </button>
              )}
            </div>

            {/* Footer Actions */}
            <div className="flex flex-col gap-2 border-t border-slate-200/80 bg-slate-50/80 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={onResetToSetup}
                className="min-h-[44px] rounded-xl px-3 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-slate-900"
              >
                Back to Initial Setup
              </button>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:flex-none"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!canSave}
                  onClick={() => onSave(draft)}
                  className="min-h-[44px] flex-1 rounded-xl bg-gradient-to-r from-[#10069F] to-[#1D4ED8] px-5 text-sm font-bold text-white shadow-sm disabled:opacity-45 sm:flex-none"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
