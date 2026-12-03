import Papa from 'papaparse';

export const PARENT_SHEET_CSV_URL =
  'https://docs.google.com/spreadsheets/d/166TRSpVG0V3Wkgyd9jQGC0FeseZQtcKgpnUB-NuJBPI/export?format=csv&gid=0';

const PARENT_SHEET_CSV_FALLBACK_URL =
  'https://docs.google.com/spreadsheets/d/166TRSpVG0V3Wkgyd9jQGC0FeseZQtcKgpnUB-NuJBPI/gviz/tq?tqx=out:csv&gid=0';

export interface ParentStudentRecord {
  studentName: string;
  fatherMobile: string;
  mobileKey: string;
  grade: string;
}

export interface ParentDirectoryData {
  recordsByMobileKey: Record<string, ParentStudentRecord[]>;
  totalStudents: number;
  fetchedAt: Date;
}

interface NormalizedParentCsvRow {
  StudentName?: string;
  FatherMobile?: string;
  Grade?: string;
}

function normalizeParentHeader(rawHeader: string, index: number): string {
  const cleaned = rawHeader.trim().toLowerCase();
  if (cleaned === 'english name' || cleaned.includes('name')) return 'StudentName';
  if (cleaned === 'father mobile' || cleaned.includes('mobile') || cleaned.includes('phone')) {
    return 'FatherMobile';
  }
  if (cleaned === 'grade' || cleaned === 'class' || cleaned.startsWith('grade')) return 'Grade';

  const fallback = ['StudentName', 'FatherMobile', 'Grade'];
  return fallback[index] ?? rawHeader.trim();
}

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

/**
 * Converts Arabic-Indic / Eastern Arabic numerals to ASCII digits,
 * removes non-digits, and extracts the trailing 9 digits from the end.
 * This normalizes Saudi mobile formats such as:
 * 966574454865, 0574454865, 574454865, 9660574454865 -> "574454865".
 */
export function extractLast9Digits(raw: string): string | null {
  const ascii = raw
    .replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0));

  const digits = ascii.replace(/\D/g, '');
  if (digits.length < 9) {
    return null;
  }

  return digits.slice(-9);
}

async function fetchParentCsvText(signal?: AbortSignal): Promise<string> {
  const urls = [PARENT_SHEET_CSV_URL, PARENT_SHEET_CSV_FALLBACK_URL];
  let lastError: Error | null = null;

  for (const url of urls) {
    try {
      const response = await fetch(url, {
        method: 'GET',
        cache: 'no-store',
        signal,
      });

      if (!response.ok) {
        lastError = new Error(`Unable to load parent data (HTTP ${response.status}).`);
        continue;
      }

      const text = await response.text();
      if (text.trim()) {
        return text;
      }
      lastError = new Error('The parent data sheet returned empty data.');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      lastError = err instanceof Error ? err : new Error('Network error loading parent data.');
    }
  }

  throw lastError ?? new Error('Unable to load parent data.');
}

export async function fetchParentDirectory(signal?: AbortSignal): Promise<ParentDirectoryData> {
  const csvText = await fetchParentCsvText(signal);

  const parsed = Papa.parse<NormalizedParentCsvRow>(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header, index) => normalizeParentHeader(header, index),
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    throw new Error('Could not read the parent data sheet format.');
  }

  const recordsByMobileKey: Record<string, ParentStudentRecord[]> = {};
  const seenKeys = new Set<string>();
  let totalStudents = 0;

  for (const row of parsed.data) {
    const studentName = normalizeWhitespace(row.StudentName ?? '');
    const fatherMobile = normalizeWhitespace(row.FatherMobile ?? '');
    const grade = normalizeWhitespace(row.Grade ?? '');

    if (!studentName || !fatherMobile) {
      continue;
    }

    const mobileKey = extractLast9Digits(fatherMobile);
    if (!mobileKey) {
      continue;
    }

    const dedupeKey = `${mobileKey}||${studentName.toLowerCase()}||${grade.toLowerCase()}`;
    if (seenKeys.has(dedupeKey)) {
      continue;
    }
    seenKeys.add(dedupeKey);

    if (!recordsByMobileKey[mobileKey]) {
      recordsByMobileKey[mobileKey] = [];
    }

    recordsByMobileKey[mobileKey].push({
      studentName,
      fatherMobile,
      mobileKey,
      grade,
    });
    totalStudents += 1;
  }

  return {
    recordsByMobileKey,
    totalStudents,
    fetchedAt: new Date(),
  };
}

export function findStudentsByMobile(
  parentDirectory: ParentDirectoryData,
  mobileInput: string,
  validClasses: string[],
): ParentStudentRecord[] {
  const key = extractLast9Digits(mobileInput);
  if (!key) return [];

  const matches = parentDirectory.recordsByMobileKey[key] ?? [];
  if (matches.length === 0) return [];

  const classLookup = new Map<string, string>();
  for (const cls of validClasses) {
    classLookup.set(cls.trim().toLowerCase(), cls);
  }

  return matches.map((record) => {
    const normalizedGrade = record.grade.trim().toLowerCase();
    const matchedClass = classLookup.get(normalizedGrade) ?? '';
    return {
      ...record,
      grade: matchedClass || record.grade,
    };
  });
}
