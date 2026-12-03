import html2canvas from 'html2canvas';
import {jsPDF} from 'jspdf';
import {ATAA_LOGO_URL} from '../components/Footer';
import {MEIS_LOGO_URL} from '../components/Header';
import {parseTableBadgeInfo, sortTeachers} from '../services/sheetService';
import {
  getProgressKey,
  type ChildProfile,
  type DirectoryData,
  type TeacherEntry,
  type TeacherProgress,
} from '../types/ptm';

interface PdfExportInput {
  directory: DirectoryData;
  childrenList: ChildProfile[];
  progressMap: Record<string, TeacherProgress>;
}

interface ChildReportRow {
  table: string;
  isTableTba: boolean;
  teacherName: string;
  subjectsText: string;
  done: boolean;
  note: string;
}

const PAGE_WIDTH_PX = 794; // A4 width at 96 DPI
const PAGE_HEIGHT_PX = 1123; // A4 height at 96 DPI
const PAGE_PAD_X = 36;
const PAGE_PAD_Y = 30;
// Reserved height for header (~104px) + child banner (~74px) + table head (~36px) + footer (~56px) + vertical padding (~60px) + safety buffer
const AVAILABLE_TBODY_HEIGHT_FIRST_PAGE = 755;
const AVAILABLE_TBODY_HEIGHT_CONT_PAGE = 805;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getLocalIsoDate(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

async function fetchImageAsDataUrl(url: string, timeoutMs = 4000): Promise<string | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {mode: 'cors', signal: controller.signal});
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

function buildRowHtml(row: ChildReportRow, rowIndex: number): string {
  const rowBg = rowIndex % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
  const tableInfo = parseTableBadgeInfo(row.table, row.isTableTba);
  const tableStyle = tableInfo.isTba
    ? 'background:#F1F5F9;color:#475569;border:1px solid #CBD5E1;'
    : 'background:#FEF3C7;color:#92400E;border:1px solid #F59E0B66;';
  const statusStyle = row.done
    ? 'background:#D1FAE5;color:#065F46;border:1px solid #10B98155;'
    : 'background:#F1F5F9;color:#475569;border:1px solid #CBD5E1;';
  const statusLabel = row.done ? 'Done' : 'Not Done';
  const noteTrimmed = row.note.trim();

  const tableBadgeHtml = tableInfo.isTba
    ? 'TBA'
    : tableInfo.section
      ? `<div style="font-size:11.5px;font-weight:800;line-height:1.2;">Table ${escapeHtml(tableInfo.tableNumber)}</div><div style="font-size:9.5px;font-weight:700;color:#78350F;margin-top:2px;line-height:1.2;">${escapeHtml(tableInfo.section)} Section</div>`
      : `Table ${escapeHtml(tableInfo.tableNumber)}`;

  return `
    <tr style="background:${rowBg};border-bottom:1px solid #E2E8F0;vertical-align:top;">
      <td style="padding:10px 8px;width:106px;text-align:center;">
        <span style="display:inline-block;padding:4px 8px;border-radius:8px;font-size:11px;font-weight:800;line-height:1.25;font-variant-numeric:tabular-nums;${tableStyle}">
          ${tableBadgeHtml}
        </span>
      </td>
      <td style="padding:10px 10px;width:150px;font-size:12px;font-weight:700;color:#0F172A;line-height:1.4;word-break:break-word;">
        ${escapeHtml(row.teacherName)}
      </td>
      <td style="padding:10px 10px;width:126px;font-size:11.5px;font-weight:600;color:#1E3A8A;line-height:1.4;word-break:break-word;">
        ${escapeHtml(row.subjectsText)}
      </td>
      <td style="padding:10px 8px;width:82px;text-align:center;">
        <span style="display:inline-block;padding:4px 8px;border-radius:999px;font-size:10.5px;font-weight:700;white-space:nowrap;${statusStyle}">
          ${statusLabel}
        </span>
      </td>
      <td dir="auto" style="padding:10px 10px;font-family:'Cairo','Plus Jakarta Sans',sans-serif;font-size:12px;line-height:1.6;color:${noteTrimmed ? '#0F172A' : '#94A3B8'};white-space:pre-wrap;word-break:break-word;unicode-bidi:plaintext;">
        ${noteTrimmed ? escapeHtml(noteTrimmed) : '—'}
      </td>
    </tr>
  `;
}

function buildHeaderHtml(meisLogoDataUrl: string | null, formattedDate: string): string {
  const logoHtml = meisLogoDataUrl
    ? `<img src="${meisLogoDataUrl}" alt="MEIS Logo" style="width:52px;height:52px;border-radius:999px;object-fit:contain;background:#FFFFFF;padding:3px;box-shadow:0 2px 8px rgba(0,0,0,0.18);" />`
    : `<div style="width:52px;height:52px;border-radius:999px;background:#FFFFFF;color:#10069F;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;letter-spacing:-0.02em;box-shadow:0 2px 8px rgba(0,0,0,0.18);">MEIS</div>`;

  return `
    <div style="background:linear-gradient(135deg,#0E058F 0%,#1512B8 52%,#1D4ED8 100%);border-radius:16px;padding:16px 20px;color:#FFFFFF;display:flex;align-items:center;justify-content:space-between;gap:14px;">
      <div style="display:flex;align-items:center;gap:14px;min-width:0;flex:1;">
        <div style="flex-shrink:0;">${logoHtml}</div>
        <div style="min-width:0;flex:1;">
          <div dir="rtl" lang="ar" style="font-family:'Cairo',sans-serif;font-size:16px;font-weight:700;line-height:1.4;color:#FFFFFF;text-align:right;">
            مدرسة الشرق الأوسط العالمية - المروج
          </div>
          <div style="font-family:'Plus Jakarta Sans',sans-serif;font-size:13.5px;font-weight:700;line-height:1.35;color:#EFF6FF;margin-top:2px;">
            Middle East International School - AlMuruj
          </div>
        </div>
      </div>
      <div style="flex-shrink:0;text-align:right;border-left:1px solid rgba(255,255,255,0.22);padding-left:14px;">
        <div style="font-size:11px;font-weight:700;color:#DBEAFE;letter-spacing:0.02em;">
          PTM Summary Report
        </div>
        <div style="font-size:12px;font-weight:600;color:#FFFFFF;margin-top:3px;font-variant-numeric:tabular-nums;">
          ${escapeHtml(formattedDate)}
        </div>
      </div>
    </div>
  `;
}

function buildFooterHtml(
  ataaLogoDataUrl: string | null,
  pageNum: number,
  totalPages: number,
): string {
  const logoHtml = ataaLogoDataUrl
    ? `<img src="${ataaLogoDataUrl}" alt="Ataa Educational Company" style="height:28px;width:auto;object-fit:contain;" />`
    : `<span style="font-size:11px;font-weight:700;color:#10069F;">Ataa Educational Company</span>`;

  return `
    <div style="margin-top:auto;padding-top:14px;border-top:1px solid #E2E8F0;display:flex;align-items:center;justify-content:space-between;gap:12px;">
      <div style="display:flex;align-items:center;gap:10px;">
        ${logoHtml}
        <span style="font-size:10.5px;font-weight:600;color:#64748B;">
          A member of Ataa Educational Company
        </span>
      </div>
      <div style="font-size:10.5px;font-weight:600;color:#64748B;font-variant-numeric:tabular-nums;">
        Page ${pageNum} of ${totalPages}
      </div>
    </div>
  `;
}

function measureRowHeights(rows: ChildReportRow[], host: HTMLElement): number[] {
  const probe = document.createElement('div');
  probe.style.cssText = `
    width:${PAGE_WIDTH_PX - PAGE_PAD_X * 2}px;
    font-family:'Plus Jakarta Sans','Cairo',sans-serif;
    box-sizing:border-box;
    background:#FFFFFF;
  `;

  probe.innerHTML = `
    <table style="width:100%;border-collapse:collapse;table-layout:fixed;">
      <tbody>
        ${rows.map((r, idx) => buildRowHtml(r, idx)).join('')}
      </tbody>
    </table>
  `;

  host.appendChild(probe);
  const trNodes = Array.from(probe.querySelectorAll('tr'));
  const heights = trNodes.map((tr) => Math.ceil(tr.getBoundingClientRect().height));
  host.removeChild(probe);
  return heights;
}

function paginateRows(rows: ChildReportRow[], heights: number[]): ChildReportRow[][] {
  if (rows.length === 0) return [[]];

  const chunks: ChildReportRow[][] = [];
  let current: ChildReportRow[] = [];
  let currentHeight = 0;

  for (let i = 0; i < rows.length; i += 1) {
    const rowHeight = heights[i] ?? 48;
    const limit =
      chunks.length === 0
        ? AVAILABLE_TBODY_HEIGHT_FIRST_PAGE
        : AVAILABLE_TBODY_HEIGHT_CONT_PAGE;

    if (current.length > 0 && currentHeight + rowHeight > limit) {
      chunks.push(current);
      current = [rows[i]];
      currentHeight = rowHeight;
    } else {
      current.push(rows[i]);
      currentHeight += rowHeight;
    }
  }

  if (current.length > 0) {
    chunks.push(current);
  }

  return chunks;
}

export async function generateMeetingPdf({
  directory,
  childrenList,
  progressMap,
}: PdfExportInput): Promise<void> {
  // Ensure web fonts (Cairo & Plus Jakarta Sans) are fully loaded before capture
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  // Preload logos as base64 data URLs so html2canvas never hits CORS tainting
  const [meisLogoDataUrl, ataaLogoDataUrl] = await Promise.all([
    fetchImageAsDataUrl(MEIS_LOGO_URL),
    fetchImageAsDataUrl(ATAA_LOGO_URL),
  ]);

  const now = new Date();
  const formattedDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(now);

  // Create hidden off-screen rendering sandbox
  const sandbox = document.createElement('div');
  sandbox.setAttribute('aria-hidden', 'true');
  sandbox.style.cssText = `
    position:fixed;
    left:-10000px;
    top:0;
    width:${PAGE_WIDTH_PX}px;
    background:#FFFFFF;
    color:#0F172A;
    font-family:'Plus Jakarta Sans','Cairo',sans-serif;
    pointer-events:none;
    z-index:-1;
  `;
  document.body.appendChild(sandbox);

  try {
    interface PlannedPage {
      childIndex: number;
      childName: string;
      className: string;
      visitedCount: number;
      totalCount: number;
      isContinuation: boolean;
      rows: ChildReportRow[];
      startRowIndex: number;
    }

    const plannedPages: PlannedPage[] = [];

    for (let childIdx = 0; childIdx < childrenList.length; childIdx += 1) {
      const child = childrenList[childIdx];
      const teachers: TeacherEntry[] = sortTeachers(
        directory.teachersByClass[child.className] ?? [],
        'table',
      );

      let visitedCount = 0;
      const rows: ChildReportRow[] = teachers.map((t) => {
        const prog = progressMap[getProgressKey(child.id, t.id)];
        const done = Boolean(prog?.done);
        if (done) visitedCount += 1;
        return {
          table: t.table,
          isTableTba: t.isTableTba,
          teacherName: t.teacherName,
          subjectsText: t.subjects.join(' / '),
          done,
          note: prog?.note ?? '',
        };
      });

      const heights = measureRowHeights(rows, sandbox);
      const chunks = paginateRows(rows, heights);

      let offset = 0;
      chunks.forEach((chunk, chunkIdx) => {
        plannedPages.push({
          childIndex: childIdx,
          childName: child.studentName.trim(),
          className: child.className,
          visitedCount,
          totalCount: teachers.length,
          isContinuation: chunkIdx > 0,
          rows: chunk,
          startRowIndex: offset,
        });
        offset += chunk.length;
      });
    }

    const totalPages = Math.max(1, plannedPages.length);
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageWidthMm = pdf.internal.pageSize.getWidth();
    const pageHeightMm = pdf.internal.pageSize.getHeight();

    for (let pIdx = 0; pIdx < plannedPages.length; pIdx += 1) {
      const page = plannedPages[pIdx];
      const pageEl = document.createElement('div');
      pageEl.style.cssText = `
        width:${PAGE_WIDTH_PX}px;
        height:${PAGE_HEIGHT_PX}px;
        padding:${PAGE_PAD_Y}px ${PAGE_PAD_X}px;
        box-sizing:border-box;
        background:#FFFFFF;
        color:#0F172A;
        font-family:'Plus Jakarta Sans','Cairo',sans-serif;
        display:flex;
        flex-direction:column;
      `;

      const displayChildTitle = page.childName
        ? page.childName
        : `Child ${page.childIndex + 1}`;

      const childSummaryHtml = `
        <div style="margin-top:16px;padding:12px 16px;border-radius:12px;background:#F1F5FD;border:1px solid #DBEAFE;display:flex;align-items:center;justify-content:space-between;gap:12px;">
          <div style="min-width:0;">
            <div style="font-size:10.5px;font-weight:700;color:#1D4ED8;letter-spacing:0.03em;">
              ${page.isContinuation ? 'STUDENT REPORT (CONTINUED)' : 'STUDENT REPORT'}
            </div>
            <div style="margin-top:3px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <span dir="auto" style="font-family:'Cairo','Plus Jakarta Sans',sans-serif;font-size:16px;font-weight:800;color:#0F172A;unicode-bidi:plaintext;">
                ${escapeHtml(displayChildTitle)}
              </span>
              <span style="display:inline-block;padding:3px 9px;border-radius:8px;background:#10069F;color:#FFFFFF;font-size:11.5px;font-weight:700;">
                Grade/Class: ${escapeHtml(page.className)}
              </span>
            </div>
          </div>
          <div style="text-align:right;flex-shrink:0;">
            <div style="font-size:10.5px;font-weight:600;color:#475569;">Teachers Visited</div>
            <div style="font-size:16px;font-weight:800;color:#059669;font-variant-numeric:tabular-nums;margin-top:1px;">
              ${page.visitedCount} / ${page.totalCount}
            </div>
          </div>
        </div>
      `;

      const tableHtml = `
        <div style="margin-top:14px;border:1px solid #CBD5E1;border-radius:12px;overflow:hidden;">
          <table style="width:100%;border-collapse:collapse;table-layout:fixed;">
            <thead>
              <tr style="background:#0F172A;color:#FFFFFF;">
                <th style="padding:9px 8px;width:106px;text-align:center;font-size:11px;font-weight:700;">Table</th>
                <th style="padding:9px 10px;width:150px;text-align:left;font-size:11px;font-weight:700;">Teacher</th>
                <th style="padding:9px 10px;width:126px;text-align:left;font-size:11px;font-weight:700;">Subject(s)</th>
                <th style="padding:9px 8px;width:82px;text-align:center;font-size:11px;font-weight:700;">Status</th>
                <th style="padding:9px 10px;text-align:left;font-size:11px;font-weight:700;">Parent Notes</th>
              </tr>
            </thead>
            <tbody>
              ${page.rows
                .map((row, idx) => buildRowHtml(row, page.startRowIndex + idx))
                .join('')}
            </tbody>
          </table>
        </div>
      `;

      pageEl.innerHTML = `
        ${buildHeaderHtml(meisLogoDataUrl, formattedDate)}
        ${childSummaryHtml}
        ${tableHtml}
        ${buildFooterHtml(ataaLogoDataUrl, pIdx + 1, totalPages)}
      `;

      sandbox.appendChild(pageEl);

      const canvas = await html2canvas(pageEl, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#FFFFFF',
        width: PAGE_WIDTH_PX,
        height: PAGE_HEIGHT_PX,
        logging: false,
        onclone: (clonedDoc) => {
          // Remove Tailwind v4 <style> sheets in the clone so html2canvas never parses oklch() functions,
          // while preserving Google Fonts <link> stylesheets and all explicit hex inline styles.
          const styleTags = Array.from(clonedDoc.querySelectorAll('style'));
          for (const tag of styleTags) {
            tag.remove();
          }
        },
      });

      sandbox.removeChild(pageEl);

      const imgData = canvas.toDataURL('image/jpeg', 0.94);
      if (pIdx > 0) {
        pdf.addPage();
      }
      pdf.addImage(imgData, 'JPEG', 0, 0, pageWidthMm, pageHeightMm, undefined, 'FAST');
    }

    const fileName = `MEIS-PTM-Report-${getLocalIsoDate(now)}.pdf`;
    pdf.save(fileName);
  } finally {
    if (sandbox.parentNode) {
      sandbox.parentNode.removeChild(sandbox);
    }
  }
}
