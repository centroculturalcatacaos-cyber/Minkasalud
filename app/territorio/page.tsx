'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShieldAlert,
  MapPin,
  UserPlus,
  PhoneCall,
  RefreshCw,
  AlertTriangle,
  PlusCircle,
  PackageCheck,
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

type ReporteTerritorial = {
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
  nodo_asignado_id: string | null;
  estado: 'pendiente' | 'en_ruta' | 'derivado_salud' | 'atendido';
  created_at: string;
};

type EntregaRegistro = {
  id: string;
  nodo_id: string;
  reporte_id: string | null;
  tipo_movimiento: 'entrega' | 'reposicion_botiquin';
  region: string;
  provincia_distrito: string;
  sector: string;
  insumos_detalle: string;
  cantidad_kits: number;
  beneficiario_o_referencia: string | null;
  created_at: string;
};

const ETIQUETA_RIESGO: Record<string, { texto: string; clase: string }> = {
  rojo: { texto: 'Alarma / Urgente', clase: 'bg-rose-100 text-rose-900 border-rose-300' },
  ambar: { texto: 'Prioritario', clase: 'bg-amber-100 text-amber-950 border-amber-300' },
  verde: { texto: 'Leve / Preventivo', clase: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
};

const ETIQUETA_EVENTO: Record<string, string> = {
  dengue_febril: 'Fiebre / Dengue',
  criadero: 'Criadero',
  lluvia_aniego: 'Lluvia / Aniego',
  alerta_rio: 'RÃ­o / Crecida',
  solicitud_insumo: 'Insumo / Apoyo',
};

function urlWa(raw?: string | null, msg?: string): string | null {
  if (!raw) return null;
  const d = raw.replace(/\D/g, '');
  if (!d) return null;
  const n = d.startsWith('51') && d.length >= 11 ? d.slice(0, 11) : d.length === 9 ? `51${d}` : d;
  return `https://wa.me/${n}${msg ? `?text=${encodeURIComponent(msg)}` : ''}`;
}

export default function TerritorioComandoPage() {
  const [nodos, setNodos] = useState<NodoTerritorial[]>([]);
  const [reportes, setReportes] = useState<ReporteTerritorial[]>([]);
  const [entregas, setEntregas] = useState<EntregaRegistro[]>([]);
  const [filtroRiesgo, setFiltroRiesgo] = useState<string>('todos');
  const [filtroDistrito, setFiltroDistrito] = useState<string>('todos');
  const [cargando, setCargando] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [avisoOk, setAvisoOk] = useState<string | null>(null);

  // Formulario rÃ¡pido para nuevo nodo/lÃ­der de sector
  const [regionNodo, setRegionNodo] = useState('Piura');
  const [distritoNodo, setDistritoNodo] = useState('Catacaos');
  const [sectorNodo, setSectorNodo] = useState('');
  const [zonaTipoNodo, setZonaTipoNodo] = useState('caserio');
  const [rolBrigadaNodo, setRolBrigadaNodo] = useState('nodo_botiquin');
  const [liderNombre, setLiderNombre] = useState('');
  const [liderWhatsapp, setLiderWhatsapp] = useState('');
  const [stockResumen, setStockResumen] = useState('');
  const [guardandoNodo, setGuardandoNodo] = useState(false);

  // Formulario de entregas en Ãºltima milla y reposiciÃ³n de botiquines
  const [nodoEntregaId, setNodoEntregaId] = useState('');
  const [tipoMovimiento, setTipoMovimiento] = useState<'entrega' | 'reposicion_botiquin'>('entrega');
  const [insumosDetalle, setInsumosDetalle] = useState('');
  const [cantidadKits, setCantidadKits] = useState<number>(1);
  const [beneficiarioRef, setBeneficiarioRef] = useState('');
  const [reporteIdVincular, setReporteIdVincular] = useState('');
  const [marcarAtendido, setMarcarAtendido] = useState(true);
  const [guardandoEntrega, setGuardandoEntrega] = useState(false);

  async function cargarDatos() {
    setCargando(true);
    setErrorMsg(null);
    try {
      const [{ data: nData, error: nErr }, { data: rData, error: rErr }, { data: eData }] =
        await Promise.all([
          supabasePublic
            .from('nodos_territoriales')
            .select('*')
            .eq('activo', true)
            .order('created_at', { ascending: false }),
          supabasePublic
            .from('reportes_territoriales')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(100),
          supabasePublic
            .from('entregas_territoriales')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(30),
        ]);

      if (nErr) throw new Error(nErr.message);
      if (rErr) throw new Error(rErr.message);

      const listaNodos = (nData ?? []) as NodoTerritorial[];
      setNodos(listaNodos);
      setReportes((rData ?? []) as ReporteTerritorial[]);
      setEntregas((eData ?? []) as EntregaRegistro[]);

      if (!nodoEntregaId && listaNodos.length > 0) {
        setNodoEntregaId(listaNodos[0].id);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al cargar datos territoriales.');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarDatos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function crearNodo(e: React.FormEvent) {
    e.preventDefault();
    if (!sectorNodo.trim() || !liderNombre.trim() || !liderWhatsapp.trim()) {
      setErrorMsg('Completa sector, nombre del lÃ­der y WhatsApp para registrar el nodo.');
      return;
    }

    setGuardandoNodo(true);
    setErrorMsg(null);
    setAvisoOk(null);

    try {
      const res = await fetch('/api/operacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accion: 'crear_nodo_territorial',
          nodo: {
            region: regionNodo,
            provincia_distrito: distritoNodo,
            sector: sectorNodo.trim(),
            zona_tipo: zonaTipoNodo,
            rol_brigada: rolBrigadaNodo,
            lider_nombre: liderNombre.trim(),
            lider_whatsapp: liderWhatsapp.trim(),
            stock_resumen: stockResumen.trim() || null,
          },
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.ok === false) {
        throw new Error(json?.error || 'No se pudo guardar el nodo.');
      }

      setAvisoOk(`Nodo registrado en ${distritoNodo} Â· ${sectorNodo.trim()}.`);
      setSectorNodo('');
      setLiderNombre('');
      setLiderWhatsapp('');
      setStockResumen('');
      await cargarDatos();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al crear nodo.');
    } finally {
      setGuardandoNodo(false);
    }
  }

  async function actualizarReporte(
    reporteId: string,
    payload: { estado?: ReporteTerritorial['estado']; nodo_asignado_id?: string | null }
  ) {
    setErrorMsg(null);
    try {
      const res = await fetch('/api/operacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accion: 'actualizar_estado_reporte',
          reporte_id: reporteId,
          ...payload,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.ok === false) {
        throw new Error(json?.error || 'No se pudo actualizar el reporte.');
      }
      setReportes((prev) =>
        prev.map((r) => (r.id === reporteId ? { ...r, ...payload } : r))
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al actualizar reporte.');
    }
  }

  async function guardarEntrega(e: React.FormEvent) {
    e.preventDefault();
    const nodoSel = nodos.find((n) => n.id === nodoEntregaId);
    if (!nodoSel || !insumosDetalle.trim()) {
      setErrorMsg('Selecciona un nodo activo e indica el detalle de insumos o kits.');
      return;
    }

    setGuardandoEntrega(true);
    setErrorMsg(null);
    setAvisoOk(null);

    try {
      const res = await fetch('/api/operacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accion: 'registrar_entrega_territorial',
          entrega: {
            nodo_id: nodoSel.id,
            reporte_id: reporteIdVincular.trim() || null,
            marcar_reporte_atendido: Boolean(reporteIdVincular.trim()) && marcarAtendido,
            tipo_movimiento: tipoMovimiento,
            region: nodoSel.region,
            provincia_distrito: nodoSel.provincia_distrito,
            sector: nodoSel.sector,
            insumos_detalle: insumosDetalle.trim(),
            cantidad_kits: Math.max(1, Number(cantidadKits) || 1),
            beneficiario_o_referencia: beneficiarioRef.trim() || null,
          },
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.ok === false) {
        throw new Error(json?.error || 'No se pudo registrar la entrega.');
      }

      setAvisoOk('Movimiento registrado en trazabilidad territorial.');
      setInsumosDetalle('');
      setBeneficiarioRef('');
      setReporteIdVincular('');
      await cargarDatos();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al guardar entrega.');
    } finally {
      setGuardandoEntrega(false);
    }
  }

  const totalRojo = reportes.filter((r) => r.nivel_riesgo === 'rojo').length;
  const totalAmbar = reportes.filter((r) => r.nivel_riesgo === 'ambar').length;
  const totalVerde = reportes.filter((r) => r.nivel_riesgo === 'verde').length;

  const distritosUnicos = Array.from(
    new Set(reportes.map((r) => r.provincia_distrito).filter(Boolean))
  );

  const resumenPorSector = Object.values(
    reportes.reduce<
      Record<
        string,
        { clave: string; distrito: string; sector: string; total: number; rojos: number }
      >
    >((acc, r) => {
      const clave = `${r.provincia_distrito} Â· ${r.sector}`;
      if (!acc[clave]) {
        acc[clave] = {
          clave,
          distrito: r.provincia_distrito,
          sector: r.sector,
          total: 0,
          rojos: 0,
        };
      }
      acc[clave].total += 1;
      if (r.nivel_riesgo === 'rojo') acc[clave].rojos += 1;
      return acc;
    }, {})
  ).sort((a, b) => b.rojos - a.rojos || b.total - a.total);

  const reportesFiltrados = reportes.filter((r) => {
    const okRiesgo = filtroRiesgo === 'todos' || r.nivel_riesgo === filtroRiesgo;
    const okDistrito = filtroDistrito === 'todos' || r.provincia_distrito === filtroDistrito;
    return okRiesgo && okDistrito;
  });

  return (
    <main className="min-h-screen bg-[#FAF8F5] text-slate-900 px-4 py-6 sm:py-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              <ShieldAlert className="w-4 h-4" />
              Minka Salud Â· Comando Territorial
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
              SemÃ¡foro de Sectores, Nodos y Brigadas
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              CoordinaciÃ³n comunitaria para Catacaos y el norte: seguimiento de febriles/dengue,
              lluvias/rÃ­o, insumos, lÃ­deres de sector y entregas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/red-territorial"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-800"
            >
              <span>Vista PÃºblica</span>
            </Link>
            <button
              type="button"
              onClick={cargarDatos}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-800"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Actualizar</span>
            </button>
            <Link
              href="/emergencia"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white font-extrabold px-4 py-2 text-xs"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>+ Nuevo Reporte</span>
            </Link>
          </div>
        </header>

        {avisoOk && (
          <div className="rounded-2xl border border-emerald-400 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-950">
            {avisoOk}
          </div>
        )}

        {errorMsg && (
          <div className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
            {errorMsg}
          </div>
        )}

        {/* Indicadores rÃ¡pidos */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4">
            <p className="text-[11px] font-bold uppercase text-rose-800">Alarma / Urgente</p>
            <p className="text-2xl font-extrabold text-rose-950 mt-1">{totalRojo}</p>
          </div>
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
            <p className="text-[11px] font-bold uppercase text-amber-900">AtenciÃ³n Prioritaria</p>
            <p className="text-2xl font-extrabold text-amber-950 mt-1">{totalAmbar}</p>
          </div>
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
            <p className="text-[11px] font-bold uppercase text-emerald-900">Leve / Preventivo</p>
            <p className="text-2xl font-extrabold text-emerald-950 mt-1">{totalVerde}</p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <p className="text-[11px] font-bold uppercase text-slate-500">Nodos / LÃ­deres Activos</p>
            <p className="text-2xl font-extrabold text-[#0B1F3A] mt-1">{nodos.length}</p>
          </div>
        </section>

        {/* PresiÃ³n por sector */}
        {resumenPorSector.length > 0 && (
          <section className="rounded-3xl bg-white border border-slate-200 p-5 space-y-3">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0B1F3A]">
              Focos por Sector / Zona (Ordenados por Urgencia y Volumen)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {resumenPorSector.slice(0, 8).map((item) => (
                <div
                  key={item.clave}
                  className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#0B1F3A] truncate">{item.sector}</p>
                    <p className="text-[11px] text-slate-500 truncate">{item.distrito}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-extrabold text-slate-900">{item.total} rep.</span>
                    {item.rojos > 0 && (
                      <p className="text-[10px] font-extrabold text-rose-700">{item.rojos} alarma</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Listado de reportes */}
        <section className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-[#0B1F3A]">
              Reportes Territoriales ({reportesFiltrados.length})
            </h2>

            <div className="flex flex-wrap gap-2">
              <select
                value={filtroRiesgo}
                onChange={(e) => setFiltroRiesgo(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800"
              >
                <option value="todos">Todos los niveles</option>
                <option value="rojo">Solo Alarma (Rojo)</option>
                <option value="ambar">Prioritario (Ãmbar)</option>
                <option value="verde">Leve (Verde)</option>
              </select>

              <select
                value={filtroDistrito}
                onChange={(e) => setFiltroDistrito(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800"
              >
                <option value="todos">Todos los distritos</option>
                {distritosUnicos.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {cargando ? (
            <p className="text-sm text-slate-500 py-6">Cargando tablero territorial...</p>
          ) : reportesFiltrados.length === 0 ? (
            <p className="text-sm text-slate-500 py-6">
              No hay reportes registrados con este filtro todavÃ­a.
            </p>
          ) : (
            <div className="space-y-3">
              {reportesFiltrados.map((rep) => {
                const badgeRiesgo = ETIQUETA_RIESGO[rep.nivel_riesgo] ?? ETIQUETA_RIESGO.ambar;
                const waContacto = urlWa(
                  rep.contacto_whatsapp,
                  `Hola ${rep.contacto_nombre || ''}, te contactamos desde Minka Salud por tu reporte en ${rep.provincia_distrito} Â· ${rep.sector}.`
                );

                return (
                  <div
                    key={rep.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-[11px] font-extrabold ${badgeRiesgo.clase}`}
                        >
                          {badgeRiesgo.texto}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-800 text-[11px] font-bold">
                          {ETIQUETA_EVENTO[rep.tipo_evento] || rep.tipo_evento}
                        </span>
                        <span className="text-xs font-extrabold text-[#0B1F3A] flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
                          {rep.provincia_distrito} Â· {rep.sector} ({rep.region})
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-800 font-medium">
                        {rep.descripcion}
                      </p>

                      <p className="text-[11px] text-slate-500">
                        ID: <code className="text-[10px]">{rep.id.slice(0, 8)}</code>
                        {rep.referencia_ubicacion ? ` Â· Ref.: ${rep.referencia_ubicacion}` : ''}
                        {` Â· Contacto: ${rep.contacto_nombre || 'Vecino'} (${rep.contacto_whatsapp || 'sin telÃ©fono'})`}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={rep.nodo_asignado_id ?? ''}
                        onChange={(e) =>
                          actualizarReporte(rep.id, {
                            nodo_asignado_id: e.target.value || null,
                          })
                        }
                        className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800"
                      >
                        <option value="">Sin nodo asignado</option>
                        {nodos.map((n) => (
                          <option key={n.id} value={n.id}>
                            {n.sector} ({n.lider_nombre})
                          </option>
                        ))}
                      </select>

                      <select
                        value={rep.estado}
                        onChange={(e) =>
                          actualizarReporte(rep.id, {
                            estado: e.target.value as ReporteTerritorial['estado'],
                          })
                        }
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900"
                      >
                        <option value="pendiente">Pendiente</option>
                        <option value="en_ruta">En ruta / Nodo</option>
                        <option value="derivado_salud">Derivado a salud</option>
                        <option value="atendido">Atendido</option>
                      </select>

                      {waContacto && (
                        <a
                          href={waContacto}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-2 text-xs inline-flex items-center gap-1"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Alta de lÃ­deres de sector y listado de nodos */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={crearNodo}
            className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4 shadow-sm"
          >
            <h2 className="text-base font-extrabold text-[#0B1F3A] flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-emerald-700" />
              <span>Registrar LÃ­der de Sector / Nodo Territorial</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">RegiÃ³n</label>
                <input
                  type="text"
                  value={regionNodo}
                  onChange={(e) => setRegionNodo(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Provincia / Distrito
                </label>
                <input
                  type="text"
                  value={distritoNodo}
                  onChange={(e) => setDistritoNodo(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Sector / CaserÃ­o *
                </label>
                <input
                  type="text"
                  required
                  value={sectorNodo}
                  onChange={(e) => setSectorNodo(e.target.value)}
                  placeholder="Ej. NarihualÃ¡, Monte SullÃ³n"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tipo de zona</label>
                <select
                  value={zonaTipoNodo}
                  onChange={(e) => setZonaTipoNodo(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                >
                  <option value="urbano">Casco urbano</option>
                  <option value="asentamiento">Asentamiento humano</option>
                  <option value="caserio">CaserÃ­o</option>
                  <option value="agricola">Zona agrÃ­cola</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nombre del lÃ­der / apoyo *
                </label>
                <input
                  type="text"
                  required
                  value={liderNombre}
                  onChange={(e) => setLiderNombre(e.target.value)}
                  placeholder="Ej. Rosa Chero"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  WhatsApp del lÃ­der *
                </label>
                <input
                  type="tel"
                  required
                  value={liderWhatsapp}
                  onChange={(e) => setLiderWhatsapp(e.target.value)}
                  placeholder="Ej. 944000111"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Rol de brigada / nodo
              </label>
              <select
                value={rolBrigadaNodo}
                onChange={(e) => setRolBrigadaNodo(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
              >
                <option value="nodo_botiquin">Nodo de botiquÃ­n / entrega Ãºltima milla</option>
                <option value="salud_dengue">Enlace salud / febriles y dengue</option>
                <option value="alerta_rio">Vigilancia y alerta temprana (rÃ­o/lluvias)</option>
                <option value="drenaje">PrevenciÃ³n y drenaje de aguas</option>
                <option value="evacuacion_rescate">EvacuaciÃ³n y rescate bÃ¡sico</option>
                <option value="logistica_albergue">LogÃ­stica y albergue</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                BotiquÃ­n / insumos asignados (opcional)
              </label>
              <input
                type="text"
                value={stockResumen}
                onChange={(e) => setStockResumen(e.target.value)}
                placeholder="Ej. BotiquÃ­n bÃ¡sico, repelentes, sales rehidrataciÃ³n, linternas"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={guardandoNodo}
              className="w-full rounded-xl bg-[#0B1F3A] hover:bg-slate-800 disabled:opacity-50 text-white font-extrabold py-2.5 text-xs inline-flex items-center justify-center gap-1.5"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{guardandoNodo ? 'Guardando nodo...' : 'Guardar Nodo de Sector'}</span>
            </button>
          </form>

          <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 space-y-3 shadow-sm">
            <h2 className="text-base font-extrabold text-[#0B1F3A]">
              Nodos Activos en Territorio ({nodos.length})
            </h2>
            {nodos.length === 0 ? (
              <p className="text-xs text-slate-500">
                AÃºn no has registrado lÃ­deres de sector. Usa el formulario de la izquierda para
                activar tu primer nodo en Catacaos.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                {nodos.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#0B1F3A]">
                        {n.provincia_distrito} Â· {n.sector}
                      </span>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900">
                        {n.rol_brigada.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 font-semibold">
                      LÃ­der: {n.lider_nombre} Â· WhatsApp: {n.lider_whatsapp}
                    </p>
                    {n.stock_resumen && (
                      <p className="text-[11px] text-slate-600">
                        BotiquÃ­n/insumos: {n.stock_resumen}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Panel de entregas en Ãºltima milla y reposiciÃ³n de botiquines */}
        <section className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-base sm:text-lg font-extrabold text-[#0B1F3A] flex items-center gap-2">
              <PackageCheck className="w-5 h-5 text-emerald-700" />
              <span>Entregas en Ãšltima Milla y ReposiciÃ³n de Botiquines</span>
            </h2>
          </div>

          <form
            onSubmit={guardarEntrega}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
          >
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nodo / Sector *</label>
              <select
                value={nodoEntregaId}
                onChange={(e) => setNodoEntregaId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
              >
                {nodos.length === 0 ? (
                  <option value="">Registra primero un nodo arriba</option>
                ) : (
                  nodos.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.provincia_distrito} Â· {n.sector} ({n.lider_nombre})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tipo de movimiento
              </label>
              <select
                value={tipoMovimiento}
                onChange={(e) =>
                  setTipoMovimiento(e.target.value as 'entrega' | 'reposicion_botiquin')
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
              >
                <option value="entrega">Entrega de apoyo / insumo</option>
                <option value="reposicion_botiquin">ReposiciÃ³n de botiquÃ­n de nodo</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Cantidad de kits/unidades
              </label>
              <input
                type="number"
                min={1}
                value={cantidadKits}
                onChange={(e) => setCantidadKits(Number(e.target.value) || 1)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Detalle de insumos / apoyo entregado *
              </label>
              <input
                type="text"
                required
                value={insumosDetalle}
                onChange={(e) => setInsumosDetalle(e.target.value)}
                placeholder="Ej. Repelentes, sales de rehidrataciÃ³n, botiquÃ­n bÃ¡sico, agua segura"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Referencia o beneficiario (opcional)
              </label>
              <input
                type="text"
                value={beneficiarioRef}
                onChange={(e) => setBeneficiarioRef(e.target.value)}
                placeholder="Ej. Familia en Calle Comercio / Sector 2"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
              <input
                type="text"
                value={reporteIdVincular}
                onChange={(e) => setReporteIdVincular(e.target.value)}
                placeholder="UUID de reporte vinculado (opcional)"
                className="flex-1 min-w-[200px] rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={marcarAtendido}
                  onChange={(e) => setMarcarAtendido(e.target.checked)}
                />
                <span>Marcar reporte como atendido</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={guardandoEntrega || nodos.length === 0}
              className="rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-extrabold py-2.5 px-4 text-xs inline-flex items-center justify-center gap-1.5"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{guardandoEntrega ? 'Registrando...' : 'Registrar Movimiento'}</span>
            </button>
          </form>

          {entregas.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Ãšltimos movimientos registrados ({entregas.length})
              </p>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {entregas.map((ent) => (
                  <div
                    key={ent.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-extrabold text-[#0B1F3A]">
                        {ent.provincia_distrito} Â· {ent.sector}
                      </span>{' '}
                      <span className="text-slate-600">
                        â€” {ent.insumos_detalle} ({ent.cantidad_kits} und.)
                      </span>
                      {ent.beneficiario_o_referencia && (
                        <p className="text-[11px] text-slate-500">
                          Ref.: {ent.beneficiario_o_referencia}
                        </p>
                      )}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        ent.tipo_movimiento === 'reposicion_botiquin'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-emerald-100 text-emerald-900'
                      }`}
                    >
                      {ent.tipo_movimiento === 'reposicion_botiquin' ? 'ReposiciÃ³n' : 'Entrega'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
