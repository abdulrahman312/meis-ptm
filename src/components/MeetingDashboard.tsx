import {useMemo, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {
  ArrowUpDown,
  CheckCircle2,
  ChevronDown,
  FileDown,
  Info,
  Loader2,
  Pencil,
  X,
} from 'lucide-react';
import {sortTeachers} from '../services/sheetService';
import {
  getProgressKey,
  type ChildProfile,
  type DirectoryData,
  type FilterMode,
  type SortMode,
  type TeacherProgress,
} from '../types/ptm';
import {TeacherCard} from './TeacherCard';

interface MeetingDashboardProps {
  directory: DirectoryData;
  childrenList: ChildProfile[];
  progressMap: Record<string, TeacherProgress>;
  onToggleDone: (childId: string, teacherId: string) => void;
  onChangeNote: (childId: string, teacherId: string, note: string) => void;
  onOpenEditChildren: () => void;
  onDownloadPdf: () => void;
  isGeneratingPdf: boolean;
  pdfError: string | null;
  onDismissPdfError: () => void;
}

const DEFAULT_PROGRESS: TeacherProgress = {done: false, note: ''};

export function MeetingDashboard({
  directory,
  childrenList,
  progressMap,
  onToggleDone,
  onChangeNote,
  onOpenEditChildren,
  onDownloadPdf,
  isGeneratingPdf,
  pdfError,
  onDismissPdfError,
}: MeetingDashboardProps) {
  const [bannerDismissed, setBannerDismissed] = useState(false);

  // Track which child accordions are open (default: first child open)
  const [openChildIds, setOpenChildIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    if (childrenList[0]) {
      initial[childrenList[0].id] = true;
    }
    return initial;
  });

  // Per-child filter & sort preferences
  const [filtersByChild, setFiltersByChild] = useState<Record<string, FilterMode>>({});
  const [sortsByChild, setSortsByChild] = useState<Record<string, SortMode>>({});

  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  const isMultiChild = childrenList.length > 1;

  // Overall progress across all children
  const overallStats = useMemo(() => {
    let total = 0;
    let visited = 0;

    for (const child of childrenList) {
      const teachers = directory.teachersByClass[child.className] ?? [];
      total += teachers.length;
      for (const t of teachers) {
        const key = getProgressKey(child.id, t.id);
        if (progressMap[key]?.done) {
          visited += 1;
        }
      }
    }

    const percent = total > 0 ? Math.round((visited / total) * 100) : 0;
    return {total, visited, percent};
  }, [childrenList, directory, progressMap]);

  const toggleAccordion = (childId: string) => {
    setOpenChildIds((prev) => ({
      ...prev,
      [childId]: !prev[childId],
    }));
  };

  const handleQuickJump = (childId: string) => {
    setOpenChildIds((prev) => ({
      ...prev,
      [childId]: true,
    }));
    requestAnimationFrame(() => {
      const node = sectionRefs.current[childId];
      if (node) {
        node.scrollIntoView({behavior: 'smooth', block: 'start'});
      }
    });
  };

  return (
    <div className="mx-auto mt-4 w-full max-w-2xl px-4 pb-28 sm:mt-5 sm:px-6">
      {/* Dismissible Session-Only Warning Banner */}
      <AnimatePresence initial={false}>
        {!bannerDismissed && (
          <motion.div
            initial={{opacity: 0, y: -6}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, height: 0, marginBottom: 0}}
            transition={{duration: 0.2}}
            className="mb-4 overflow-hidden"
          >
            <div className="flex items-start gap-2.5 rounded-2xl border border-blue-200/90 bg-blue-50/90 px-3.5 py-2.5 text-xs leading-relaxed text-[#1E3A8A] shadow-xs">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
              <p className="flex-1 font-medium">
                <strong className="font-bold">Session-only notes:</strong> Keep this page open and download your PDF report before closing or refreshing.
              </p>
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                aria-label="Dismiss session notice"
                className="-mr-1.5 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-blue-700/80 transition-colors hover:bg-blue-100 hover:text-blue-950 focus-visible:outline-2 focus-visible:outline-[#10069F]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Overall Progress Glass Card */}
      <section
        aria-label="Overall meeting progress"
        className="meis-glass-strong rounded-3xl p-4 sm:p-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500">Overall Progress</p>
            <div className="mt-0.5 flex items-baseline gap-2">
              <p className="text-lg font-extrabold tracking-tight text-slate-900 tabular-nums sm:text-xl">
                {overallStats.visited} / {overallStats.total}
              </p>
              <span className="text-xs font-semibold text-slate-600 sm:text-sm">
                Teachers Visited
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenEditChildren}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/90 px-3.5 py-2 text-xs font-semibold text-slate-700 whitespace-nowrap shadow-xs transition-colors hover:border-[#10069F]/35 hover:text-[#10069F] focus-visible:outline-2 focus-visible:outline-[#10069F]"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit Children</span>
          </button>
        </div>

        {/* Animated Progress Bar */}
        <div className="mt-3.5">
          <div
            role="progressbar"
            aria-valuenow={overallStats.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${overallStats.visited} of ${overallStats.total} teachers visited`}
            className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80"
          >
            <motion.div
              initial={false}
              animate={{width: `${overallStats.percent}%`}}
              transition={{type: 'spring', stiffness: 220, damping: 28}}
              className={`h-full rounded-full ${
                overallStats.percent === 100
                  ? 'bg-[#059669]'
                  : 'bg-gradient-to-r from-[#10069F] via-[#1D4ED8] to-[#059669]'
              }`}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-500 tabular-nums">
            <span>
              {overallStats.total - overallStats.visited === 0 && overallStats.total > 0
                ? 'All teachers visited!'
                : `${overallStats.total - overallStats.visited} remaining`}
            </span>
            <span>{overallStats.percent}%</span>
          </div>
        </div>
      </section>

      {/* Quick Jump Pills (Multi-Child Navigation) */}
      {isMultiChild && (
        <nav
          aria-label="Quick jump to child"
          className="no-scrollbar mt-4 flex items-center gap-2 overflow-x-auto pb-1"
        >
          {childrenList.map((child, idx) => {
            const teachers = directory.teachersByClass[child.className] ?? [];
            const doneCount = teachers.reduce(
              (acc, t) => acc + (progressMap[getProgressKey(child.id, t.id)]?.done ? 1 : 0),
              0,
            );
            const isOpen = Boolean(openChildIds[child.id]);
            const displayName = child.studentName.trim() || `Child ${idx + 1}`;

            return (
              <button
                key={child.id}
                type="button"
                onClick={() => handleQuickJump(child.id)}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-bold whitespace-nowrap transition-all active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-[#10069F] ${
                  isOpen
                    ? 'border-[#10069F] bg-[#10069F] text-white shadow-sm shadow-[#10069F]/20'
                    : 'border-white/90 bg-white/80 text-slate-800 shadow-xs hover:border-[#10069F]/35'
                }`}
              >
                <span dir="auto" className="font-arabic max-w-[110px] truncate">
                  {displayName}
                </span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[11px] font-extrabold ${
                    isOpen ? 'bg-white/20 text-white' : 'bg-[#10069F]/10 text-[#10069F]'
                  }`}
                >
                  {child.className}
                </span>
                <span
                  className={`text-[11px] tabular-nums ${
                    isOpen ? 'text-blue-100' : 'text-slate-500'
                  }`}
                >
                  {doneCount}/{teachers.length}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Per-Child Sections / Collapsible Glass Accordions */}
      <div className="mt-4 space-y-4">
        {childrenList.map((child, idx) => {
          const allTeachers = directory.teachersByClass[child.className] ?? [];
          const doneCount = allTeachers.reduce(
            (acc, t) => acc + (progressMap[getProgressKey(child.id, t.id)]?.done ? 1 : 0),
            0,
          );
          const remainingCount = allTeachers.length - doneCount;
          const allDone = allTeachers.length > 0 && remainingCount === 0;

          const filterMode: FilterMode = filtersByChild[child.id] ?? 'all';
          const sortMode: SortMode = sortsByChild[child.id] ?? 'table';

          const isExpanded = isMultiChild ? Boolean(openChildIds[child.id]) : true;
          const displayName = child.studentName.trim() || `Child ${idx + 1}`;

          const visibleTeachers = sortTeachers(
            allTeachers.filter((t) => {
              const isDone = Boolean(progressMap[getProgressKey(child.id, t.id)]?.done);
              if (filterMode === 'done') return isDone;
              if (filterMode === 'remaining') return !isDone;
              return true;
            }),
            sortMode,
          );

          return (
            <section
              key={child.id}
              ref={(el) => {
                sectionRefs.current[child.id] = el;
              }}
              className="meis-glass scroll-mt-4 overflow-hidden rounded-3xl"
            >
              {/* Accordion Header (clickable when 2+ children, clean header when 1 child) */}
              {isMultiChild ? (
                <button
                  type="button"
                  onClick={() => toggleAccordion(child.id)}
                  aria-expanded={isExpanded}
                  className="flex min-h-[64px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-white/50 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#10069F] sm:px-5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        dir="auto"
                        className="font-arabic truncate text-base font-bold text-slate-900"
                      >
                        {displayName}
                      </h3>
                      <span className="inline-flex items-center rounded-lg bg-[#10069F]/10 px-2 py-0.5 text-xs font-extrabold text-[#10069F]">
                        {child.className}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${
                        allDone
                          ? 'bg-[#D1FAE5] text-[#065F46]'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {allDone && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                      <span>
                        {doneCount}/{allTeachers.length} Done
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-xl border border-[#10069F]/15 bg-white/90 px-2.5 py-1.5 text-[11px] font-bold text-[#10069F] whitespace-nowrap shadow-xs">
                      <span>{isExpanded ? 'Click to Close' : 'Click to Open'}</span>
                      <motion.span
                        animate={{rotate: isExpanded ? 180 : 0}}
                        transition={{duration: 0.2}}
                        className="inline-flex items-center"
                      >
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </motion.span>
                    </span>
                  </div>
                </button>
              ) : (
                <div className="flex items-center justify-between gap-3 border-b border-slate-200/60 px-4 py-3.5 sm:px-5">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <h3
                      dir="auto"
                      className="font-arabic truncate text-base font-bold text-slate-900"
                    >
                      {displayName}
                    </h3>
                    <span className="inline-flex items-center rounded-lg bg-[#10069F]/10 px-2.5 py-0.5 text-xs font-extrabold text-[#10069F]">
                      Class {child.className}
                    </span>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${
                      allDone ? 'bg-[#D1FAE5] text-[#065F46]' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {allDone && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                    <span>
                      {doneCount}/{allTeachers.length} Done
                    </span>
                  </span>
                </div>
              )}

              {/* Accordion Body */}
              <AnimatePresence initial={false}>
                {isExpanded && (
                  <motion.div
                    initial={isMultiChild ? {opacity: 0, height: 0} : false}
                    animate={{opacity: 1, height: 'auto'}}
                    exit={{opacity: 0, height: 0}}
                    transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
                    className="overflow-hidden"
                  >
                    <div
                      className={`px-3.5 pb-4 pt-3 sm:px-5 sm:pb-5 ${
                        isMultiChild ? 'border-t border-slate-200/60' : ''
                      }`}
                    >
                      {/* Filter Segmented Control + Sort Toggle */}
                      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                        {/* Filter Buttons */}
                        <div
                          role="group"
                          aria-label={`Filter teachers for ${displayName}`}
                          className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-200/60 p-1"
                        >
                          {(
                            [
                              {key: 'all', label: 'All', count: allTeachers.length},
                              {key: 'remaining', label: 'Remaining', count: remainingCount},
                              {key: 'done', label: 'Done', count: doneCount},
                            ] as const
                          ).map((tab) => {
                            const active = filterMode === tab.key;
                            return (
                              <button
                                key={tab.key}
                                type="button"
                                onClick={() =>
                                  setFiltersByChild((prev) => ({
                                    ...prev,
                                    [child.id]: tab.key,
                                  }))
                                }
                                aria-pressed={active}
                                className={`min-h-[40px] rounded-xl px-2.5 text-xs font-bold whitespace-nowrap tabular-nums transition-all focus-visible:outline-2 focus-visible:outline-[#10069F] ${
                                  active
                                    ? 'bg-white text-[#10069F] shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {tab.label} ({tab.count})
                              </button>
                            );
                          })}
                        </div>

                        {/* Sort Toggle Button */}
                        <button
                          type="button"
                          onClick={() =>
                            setSortsByChild((prev) => ({
                              ...prev,
                              [child.id]: sortMode === 'table' ? 'subject' : 'table',
                            }))
                          }
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white/85 px-3.5 text-xs font-semibold text-slate-700 whitespace-nowrap transition-colors hover:border-[#10069F]/35 hover:text-[#10069F] focus-visible:outline-2 focus-visible:outline-[#10069F]"
                        >
                          <ArrowUpDown className="h-3.5 w-3.5 text-[#10069F]" aria-hidden="true" />
                          <span>
                            Sort: {sortMode === 'table' ? 'By Table #' : 'By Subject'}
                          </span>
                        </button>
                      </div>

                      {/* Teacher Cards List */}
                      <div className="mt-3.5 space-y-3">
                        {visibleTeachers.length > 0 ? (
                          visibleTeachers.map((teacher) => {
                            const progressKey = getProgressKey(child.id, teacher.id);
                            const progress = progressMap[progressKey] ?? DEFAULT_PROGRESS;
                            return (
                              <TeacherCard
                                key={teacher.id}
                                teacher={teacher}
                                progress={progress}
                                onToggleDone={() => onToggleDone(child.id, teacher.id)}
                                onChangeNote={(note) =>
                                  onChangeNote(child.id, teacher.id, note)
                                }
                              />
                            );
                          })
                        ) : (
                          <div className="rounded-2xl border border-dashed border-slate-300/80 bg-white/55 px-4 py-8 text-center">
                            <p className="text-sm font-semibold text-slate-700">
                              {filterMode === 'remaining'
                                ? 'All teachers visited for this class!'
                                : filterMode === 'done'
                                  ? 'No teachers marked as done yet.'
                                  : 'No teachers found for this class.'}
                            </p>
                            {filterMode !== 'all' && (
                              <button
                                type="button"
                                onClick={() =>
                                  setFiltersByChild((prev) => ({
                                    ...prev,
                                    [child.id]: 'all',
                                  }))
                                }
                                className="mt-2.5 min-h-[40px] rounded-xl px-4 text-xs font-bold text-[#10069F] hover:bg-[#10069F]/8"
                              >
                                Show all teachers
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          );
        })}
      </div>

      {/* PDF Error Toast above Sticky Bar */}
      <AnimatePresence>
        {pdfError && (
          <motion.div
            initial={{opacity: 0, y: 12}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: 12}}
            role="alert"
            className="fixed bottom-22 inset-x-0 z-40 mx-auto max-w-2xl px-4 sm:px-6"
          >
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900 shadow-lg">
              <span>{pdfError}</span>
              <button
                type="button"
                onClick={onDismissPdfError}
                aria-label="Dismiss PDF error"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-700 hover:bg-rose-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sticky Bottom Glass Action Bar (Compact, <= 15% mobile height) */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-white/80 bg-white/82 px-4 pt-2.5 shadow-[0_-8px_30px_rgba(16,6,159,0.08)] backdrop-blur-xl sm:px-6">
        <div className="mx-auto max-w-2xl">
          <button
            type="button"
            disabled={isGeneratingPdf}
            onClick={onDownloadPdf}
            className="flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#0E058F] via-[#1512B8] to-[#1D4ED8] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#10069F]/25 transition-all hover:brightness-105 active:scale-[0.985] disabled:cursor-wait disabled:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10069F] sm:text-base"
          >
            {isGeneratingPdf ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span>Generating PDF Report...</span>
              </>
            ) : (
              <>
                <FileDown className="h-5 w-5" aria-hidden="true" />
                <span>Download Meeting Report (PDF)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
