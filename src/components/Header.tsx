import {useState} from 'react';
import {GraduationCap} from 'lucide-react';

export const MEIS_LOGO_URL = 'https://i.ibb.co/hxwTmF1p/meis-logo.png';

export function Header() {
  const [logoError, setLogoError] = useState(false);

  return (
    <header className="meis-header-sheen relative overflow-hidden rounded-b-3xl text-white shadow-[0_12px_36px_rgba(14,5,143,0.22)]">
      {/* Subtle architectural sheen highlight along top edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent"
      />

      <div className="mx-auto max-w-2xl px-4 pb-5 pt-5 sm:px-6 sm:pb-6 sm:pt-6">
        <div className="flex items-center gap-3.5 sm:gap-4">
          {/* Circular MEIS Logo */}
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white p-1 shadow-md ring-2 ring-white/25 sm:h-16 sm:w-16">
            {!logoError ? (
              <img
                src={MEIS_LOGO_URL}
                alt="MEIS Logo"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-full w-full rounded-full object-contain"
              />
            ) : (
              <div
                aria-label="MEIS Logo"
                className="flex h-full w-full flex-col items-center justify-center rounded-full bg-[#10069F]/8 text-[#10069F]"
              >
                <GraduationCap className="h-6 w-6" strokeWidth={2.2} />
                <span className="text-[9px] font-extrabold tracking-tight">MEIS</span>
              </div>
            )}
          </div>

          {/* Bilingual Stacked Title */}
          <div className="min-w-0 flex-1">
            <p
              dir="rtl"
              lang="ar"
              className="font-arabic text-right text-base font-bold leading-snug tracking-normal text-white sm:text-lg"
            >
              مدرسة الشرق الأوسط العالمية - المروج
            </p>
            <h1 className="mt-0.5 text-sm font-bold leading-snug tracking-tight text-blue-50/95 sm:text-base">
              Middle East International School - AlMuruj
            </h1>
          </div>
        </div>

        {/* Subtitle Pill */}
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/15 pt-3.5">
          <div className="inline-flex items-center rounded-full border border-white/25 bg-white/14 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-white backdrop-blur-md sm:text-[13px]">
            Parent–Teacher Meeting Guide
          </div>
          <span className="text-xs font-medium text-blue-100/85 tabular-nums">
            {new Intl.DateTimeFormat('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            }).format(new Date())}
          </span>
        </div>
      </div>
    </header>
  );
}
