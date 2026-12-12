import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <section className="mx-auto max-w-5xl px-4 pt-6 pb-4">
        <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-[#0B1F3A] text-white shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="space-y-4 p-6 sm:p-8 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className="rounded-full bg-orange-500/25 px-3 py-1 text-orange-200 ring-1 ring-orange-400/50">
                  Catacaos · Juan de Mori y Norte
                </span>
                <span className="rounded-full bg-emerald-500/25 px-3 py-1 text-emerald-200 ring-1 ring-emerald-400/50">
                  Brigada Médica Humanitaria · Minka Salud
                </span>
              </div>

              <div className="space-y-2">
                <h1 className="text-2xl font-black tracking-tight sm:text-3xl lg:text-4xl">
                  Salud solidaria y alerta territorial desde el corazón de Catacaos
                </h1>
                <p className="max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
                  Articulamos campañas médicas verificadas con establecimientos aliados y
                  coordinamos respuestas rápidas por sector ante lluvias, crecida de río, criaderos
                  y cuadros febriles.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Link
                  href="/emergencia"
                  className="rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-orange-700 sm:text-sm"
                >
                  Aviso rápido en 30s
                </Link>
                <Link
                  href="/casos"
                  className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-emerald-700 sm:text-sm"
                >
                  Ver campañas y casos
                </Link>
                <Link
                  href="/red-territorial"
                  className="rounded-xl bg-white/15 px-4 py-2.5 text-xs font-bold text-white ring-1 ring-white/25 transition hover:bg-white/20 sm:text-sm"
                >
                  Coordinadores por sector
                </Link>
                <Link
                  href="/territorio"
                  className="rounded-xl border border-white/20 bg-slate-950/60 px-3.5 py-2.5 text-xs font-bold text-slate-100 transition hover:bg-slate-950 sm:text-sm"
                >
                  Comando
                </Link>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4 border-t border-white/15 bg-slate-950/45 p-5 sm:p-6 lg:col-span-5 lg:border-l lg:border-t-0">
              <div className="overflow-hidden rounded-2xl border border-white/15 bg-slate-900">
                <img
                  src="/juan-de-mori-catacaos.png"
                  alt="Juan de Mori, Catacaos, Piura"
                  className="h-44 w-full object-cover sm:h-48"
                />
                <div className="p-3.5">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                    Respaldo comunitario en Catacaos
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-200">
                    Coordinación por sector en Catacaos y caseríos con respaldo médico y rendición
                    directa con centros aliados.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-950/70 p-3.5 ring-1 ring-white/15">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  Línea de coordinación
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-white">
                  WhatsApp Brigada: 948 263 586
                </p>
                <p className="mt-1 text-[11px] text-slate-300">
                  Cada caso y aviso pasa por validación territorial y seguimiento.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
