'use client';

import { useState } from 'react';
import Link from 'next/link';

const WHATSAPP_BRIGADA_URL =
  'https://wa.me/51948263586?text=' +
  encodeURIComponent(
    'Hola Brigada Médica Humanitaria / Minka Salud, necesito reportar una situación o pedir apoyo en el territorio.'
  );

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

        <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-slate-700">
          <a
            href={WHATSAPP_BRIGADA_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl bg-emerald-600 px-3.5 py-2 font-bold text-white shadow-sm hover:bg-emerald-700"
          >
            WhatsApp Brigada (948 263 586)
          </a>
          <Link href="/" className="px-2 py-1 hover:text-orange-600">
            Campañas
          </Link>
          <Link href="/red-territorial" className="px-2 py-1 hover:text-orange-600">
            Red Territorial
          </Link>
          <Link href="/emergencia" className="px-2 py-1 hover:text-orange-600">
            Reportar Emergencia
          </Link>
          <Link href="/territorio" className="px-2 py-1 hover:text-orange-600">
            Comando
          </Link>
        </div>
      </div>
    </footer>
  );
}
