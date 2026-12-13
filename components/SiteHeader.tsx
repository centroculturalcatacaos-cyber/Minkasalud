'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Stethoscope } from 'lucide-react';

export default function SiteHeader() {
  const pathname = usePathname();

  const navItems = [
    { href: '/red-territorial', label: 'Sectores', isStar: false },
    { href: '/emergencia', label: 'Reporte', isStar: false },
    { href: '/', label: 'Campañas', isStar: false },
    { href: '/casos', label: 'Casos', isStar: false },
    { href: '/territorio', label: '★', isStar: true },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5">
          <img
            src="/Solidario.png"
            alt="Minka Salud"
            className="h-9 w-9 rounded-xl object-contain"
          />
          <div className="leading-tight">
            <span className="block text-sm font-black text-[#0B1F3A]">Minka Salud</span>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              Brigada Médica Humanitaria
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1.5">
          {navItems.map((item) => {
            const activo =
              item.href === '/' ? pathname === '/' : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.isStar ? 'Acceso territorial' : undefined}
                title={item.isStar ? 'Acceso territorial' : undefined}
                className={`rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                  item.isStar
                    ? activo
                      ? 'bg-amber-100 text-amber-600'
                      : 'text-sm leading-none text-slate-500 hover:bg-slate-100 hover:text-amber-500'
                    : activo
                      ? 'bg-[#0B1F3A] text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-[#0B1F3A]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/red-territorial?brigada=1"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold px-3 py-2 text-xs transition shadow-sm"
          >
            <Stethoscope className="w-3.5 h-3.5 shrink-0" />
            <span>Brigadas y Campañas</span>
          </Link>
        </div>
      </div>

      {/* Barra secundaria en móvil para no perder la navegación */}
      <div className="flex md:hidden items-center gap-1.5 overflow-x-auto border-t border-slate-100 px-4 py-2 text-xs">
        {navItems.map((item) => {
          const activo =
            item.href === '/' ? pathname === '/' : pathname?.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.isStar ? 'Acceso territorial' : undefined}
              className={`shrink-0 rounded-lg px-2.5 py-1.5 font-bold ${
                item.isStar
                  ? activo
                    ? 'bg-amber-100 text-amber-600'
                    : 'bg-slate-100 text-slate-600'
                  : activo
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-slate-100 text-slate-700'
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </header>
  );
}
