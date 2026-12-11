'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  MapPin,
  PhoneCall,
  AlertTriangle,
  ShieldCheck,
  Search,
  PackageCheck,
  Coins,
  Users,
} from 'lucide-react';
import { supabasePublic } from '@/lib/supabase';

type NodoPublico = {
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

type ResumenSectorPublico = {
  clave: string;
  region: string;
  distrito: string;
  sector: string;
  total: number;
  enRuta: number;
  derivadosSalud: number;
  atendidos: number;
  nivelDominante: 'rojo' | 'ambar' | 'verde';
};

const ETIQUETA_ROL: Record<string, string> = {
  nodo_botiquin: 'Nodo BotiquÃ­n / Ãšltima Milla',
  salud_dengue: 'Enlace Salud / Dengue',
  alerta_rio: 'Alerta Temprana RÃ­o / Lluvia',
  drenaje: 'PrevenciÃ³n y Drenaje',
  evacuacion_rescate: 'EvacuaciÃ³n y Rescate',
  logistica_albergue: 'LogÃ­stica y Albergue',
};

const BADGE_SEMAFORO: Record<'rojo' | 'ambar' | 'verde', { label: string; clase: string }> = {
  rojo: {
    label: 'Alerta Alta',
    clase: 'bg-rose-100 text-rose-900 border-rose-300',
  },
  ambar: {
    label: 'AtenciÃ³n Activa',
    clase: 'bg-amber-100 text-amber-950 border-amber-300',
  },
  verde: {
    label: 'Seguimiento / Preventivo',
    clase: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
};

function construirUrlWhatsApp(raw?: string | null, texto?: string): string | null {
  if (!raw) return null;
  const digitos = raw.replace(/\D/g, '');
  if (!digitos) return null;
  const numero =
    digitos.startsWith('51') && digitos.length >= 11
      ? digitos.slice(0, 11)
      : digitos.length === 9
        ? `51${digitos}`
        : digitos;
  return `https://wa.me/${numero}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;
}

export default function RedTerritorialPublicaPage() {
  const [nodos, setNodos] = useState<NodoPublico[]>([]);
  const [sectoresResumen, setSectoresResumen] = useState<ResumenSectorPublico[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [regionFiltro, setRegionFiltro] = useState('todas');
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargarVistaPublica() {
      setCargando(true);
      try {
        const [{ data: nodosData }, { data: reportesData }] = await Promise.all([
          supabasePublic
            .from('nodos_territoriales')
            .select(
              'id, region, provincia_distrito, sector, zona_tipo, lider_nombre, lider_whatsapp, rol_brigada, stock_resumen, activo'
            )
            .eq('activo', true)
            .order('created_at', { ascending: false }),
          supabasePublic
            .from('reportes_territoriales')
            .select('region, provincia_distrito, sector, nivel_riesgo, estado')
            .limit(200),
        ]);

        setNodos((nodosData ?? []) as NodoPublico[]);

        const mapaSectores: Record<string, ResumenSectorPublico> = {};
        for (const rep of (reportesData ?? []) as {
          region?: string;
          provincia_distrito?: string;
          sector?: string;
          nivel_riesgo?: string;
          estado?: string;
        }[]) {
          const region = rep.region || 'Piura';
          const distrito = rep.provincia_distrito || 'Catacaos';
          const sector = rep.sector || 'Sector General';
          const clave = `${region}|${distrito}|${sector}`;

          if (!mapaSectores[clave]) {
            mapaSectores[clave] = {
              clave,
              region,
              distrito,
              sector,
              total: 0,
              enRuta: 0,
              derivadosSalud: 0,
              atendidos: 0,
              nivelDominante: 'verde',
            };
          }

          mapaSectores[clave].total += 1;
          if (rep.estado === 'en_ruta') mapaSectores[clave].enRuta += 1;
          if (rep.estado === 'derivado_salud') mapaSectores[clave].derivadosSalud += 1;
          if (rep.estado === 'atendido') mapaSectores[clave].atendidos += 1;

          if (rep.nivel_riesgo === 'rojo') {
            mapaSectores[clave].nivelDominante = 'rojo';
          } else if (
            rep.nivel_riesgo === 'ambar' &&
            mapaSectores[clave].nivelDominante !== 'rojo'
          ) {
            mapaSectores[clave].nivelDominante = 'ambar';
          }
        }

        const ordenados = Object.values(mapaSectores).sort((a, b) => {
          const peso = (n: 'rojo' | 'ambar' | 'verde') => (n === 'rojo' ? 3 : n === 'ambar' ? 2 : 1);
          return peso(b.nivelDominante) - peso(a.nivelDominante) || b.total - a.total;
        });

        setSectoresResumen(ordenados);
      } catch {
        // Mantiene la vista pÃºblica usable aunque falte alguna tabla o fila
      } finally {
        setCargando(false);
      }
    }

    cargarVistaPublica();
  }, []);

  const regionesDisponibles = Array.from(
    new Set(nodos.map((n) => n.region).filter(Boolean))
  );

  const q = busqueda.trim().toLowerCase();

  const nodosFiltrados = nodos.filter((n) => {
    const okRegion = regionFiltro === 'todas' || n.region === regionFiltro;
    const okTexto =
      !q ||
      n.sector.toLowerCase().includes(q) ||
      n.provincia_distrito.toLowerCase().includes(q) ||
      n.lider_nombre.toLowerCase().includes(q) ||
      (n.stock_resumen ?? '').toLowerCase().includes(q);
    return okRegion && okTexto;
  });

  const sectoresFiltrados = sectoresResumen.filter((s) => {
    const okRegion = regionFiltro === 'todas' || s.region === regionFiltro;
    const okTexto =
      !q || s.sector.toLowerCase().includes(q) || s.distrito.toLowerCase().includes(q);
    return okRegion && okTexto;
  });

  return (
    <main className="min-h-screen bg-[#FAF8F5] text-slate-900 px-4 py-6 sm:py-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Encabezado para vecinos y aliados */}
        <header className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-7 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              <ShieldCheck className="w-4 h-4" />
              Minka Salud Â· Red Comunitaria Norte
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
              LÃ­deres por Sector, Brigadas y Estado Comunitario
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              Ubica tu enlace o nodo cercano en Catacaos y otras zonas del norte ante lluvias,
              crecida de rÃ­o o brotes de dengue, o reporta una necesidad en segundos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/emergencia"
              className="inline-flex items-center gap-2 rounded-2xl bg-[#EA580C] hover:bg-orange-700 text-white font-extrabold px-5 py-3 text-xs sm:text-sm transition shadow-sm"
            >
              <AlertTriangle className="w-4 h-4" />
              <span>Reportar Emergencia / Caso</span>
            </Link>
          </div>
        </header>

        {/* Aviso sanitario claro para la comunidad */}
        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 leading-relaxed">
          <strong>CÃ³mo funciona el apoyo comunitario:</strong> Los lÃ­deres de sector y brigadas
          apoyan en alerta temprana, orientaciÃ³n de semÃ¡foro, logÃ­stica cercana y entrega de
          insumos coordinada. <strong>No sustituyen la evaluaciÃ³n ni receta mÃ©dica</strong>. Si hay
          signos de alarma por dengue o emergencia grave, acude al establecimiento de salud mÃ¡s
          cercano.
        </div>

        {/* Buscador y filtro de regiÃ³n */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar sector, caserÃ­o, distrito (Catacaos, Piura...) o botiquÃ­n..."
              className="w-full rounded-2xl bg-white border border-slate-300 pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
            />
          </div>

          <select
            value={regionFiltro}
            onChange={(e) => setRegionFiltro(e.target.value)}
            className="w-full rounded-2xl bg-white border border-slate-300 px-3.5 py-2.5 text-sm font-bold text-slate-800 focus:border-[#0B1F3A] focus:outline-none"
          >
            <option value="todas">Todas las regiones</option>
            {regionesDisponibles.map((reg) => (
              <option key={reg} value={reg}>
                {reg}
              </option>
            ))}
          </select>
        </div>

        {/* Estado agregado por sector (sin datos personales de vecinos) */}
        <section className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 space-y-3 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-extrabold text-[#0B1F3A]">
              Estado Comunitario por Sector
            </h2>
            <span className="text-[11px] font-bold text-slate-500">
              Resumen agregado de campo
            </span>
          </div>

          {cargando ? (
            <p className="text-xs text-slate-500 py-3">Cargando estado de sectores...</p>
          ) : sectoresFiltrados.length === 0 ? (
            <p className="text-xs text-slate-500 py-3">
              AÃºn no hay reportes agrupados para este filtro. Si necesitas informar algo, usa{' '}
              <Link href="/emergencia" className="underline font-bold text-[#EA580C]">
                Reportar Emergencia / Caso
              </Link>
              .
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {sectoresFiltrados.map((sec) => {
                const badge = BADGE_SEMAFORO[sec.nivelDominante];
                return (
                  <div
                    key={sec.clave}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-[#0B1F3A]">{sec.sector}</p>
                        <p className="text-[11px] text-slate-500">
                          {sec.distrito} Â· {sec.region}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold shrink-0 ${badge.clase}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 text-[11px] text-slate-700 font-semibold">
                      <span>{sec.total} avisos</span>
                      {sec.enRuta > 0 && <span>Â· {sec.enRuta} en ruta</span>}
                      {sec.derivadosSalud > 0 && <span>Â· {sec.derivadosSalud} a salud</span>}
                      {sec.atendidos > 0 && <span>Â· {sec.atendidos} atendidos</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Directorio de lÃ­deres y nodos por sector */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-extrabold text-[#0B1F3A] flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-700" />
              <span>LÃ­deres y Nodos Activos por Sector ({nodosFiltrados.length})</span>
            </h2>
          </div>

          {cargando ? (
            <div className="rounded-3xl bg-white border border-slate-200 p-6 text-xs text-slate-500">
              Cargando nodos de sector...
            </div>
          ) : nodosFiltrados.length === 0 ? (
            <div className="rounded-3xl bg-white border border-slate-200 p-6 text-center space-y-2">
              <p className="text-sm font-bold text-[#0B1F3A]">
                AÃºn no hay nodos registrados en este filtro.
              </p>
              <p className="text-xs text-slate-600">
                Puedes enviar tu reporte de forma directa desde la secciÃ³n de emergencias.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {nodosFiltrados.map((nodo) => {
                const waUrl = construirUrlWhatsApp(
                  nodo.lider_whatsapp,
                  `Hola ${nodo.lider_nombre}, te escribo desde ${nodo.provincia_distrito} Â· Sector ${nodo.sector} por coordinaciÃ³n comunitaria vÃ­a Minka Salud.`
                );

                return (
                  <article
                    key={nodo.id}
                    className="rounded-3xl bg-white border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0B1F3A]">
                          <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
                          {nodo.provincia_distrito} Â· {nodo.sector}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-extrabold">
                          {ETIQUETA_ROL[nodo.rol_brigada] || nodo.rol_brigada}
                        </span>
                      </div>

                      <p className="text-sm font-extrabold text-slate-900">
                        Enlace / LÃ­der: {nodo.lider_nombre}
                      </p>

                      {nodo.stock_resumen && (
                        <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                          <strong>Apoyo / insumos en nodo:</strong> {nodo.stock_resumen}
                        </p>
                      )}
                    </div>

                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-2.5 px-4 text-xs inline-flex items-center justify-center gap-1.5 transition"
                      >
                        <PhoneCall className="w-4 h-4" />
                        <span>Contactar al LÃ­der de Sector por WhatsApp</span>
                      </a>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Transparencia de campaÃ±a y Ãºltima milla para donantes y vecinos */}
        <section className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-3">
          <h2 className="text-base font-extrabold text-[#0B1F3A]">
            Transparencia de Apoyo y Ãšltima Milla
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Cuando una campaÃ±a o aporte apoya botiquines, prevenciÃ³n de dengue o kits ante lluvias
            y crecida de rÃ­o, los recursos se separan con claridad:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-start gap-2.5">
              <PackageCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-extrabold text-emerald-950">Fondo Directo de Insumos y Apoyo</p>
                <p className="text-emerald-900 mt-0.5">
                  Destinado a botiquines de sector, insumos bÃ¡sicos y atenciÃ³n solidaria trazable.
                </p>
              </div>
            </div>
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5">
              <Coins className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
              <div>
                <p className="font-extrabold text-amber-950">
                  Fee de CoordinaciÃ³n y Ãšltima Milla
                </p>
                <p className="text-amber-900 mt-0.5">
                  Sostiene la logÃ­stica local, reposiciÃ³n de nodos y registro de entregas sin
                  depender de improvisaciÃ³n.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
