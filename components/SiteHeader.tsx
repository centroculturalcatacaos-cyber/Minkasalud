'use client';

import { useState } from 'react';
import Link from 'next/link';
import BotonWhatsAppBrigada from '@/components/BotonWhatsAppBrigada';

export default function SiteHeader() {
  const [logoSrc, setLogoSrc] = useState('/brigada-medica-humanitaria.jpeg');
  const [menuCasosAbierto, setMenuCasosAbierto] = useState(false);

  function handleLogoError() {
    if (logoSrc === '/brigada-medica-humanitaria.jpeg') {
      setLogoSrc('/brigada-medica-humanitaria.jpg');
    } else if (logoSrc === '/brigada-medica-humanitaria.jpg') {
      setLogoSrc('/Solidario.png');
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-3">
          <img
            src={logoSrc}
            onError={handleLogoError}
            alt="Brigada Médica Humanitaria - Minka Salud"
            className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 bg-slate-50 object-contain p-1 shadow-sm"
          />
          <div className="leading-tight">
            <span className="block text-sm font-extrabold tracking-tight text-[#0B1F3A] sm:text-base">
              Minka<span className="text-[#EA580C]">Salud</span>
            </span>
            <span className="block text-[11px] font-semibold text-emerald-800">
              Brigada Médica Humanitaria · Ayuda y coordinación por sector
            </span>
          </div>
        </Link>

        <nav className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
          <Link
            href="/emergencia"
            className="rounded-xl bg-[#EA580C] px-3.5 py-1.5 font-bold text-white shadow-sm hover:bg-orange-700"
          >
            Reportar Emergencia
          </Link>

          <Link
            href="/red-territorial"
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-50"
          >
            Coordinadores por Sector
          </Link>

          <BotonWhatsAppBrigada
            label="WhatsApp Brigada"
            mensaje="Hola Brigada Médica Humanitaria / Minka Salud, necesito reportar una situación o pedir apoyo en mi sector: "
          />

          <Link
            href="/territorio"
            className="rounded-xl border border-slate-300 bg-[#0B1F3A] px-3 py-1.5 font-semibold text-white hover:bg-slate-800"
          >
            Comando
          </Link>

          <div
            className="relative"
            onMouseEnter={() => setMenuCasosAbierto(true)}
            onMouseLeave={() => setMenuCasosAbierto(false)}
          >
            <button
              type="button"
              onClick={() => setMenuCasosAbierto((prev) => !prev)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-100"
            >
              Casos ▾
            </button>

            {menuCasosAbierto && (
              <div className="absolute right-0 top-full z-40 mt-1 w-48 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
                <Link
                  href="/"
                  onClick={() => setMenuCasosAbierto(false)}
                  className="block px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Ver casos activos
                </Link>
                <a
                  href="https://wa.me/51948263586?text=Hola%20Brigada%20M%C3%A9dica%20Humanitaria%20/%20Minka%20Salud,%20quiero%20postular%20un%20caso"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuCasosAbierto(false)}
                  className="block px-3.5 py-2 text-xs font-semibold text-orange-700 hover:bg-orange-50"
                >
                  Postular caso
                </a>
              </div>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
