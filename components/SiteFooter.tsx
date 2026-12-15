'use client';

import { useState } from 'react';
import Link from 'next/link';
import BotonWhatsAppBrigada from '@/components/BotonWhatsAppBrigada';

interface AliadoInstitucional {
  nombre: string;
  url?: string;
  srcs: string[];
}

const ALIADOS_INSTITUCIONALES: AliadoInstitucional[] = [
  {
    nombre: 'Catacaos Unidos',
    url: 'https://web.facebook.com/profile.php?id=100092612551678',
    srcs: ['/catacaos-unidos.jpeg', '/catacaos-unidos.jpg'],
  },
  // Cuando confirmen y subas sus logos a public/, descomenta las líneas necesarias:
  // {
  //   nombre: 'Cruz Roja',
  //   srcs: ['/cruz-roja.png', '/cruz-roja.jpeg', '/cruz-roja.jpg'],
  // },
  // {
  //   nombre: 'Rotary',
  //   srcs: ['/rotary.png', '/rotary.jpeg', '/rotary.jpg'],
  // },
  // {
  //   nombre: 'Bomberos',
  //   srcs: ['/bomberos.png', '/bomberos.jpeg', '/bomberos.jpg'],
  // },
];

function LogoAliado({ aliado }: { aliado: AliadoInstitucional }) {
  const [idx, setIdx] = useState(0);

  if (idx >= aliado.srcs.length) {
    return null;
  }

  const imagen = (
    <img
      src={aliado.srcs[idx]}
      onError={() => setIdx((prev) => prev + 1)}
      alt={`Logo ${aliado.nombre} - Coordinación territorial`}
      title={`En coordinación territorial con ${aliado.nombre}`}
      className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 bg-slate-50 object-contain p-1 shadow-sm transition hover:scale-105 hover:border-slate-300"
    />
  );

  if (aliado.url) {
    return (
      <a
        href={aliado.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Visitar página de ${aliado.nombre}`}
      >
        {imagen}
      </a>
    );
  }

  return imagen;
}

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
          <a
            href="https://web.facebook.com/BrigadaMedicaHumanitaria"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visitar Facebook de Brigada Médica Humanitaria"
            title="Brigada Médica Humanitaria en Facebook"
            className="shrink-0"
          >
            <img
              src={logoSrc}
              onError={handleLogoError}
              alt="Logo Brigada Médica Humanitaria - Minka Salud"
              className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 bg-slate-50 object-contain p-1 shadow-sm transition hover:scale-105 hover:border-slate-300"
            />
          </a>

          <div className="space-y-1.5">
            <p className="font-extrabold text-[#0B1F3A]">
              <a
                href="https://web.facebook.com/BrigadaMedicaHumanitaria"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                Brigada Médica Humanitaria
              </a>{' '}
              · Minka Salud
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

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {ALIADOS_INSTITUCIONALES.map((aliado) => (
                  <LogoAliado key={aliado.nombre} aliado={aliado} />
                ))}
              </div>
              <span className="text-[11px] font-medium text-slate-600">
                En coordinación territorial con{' '}
                <a
                  href="https://web.facebook.com/profile.php?id=100092612551678"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#0B1F3A] hover:underline"
                >
                  Catacaos Unidos
                </a>
                .
              </span>
            </div>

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