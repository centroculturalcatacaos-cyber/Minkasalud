import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import DonarModal from '@/components/DonarModal';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const HABILITAR_RECAUDACION_PUBLICA = false;

export default async function CasosPage() {
  if (!HABILITAR_RECAUDACION_PUBLICA) {
    return (
      <main className="min-h-screen bg-slate-50 text-slate-900 px-4 py-10">
        <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4">
          <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900">
            Transparencia institucional
          </span>
          <h1 className="text-xl font-black text-[#0B1F3A] sm:text-2xl">
            Campañas y aportes en pausa hasta habilitar la cuenta de la Brigada
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            Para evitar cualquier suspicacia y resguardar la transparencia desde el arranque,
            activaremos las campañas de recaudación en cuanto esté operativa la cuenta bancaria a
            nombre de la <strong>Asociación Civil sin fines de lucro Brigada Médica Humanitaria</strong>.
          </p>
          <p className="text-sm leading-relaxed text-slate-600">
            Mientras tanto, ya están activos el reporte rápido por sector, los coordinadores
            territoriales y el registro de brigadas médicas.
          </p>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <Link
              href="/emergencia"
              className="rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-orange-700"
            >
              Aviso rápido en 30s
            </Link>
            <Link
              href="/red-territorial"
              className="rounded-xl bg-[#0B1F3A] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800"
            >
              Coordinadores por sector
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Volver al inicio
            </Link>
          </div>
        </div>
      </main>
    );
  }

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
      <section className="mx-auto max-w-5xl px-4 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              Minka Salud · Campañas Médicas
            </p>
            <h1 className="text-xl font-black text-[#0B1F3A] sm:text-2xl">
              Casos y Campañas Solidarias
            </h1>
          </div>

          <Link
            href="/"
            className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-100"
          >
            ← Volver al inicio
          </Link>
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
