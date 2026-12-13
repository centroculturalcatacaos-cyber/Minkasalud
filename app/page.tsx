'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  MapPin,
  PhoneCall,
  AlertCircle,
  RefreshCw,
  HeartHandshake,
  X,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { supabasePublic } from '@/lib/supabase';

type EstadoAlerta = 'pendiente' | 'en_ruta' | 'derivado_salud' | 'atendido';

type AlertaTerritorial = {
  id: string;
  region?: string | null;
  provincia_distrito?: string | null;
  sector?: string | null;
  referencia_ubicacion?: string | null;
  tipo_evento?: string | null;
  nivel_riesgo?: 'verde' | 'ambar' | 'rojo' | string | null;
  descripcion?: string | null;
  estado?: EstadoAlerta | string | null;
  created_at?: string | null;
};

const WHATSAPP_CENTRAL = '51948263586';

const PESO_RIESGO: Record<string, number> = {
  rojo: 0,
  ambar: 1,
  verde: 2,
};

const ESTILO_RIESGO: Record<string, { etiqueta: string; clase: string }> = {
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

const ESTILO_ESTADO: Record<
  Exclude<EstadoAlerta, 'atendido'>,
  { etiqueta: string; clase: string }
> = {
  pendiente: {
    etiqueta: 'Abierto · Por atender',
    clase: 'bg-slate-100 text-slate-800 border-slate-300',
  },
  en_ruta: {
    etiqueta: 'En coordinación / En ruta',
    clase: 'bg-sky-100 text-sky-900 border-sky-300',
  },
  derivado_salud: {
    etiqueta: 'Derivado a salud',
    clase: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  },
};

const ETIQUETA_EVENTO: Record<string, string> = {
  dengue_febril: 'Fiebre / Posible Dengue',
  criadero: 'Criadero / Agua Estancada',
  lluvia_aniego: 'Lluvia Intensa / Aniego',
  alerta_rio: 'Crecida / Riesgo de Río',
  solicitud_insumo: 'Apoyo / Insumo en Sector',
};

function normalizarEstado(valor: unknown): Exclude<EstadoAlerta, 'atendido'> {
  const limpio = String(valor ?? '').trim().toLowerCase();
  if (limpio === 'en_ruta') return 'en_ruta';
  if (limpio === 'derivado_salud') return 'derivado_salud';
  return 'pendiente';
}

function normalizarRiesgo(valor: unknown): 'verde' | 'ambar' | 'rojo' {
  const limpio = String(valor ?? '').trim().toLowerCase();
  if (limpio === 'rojo' || limpio === 'ambar' || limpio === 'verde') {
    return limpio;
  }
  return 'ambar';
}

export default function HomePage() {
  const [alertas, setAlertas] = useState<AlertaTerritorial[]>([]);
  const [cargando, setCargando] = useState(true);
  const [soloUrgentes, setSoloUrgentes] = useState(false);
  const [mensajeEstado, setMensajeEstado] = useState<string | null>(null);

  const [alertaSeleccionada, setAlertaSeleccionada] = useState<AlertaTerritorial | null>(null);
  const [ayudanteNombre, setAyudanteNombre] = useState('');
  const [ayudanteWhatsapp, setAyudanteWhatsapp] = useState('');
  const [ayudanteAporte, setAyudanteAporte] = useState('');
  const [enviandoOferta, setEnviandoOferta] = useState(false);
  const [errorModal, setErrorModal] = useState<string | null>(null);
  const [linkCentralListo, setLinkCentralListo] = useState<string | null>(null);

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
        const ra = normalizarRiesgo(a.nivel_riesgo);
        const rb = normalizarRiesgo(b.nivel_riesgo);
        const diffRiesgo = (PESO_RIESGO[ra] ?? 1) - (PESO_RIESGO[rb] ?? 1);
        if (diffRiesgo !== 0) return diffRiesgo;
        const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
        const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
        return tb - ta;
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
    return alertas.filter((a) => normalizarRiesgo(a.nivel_riesgo) === 'rojo');
  }, [alertas, soloUrgentes]);

  function abrirModalAyuda(alerta: AlertaTerritorial) {
    setAlertaSeleccionada(alerta);
    setErrorModal(null);
    setLinkCentralListo(null);
    setAyudanteAporte('');
  }

  function cerrarModalAyuda() {
    setAlertaSeleccionada(null);
    setErrorModal(null);
    setLinkCentralListo(null);
  }

  async function enviarOfertaAyuda(e: React.FormEvent) {
    e.preventDefault();
    if (!alertaSeleccionada) return;

    const nombre = ayudanteNombre.trim();
    const whatsapp = ayudanteWhatsapp.trim();
    const aporte = ayudanteAporte.trim();

    if (!nombre || !whatsapp || !aporte) {
      setErrorModal('Por favor completa tu nombre, WhatsApp y cómo puedes apoyar.');
      return;
    }

    setEnviandoOferta(true);
    setErrorModal(null);

    try {
      const eventoClave = String(alertaSeleccionada.tipo_evento || 'Alerta');
      const tipoTexto = ETIQUETA_EVENTO[eventoClave] || eventoClave;
      const distritoTexto = String(alertaSeleccionada.provincia_distrito || 'Catacaos');
      const sectorTexto = String(alertaSeleccionada.sector || 'Sector');

      const res = await fetch('/api/operacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accion: 'ofrecer_ayuda_alerta',
          reporte_id: alertaSeleccionada.id,
          provincia_distrito: distritoTexto,
          sector: sectorTexto,
          tipo_evento: tipoTexto,
          nivel_riesgo: normalizarRiesgo(alertaSeleccionada.nivel_riesgo),
          ayudante_nombre: nombre,
          ayudante_whatsapp: whatsapp,
          ayudante_aporte: aporte,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.ok === false) {
        throw new Error(json?.error || 'No se pudo registrar tu oferta de ayuda.');
      }

      const textoWa = `Hola Coordinación Minka Salud, soy ${nombre} (${whatsapp}). Quiero ayudar en el caso "${tipoTexto}" de ${distritoTexto} · ${sectorTexto} (ID: ${String(alertaSeleccionada.id).slice(0, 8)}). Puedo apoyar con: ${aporte}.`;
      setLinkCentralListo(`https://wa.me/${WHATSAPP_CENTRAL}?text=${encodeURIComponent(textoWa)}`);
    } catch (err) {
      setErrorModal(err instanceof Error ? err.message : 'Ocurrió un error al enviar.');
    } finally {
      setEnviandoOferta(false);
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
                Pedidos de Ayuda y Alertas Activas ({alertasVisibles.length})
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Postúlate para apoyar en un caso activo y coordina directamente con la central de
                Minka Salud.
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
                const riesgo = normalizarRiesgo(alerta.nivel_riesgo);
                const estilo = ESTILO_RIESGO[riesgo] ?? ESTILO_RIESGO.ambar;
                const estadoClave = normalizarEstado(alerta.estado);
                const estadoInfo = ESTILO_ESTADO[estadoClave] ?? ESTILO_ESTADO.pendiente;
                const eventoClave = String(alerta.tipo_evento || 'Alerta');
                const tipoTexto = ETIQUETA_EVENTO[eventoClave] || eventoClave;
                const yaEnAtencion =
                  estadoClave === 'en_ruta' || estadoClave === 'derivado_salud';

                return (
                  <article
                    key={alerta.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${estilo.clase}`}
                          >
                            <AlertCircle className="h-3.5 w-3.5" />
                            {estilo.etiqueta}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${estadoInfo.clase}`}
                          >
                            <Clock className="h-3 w-3" />
                            {estadoInfo.etiqueta}
                          </span>
                        </div>

                        <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-800">
                          {tipoTexto}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0B1F3A]">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-orange-600" />
                        <span>
                          {alerta.provincia_distrito || 'Catacaos'} · {alerta.sector || 'Sector'} (
                          {alerta.region || 'Piura'})
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm font-medium leading-relaxed text-slate-800">
                        {alerta.descripcion || ''}
                      </p>

                      {alerta.referencia_ubicacion && (
                        <p className="text-[11px] text-slate-500">
                          Ref.: {alerta.referencia_ubicacion}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-200/80">
                      <button
                        type="button"
                        onClick={() => abrirModalAyuda(alerta)}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2.5 text-xs font-extrabold text-white transition"
                      >
                        <HeartHandshake className="h-4 w-4" />
                        <span>
                          {yaEnAtencion
                            ? 'Apoyar / Reforzar atención'
                            : 'Quiero ayudar en este caso'}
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

      {alertaSeleccionada && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                  Canalizado por Coordinación Central
                </span>
                <h3 className="text-lg font-extrabold text-[#0B1F3A]">
                  Quiero ayudar en {alertaSeleccionada.sector || 'este sector'}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  {alertaSeleccionada.provincia_distrito || 'Catacaos'} ·{' '}
                  {ETIQUETA_EVENTO[String(alertaSeleccionada.tipo_evento || '')] ||
                    String(alertaSeleccionada.tipo_evento || 'Alerta')}
                </p>
              </div>

              <button
                type="button"
                onClick={cerrarModalAyuda}
                className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {linkCentralListo ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 space-y-1.5">
                  <p className="text-xs font-extrabold text-emerald-950 flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                    <span>¡Aviso enviado a la coordinación!</span>
                  </p>
                  <p className="text-xs text-emerald-900 leading-relaxed">
                    Ya notificamos tu ofrecimiento al comando. Pulsa abajo para abrir el chat
                    directo con la línea central de Minka Salud (948 263 586).
                  </p>
                </div>

                <a
                  href={linkCentralListo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-3 text-xs sm:text-sm font-extrabold text-white transition"
                >
                  <PhoneCall className="h-4 w-4" />
                  <span>Continuar en WhatsApp Central</span>
                </a>
              </div>
            ) : (
              <form onSubmit={enviarOfertaAyuda} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tu nombre completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={ayudanteNombre}
                    onChange={(e) => setAyudanteNombre(e.target.value)}
                    placeholder="Ej. María Fernández"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tu número de WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={ayudanteWhatsapp}
                    onChange={(e) => setAyudanteWhatsapp(e.target.value)}
                    placeholder="Ej. 944000111"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    ¿Cómo puedes apoyar? *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={ayudanteAporte}
                    onChange={(e) => setAyudanteAporte(e.target.value)}
                    placeholder="Ej. Soy médico y puedo orientar / Tengo movilidad / Puedo llevar suero y repelente"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                  />
                </div>

                {errorModal && (
                  <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                    {errorModal}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={cerrarModalAyuda}
                    className="rounded-xl border border-slate-300 bg-white hover:bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-700"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={enviandoOferta}
                    className="flex-1 rounded-xl bg-[#0B1F3A] hover:bg-slate-900 disabled:opacity-50 px-4 py-2.5 text-xs font-extrabold text-white transition"
                  >
                    {enviandoOferta
                      ? 'Registrando...'
                      : 'Registrar y contactar central'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
