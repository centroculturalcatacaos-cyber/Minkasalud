'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  MapPin,
  PhoneCall,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { supabasePublic } from '@/lib/supabase';

type AlertaTerritorial = {
  id: string;
  region: string;
  provincia_distrito: string;
  sector: string;
  referencia_ubicacion: string | null;
  tipo_evento: string;
  nivel_riesgo: 'verde' | 'ambar' | 'rojo';
  descripcion: string;
  contacto_nombre: string | null;
  contacto_whatsapp: string | null;
  estado: 'pendiente' | 'en_ruta' | 'derivado_salud' | 'atendido';
  created_at: string;
};

const PESO_RIESGO: Record<AlertaTerritorial['nivel_riesgo'], number> = {
  rojo: 0,
  ambar: 1,
  verde: 2,
};

const ESTILO_RIESGO: Record<
  AlertaTerritorial['nivel_riesgo'],
  { etiqueta: string; clase: string }
> = {
  rojo: {
    etiqueta: 'Alarma / Urgente',
    clase: 'bg-rose-100 text-rose-900 border-rose-300',
  },
  ambar: {
    etiqueta: 'Prioritario',
    clase: 'bg-amber-100 text-amber-950 border-amber-300',
  },
  verde: {
    etiqueta: 'Preventivo',
    clase: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
};

const ETIQUETA_EVENTO: Record<string, string> = {
  dengue_febril: 'Fiebre / Posible Dengue',
  criadero: 'Criadero / Agua Estancada',
  lluvia_aniego: 'Lluvia Intensa / Aniego',
  alerta_rio: 'Crecida / Riesgo de Río',
  solicitud_insumo: 'Apoyo / Insumo en Sector',
};

function construirLinkWhatsapp(telefono?: string | null, texto?: string): string | null {
  if (!telefono) return null;
  const digitos = telefono.replace(/\D/g, '');
  if (!digitos) return null;
  const numeroPe =
    digitos.startsWith('51') && digitos.length >= 11
      ? digitos.slice(0, 11)
      : digitos.length === 9
        ? `51${digitos}`
        : digitos;
  return `https://wa.me/${numeroPe}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;
}

export default function HomePage() {
  const [alertas, setAlertas] = useState<AlertaTerritorial[]>([]);
  const [cargando, setCargando] = useState(true);
  const [soloUrgentes, setSoloUrgentes] = useState(false);
  const [resolviendoId, setResolviendoId] = useState<string | null>(null);
  const [mensajeEstado, setMensajeEstado] = useState<string | null>(null);

  async function cargarAlertas() {
    setCargando(true);
    setMensajeEstado(null);
    try {
      const { data, error } = await supabasePublic
        .from('reportes_territoriales')
        .select('*')
        .neq('estado', 'atendido')
        .order('created_at', { ascending: false })
        .limit(30);

      if (error) throw new Error(error.message);

      const ordenadas = ((data ?? []) as AlertaTerritorial[]).sort((a, b) => {
        const diffRiesgo = (PESO_RIESGO[a.nivel_riesgo] ?? 1) - (PESO_RIESGO[b.nivel_riesgo] ?? 1);
        if (diffRiesgo !== 0) return diffRiesgo;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });

      setAlertas(ordenadas);
    } catch (err) {
      setMensajeEstado(
        err instanceof Error ? err.message : 'No se pudieron cargar las alertas activas.'
      );
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarAlertas();
  }, []);

  const alertasVisibles = useMemo(() => {
    if (!soloUrgentes) return alertas;
    return alertas.filter((a) => a.nivel_riesgo === 'rojo');
  }, [alertas, soloUrgentes]);

  async function resolverAlerta(alertaId: string) {
    setResolviendoId(alertaId);
    setMensajeEstado(null);
    try {
      const res = await fetch('/api/operacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accion: 'actualizar_estado_reporte',
          reporte_id: alertaId,
          estado: 'atendido',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.ok === false) {
        throw new Error(json?.error || 'No se pudo marcar la alerta como resuelta.');
      }

      setAlertas((prev) => prev.filter((item) => item.id !== alertaId));
      setMensajeEstado('Alerta marcada como resuelta y retirada de la cola activa.');
    } catch (err) {
      setMensajeEstado(
        err instanceof Error ? err.message : 'Error al actualizar el estado de la alerta.'
      );
    } finally {
      setResolviendoId(null);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 pb-12">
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
                  Coordinamos respuestas rápidas por sector ante lluvias, crecida de río, criaderos
                  y cuadros febriles, junto con brigadas y campañas comunitarias verificadas.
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
                    Coordinación por sector en Catacaos y caseríos con respaldo médico y
                    organización territorial.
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
                  Cada aviso pasa por validación territorial y seguimiento.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pt-2 space-y-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#0B1F3A]">
                Pedidos de Ayuda y Alertas por Resolver ({alertasVisibles.length})
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Conecta de inmediato con quien necesita apoyo o marca el caso como resuelto al
                completar la atención.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSoloUrgentes((prev) => !prev)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  soloUrgentes
                    ? 'border-rose-600 bg-rose-600 text-white'
                    : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                }`}
              >
                {soloUrgentes ? 'Viendo solo urgentes' : 'Solo urgentes'}
              </button>

              <button
                type="button"
                onClick={cargarAlertas}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Actualizar</span>
              </button>
            </div>
          </div>

          {mensajeEstado && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-800">
              {mensajeEstado}
            </div>
          )}

          {cargando ? (
            <p className="py-6 text-sm text-slate-500">Cargando alertas y pedidos de ayuda...</p>
          ) : alertasVisibles.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center space-y-2">
              <p className="text-sm font-bold text-slate-700">
                No hay alertas abiertas en este filtro por ahora.
              </p>
              <p className="text-xs text-slate-500">
                Si necesitas reportar un caso nuevo, puedes usar el aviso rápido.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {alertasVisibles.map((alerta) => {
                const estilo = ESTILO_RIESGO[alerta.nivel_riesgo] ?? ESTILO_RIESGO.ambar;
                const tipoTexto = ETIQUETA_EVENTO[alerta.tipo_evento] || alerta.tipo_evento;
                const mensajeWa = `Hola, escribo desde Minka Salud para apoyar con el reporte "${tipoTexto}" en ${alerta.provincia_distrito} · ${alerta.sector}: "${alerta.descripcion}".`;
                const linkWa =
                  construirLinkWhatsapp(alerta.contacto_whatsapp, mensajeWa) ||
                  construirLinkWhatsapp('948263586', mensajeWa);

                return (
                  <article
                    key={alerta.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${estilo.clase}`}
                        >
                          <AlertCircle className="h-3.5 w-3.5" />
                          {estilo.etiqueta}
                        </span>
                        <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-800">
                          {tipoTexto}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0B1F3A]">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-orange-600" />
                        <span>
                          {alerta.provincia_distrito} · {alerta.sector} ({alerta.region})
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm font-medium leading-relaxed text-slate-800">
                        {alerta.descripcion}
                      </p>

                      {alerta.referencia_ubicacion && (
                        <p className="text-[11px] text-slate-500">
                          Ref.: {alerta.referencia_ubicacion}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80">
                      {linkWa && (
                        <a
                          href={linkWa}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-extrabold text-white transition"
                        >
                          <PhoneCall className="h-3.5 w-3.5" />
                          <span>Contactar / Ayudar</span>
                        </a>
                      )}

                      <button
                        type="button"
                        disabled={resolviendoId === alerta.id}
                        onClick={() => resolverAlerta(alerta.id)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-50 px-3.5 py-2 text-xs font-bold text-slate-800 transition"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                        <span>
                          {resolviendoId === alerta.id ? 'Resolviendo...' : 'Marcar resuelto'}
                        </span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
