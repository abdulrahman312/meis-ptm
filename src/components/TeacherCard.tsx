import {useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {
  CheckCircle2,
  Circle,
  MessageSquareText,
  StickyNote,
  Trash2,
} from 'lucide-react';
import {parseTableBadgeInfo} from '../services/sheetService';
import type {TeacherEntry, TeacherProgress} from '../types/ptm';

interface TeacherCardProps {
  teacher: TeacherEntry;
  progress: TeacherProgress;
  onToggleDone: () => void;
  onChangeNote: (note: string) => void;
}

export function TeacherCard({
  teacher,
  progress,
  onToggleDone,
  onChangeNote,
}: TeacherCardProps) {
  const [noteOpen, setNoteOpen] = useState(false);
  const hasNote = progress.note.trim().length > 0;
  const tableInfo = parseTableBadgeInfo(teacher.table, teacher.isTableTba);

  return (
    <motion.article
      layout="position"
      transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
      className={`rounded-2xl border p-4 transition-colors duration-200 ${
        progress.done
          ? 'border-emerald-200/80 bg-emerald-50/45 shadow-xs'
          : 'border-white/90 bg-white/88 shadow-[0_6px_22px_rgba(16,6,159,0.05)]'
      }`}
    >
      {/* Top Row: Teacher Name + Subjects on left, Prominent Table Badge on right */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h4
            className={`text-[15px] font-bold leading-snug sm:text-base ${
              progress.done ? 'text-slate-600' : 'text-slate-900'
            }`}
          >
            {teacher.teacherName}
          </h4>

          {/* Subject pills (merged if teaching multiple subjects) */}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {teacher.subjects.map((subject) => (
              <span
                key={subject}
                className={`inline-flex items-center rounded-xl px-3 py-1 text-sm font-bold leading-snug sm:text-[15px] ${
                  progress.done
                    ? 'bg-emerald-100/75 text-emerald-900/85'
                    : 'bg-[#10069F]/10 text-[#10069F]'
                }`}
              >
                {subject}
              </span>
            ))}
          </div>
        </div>

        {/* Prominent Table Badge for instant scanning while walking */}
        <div
          aria-label={
            tableInfo.isTba
              ? 'Table to be announced'
              : tableInfo.section
                ? `Table ${tableInfo.tableNumber} in ${tableInfo.section} Section`
                : `Table ${tableInfo.tableNumber}`
          }
          className={`shrink-0 rounded-xl border px-3 py-1.5 text-center ${
            tableInfo.isTba
              ? 'border-slate-200 bg-slate-100/90 text-slate-600'
              : progress.done
                ? 'border-amber-300/50 bg-[#FEF3C7]/65 text-[#92400E]/85'
                : 'border-[#D97706]/35 bg-[#FEF3C7] text-[#92400E] shadow-xs'
          }`}
        >
          {tableInfo.isTba ? (
            <span className="text-xs font-extrabold tracking-wide">TBA</span>
          ) : (
            <div className="flex flex-col items-center leading-none">
              <span className="text-[10px] font-bold tracking-wider text-[#B45309]">
                TABLE
              </span>
              <span className="mt-0.5 text-lg font-extrabold tracking-tight tabular-nums">
                {tableInfo.tableNumber}
              </span>
              {tableInfo.section && (
                <span className="mt-1 rounded-md bg-[#D97706]/15 px-1.5 py-0.5 text-[10px] font-bold leading-tight text-[#78350F] whitespace-nowrap">
                  {tableInfo.section} Section
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Collapsed Note Preview (when a note exists and editor is closed) */}
      {hasNote && !noteOpen && (
        <button
          type="button"
          onClick={() => setNoteOpen(true)}
          className="mt-3 block w-full rounded-xl border border-slate-200/80 bg-slate-50/90 px-3 py-2 text-left transition-colors hover:border-[#10069F]/30 hover:bg-blue-50/40 focus-visible:outline-2 focus-visible:outline-[#10069F]"
        >
          <p
            dir="auto"
            className="font-arabic line-clamp-2 text-xs leading-relaxed text-slate-700"
          >
            {progress.note}
          </p>
        </button>
      )}

      {/* Action Controls Row (>= 44px touch targets) */}
      <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-slate-200/60 pt-3">
        {/* Done / Not Done Toggle Pill */}
        <button
          type="button"
          onClick={onToggleDone}
          aria-pressed={progress.done}
          className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap transition-all active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10069F] sm:flex-none sm:text-[13px] ${
            progress.done
              ? 'bg-[#059669] text-white shadow-sm shadow-emerald-600/20 hover:bg-[#047857]'
              : 'border border-slate-200/90 bg-white text-slate-700 hover:border-[#10069F]/35 hover:text-[#10069F]'
          }`}
        >
          <motion.span
            key={progress.done ? 'done' : 'not-done'}
            initial={{scale: 0.7, opacity: 0.6}}
            animate={{scale: 1, opacity: 1}}
            transition={{type: 'spring', stiffness: 500, damping: 24}}
            className="inline-flex items-center"
          >
            {progress.done ? (
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Circle className="h-4 w-4 text-slate-400" aria-hidden="true" />
            )}
          </motion.span>
          <span>{progress.done ? 'Done' : 'Mark Done'}</span>
        </button>

        {/* Note Expand/Collapse Button */}
        <button
          type="button"
          onClick={() => setNoteOpen((prev) => !prev)}
          aria-expanded={noteOpen}
          className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10069F] sm:flex-none sm:text-[13px] ${
            noteOpen
              ? 'border-[#10069F]/35 bg-[#10069F]/8 text-[#10069F]'
              : hasNote
                ? 'border-blue-200 bg-blue-50/75 text-[#1E3A8A] hover:bg-blue-100/70'
                : 'border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
          }`}
        >
          {hasNote ? (
            <MessageSquareText className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <StickyNote className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          )}
          <span>
            {noteOpen
              ? 'Hide Note'
              : hasNote
                ? 'Edit Note'
                : 'Add a note...'}
          </span>
          {hasNote && !noteOpen && (
            <span className="ml-0.5 rounded-md bg-[#10069F] px-1.5 py-0.5 text-[10px] font-bold text-white">
              Saved
            </span>
          )}
        </button>
      </div>

      {/* Expandable Bilingual Note Textarea */}
      <AnimatePresence initial={false}>
        {noteOpen && (
          <motion.div
            initial={{opacity: 0, height: 0}}
            animate={{opacity: 1, height: 'auto'}}
            exit={{opacity: 0, height: 0}}
            transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
            className="overflow-hidden"
          >
            <div className="mt-3 rounded-xl border border-slate-200/90 bg-white p-2.5 shadow-inner">
              <label htmlFor={`note-${teacher.id}`} className="sr-only">
                Meeting notes for {teacher.teacherName}
              </label>
              <textarea
                id={`note-${teacher.id}`}
                dir="auto"
                rows={3}
                value={progress.note}
                onChange={(e) => onChangeNote(e.target.value)}
                placeholder="Type notes in English or Arabic... / اكتب ملاحظاتك هنا..."
                className="font-arabic w-full resize-y rounded-lg bg-transparent p-1.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                <span className="text-[11px] text-slate-500">
                  Auto RTL/LTR for Arabic &amp; English
                </span>
                <div className="flex items-center gap-1.5">
                  {hasNote && (
                    <button
                      type="button"
                      onClick={() => onChangeNote('')}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-rose-700 hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Clear</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setNoteOpen(false)}
                    className="inline-flex min-h-[36px] items-center rounded-lg bg-[#10069F]/10 px-3 text-xs font-semibold text-[#10069F] hover:bg-[#10069F]/15 focus-visible:outline-2 focus-visible:outline-[#10069F]"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}
