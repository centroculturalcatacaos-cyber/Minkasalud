'use client';

import Link from 'next/link';
import BotonWhatsAppBrigada from '@/components/BotonWhatsAppBrigada';

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5">
          <img
            src="/Solidario.png"
            alt="Solidario - Minka Salud"
            className="h-9 w-9 rounded-xl object-cover shadow-sm"
          />
          <div className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
              Minka<span className="text-orange-500">Salud</span>
            </span>
            <span className="block text-[11px] font-medium text-slate-500">
              Solidario · Salud y coordinación comunitaria
            </span>
          </div>
        </Link>

        <nav className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
          <BotonWhatsAppBrigada
            label="WhatsApp · Reportar / Mapa FEN"
            mensaje="Hola Brigada Médica Humanitaria / Minka Salud, quiero reportar un caso o punto de riesgo en mi sector: "
          />
          <Link
            href="/"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-50"
          >
            Campañas
          </Link>
          <Link
            href="/red-territorial"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-50"
          >
            Red Territorial
          </Link>
          <Link
            href="/emergencia"
            className="rounded-lg bg-orange-600 px-3 py-1.5 font-bold text-white hover:bg-orange-700"
          >
            Reportar Emergencia
          </Link>
          <Link
            href="/territorio"
            className="rounded-lg border border-slate-300 bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800"
          >
            Comando Líderes
          </Link>
          <a
            href="https://wa.me/51955537731?text=Hola%20Minka%20Salud,%20quiero%20postular%20un%20caso%20m%C3%A9dico"
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-orange-200 bg-orange-50/70 px-3 py-1.5 font-semibold text-orange-700 hover:bg-orange-100"
          >
            + Postular caso
          </a>
        </nav>
      </div>
    </header>
  );
}
