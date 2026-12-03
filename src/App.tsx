import {useCallback, useEffect, useState} from 'react';
import {MotionConfig} from 'framer-motion';
import {EditChildrenModal} from './components/EditChildrenModal';
import {Footer} from './components/Footer';
import {Header} from './components/Header';
import {LoadingState} from './components/LoadingState';
import {MeetingDashboard} from './components/MeetingDashboard';
import {OnboardingSetup, type MobileSearchStatus} from './components/OnboardingSetup';
import {
  fetchParentDirectory,
  type ParentDirectoryData,
  type ParentStudentRecord,
} from './services/parentSheetService';
import {fetchPtmDirectory} from './services/sheetService';
import {
  getProgressKey,
  type ChildProfile,
  type DirectoryData,
  type TeacherProgress,
} from './types/ptm';
import {generateMeetingPdf} from './utils/pdfExport';

type AppStep = 'setup' | 'dashboard';

let childSeq = 1;
function createChildProfile(className = '', studentName = ''): ChildProfile {
  childSeq += 1;
  return {
    id: `child-${childSeq}`,
    className,
    studentName,
  };
}

export default function App() {
  const [directory, setDirectory] = useState<DirectoryData | null>(null);
  const [parentDirectory, setParentDirectory] = useState<ParentDirectoryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [step, setStep] = useState<AppStep>('setup');
  const [searchMobile, setSearchMobile] = useState('');
  const [searchStatus, setSearchStatus] = useState<MobileSearchStatus>('idle');
  const [childrenList, setChildrenList] = useState<ChildProfile[]>(() => [
    {id: 'child-1', className: '', studentName: ''},
  ]);
  const [progressMap, setProgressMap] = useState<Record<string, TeacherProgress>>({});

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const loadDirectory = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setLoadError(null);
    try {
      const [dirResult, parentResult] = await Promise.allSettled([
        fetchPtmDirectory(signal),
        fetchParentDirectory(signal),
      ]);

      if (dirResult.status === 'rejected') {
        throw dirResult.reason;
      }

      setDirectory(dirResult.value);

      if (parentResult.status === 'fulfilled') {
        setParentDirectory(parentResult.value);
      } else {
        setParentDirectory(null);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to connect to the live MEIS meeting directory.';
      setLoadError(message);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadDirectory(controller.signal);
    return () => controller.abort();
  }, [loadDirectory]);

  // Accidental refresh & tab-close data-loss warning once setup has started or dashboard is open
  const hasUnsavedSession =
    step === 'dashboard' ||
    childrenList.some((c) => c.className.trim().length > 0 || c.studentName.trim().length > 0) ||
    Object.values(progressMap).some((p) => p.done || p.note.trim().length > 0);

  useEffect(() => {
    if (!hasUnsavedSession) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedSession]);

  const handleChangeChildCount = useCallback((newCount: number) => {
    setChildrenList((prev) => {
      if (newCount === prev.length) return prev;
      if (newCount < prev.length) {
        return prev.slice(0, newCount);
      }
      const next = [...prev];
      while (next.length < newCount) {
        next.push(createChildProfile());
      }
      return next;
    });
  }, []);

  const handleUpdateChild = useCallback(
    (id: string, patch: Partial<Pick<ChildProfile, 'className' | 'studentName'>>) => {
      setChildrenList((prev) =>
        prev.map((item) => (item.id === id ? {...item, ...patch} : item)),
      );
    },
    [],
  );

  const handleSearchFound = useCallback((records: ParentStudentRecord[]) => {
    const prefilled = records.map((rec) =>
      createChildProfile(rec.grade, rec.studentName),
    );
    setChildrenList(prefilled.length > 0 ? prefilled : [createChildProfile()]);
    setProgressMap({});
    setSearchStatus('found');
  }, []);

  const handleSearchNotFound = useCallback((status: 'not_found' | 'sheet_error' = 'not_found') => {
    setChildrenList([createChildProfile()]);
    setProgressMap({});
    setSearchStatus(status);
  }, []);

  const handleResetSearch = useCallback(() => {
    setSearchMobile('');
    setSearchStatus('idle');
    setChildrenList([createChildProfile()]);
    setProgressMap({});
  }, []);

  const handleEnsureParentDirectory = useCallback(async (): Promise<ParentDirectoryData> => {
    if (parentDirectory) return parentDirectory;
    const loaded = await fetchParentDirectory();
    setParentDirectory(loaded);
    return loaded;
  }, [parentDirectory]);

  const handleStartMeeting = useCallback(() => {
    setStep('dashboard');
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const handleToggleDone = useCallback((childId: string, teacherId: string) => {
    const key = getProgressKey(childId, teacherId);
    setProgressMap((prev) => {
      const current = prev[key] ?? {done: false, note: ''};
      return {
        ...prev,
        [key]: {...current, done: !current.done},
      };
    });
  }, []);

  const handleChangeNote = useCallback(
    (childId: string, teacherId: string, note: string) => {
      const key = getProgressKey(childId, teacherId);
      setProgressMap((prev) => {
        const current = prev[key] ?? {done: false, note: ''};
        return {
          ...prev,
          [key]: {...current, note},
        };
      });
    },
    [],
  );

  const handleSaveEditedChildren = useCallback(
    (updatedChildren: ChildProfile[]) => {
      // Preserve progress for children whose ID and className stayed the same;
      // clear progress for removed children or children whose class changed.
      const prevClassById = new Map(childrenList.map((c) => [c.id, c.className]));
      const validKeptIds = new Set(
        updatedChildren
          .filter((c) => prevClassById.get(c.id) === c.className)
          .map((c) => c.id),
      );

      setProgressMap((prev) => {
        const cleaned: Record<string, TeacherProgress> = {};
        for (const [key, value] of Object.entries(prev)) {
          const [childId] = key.split('::');
          if (validKeptIds.has(childId)) {
            cleaned[key] = value;
          }
        }
        return cleaned;
      });

      setChildrenList(updatedChildren);
      setEditModalOpen(false);
    },
    [childrenList],
  );

  const handleResetToSetup = useCallback(() => {
    setEditModalOpen(false);
    setStep('setup');
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const handleDownloadPdf = useCallback(async () => {
    if (!directory || isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    setPdfError(null);
    try {
      await generateMeetingPdf({
        directory,
        childrenList,
        progressMap,
      });
    } catch {
      setPdfError('Could not generate the PDF report. Please try again.');
    } finally {
      setIsGeneratingPdf(false);
    }
  }, [directory, isGeneratingPdf, childrenList, progressMap]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="meis-canvas flex min-h-dvh flex-col">
        <Header />

        <main className="flex-1">
          {loading || loadError || !directory ? (
            <LoadingState error={loadError} onRetry={() => void loadDirectory()} />
          ) : step === 'setup' ? (
            <OnboardingSetup
              directory={directory}
              childrenList={childrenList}
              searchMobile={searchMobile}
              searchStatus={searchStatus}
              onChangeSearchMobile={setSearchMobile}
              onEnsureParentDirectory={handleEnsureParentDirectory}
              onSearchFound={handleSearchFound}
              onSearchNotFound={handleSearchNotFound}
              onResetSearch={handleResetSearch}
              onChangeCount={handleChangeChildCount}
              onUpdateChild={handleUpdateChild}
              onStartMeeting={handleStartMeeting}
            />
          ) : (
            <MeetingDashboard
              directory={directory}
              childrenList={childrenList}
              progressMap={progressMap}
              onToggleDone={handleToggleDone}
              onChangeNote={handleChangeNote}
              onOpenEditChildren={() => setEditModalOpen(true)}
              onDownloadPdf={() => void handleDownloadPdf()}
              isGeneratingPdf={isGeneratingPdf}
              pdfError={pdfError}
              onDismissPdfError={() => setPdfError(null)}
            />
          )}
        </main>

        <div className={step === 'dashboard' ? 'pb-20' : ''}>
          <Footer />
        </div>

        {directory && (
          <EditChildrenModal
            open={editModalOpen}
            directory={directory}
            currentChildren={childrenList}
            onClose={() => setEditModalOpen(false)}
            onSave={handleSaveEditedChildren}
            onResetToSetup={handleResetToSetup}
          />
        )}
      </div>
    </MotionConfig>
  );
}
