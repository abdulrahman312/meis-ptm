import {useState, type FormEvent} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Minus,
  Phone,
  Plus,
  RotateCcw,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  extractLast9Digits,
  findStudentsByMobile,
  type ParentDirectoryData,
  type ParentStudentRecord,
} from '../services/parentSheetService';
import type {ChildProfile, DirectoryData} from '../types/ptm';

export type MobileSearchStatus = 'idle' | 'found' | 'not_found' | 'sheet_error';

interface OnboardingSetupProps {
  directory: DirectoryData;
  childrenList: ChildProfile[];
  searchMobile: string;
  searchStatus: MobileSearchStatus;
  onChangeSearchMobile: (value: string) => void;
  onEnsureParentDirectory: () => Promise<ParentDirectoryData>;
  onSearchFound: (records: ParentStudentRecord[]) => void;
  onSearchNotFound: (status?: 'not_found' | 'sheet_error') => void;
  onResetSearch: () => void;
  onChangeCount: (newCount: number) => void;
  onUpdateChild: (id: string, patch: Partial<Pick<ChildProfile, 'className' | 'studentName'>>) => void;
  onStartMeeting: () => void;
}

const PRESET_COUNTS = [1, 2, 3, 4] as const;
const MAX_CHILDREN = 10;

export function OnboardingSetup({
  directory,
  childrenList,
  searchMobile,
  searchStatus,
  onChangeSearchMobile,
  onEnsureParentDirectory,
  onSearchFound,
  onSearchNotFound,
  onResetSearch,
  onChangeCount,
  onUpdateChild,
  onStartMeeting,
}: OnboardingSetupProps) {
  const [isSearching, setIsSearching] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const count = childrenList.length;
  const isFivePlus = count >= 5;
  const allClassesSelected = count > 0 && childrenList.every((c) => c.className.trim().length > 0);
  const missingCount = childrenList.filter((c) => !c.className.trim()).length;

  const showManualEntry = searchStatus === 'not_found' || searchStatus === 'sheet_error';
  const showFoundSection = searchStatus === 'found';

  const handleSearchSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setValidationError(null);

    const last9 = extractLast9Digits(searchMobile);
    if (!last9) {
      setValidationError(
        'Please enter at least 9 digits of the registered mobile number (e.g. 05XXXXXXXX or 5XXXXXXXX).',
      );
      return;
    }

    setIsSearching(true);
    try {
      const parentDir = await onEnsureParentDirectory();
      const matches = findStudentsByMobile(parentDir, searchMobile, directory.allClasses);
      if (matches.length > 0) {
        onSearchFound(matches);
      } else {
        onSearchNotFound('not_found');
      }
    } catch {
      onSearchNotFound('sheet_error');
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <motion.section
      initial={{opacity: 0, y: 12}}
      animate={{opacity: 1, y: 0}}
      transition={{duration: 0.25, ease: [0.16, 1, 0.3, 1]}}
      className="mx-auto mt-5 w-full max-w-2xl px-4 sm:mt-6 sm:px-6"
    >
      <div className="meis-glass-strong rounded-3xl p-5 sm:p-7">
        {/* Step 1: Father Mobile Lookup */}
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
            Find Your Children by Father Mobile Number
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Enter the registered father mobile number
          </p>
        </div>

        <form onSubmit={(e) => void handleSearchSubmit(e)} className="mt-4">
          <label htmlFor="father-mobile-input" className="sr-only">
            Registered Father Mobile Number
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Phone
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400"
              />
              <input
                id="father-mobile-input"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                dir="ltr"
                value={searchMobile}
                onChange={(e) => {
                  onChangeSearchMobile(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="e.g. 0574454865 or 966574454865"
                className="min-h-[50px] w-full rounded-2xl border border-slate-300 bg-white pl-10 pr-4 text-base font-semibold tracking-wide text-slate-900 placeholder:text-sm placeholder:font-normal placeholder:text-slate-400 focus:border-[#10069F] focus:outline-none focus:ring-2 focus:ring-[#10069F]/20"
              />
            </div>

            <button
              type="submit"
              disabled={isSearching}
              className="inline-flex min-h-[50px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#0E058F] via-[#1512B8] to-[#1D4ED8] px-6 py-3 text-sm font-bold text-white shadow-md shadow-[#10069F]/20 transition-all hover:brightness-105 active:scale-[0.98] disabled:cursor-wait disabled:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10069F] sm:text-base"
            >
              {isSearching ? (
                <>
                  <Loader2 className="h-4.5 w-4.5 animate-spin" aria-hidden="true" />
                  <span>Searching...</span>
                </>
              ) : (
                <>
                  <Search className="h-4.5 w-4.5" aria-hidden="true" />
                  <span>Search</span>
                </>
              )}
            </button>
          </div>

          {validationError && (
            <p role="alert" className="mt-2.5 text-xs font-semibold text-rose-700">
              {validationError}
            </p>
          )}
        </form>

        {/* Found State: Pre-filled Children & Direct CTA */}
        <AnimatePresence initial={false}>
          {showFoundSection && (
            <motion.div
              key="found-section"
              initial={{opacity: 0, y: 8}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -6}}
              transition={{duration: 0.22}}
              className="mt-6 border-t border-slate-200/80 pt-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/85 px-4 py-3 text-emerald-950">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#059669]" aria-hidden="true" />
                  <p className="text-sm font-bold">
                    Found {childrenList.length}{' '}
                    {childrenList.length === 1 ? 'child' : 'children'} registered to this number
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onResetSearch}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-100/80 focus-visible:outline-2 focus-visible:outline-[#059669]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {childrenList.map((child, idx) => {
                  const teacherCount = child.className
                    ? (directory.teachersByClass[child.className]?.length ?? 0)
                    : 0;
                  const isKnownClass =
                    child.className.trim().length > 0 &&
                    directory.allClasses.includes(child.className);

                  return (
                    <div
                      key={child.id}
                      className="rounded-2xl border border-emerald-200/80 bg-white/90 p-4 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#10069F]/10 text-xs font-bold text-[#10069F] tabular-nums">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p
                              dir="auto"
                              className="font-arabic truncate text-sm font-bold text-slate-900 sm:text-base"
                            >
                              {child.studentName || `Child ${idx + 1}`}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1 rounded-lg bg-[#10069F] px-2.5 py-0.5 text-xs font-extrabold text-white">
                                <UserCheck className="h-3 w-3" aria-hidden="true" />
                                Class {child.className || 'Not Assigned'}
                              </span>
                              {isKnownClass && (
                                <span className="text-xs font-semibold text-[#10069F] tabular-nums">
                                  {teacherCount} {teacherCount === 1 ? 'teacher' : 'teachers'}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {!isKnownClass && (
                        <div className="mt-3">
                          <label htmlFor={`found-class-select-${child.id}`} className="sr-only">
                            Select class for {child.studentName || `Child ${idx + 1}`}
                          </label>
                          <div className="relative">
                            <select
                              id={`found-class-select-${child.id}`}
                              value={child.className}
                              onChange={(e) =>
                                onUpdateChild(child.id, {className: e.target.value})
                              }
                              className="min-h-[46px] w-full appearance-none rounded-xl border border-amber-300 bg-white pl-3.5 pr-10 text-sm font-semibold text-slate-900 focus:border-[#10069F] focus:outline-none focus:ring-2 focus:ring-[#10069F]/20"
                            >
                              <option value="">Select Class Section...</option>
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
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-5">
                <button
                  type="button"
                  disabled={!allClassesSelected}
                  onClick={onStartMeeting}
                  className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#0E058F] via-[#1512B8] to-[#1D4ED8] px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-[#10069F]/25 transition-all hover:brightness-105 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10069F]"
                >
                  <span>View Teachers &amp; Tables</span>
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Not Found / Fallback: Manual Child Count & Class Selection */}
        <AnimatePresence initial={false}>
          {showManualEntry && (
            <motion.div
              key="manual-section"
              initial={{opacity: 0, y: 8}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -6}}
              transition={{duration: 0.22}}
              className="mt-6 border-t border-slate-200/80 pt-5"
            >
              <div
                role="status"
                className="mb-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs leading-relaxed text-amber-950"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                <p>
                  {searchStatus === 'sheet_error'
                    ? 'Unable to reach the parent records sheet right now. You can enter your children’s details manually below.'
                    : 'This mobile number was not found in the parent records. You can try another number above, or enter your children’s details manually below.'}
                </p>
              </div>

              {/* Manual Section Heading */}
              <div>
                <h3 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                  Select the number of childer you have:
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Enter each child&apos;s name and select their class section.
                </p>
              </div>

              {/* Child Count Selector */}
              <div
                role="group"
                aria-label="Number of children"
                className="mt-4 grid grid-cols-5 gap-2 sm:gap-2.5"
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
              <div className="mt-5 space-y-3.5">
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
                            <h4 className="text-sm font-bold text-slate-900">
                              Child {idx + 1}
                            </h4>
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

                        <div className="space-y-2.5">
                          <div>
                            <label htmlFor={`student-name-${child.id}`} className="sr-only">
                              Student Name for Child {idx + 1}
                            </label>
                            <input
                              id={`student-name-${child.id}`}
                              type="text"
                              dir="auto"
                              value={child.studentName}
                              onChange={(e) =>
                                onUpdateChild(child.id, {studentName: e.target.value})
                              }
                              placeholder="Child Name (e.g., Omar Ahmed)"
                              autoComplete="off"
                              className="font-arabic min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50/75 px-3.5 text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-[#10069F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10069F]/20"
                            />
                          </div>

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
                              <option value="">
                                Select Class (e.g., 4C, 7C, 11D, AP Focus)...
                              </option>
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
                      Select{' '}
                      {missingCount === 1
                        ? '1 remaining class'
                        : `${missingCount} remaining classes`}
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Subtle footer status when idle */}
        {searchStatus === 'idle' && (
          <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-500">
            <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span className="tabular-nums">
              {directory.allClasses.length} classes loaded live
            </span>
          </div>
        )}
      </div>
    </motion.section>
  );
}
