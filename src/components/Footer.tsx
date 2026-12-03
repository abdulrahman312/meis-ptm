import {useState} from 'react';

export const ATAA_LOGO_URL = 'https://i.ibb.co/1GFt1s3w/ataa-preview.png';

export function Footer() {
  const [logoError, setLogoError] = useState(false);

  return (
    <footer className="mx-auto mt-10 w-full max-w-2xl px-4 pb-8 sm:px-6">
      <div className="meis-glass flex flex-col items-center justify-center gap-2.5 rounded-2xl px-5 py-4 text-center sm:flex-row sm:justify-between sm:text-left">
        <div>
          <p className="text-xs font-semibold text-slate-600">
            A member of Ataa Educational Company
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Middle East International School – AlMuruj
          </p>
        </div>

        {!logoError ? (
          <img
            src={ATAA_LOGO_URL}
            alt="Ataa Educational Company"
            referrerPolicy="no-referrer"
            onError={() => setLogoError(true)}
            className="h-10 w-auto object-contain"
          />
        ) : (
          <span className="text-xs font-bold tracking-tight text-[#10069F]">
            Ataa Educational Company
          </span>
        )}
      </div>
    </footer>
  );
}
