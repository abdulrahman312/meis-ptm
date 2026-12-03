import {AnimatePresence, motion} from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  Minus,
  Plus,
  Users,
} from 'lucide-react';
import type {ChildProfile, DirectoryData} from '../types/ptm';

interface OnboardingSetupProps {
  directory: DirectoryData;
  childrenList: ChildProfile[];
  onChangeCount: (newCount: number) => void;
  onUpdateChild: (id: string, patch: Partial<Pick<ChildProfile, 'className' | 'studentName'>>) => void;
  onStartMeeting: () => void;
}

const PRESET_COUNTS = [1, 2, 3, 4] as const;
const MAX_CHILDREN = 10;

export function OnboardingSetup({
  directory,
  childrenList,
  onChangeCount,
  onUpdateChild,
  onStartMeeting,
}: OnboardingSetupProps) {
  const count = childrenList.length;
  const isFivePlus = count >= 5;
  const allClassesSelected = count > 0 && childrenList.every((c) => c.className.trim().length > 0);
  const missingCount = childrenList.filter((c) => !c.className.trim()).length;

  return (
    <motion.section
      initial={{opacity: 0, y: 12}}
      animate={{opacity: 1, y: 0}}
      transition={{duration: 0.25, ease: [0.16, 1, 0.3, 1]}}
      className="mx-auto mt-5 w-full max-w-2xl px-4 sm:mt-6 sm:px-6"
    >
      <div className="meis-glass-strong rounded-3xl p-5 sm:p-7">
        {/* Section Heading */}
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
            How many children are you meeting teachers for?
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Select your children&apos;s classes directly to view every teacher and table number.
          </p>
        </div>

        {/* Child Count Selector */}
        <div
          role="group"
          aria-label="Number of children"
          className="mt-5 grid grid-cols-5 gap-2 sm:gap-2.5"
        >
          {PRESET_COUNTS.map((num) => {
            const active = count === num;
            return (
              <button
                key={num}
                type="button"
                onClick={() => onChangeCount(num)}
                aria-pressed={active}
                className={`min-h-[48px] rounded-2xl text-base font-bold tabular-nums transition-all active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10069F] ${
                  active
                    ? 'bg-gradient-to-br from-[#10069F] to-[#1D4ED8] text-white shadow-md shadow-[#10069F]/25'
                    : 'border border-slate-200/90 bg-white/85 text-slate-800 hover:border-[#10069F]/35 hover:bg-blue-50/50'
                }`}
              >
                {num}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => onChangeCount(isFivePlus ? count : 5)}
            aria-pressed={isFivePlus}
            className={`min-h-[48px] rounded-2xl text-base font-bold tabular-nums transition-all active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10069F] ${
              isFivePlus
                ? 'bg-gradient-to-br from-[#10069F] to-[#1D4ED8] text-white shadow-md shadow-[#10069F]/25'
                : 'border border-slate-200/90 bg-white/85 text-slate-800 hover:border-[#10069F]/35 hover:bg-blue-50/50'
            }`}
          >
            5+
          </button>
        </div>

        {/* Stepper when 5+ is selected */}
        <AnimatePresence initial={false}>
          {isFivePlus && (
            <motion.div
              initial={{opacity: 0, height: 0}}
              animate={{opacity: 1, height: 'auto'}}
              exit={{opacity: 0, height: 0}}
              transition={{duration: 0.2}}
              className="overflow-hidden"
            >
              <div className="mt-3 flex items-center justify-between rounded-2xl border border-[#10069F]/15 bg-blue-50/60 px-4 py-2.5">
                <span className="text-sm font-semibold text-slate-800">
                  Total Children
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onChangeCount(Math.max(5, count - 1))}
                    disabled={count <= 5}
                    aria-label="Decrease number of children"
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-800 shadow-xs transition-colors hover:bg-slate-50 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[#10069F]"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="min-w-[2ch] text-center text-base font-bold text-[#10069F] tabular-nums">
                    {count}
                  </span>
                  <button
                    type="button"
                    onClick={() => onChangeCount(Math.min(MAX_CHILDREN, count + 1))}
                    disabled={count >= MAX_CHILDREN}
                    aria-label="Increase number of children"
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-800 shadow-xs transition-colors hover:bg-slate-50 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[#10069F]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Per-Child Class Selection Cards */}
        <div className="mt-6 space-y-3.5">
          <AnimatePresence initial={false}>
            {childrenList.map((child, idx) => {
              const teacherCount = child.className
                ? (directory.teachersByClass[child.className]?.length ?? 0)
                : 0;

              return (
                <motion.div
                  key={child.id}
                  layout="position"
                  initial={{opacity: 0, y: 8}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0, scale: 0.98}}
                  transition={{duration: 0.2}}
                  className="rounded-2xl border border-slate-200/85 bg-white/80 p-4 shadow-xs"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#10069F]/10 text-xs font-bold text-[#10069F] tabular-nums">
                        {idx + 1}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900">
                        Child {idx + 1}
                      </h3>
                    </div>

                    {child.className ? (
                      <span className="text-xs font-semibold text-[#10069F] tabular-nums">
                        {teacherCount} {teacherCount === 1 ? 'teacher' : 'teachers'}
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-slate-500">
                        Class required
                      </span>
                    )}
                  </div>

                  {/* Direct Class Selector (Grouped Optgroups, NO Division Gate) */}
                  <div className="space-y-2.5">
                    <div className="relative">
                      <label htmlFor={`class-select-${child.id}`} className="sr-only">
                        Select class for Child {idx + 1}
                      </label>
                      <select
                        id={`class-select-${child.id}`}
                        value={child.className}
                        onChange={(e) =>
                          onUpdateChild(child.id, {className: e.target.value})
                        }
                        className={`min-h-[48px] w-full appearance-none rounded-xl border bg-white pl-3.5 pr-10 text-sm font-semibold transition-colors focus:border-[#10069F] focus:outline-none focus:ring-2 focus:ring-[#10069F]/20 ${
                          child.className
                            ? 'border-[#10069F]/35 text-slate-900'
                            : 'border-slate-300 text-slate-500'
                        }`}
                      >
                        <option value="">Select Class (e.g., 4C, 7C, 11D, AP Focus)...</option>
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
                        className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                      />
                    </div>

                    {/* Optional Student Name Input */}
                    <div>
                      <label htmlFor={`student-name-${child.id}`} className="sr-only">
                        Student Name for Child {idx + 1} (Optional)
                      </label>
                      <input
                        id={`student-name-${child.id}`}
                        type="text"
                        dir="auto"
                        value={child.studentName}
                        onChange={(e) =>
                          onUpdateChild(child.id, {studentName: e.target.value})
                        }
                        placeholder="Student Name (Optional — for PDF report)"
                        autoComplete="off"
                        className="font-arabic min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50/75 px-3.5 text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-[#10069F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10069F]/20"
                      />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Primary CTA */}
        <div className="mt-6">
          <button
            type="button"
            disabled={!allClassesSelected}
            onClick={onStartMeeting}
            className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#0E058F] via-[#1512B8] to-[#1D4ED8] px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-[#10069F]/25 transition-all hover:brightness-105 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10069F]"
          >
            <span>View Teachers &amp; Tables</span>
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="mt-3 flex items-center justify-between gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span className="tabular-nums">
                {directory.allClasses.length} classes loaded live
              </span>
            </span>
            {!allClassesSelected && (
              <span className="font-medium text-amber-800">
                Select {missingCount === 1 ? '1 remaining class' : `${missingCount} remaining classes`}
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.section>
  );
}
