'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  MapPin,
  PhoneCall,
  CheckCircle2,
  ShieldAlert,
  Droplets,
  Bug,
  Package,
  Radio,
  ArrowLeft,
} from 'lucide-react';
import { supabasePublic } from '@/lib/supabase';

type NodoTerritorial = {
  id: string;
  region: string;
  provincia_distrito: string;
  sector: string;
  zona_tipo: string;
  lider_nombre: string;
  lider_whatsapp: string;
  rol_brigada: string;
  stock_resumen: string | null;
  activo: boolean;
};

type TipoEvento =
  | 'dengue_febril'
  | 'criadero'
  | 'lluvia_aniego'
  | 'alerta_rio'
  | 'solicitud_insumo';

type NivelRiesgo = 'verde' | 'ambar' | 'rojo';

const REGIONES_NORTE = [
  'Piura',
  'Tumbes',
  'Lambayeque',
  'La Libertad',
  'Cajamarca',
  'Ancash',
];

const DISTRITOS_POR_REGION: Record<string, string[]> = {
  Piura: [
    'Catacaos',
    'Piura',
    'Castilla',
    'Veintiséis de Octubre',
    'Sullana',
    'Sechura',
    'La Arena',
    'La Unión',
  ],
  Tumbes: ['Tumbes', 'Zarumilla', 'Contralmirante Villar'],
  Lambayeque: ['Chiclayo', 'Lambayeque', 'José Leonardo Ortiz', 'Ferreñafe'],
  'La Libertad': ['Trujillo', 'Chepén', 'Pacasmayo', 'Virú'],
  Cajamarca: ['Cajamarca', 'Jaén', 'Chota'],
  Ancash: ['Chimbote', 'Nuevo Chimbote', 'Casma', 'Huaraz'],
};

const TIPOS_EVENTO: {
  id: TipoEvento;
  label: string;
  sub: string;
  icono: typeof AlertTriangle;
}[] = [
  {
    id: 'dengue_febril',
    label: 'Fiebre / Posible Dengue',
    sub: 'Caso febril, malestar o seguimiento comunitario',
    icono: Bug,
  },
  {
    id: 'criadero',
    label: 'Criadero / Agua Estancada',
    sub: 'Post-lluvia, recipientes o foco de zancudos',
    icono: Droplets,
  },
  {
    id: 'lluvia_aniego',
    label: 'Lluvia Intensa / Aniego',
    sub: 'Calles inundadas, drenaje o vivienda afectada',
    icono: AlertTriangle,
  },
  {
    id: 'alerta_rio',
    label: 'Crecida / Riesgo de Río',
    sub: 'Desborde, ribera vulnerable o evacuación',
    icono: Radio,
  },
  {
    id: 'solicitud_insumo',
    label: 'Apoyo / Insumo en Sector',
    sub: 'Botiquín, repelente, agua o kit básico',
    icono: Package,
  },
];

const NIVELES_RIESGO: {
  id: NivelRiesgo;
  titulo: string;
  guia: string;
  claseBoton: string;
  claseActivo: string;
}[] = [
  {
    id: 'verde',
    titulo: 'Leve / Preventivo',
    guia: 'Seguimiento comunitario, reporte preventivo o insumo básico sin urgencia vital.',
    claseBoton: 'border-emerald-300 bg-emerald-50 text-emerald-950',
    claseActivo: 'border-emerald-600 bg-emerald-600 text-white ring-2 ring-emerald-300',
  },
  {
    id: 'ambar',
    titulo: 'Atención Prioritaria',
    guia: 'Fiebre persistente, aniego en vivienda o coordinación pronta con nodo de sector.',
    claseBoton: 'border-amber-300 bg-amber-50 text-amber-950',
    claseActivo: 'border-amber-500 bg-amber-500 text-slate-950 ring-2 ring-amber-300',
  },
  {
    id: 'rojo',
    titulo: 'Alarma / Derivación Urgente',
    guia: 'Signos de alarma (sangrado, dolor abdominal intenso, vómitos persistentes, desmayo) o riesgo inminente: acudir a establecimiento de salud o emergencia.',
    claseBoton: 'border-rose-300 bg-rose-50 text-rose-950',
    claseActivo: 'border-rose-600 bg-rose-600 text-white ring-2 ring-rose-300',
  },
];

function urlWhatsApp(raw?: string | null, texto?: string): string | null {
  if (!raw) return null;
  const digitos = raw.replace(/\D/g, '');
  if (!digitos) return null;
  const num =
    digitos.startsWith('51') && digitos.length >= 11
      ? digitos.slice(0, 11)
      : digitos.length === 9
        ? `51${digitos}`
        : digitos;
  return `https://wa.me/${num}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;
}

export default function EmergenciaTerritorialPage() {
  const [region, setRegion] = useState('Piura');
  const [provinciaDistrito, setProvinciaDistrito] = useState('Catacaos');
  const [sector, setSector] = useState('');
  const [referenciaUbicacion, setReferenciaUbicacion] = useState('');
  const [tipoEvento, setTipoEvento] = useState<TipoEvento>('dengue_febril');
  const [nivelRiesgo, setNivelRiesgo] = useState<NivelRiesgo>('ambar');
  const [descripcion, setDescripcion] = useState('');
  const [contactoNombre, setContactoNombre] = useState('');
  const [contactoWhatsapp, setContactoWhatsapp] = useState('');

  const [nodos, setNodos] = useState<NodoTerritorial[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reporteCreadoId, setReporteCreadoId] = useState<string | null>(null);

  useEffect(() => {
    async function cargarNodos() {
      try {
        const { data } = await supabasePublic
          .from('nodos_territoriales')
          .select(
            'id, region, provincia_distrito, sector, zona_tipo, lider_nombre, lider_whatsapp, rol_brigada, stock_resumen, activo'
          )
          .eq('activo', true);

        setNodos((data ?? []) as NodoTerritorial[]);
      } catch {
        // Si aún no se crea la tabla en Supabase, el formulario sigue operativo
      }
    }
    cargarNodos();
  }, []);

  const distritosDisponibles = DISTRITOS_POR_REGION[region] ?? ['Principal'];

  const nodoSugerido = nodos.find((n) => {
    const mismaZona =
      n.provincia_distrito.trim().toLowerCase() === provinciaDistrito.trim().toLowerCase();
    const coincideSector =
      sector.trim().length > 0 &&
      n.sector.toLowerCase().includes(sector.trim().toLowerCase());
    return mismaZona && (coincideSector || !sector.trim());
  });

  function cambiarRegion(nuevaRegion: string) {
    setRegion(nuevaRegion);
    const lista = DISTRITOS_POR_REGION[nuevaRegion] ?? ['Principal'];
    setProvinciaDistrito(lista[0]);
  }

  async function enviarReporte(e: React.FormEvent) {
    e.preventDefault();
    if (!sector.trim() || !descripcion.trim()) {
      setErrorMsg('Indica el sector/caserío y qué está ocurriendo o qué apoyo necesitas.');
      return;
    }

    setEnviando(true);
    setErrorMsg(null);
    setReporteCreadoId(null);

    try {
      const res = await fetch('/api/operacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accion: 'registrar_reporte_territorial',
          reporte: {
            region,
            provincia_distrito: provinciaDistrito.trim(),
            sector: sector.trim(),
            referencia_ubicacion: referenciaUbicacion.trim() || null,
            tipo_evento: tipoEvento,
            nivel_riesgo: nivelRiesgo,
            descripcion: descripcion.trim(),
            contacto_nombre: contactoNombre.trim() || null,
            contacto_whatsapp: contactoWhatsapp.trim() || null,
            nodo_asignado_id: nodoSugerido?.id ?? null,
          },
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.ok === false) {
        throw new Error(json?.error || 'No se pudo enviar el reporte territorial.');
      }

      setReporteCreadoId(json?.data?.id || 'enviado');
      setDescripcion('');
      setReferenciaUbicacion('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al enviar el reporte.');
    } finally {
      setEnviando(false);
    }
  }

  const waLider = nodoSugerido
    ? urlWhatsApp(
        nodoSugerido.lider_whatsapp,
        `Hola ${nodoSugerido.lider_nombre}, reporto desde ${provinciaDistrito} · Sector ${sector || nodoSugerido.sector} (${region}) vía Minka Salud: ${descripcion || 'solicitud de apoyo/coordinación'}.`
      )
    : null;

  return (
    <main className="min-h-screen bg-[#FAF8F5] text-slate-900 px-4 py-6 sm:py-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              <ShieldAlert className="w-4 h-4" />
              Minka Salud · Red Territorial Norte
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
              Reporte Rápido · Lluvias, Río y Dengue
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Canal ágil para Catacaos y el norte: conecta reportes de campo con líderes de sector,
              brigadas y orientación de salud.
            </p>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-800 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Inicio Minka Salud</span>
          </Link>
        </header>

        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 leading-relaxed">
          <strong>Orientación comunitaria y sanitaria:</strong> Los líderes de sector y voluntarios
          apoyan en alerta temprana, logística cercana y orientación de semáforo;{' '}
          <strong>no reemplazan el diagnóstico ni la receta médica</strong>. Ante signos de alarma
          de dengue o emergencia grave, acude de inmediato a un establecimiento de salud.
        </div>

        {reporteCreadoId && (
          <div className="rounded-2xl border border-emerald-400 bg-emerald-50 p-4 space-y-2 text-emerald-950">
            <div className="flex items-center gap-2 font-extrabold text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
              <span>Reporte registrado y enviado a coordinación</span>
            </div>
            <p className="text-xs leading-relaxed">
              Tu aviso para <strong>{provinciaDistrito} · {sector}</strong> ({region}) ya quedó
              registrado para asignación de sector o seguimiento.
            </p>
            {waLider && nodoSugerido && (
              <a
                href={waLider}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-4 py-2 text-xs transition"
              >
                <PhoneCall className="w-4 h-4" />
                <span>Avisar también al Líder de Sector ({nodoSugerido.lider_nombre})</span>
              </a>
            )}
          </div>
        )}

        {errorMsg && (
          <div className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
            {errorMsg}
          </div>
        )}

        <form
          onSubmit={enviarReporte}
          className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5"
        >
          {/* 1. Ubicación territorial */}
          <div className="space-y-3">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0B1F3A] flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#EA580C]" />
              1. Ubicación del Sector
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Región *
                </label>
                <select
                  value={region}
                  onChange={(e) => cambiarRegion(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                >
                  {REGIONES_NORTE.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Provincia / Distrito *
                </label>
                <input
                  list="lista-distritos"
                  type="text"
                  required
                  value={provinciaDistrito}
                  onChange={(e) => setProvinciaDistrito(e.target.value)}
                  placeholder="Ej. Catacaos, Sullana, Chiclayo..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                />
                <datalist id="lista-distritos">
                  {distritosDisponibles.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Sector, asentamiento, caserío o zona *
                </label>
                <input
                  type="text"
                  required
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  placeholder="Ej. Monte Sullón, Narihualá, Casco Urbano..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Referencia / calle / punto cercano
                </label>
                <input
                  type="text"
                  value={referenciaUbicacion}
                  onChange={(e) => setReferenciaUbicacion(e.target.value)}
                  placeholder="Ej. Cerca de plaza, canal, posta o colegio"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>
            </div>

            {nodoSugerido && (
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-extrabold text-[#0B1F3A]">
                    Nodo activo en zona: {nodoSugerido.sector}
                  </span>{' '}
                  <span className="text-slate-600">
                    · Líder/Enlace: <strong>{nodoSugerido.lider_nombre}</strong>
                  </span>
                  {nodoSugerido.stock_resumen && (
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Apoyo/insumos: {nodoSugerido.stock_resumen}
                    </p>
                  )}
                </div>
                {waLider && (
                  <a
                    href={waLider}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 text-xs inline-flex items-center gap-1"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>WhatsApp Nodo</span>
                  </a>
                )}
              </div>
            )}
          </div>

          {/* 2. Tipo de evento */}
          <div className="space-y-2.5">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0B1F3A]">
              2. Tipo de Reporte o Necesidad
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TIPOS_EVENTO.map((ev) => {
                const Icono = ev.icono;
                const seleccionado = tipoEvento === ev.id;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setTipoEvento(ev.id)}
                    className={`rounded-2xl border p-3 text-left transition flex items-start gap-2.5 ${
                      seleccionado
                        ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white shadow-sm'
                        : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100 text-slate-900'
                    }`}
                  >
                    <Icono
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        seleccionado ? 'text-amber-400' : 'text-[#EA580C]'
                      }`}
                    />
                    <div>
                      <p className="text-xs font-extrabold">{ev.label}</p>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          seleccionado ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        {ev.sub}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Semáforo de prioridad */}
          <div className="space-y-2.5">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0B1F3A]">
              3. Semáforo de Prioridad
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {NIVELES_RIESGO.map((niv) => {
                const activo = nivelRiesgo === niv.id;
                return (
                  <button
                    key={niv.id}
                    type="button"
                    onClick={() => setNivelRiesgo(niv.id)}
                    className={`rounded-2xl border p-3 text-left transition ${
                      activo ? niv.claseActivo : niv.claseBoton
                    }`}
                  >
                    <p className="text-xs font-extrabold">{niv.titulo}</p>
                    <p
                      className={`text-[11px] mt-1 leading-snug ${
                        activo ? 'opacity-95' : 'opacity-80'
                      }`}
                    >
                      {niv.guia}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Detalle y contacto */}
          <div className="space-y-3">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0B1F3A]">
              4. Detalle y Contacto
            </h2>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ¿Qué sucede o qué apoyo/insumo se requiere? *
              </label>
              <textarea
                rows={3}
                required
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Ej. Vecino con fiebre hace 2 días y criaderos tras lluvia, o agua estancada en calle principal..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nombre de contacto (opcional)
                </label>
                <input
                  type="text"
                  value={contactoNombre}
                  onChange={(e) => setContactoNombre(e.target.value)}
                  placeholder="Tu nombre o líder vecinal"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Celular / WhatsApp de enlace (opcional)
                </label>
                <input
                  type="tel"
                  value={contactoWhatsapp}
                  onChange={(e) => setContactoWhatsapp(e.target.value)}
                  placeholder="Ej. 944123456"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={enviando}
            className="w-full rounded-2xl bg-[#EA580C] hover:bg-orange-700 disabled:opacity-50 text-white font-extrabold py-3.5 px-6 text-sm transition shadow-sm"
          >
            {enviando ? 'Enviando reporte territorial...' : 'Enviar Reporte Territorial'}
          </button>
        </form>
      </div>
    </main>
  );
}
