'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function SiteFooter() {
  const [logoSrc, setLogoSrc] = useState('/brigada-medica-humanitaria.jpeg');

  function handleLogoError() {
    if (logoSrc === '/brigada-medica-humanitaria.jpeg') {
      setLogoSrc('/brigada-medica-humanitaria.jpg');
    } else if (logoSrc === '/brigada-medica-humanitaria.jpg') {
      setLogoSrc('/Solidario.png');
    }
  }

  return (
    <footer className="mt-12 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <img
            src={logoSrc}
            onError={handleLogoError}
            alt="Logo Brigada Médica Humanitaria - Minka Salud"
            className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 bg-slate-50 object-contain p-1 shadow-sm"
          />
          <div className="space-y-1">
            <p className="font-extrabold text-[#0B1F3A]">
              Brigada Médica Humanitaria · Minka Salud
            </p>
            <p className="max-w-xl text-[11px] leading-relaxed text-slate-500">
              Presencia comunitaria, brigadas y coordinación territorial en Catacaos y el norte
              cuando la emergencia lo exige. La orientación y los botiquines de sector apoyan la
              prevención y última milla; no sustituyen la evaluación ni receta médica.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-semibold text-slate-700">
          <Link href="/" className="hover:text-orange-600">
            Campañas
          </Link>
          <Link href="/red-territorial" className="hover:text-orange-600">
            Red Territorial
          </Link>
          <Link href="/emergencia" className="hover:text-orange-600">
            Reportar Emergencia
          </Link>
          <Link href="/territorio" className="hover:text-orange-600">
            Comando
          </Link>
        </div>
      </div>
    </footer>
  );
}
