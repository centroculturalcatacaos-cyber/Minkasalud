import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import DonarModal from '@/components/DonarModal';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function HomePage() {
  const { data: campanas, error } = await supabase
    .from('campanas')
    .select('*')
    .in('estado', ['activa', 'completada'])
    .order('estado', { ascending: true })
    .order('es_emergencia_nino', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error cargando campañas desde Supabase:', error.message);
  }

  const campanaIds = (campanas || []).map((c: any) => c.id);
  const aliadoIds = Array.from(
    new Set((campanas || []).map((c: any) => c.aliado_id).filter(Boolean))
  );

  let donacionesPorCampana: Record<string, any[]> = {};
  let aliadosPorId: Record<string, any> = {};

  if (campanaIds.length > 0) {
    const { data: donacionesData } = await supabase
      .from('donaciones')
      .select('id, campana_id, donante_nombre, monto_paciente, created_at, estado')
      .in('campana_id', campanaIds)
      .eq('estado', 'aprobado')
      .order('created_at', { ascending: false });

    for (const d of donacionesData || []) {
      if (!donacionesPorCampana[d.campana_id]) {
        donacionesPorCampana[d.campana_id] = [];
      }
      donacionesPorCampana[d.campana_id].push(d);
    }
  }

  if (aliadoIds.length > 0) {
    const { data: aliadosData } = await supabase
      .from('aliados_medicos')
      .select('id, nombre, tipo, ciudad, direccion')
      .in('id', aliadoIds);

    for (const a of aliadosData || []) {
      aliadosPorId[a.id] = a;
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <section className="mx-auto max-w-5xl px-4 pt-5">
        <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-[#0B1F3A] text-white shadow-sm">
          <img
            src="/juan-de-mori-catacaos.jpg"
            alt="Juan de Mori, Catacaos, Piura"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B1F3A]/95 via-[#0B1F3A]/85 to-[#0B1F3A]/80" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12">
            <div className="space-y-4 p-6 sm:p-8 lg:col-span-8">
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

            <div className="flex flex-col justify-between gap-4 border-t border-white/15 bg-slate-950/45 p-6 backdrop-blur-[2px] lg:col-span-4 lg:border-l lg:border-t-0">
              <div className="space-y-2.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  Respaldo comunitario local
                </p>
                <p className="text-xs leading-relaxed text-slate-100">
                  Presencia activa en sectores de Catacaos y caseríos, con respaldo médico o
                  cotización y rendición directa con centros aliados.
                </p>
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

      <section className="mx-auto max-w-5xl space-y-8 px-4 py-6">
        {(!campanas || campanas.length === 0) && (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-slate-600">Aún no hay campañas activas publicadas.</p>
          </div>
        )}

        {campanas?.map((c: any) => {
          const donacionesAprobadas = donacionesPorCampana[c.id] || [];
          const aliado = c.aliado_id ? aliadosPorId[c.aliado_id] : null;
          const esCompletada = c.estado === 'completada';
          const meta = Number(c.meta_monto) || 1;
          const baseCampana = Number(c.monto_recaudado) || 0;
          const sumaAprobadas = donacionesAprobadas.reduce(
            (acc: number, d: any) => acc + (Number(d.monto_paciente) || 0),
            0
          );
          const recaudado = Math.max(baseCampana, sumaAprobadas);
          const porcentaje = Math.min(100, Math.round((recaudado / meta) * 100));
          const falta = Math.max(0, meta - recaudado);

          return (
            <article
              key={c.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12">
                <div className="space-y-5 p-5 sm:p-7 lg:col-span-7">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    {esCompletada ? (
                      <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-800">
                        ✓ Caso de éxito · Meta cubierta
                      </span>
                    ) : (
                      c.es_emergencia_nino && (
                        <span className="rounded-full bg-orange-100 px-2.5 py-1 text-orange-800">
                          Emergencia Lluvias / El Niño
                        </span>
                      )
                    )}
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">
                      📍 {c.ubicacion}
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">
                      ✓ Caso y cotización verificados
                    </span>
                  </div>

                  <div>
                    <h2 className="text-2xl font-extrabold leading-tight text-slate-900 sm:text-3xl">
                      {c.titulo}
                    </h2>
                    <p className="mt-1 text-sm font-medium text-slate-500">
                      Paciente: <strong className="text-slate-800">{c.paciente_nombre}</strong>
                      {c.edad ? ` (${c.edad} años)` : ''} · Diagnóstico:{' '}
                      <strong className="text-slate-800">{c.diagnostico}</strong>
                    </p>
                  </div>

                  {c.foto_url && (
                    <img
                      src={c.foto_url}
                      alt={c.titulo}
                      className="h-64 w-full rounded-xl object-cover sm:h-72"
                    />
                  )}

                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-base">
                    {c.historia}
                  </p>

                  {esCompletada && (c.nota_cierre || c.comprobante_desembolso_url) && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                        Cierre y desembolso verificado
                      </p>
                      {c.nota_cierre && (
                        <p className="mt-1 text-sm text-emerald-950">{c.nota_cierre}</p>
                      )}
                      {c.comprobante_desembolso_url && (
                        <a
                          href={c.comprobante_desembolso_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800 underline hover:text-emerald-950"
                        >
                          🧾 Ver boleta / comprobante de entrega
                        </a>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Centro Médico / Farmacia Aliada
                      </p>
                      <p className="mt-1 text-sm font-bold text-slate-900">
                        {aliado?.nombre || 'Coordinación directa con establecimiento'}
                      </p>
                      <p className="text-xs text-slate-600">
                        {aliado?.direccion || c.ubicacion}
                      </p>
                    </div>

                    <div className="flex flex-col justify-center">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Respaldo del monto
                      </p>
                      {c.documento_medico_url ? (
                        <a
                          href={c.documento_medico_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 underline hover:text-emerald-800"
                        >
                          📄 Ver receta / cotización médica
                        </a>
                      ) : (
                        <p className="mt-1 text-xs text-slate-600">
                          Pago directo de Minka Salud al establecimiento.
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Apoyos confirmados ({donacionesAprobadas.length})
                    </h3>
                    {donacionesAprobadas.length === 0 ? (
                      <p className="mt-1 text-xs text-slate-500">
                        Sé la primera persona en impulsar este caso hoy.
                      </p>
                    ) : (
                      <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white px-3">
                        {donacionesAprobadas.slice(0, 6).map((d: any) => (
                          <li
                            key={d.id}
                            className="flex items-center justify-between py-2 text-xs sm:text-sm"
                          >
                            <span className="font-medium text-slate-800">{d.donante_nombre}</span>
                            <span className="font-bold text-emerald-700">
                              + S/ {Number(d.monto_paciente).toFixed(2)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="flex flex-col justify-between border-t border-slate-200 bg-slate-50/70 p-5 sm:p-7 lg:col-span-5 lg:border-l lg:border-t-0">
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-baseline justify-between">
                        <span className="text-3xl font-black text-slate-900">
                          S/ {recaudado.toFixed(2)}
                        </span>
                        <span className="text-sm font-medium text-slate-500">
                          de S/ {meta.toFixed(2)}
                        </span>
                      </div>

                      <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-orange-500 transition-all"
                          style={{ width: `${porcentaje}%` }}
                        />
                      </div>

                      <div className="mt-2 flex justify-between text-xs font-semibold">
                        <span className="text-orange-600">{porcentaje}% cubierto</span>
                        <span className="text-slate-600">
                          {esCompletada ? 'Meta alcanzada' : `Faltan S/ ${falta.toFixed(2)}`}
                        </span>
                      </div>
                    </div>

                    {esCompletada ? (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
                        <p className="text-sm font-bold text-emerald-900">
                          ¡Gracias! Este caso completó su meta solidaria.
                        </p>
                        <p className="mt-1 text-xs text-emerald-700">
                          Explora los casos activos para seguir apoyando.
                        </p>
                      </div>
                    ) : (
                      <DonarModal campanaId={c.id} campanaTitulo={c.titulo} />
                    )}
                  </div>

                  <p className="mt-4 text-center text-[11px] leading-snug text-slate-500">
                    Minka Salud nunca entrega efectivo al paciente; transfiere el 100% recaudado
                    directo al centro médico aliado y publica el comprobante.
                  </p>
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
}
