import Papa from 'papaparse';
import type {ClassGroup, DirectoryData, SortMode, TeacherEntry} from '../types/ptm';

export const SHEET_CSV_URL =
  'https://docs.google.com/spreadsheets/d/1hU7dHuHJJ54CTDeiUdkXh8ezlu8EeuaLFv1fRV6Inwg/export?format=csv&gid=0';

const SHEET_CSV_FALLBACK_URL =
  'https://docs.google.com/spreadsheets/d/1hU7dHuHJJ54CTDeiUdkXh8ezlu8EeuaLFv1fRV6Inwg/gviz/tq?tqx=out:csv&gid=0';

interface NormalizedCsvRow {
  Class?: string;
  Teacher?: string;
  Subject?: string;
  Table?: string;
}

function normalizeHeaderName(rawHeader: string, index: number): string {
  const cleaned = rawHeader.trim().toLowerCase();
  if (cleaned === 'class' || cleaned.startsWith('class ')) return 'Class';
  if (cleaned === 'teacher' || cleaned.startsWith('teacher')) return 'Teacher';
  if (cleaned === 'subject' || cleaned.startsWith('subject')) return 'Subject';
  if (cleaned === 'table' || cleaned.startsWith('table')) return 'Table';

  // Positional fallback for standard 4-column layout
  const fallback = ['Class', 'Teacher', 'Subject', 'Table'];
  return fallback[index] ?? rawHeader.trim();
}

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function extractLeadingGrade(className: string): number | null {
  const match = className.match(/^(\d+)/);
  if (!match) return null;
  const num = Number.parseInt(match[1], 10);
  return Number.isNaN(num) ? null : num;
}

export function compareClassNames(a: string, b: string): number {
  const gradeA = extractLeadingGrade(a);
  const gradeB = extractLeadingGrade(b);

  if (gradeA !== null && gradeB !== null) {
    if (gradeA !== gradeB) return gradeA - gradeB;
    return a.localeCompare(b, undefined, {numeric: true, sensitivity: 'base'});
  }
  if (gradeA !== null) return -1;
  if (gradeB !== null) return 1;

  return a.localeCompare(b, undefined, {numeric: true, sensitivity: 'base'});
}

function buildClassGroups(sortedClasses: string[]): ClassGroup[] {
  const groupMap = new Map<string, ClassGroup>();

  for (const cls of sortedClasses) {
    const grade = extractLeadingGrade(cls);
    const label = grade !== null ? `Grade ${grade}` : 'AP Focus Tracks';
    const order = grade !== null ? grade : 100;

    let group = groupMap.get(label);
    if (!group) {
      group = {label, order, classes: []};
      groupMap.set(label, group);
    }
    group.classes.push(cls);
  }

  return Array.from(groupMap.values()).sort((a, b) => a.order - b.order);
}

interface ParsedTableRank {
  bucket: number; // 0 = pure numeric, 1 = string with number (e.g. Elementary - 15), 2 = other text, 3 = TBA
  prefix: string;
  num: number;
  raw: string;
}

function getTableRank(table: string, isTba: boolean): ParsedTableRank {
  if (isTba || !table || table.toUpperCase() === 'TBA') {
    return {bucket: 3, prefix: '', num: Number.MAX_SAFE_INTEGER, raw: 'TBA'};
  }

  const trimmed = table.trim();
  if (/^\d+$/.test(trimmed)) {
    return {
      bucket: 0,
      prefix: '',
      num: Number.parseInt(trimmed, 10),
      raw: trimmed,
    };
  }

  const mixedMatch = trimmed.match(/^(.*?)(\d+)\s*$/);
  if (mixedMatch) {
    return {
      bucket: 1,
      prefix: mixedMatch[1].trim().toLowerCase(),
      num: Number.parseInt(mixedMatch[2], 10),
      raw: trimmed,
    };
  }

  return {
    bucket: 2,
    prefix: trimmed.toLowerCase(),
    num: Number.MAX_SAFE_INTEGER,
    raw: trimmed,
  };
}

export function compareTables(a: TeacherEntry, b: TeacherEntry): number {
  const rankA = getTableRank(a.table, a.isTableTba);
  const rankB = getTableRank(b.table, b.isTableTba);

  if (rankA.bucket !== rankB.bucket) return rankA.bucket - rankB.bucket;
  if (rankA.prefix !== rankB.prefix) {
    return rankA.prefix.localeCompare(rankB.prefix, undefined, {sensitivity: 'base'});
  }
  if (rankA.num !== rankB.num) return rankA.num - rankB.num;

  return a.teacherName.localeCompare(b.teacherName, undefined, {sensitivity: 'base'});
}

export function sortTeachers(teachers: TeacherEntry[], sortMode: SortMode): TeacherEntry[] {
  const copy = [...teachers];
  if (sortMode === 'subject') {
    return copy.sort((a, b) => {
      const subA = a.subjects.join(', ');
      const subB = b.subjects.join(', ');
      const cmp = subA.localeCompare(subB, undefined, {sensitivity: 'base'});
      if (cmp !== 0) return cmp;
      return a.teacherName.localeCompare(b.teacherName, undefined, {sensitivity: 'base'});
    });
  }
  return copy.sort(compareTables);
}

export interface TableBadgeInfo {
  isTba: boolean;
  /** Optional building/division section name (e.g., "Elementary" from "Elementary - 17") */
  section: string | null;
  /** Table number or label (e.g., "17" or "TBA") */
  tableNumber: string;
  isNumeric: boolean;
}

export function parseTableBadgeInfo(table: string, isTba: boolean): TableBadgeInfo {
  if (isTba || !table || table.trim().toUpperCase() === 'TBA') {
    return {isTba: true, section: null, tableNumber: 'TBA', isNumeric: false};
  }

  const trimmed = table.trim();
  if (/^\d+$/.test(trimmed)) {
    return {isTba: false, section: null, tableNumber: trimmed, isNumeric: true};
  }

  // Handle section-prefixed tables like "Elementary - 17" or "Elementary-15"
  const sectionMatch = trimmed.match(/^(.+?)\s*[-–—]\s*(\d+)\s*$/);
  if (sectionMatch) {
    return {
      isTba: false,
      section: sectionMatch[1].trim(),
      tableNumber: sectionMatch[2].trim(),
      isNumeric: true,
    };
  }

  return {isTba: false, section: null, tableNumber: trimmed, isNumeric: false};
}

async function fetchCsvText(signal?: AbortSignal): Promise<string> {
  const urls = [SHEET_CSV_URL, SHEET_CSV_FALLBACK_URL];
  let lastError: Error | null = null;

  for (const url of urls) {
    try {
      const response = await fetch(url, {
        method: 'GET',
        cache: 'no-store',
        signal,
      });

      if (!response.ok) {
        lastError = new Error(`Unable to load meeting directory (HTTP ${response.status}).`);
        continue;
      }

      const text = await response.text();
      if (text.trim()) {
        return text;
      }
      lastError = new Error('The meeting directory returned empty data.');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      lastError = err instanceof Error ? err : new Error('Network error loading directory.');
    }
  }

  throw lastError ?? new Error('Unable to load meeting directory.');
}

export async function fetchPtmDirectory(signal?: AbortSignal): Promise<DirectoryData> {
  const csvText = await fetchCsvText(signal);

  const parsed = Papa.parse<NormalizedCsvRow>(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header, index) => normalizeHeaderName(header, index),
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    throw new Error('Could not read the meeting directory format.');
  }

  // Group by (Class, normalized Teacher, normalized Table) to merge multi-subject teachers and remove duplicates
  const groupedMap = new Map<
    string,
    {
      className: string;
      teacherName: string;
      table: string;
      isTableTba: boolean;
      subjects: string[];
      subjectSet: Set<string>;
    }
  >();

  let lastSeenClass = '';

  for (const row of parsed.data) {
    const rawClass = normalizeWhitespace(row.Class ?? '');
    const rawTeacher = normalizeWhitespace(row.Teacher ?? '');
    const rawSubject = normalizeWhitespace(row.Subject ?? '');
    const rawTable = normalizeWhitespace(row.Table ?? '');

    if (rawClass) {
      lastSeenClass = rawClass;
    }

    // Ignore class divider rows and blank rows where Teacher is empty
    if (!rawTeacher) {
      continue;
    }

    const effectiveClass = rawClass || lastSeenClass;
    if (!effectiveClass) {
      continue;
    }

    const isTableTba = rawTable.length === 0;
    const displayTable = isTableTba ? 'TBA' : rawTable;

    const dedupeKey = [
      effectiveClass.toLowerCase(),
      rawTeacher.toLowerCase(),
      displayTable.toLowerCase(),
    ].join('||');

    let entry = groupedMap.get(dedupeKey);
    if (!entry) {
      entry = {
        className: effectiveClass,
        teacherName: rawTeacher,
        table: displayTable,
        isTableTba,
        subjects: [],
        subjectSet: new Set<string>(),
      };
      groupedMap.set(dedupeKey, entry);
    }

    if (rawSubject) {
      const normalizedSub = rawSubject.toLowerCase();
      if (!entry.subjectSet.has(normalizedSub)) {
        entry.subjectSet.add(normalizedSub);
        entry.subjects.push(rawSubject);
      }
    }
  }

  const teachersByClass: Record<string, TeacherEntry[]> = {};
  let totalAssignments = 0;

  for (const [key, item] of groupedMap.entries()) {
    const teacherEntry: TeacherEntry = {
      id: key,
      className: item.className,
      teacherName: item.teacherName,
      subjects: item.subjects.length > 0 ? item.subjects : ['General'],
      table: item.table,
      isTableTba: item.isTableTba,
    };

    if (!teachersByClass[item.className]) {
      teachersByClass[item.className] = [];
    }
    teachersByClass[item.className].push(teacherEntry);
    totalAssignments += 1;
  }

  const allClasses = Object.keys(teachersByClass).sort(compareClassNames);

  if (allClasses.length === 0) {
    throw new Error('No classes or teachers were found in the directory.');
  }

  // Pre-sort each class by Table # as the default presentation order
  for (const cls of allClasses) {
    teachersByClass[cls] = sortTeachers(teachersByClass[cls], 'table');
  }

  const classGroups = buildClassGroups(allClasses);

  return {
    teachersByClass,
    allClasses,
    classGroups,
    totalAssignments,
    fetchedAt: new Date(),
  };
}
