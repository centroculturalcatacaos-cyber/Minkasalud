'use client';

import { useState } from 'react';
import Link from 'next/link';
import BotonWhatsAppBrigada from '@/components/BotonWhatsAppBrigada';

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
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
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
            <p className="text-[11px] font-semibold text-slate-700">
              Iniciativa social de la Asociación Civil sin fines de lucro Brigada Médica
              Humanitaria (Partida N° 11208117) · Calle Comercio 713 ·{' '}
              <a
                href="https://wa.me/51948263586"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-emerald-700 hover:text-emerald-800 hover:underline"
              >
                +51948263586
              </a>
            </p>
            <p className="max-w-xl text-[11px] leading-relaxed text-slate-500">
              Coordinación comunitaria, reporte rápido y apoyo en sector. La orientación local no
              reemplaza la evaluación ni receta médica.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-slate-700">
          <BotonWhatsAppBrigada
            label="WhatsApp Brigada (948 263 586)"
            mensaje="Hola Brigada Médica Humanitaria / Minka Salud, necesito reportar una situación o pedir apoyo en mi sector: "
          />
          <Link href="/emergencia" className="px-2 py-1 hover:text-orange-600">
            Reportar Emergencia
          </Link>
          <Link href="/red-territorial" className="px-2 py-1 hover:text-orange-600">
            Coordinadores / Sectores
          </Link>
          <Link href="/casos" className="px-2 py-1 hover:text-orange-600">
            Casos
          </Link>
          <Link
            href="/territorio"
            aria-label="Acceso territorial"
            title="Acceso territorial"
            className="px-2 py-1 text-sm leading-none text-slate-500 transition hover:text-amber-500"
          >
            ★
          </Link>
        </div>
      </div>
    </footer>
  );
}
