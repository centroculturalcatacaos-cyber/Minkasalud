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
  Stethoscope,
  Users,
  CheckCircle2,
  Trash2,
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

type BrigadistaSalud = {
  id: string;
  nombre_completo: string;
  profesion_especialidad: string;
  colegiatura: string | null;
  whatsapp: string;
  region: string;
  provincia_distrito: string;
  sector_o_zona: string;
  modalidad: string;
  disponibilidad: string;
  notas: string | null;
  aprobado: boolean;
  created_at?: string;
};

type VoluntarioTerritorial = {
  id: string;
  nombre_completo: string;
  whatsapp: string;
  region: string;
  provincia_distrito: string;
  sector_o_cuadra: string;
  area_apoyo: string;
  disponibilidad: string;
  notas: string | null;
  activo: boolean;
  created_at?: string;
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
  alerta_rio: 'Río / Crecida',
  solicitud_insumo: 'Insumo / Apoyo',
};

const ETIQUETA_MODALIDAD: Record<string, string> = {
  formar_brigada: 'Formar / liderar brigada médica',
  campanas_medicas: 'Participar en campañas médicas',
  ambos: 'Formar brigada y hacer campañas',
  orientacion_dengue: 'Orientación febriles / dengue',
};

const ETIQUETA_AREA_VOLUNTARIO: Record<string, string> = {
  apoyo_campanas: 'Apoyo en campañas y triaje',
  logistica_entrega: 'Logística, empadronamiento y entrega',
  prevencion_drenaje: 'Prevención, criaderos y drenaje',
  difusion_comunitaria: 'Difusión y apoyo vecinal',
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
  const [brigadistas, setBrigadistas] = useState<BrigadistaSalud[]>([]);
  const [voluntarios, setVoluntarios] = useState<VoluntarioTerritorial[]>([]);
  const [filtroRiesgo, setFiltroRiesgo] = useState<string>('todos');
  const [filtroDistrito, setFiltroDistrito] = useState<string>('todos');
  const [filtroBrigada, setFiltroBrigada] = useState<'todos' | 'pendientes' | 'aprobados'>('todos');
  const [filtroVoluntario, setFiltroVoluntario] = useState<'todos' | 'pendientes' | 'activos'>('todos');
  const [cargando, setCargando] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [avisoOk, setAvisoOk] = useState<string | null>(null);

  const [regionNodo, setRegionNodo] = useState('Piura');
  const [distritoNodo, setDistritoNodo] = useState('Catacaos');
  const [sectorNodo, setSectorNodo] = useState('');
  const [zonaTipoNodo, setZonaTipoNodo] = useState('caserio');
  const [rolBrigadaNodo, setRolBrigadaNodo] = useState('nodo_botiquin');
  const [liderNombre, setLiderNombre] = useState('');
  const [liderWhatsapp, setLiderWhatsapp] = useState('');
  const [stockResumen, setStockResumen] = useState('');
  const [guardandoNodo, setGuardandoNodo] = useState(false);

  const [nodoEntregaId, setNodoEntregaId] = useState('');
  const [tipoMovimiento, setTipoMovimiento] = useState<'entrega' | 'reposicion_botiquin'>('entrega');
  const [insumosDetalle, setInsumosDetalle] = useState('');
  const [cantidadKits, setCantidadKits] = useState<number>(1);
  const [beneficiarioRef, setBeneficiarioRef] = useState('');
  const [reporteIdVincular, setReporteIdVincular] = useState('');
  const [marcarAtendido, setMarcarAtendido] = useState(true);
  const [guardandoEntrega, setGuardandoEntrega] = useState(false);

  const PIN_REQUERIDO = process.env.NEXT_PUBLIC_COMANDO_PIN || '2017';
  const [autorizado, setAutorizado] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && sessionStorage.getItem('minka_comando_ok') === '1') {
      setAutorizado(true);
    }
  }, []);

  async function cargarDatos() {
    setCargando(true);
    setErrorMsg(null);
    try {
      const [
        { data: nData, error: nErr },
        { data: rData, error: rErr },
        { data: eData },
        { data: bData },
        { data: vData },
      ] = await Promise.all([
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
        supabasePublic
          .from('brigadistas_salud')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100),
        supabasePublic
          .from('voluntarios_territoriales')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100),
      ]);

      if (nErr) throw new Error(nErr.message);
      if (rErr) throw new Error(rErr.message);

      const listaNodos = (nData ?? []) as NodoTerritorial[];
      setNodos(listaNodos);
      setReportes((rData ?? []) as ReporteTerritorial[]);
      setEntregas((eData ?? []) as EntregaRegistro[]);
      setBrigadistas((bData ?? []) as BrigadistaSalud[]);
      setVoluntarios((vData ?? []) as VoluntarioTerritorial[]);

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
    if (autorizado) {
      cargarDatos();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autorizado]);

  function desbloquearComando(e: React.FormEvent) {
    e.preventDefault();
    if (pinInput.trim() === PIN_REQUERIDO) {
      setAutorizado(true);
      setPinError(null);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('minka_comando_ok', '1');
      }
    } else {
      setPinError('Clave de comando incorrecta.');
    }
  }

  function bloquearComando() {
    setAutorizado(false);
    setPinInput('');
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('minka_comando_ok');
    }
  }

  async function crearNodo(e: React.FormEvent) {
    e.preventDefault();
    if (!sectorNodo.trim() || !liderNombre.trim() || !liderWhatsapp.trim()) {
      setErrorMsg('Completa sector, nombre del líder y WhatsApp para registrar el nodo.');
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

      setAvisoOk(`Nodo registrado en ${distritoNodo} · ${sectorNodo.trim()}.`);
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

  async function gestionarBrigadista(
    brigadistaId: string,
    decision: 'aprobar' | 'descartar'
  ) {
    setErrorMsg(null);
    setAvisoOk(null);
    try {
      const res = await fetch('/api/operacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accion: 'gestionar_brigadista',
          brigadista_id: brigadistaId,
          decision,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.ok === false) {
        throw new Error(json?.error || 'No se pudo actualizar el brigadista.');
      }

      if (decision === 'aprobar') {
        setBrigadistas((prev) =>
          prev.map((b) => (b.id === brigadistaId ? { ...b, aprobado: true } : b))
        );
        setAvisoOk('Profesional aprobado para brigadas y campañas médicas.');
      } else {
        setBrigadistas((prev) => prev.filter((b) => b.id !== brigadistaId));
        setAvisoOk('Registro de brigadista retirado.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al gestionar brigadista.');
    }
  }

  async function gestionarVoluntario(
    voluntarioId: string,
    decision: 'aprobar' | 'descartar'
  ) {
    setErrorMsg(null);
    setAvisoOk(null);
    try {
      const res = await fetch('/api/operacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accion: 'gestionar_voluntario',
          voluntario_id: voluntarioId,
          decision,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.ok === false) {
        throw new Error(json?.error || 'No se pudo actualizar el voluntario.');
      }

      if (decision === 'aprobar') {
        setVoluntarios((prev) =>
          prev.map((v) => (v.id === voluntarioId ? { ...v, activo: true } : v))
        );
        setAvisoOk('Voluntario comunitario aprobado y activado en territorio.');
      } else {
        setVoluntarios((prev) => prev.filter((v) => v.id !== voluntarioId));
        setAvisoOk('Postulación de voluntario descartada.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al gestionar voluntario.');
    }
  }

  if (!autorizado) {
    return (
      <main className="min-h-screen bg-[#FAF8F5] text-slate-900 px-4 py-12 flex items-center justify-center">
        <form
          onSubmit={desbloquearComando}
          className="w-full max-w-sm rounded-3xl bg-white border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              Brigada Médica Humanitaria · Comando
            </span>
            <h1 className="text-xl font-extrabold text-[#0B1F3A]">Acceso Restringido</h1>
            <p className="text-xs text-slate-600">
              Ingresa la clave de coordinación para gestionar avisos, coordinadores de sector,
              brigadas, voluntarios y entregas.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Clave de comando</label>
            <input
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Ingresa tu PIN"
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-[#0B1F3A] focus:outline-none"
            />
          </div>

          {pinError && <p className="text-xs font-semibold text-rose-700">{pinError}</p>}

          <button
            type="submit"
            className="w-full rounded-xl bg-[#0B1F3A] hover:bg-slate-800 text-white font-extrabold py-2.5 text-xs"
          >
            Entrar al Comando Territorial
          </button>
        </form>
      </main>
    );
  }

  const totalRojo = reportes.filter((r) => r.nivel_riesgo === 'rojo').length;
  const totalAmbar = reportes.filter((r) => r.nivel_riesgo === 'ambar').length;
  const totalVerde = reportes.filter((r) => r.nivel_riesgo === 'verde').length;
  const brigadistasAprobadosCount = brigadistas.filter((b) => b.aprobado).length;
  const voluntariosActivosCount = voluntarios.filter((v) => v.activo).length;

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
      const clave = `${r.provincia_distrito} · ${r.sector}`;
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

  const brigadistasFiltrados = brigadistas.filter((b) => {
    if (filtroBrigada === 'pendientes') return !b.aprobado;
    if (filtroBrigada === 'aprobados') return b.aprobado;
    return true;
  });

  const voluntariosFiltrados = voluntarios.filter((v) => {
    if (filtroVoluntario === 'pendientes') return !v.activo;
    if (filtroVoluntario === 'activos') return v.activo;
    return true;
  });

  return (
    <main className="min-h-screen bg-[#FAF8F5] text-slate-900 px-4 py-6 sm:py-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              <ShieldAlert className="w-4 h-4" />
              Minka Salud · Comando Territorial
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
              Semáforo de Sectores, Nodos y Brigadas
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Coordinación comunitaria para Catacaos y el norte: seguimiento de febriles/dengue,
              lluvias/río, brigadas médicas, voluntarios, líderes de sector y entregas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={bloquearComando}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
            >
              🔒 Bloquear Comando
            </button>
            <Link
              href="/red-territorial"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-800"
            >
              <span>Vista Pública</span>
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

        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4">
            <p className="text-[11px] font-bold uppercase text-rose-800">Alarma / Urgente</p>
            <p className="text-2xl font-extrabold text-rose-950 mt-1">{totalRojo}</p>
          </div>
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
            <p className="text-[11px] font-bold uppercase text-amber-900">Atención Prioritaria</p>
            <p className="text-2xl font-extrabold text-amber-950 mt-1">{totalAmbar}</p>
          </div>
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
            <p className="text-[11px] font-bold uppercase text-emerald-900">Leve / Preventivo</p>
            <p className="text-2xl font-extrabold text-emerald-950 mt-1">{totalVerde}</p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <p className="text-[11px] font-bold uppercase text-slate-500">Nodos Activos</p>
            <p className="text-2xl font-extrabold text-[#0B1F3A] mt-1">{nodos.length}</p>
          </div>
          <div className="rounded-2xl bg-teal-50 border border-teal-200 p-4">
            <p className="text-[11px] font-bold uppercase text-teal-900">Brigadistas Activos</p>
            <p className="text-2xl font-extrabold text-teal-950 mt-1">
              {brigadistasAprobadosCount}
            </p>
          </div>
          <div className="rounded-2xl bg-sky-50 border border-sky-200 p-4">
            <p className="text-[11px] font-bold uppercase text-sky-900">Voluntarios Activos</p>
            <p className="text-2xl font-extrabold text-sky-950 mt-1">{voluntariosActivosCount}</p>
          </div>
        </section>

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
                <option value="ambar">Prioritario (Ámbar)</option>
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
              No hay reportes registrados con este filtro todavía.
            </p>
          ) : (
            <div className="space-y-3">
              {reportesFiltrados.map((rep) => {
                const badgeRiesgo = ETIQUETA_RIESGO[rep.nivel_riesgo] ?? ETIQUETA_RIESGO.ambar;
                const waContacto = urlWa(
                  rep.contacto_whatsapp,
                  `Hola ${rep.contacto_nombre || ''}, te contactamos desde Minka Salud por tu reporte en ${rep.provincia_distrito} · ${rep.sector}.`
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
                          {rep.provincia_distrito} · {rep.sector} ({rep.region})
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-800 font-medium">
                        {rep.descripcion}
                      </p>

                      <p className="text-[11px] text-slate-500">
                        ID: <code className="text-[10px]">{rep.id.slice(0, 8)}</code>
                        {rep.referencia_ubicacion ? ` · Ref.: ${rep.referencia_ubicacion}` : ''}
                        {` · Contacto: ${rep.contacto_nombre || 'Vecino'} (${rep.contacto_whatsapp || 'sin teléfono'})`}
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

        <section className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#0B1F3A] flex items-center gap-2">
                <Users className="w-5 h-5 text-sky-700" />
                <span>Voluntarios Comunitarios ({voluntariosFiltrados.length})</span>
              </h2>
              <p className="text-xs text-slate-600">
                Aprueba, descarta o contacta por WhatsApp a voluntarios registrados para campañas,
                logística, prevención o apoyo vecinal.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'todos', label: 'todos' },
                  { id: 'pendientes', label: 'pendientes' },
                  { id: 'activos', label: 'activos' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFiltroVoluntario(tab.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold capitalize transition ${
                    filtroVoluntario === tab.id
                      ? 'bg-[#0B1F3A] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {voluntariosFiltrados.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              No hay registros de voluntarios en este filtro todavía.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {voluntariosFiltrados.map((v) => {
                const waVol = urlWa(
                  v.whatsapp,
                  `Hola ${v.nombre_completo}, te saludamos desde Minka Salud por tu postulación como voluntario en ${v.provincia_distrito} · ${v.sector_o_cuadra}.`
                );

                return (
                  <div
                    key={v.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-extrabold text-[#0B1F3A]">
                          {v.nombre_completo}
                        </p>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                            v.activo
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-amber-100 text-amber-950'
                          }`}
                        >
                          {v.activo ? 'Voluntario Activo' : 'Pendiente'}
                        </span>
                      </div>

                      <p className="text-xs font-bold text-slate-800">
                        {ETIQUETA_AREA_VOLUNTARIO[v.area_apoyo] || v.area_apoyo}
                      </p>

                      <p className="text-xs text-slate-600">
                        <strong>Zona:</strong> {v.provincia_distrito} · {v.sector_o_cuadra} (
                        {v.region})
                      </p>

                      <p className="text-xs text-slate-600">
                        <strong>Disp.:</strong> {v.disponibilidad} · <strong>Tel.:</strong>{' '}
                        {v.whatsapp}
                      </p>

                      {v.notas && (
                        <p className="text-xs text-slate-600 bg-white border border-slate-200 rounded-xl px-3 py-2">
                          {v.notas}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {!v.activo && (
                        <button
                          type="button"
                          onClick={() => gestionarVoluntario(v.id, 'aprobar')}
                          className="rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold px-3 py-2 text-xs inline-flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Aprobar Voluntario</span>
                        </button>
                      )}

                      {waVol && (
                        <a
                          href={waVol}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-2 text-xs inline-flex items-center gap-1"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => gestionarVoluntario(v.id, 'descartar')}
                        className="rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold px-3 py-2 text-xs inline-flex items-center gap-1 ml-auto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Descartar</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#0B1F3A] flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-emerald-700" />
                <span>Brigadas y Campañas Médicas ({brigadistasFiltrados.length})</span>
              </h2>
              <p className="text-xs text-slate-600">
                Revisa, aprueba o coordina por WhatsApp a médicos, enfermeros, técnicos y
                voluntarios de salud para formar brigadas o ejecutar campañas.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['todos', 'pendientes', 'aprobados'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFiltroBrigada(tab)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold capitalize transition ${
                    filtroBrigada === tab
                      ? 'bg-[#0B1F3A] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {brigadistasFiltrados.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              No hay registros de brigadistas en este filtro todavía.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {brigadistasFiltrados.map((b) => {
                const waBrig = urlWa(
                  b.whatsapp,
                  `Hola ${b.nombre_completo}, te saludamos desde Brigada Médica Humanitaria / Minka Salud por tu disponibilidad para ${ETIQUETA_MODALIDAD[b.modalidad] || b.modalidad} en ${b.provincia_distrito} · ${b.sector_o_zona}.`
                );

                return (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-extrabold text-[#0B1F3A]">
                          {b.nombre_completo}
                        </p>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                            b.aprobado
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-amber-100 text-amber-950'
                          }`}
                        >
                          {b.aprobado ? 'Aprobado en Brigada' : 'Pendiente'}
                        </span>
                      </div>

                      <p className="text-xs font-bold text-slate-800">
                        {b.profesion_especialidad}
                        {b.colegiatura ? ` · ${b.colegiatura}` : ''}
                      </p>

                      <p className="text-xs text-slate-600">
                        <strong>Zona:</strong> {b.provincia_distrito} · {b.sector_o_zona} ({b.region})
                      </p>

                      <p className="text-xs text-slate-600">
                        <strong>Modalidad:</strong>{' '}
                        {ETIQUETA_MODALIDAD[b.modalidad] || b.modalidad} ·{' '}
                        <strong>Disp.:</strong> {b.disponibilidad}
                      </p>

                      {b.notas && (
                        <p className="text-xs text-slate-600 bg-white border border-slate-200 rounded-xl px-3 py-2">
                          {b.notas}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {!b.aprobado && (
                        <button
                          type="button"
                          onClick={() => gestionarBrigadista(b.id, 'aprobar')}
                          className="rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold px-3 py-2 text-xs inline-flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Aprobar Brigadista</span>
                        </button>
                      )}

                      {waBrig && (
                        <a
                          href={waBrig}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-2 text-xs inline-flex items-center gap-1"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => gestionarBrigadista(b.id, 'descartar')}
                        className="rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold px-3 py-2 text-xs inline-flex items-center gap-1 ml-auto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Descartar</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={crearNodo}
            className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4 shadow-sm"
          >
            <h2 className="text-base font-extrabold text-[#0B1F3A] flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-emerald-700" />
              <span>Registrar Líder de Sector / Nodo Territorial</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Región</label>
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
                  Sector / Caserío *
                </label>
                <input
                  type="text"
                  required
                  value={sectorNodo}
                  onChange={(e) => setSectorNodo(e.target.value)}
                  placeholder="Ej. Narihualá, Monte Sullón"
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
                  <option value="caserio">Caserío</option>
                  <option value="agricola">Zona agrícola</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nombre del líder / apoyo *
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
                  WhatsApp del líder *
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
                <option value="nodo_botiquin">Nodo de botiquín / entrega última milla</option>
                <option value="salud_dengue">Enlace salud / febriles y dengue</option>
                <option value="alerta_rio">Vigilancia y alerta temprana (río/lluvias)</option>
                <option value="drenaje">Prevención y drenaje de aguas</option>
                <option value="evacuacion_rescate">Evacuación y rescate básico</option>
                <option value="logistica_albergue">Logística y albergue</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Botiquín / insumos asignados (opcional)
              </label>
              <input
                type="text"
                value={stockResumen}
                onChange={(e) => setStockResumen(e.target.value)}
                placeholder="Ej. Botiquín básico, repelentes, sales rehidratación, linternas"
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
                Aún no has registrado líderes de sector. Usa el formulario de la izquierda para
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
                        {n.provincia_distrito} · {n.sector}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900">
                        {n.rol_brigada}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 font-semibold">
                      Líder: {n.lider_nombre} · WhatsApp: {n.lider_whatsapp}
                    </p>
                    {n.stock_resumen && (
                      <p className="text-[11px] text-slate-500">Botiquín: {n.stock_resumen}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={guardarEntrega}
            className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4 shadow-sm"
          >
            <h2 className="text-base font-extrabold text-[#0B1F3A] flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-emerald-700" />
              <span>Registrar Entrega o Reposición de Botiquín</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nodo / Sector destino *
                </label>
                <select
                  value={nodoEntregaId}
                  onChange={(e) => setNodoEntregaId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                >
                  {nodos.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.provincia_distrito} · {n.sector} ({n.lider_nombre})
                    </option>
                  ))}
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
                  <option value="entrega">Entrega a familia / sector</option>
                  <option value="reposicion_botiquin">Reposición de botiquín en nodo</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Detalle de kits / insumos *
                </label>
                <input
                  type="text"
                  required
                  value={insumosDetalle}
                  onChange={(e) => setInsumosDetalle(e.target.value)}
                  placeholder="Ej. 15 repelentes, 20 sales SRO, paracetamol"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Cantidad de kits / bultos
                </label>
                <input
                  type="number"
                  min={1}
                  value={cantidadKits}
                  onChange={(e) => setCantidadKits(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Beneficiario o referencia (opcional)
                </label>
                <input
                  type="text"
                  value={beneficiarioRef}
                  onChange={(e) => setBeneficiarioRef(e.target.value)}
                  placeholder="Ej. Familia Gómez / posta sector"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Vincular ID de reporte (opcional)
                </label>
                <input
                  type="text"
                  value={reporteIdVincular}
                  onChange={(e) => setReporteIdVincular(e.target.value)}
                  placeholder="UUID del reporte atendido"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
            </div>

            {reporteIdVincular.trim() && (
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={marcarAtendido}
                  onChange={(e) => setMarcarAtendido(e.target.checked)}
                />
                <span>Marcar reporte vinculado como Atendido</span>
              </label>
            )}

            <button
              type="submit"
              disabled={guardandoEntrega || nodos.length === 0}
              className="w-full rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-extrabold py-2.5 text-xs"
            >
              {guardandoEntrega ? 'Registrando...' : 'Registrar Entrega / Reposición'}
            </button>
          </form>

          <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 space-y-3 shadow-sm">
            <h2 className="text-base font-extrabold text-[#0B1F3A]">
              Historial Reciente de Entregas ({entregas.length})
            </h2>
            {entregas.length === 0 ? (
              <p className="text-xs text-slate-500">
                Aún no hay movimientos registrados en trazabilidad territorial.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {entregas.map((ent) => (
                  <div
                    key={ent.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#0B1F3A]">
                        {ent.provincia_distrito} · {ent.sector}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-800">
                        {ent.tipo_movimiento === 'reposicion_botiquin'
                          ? 'Reposición botiquín'
                          : 'Entrega'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-800 font-medium">
                      {ent.insumos_detalle} ({ent.cantidad_kits} kit/bulto)
                    </p>
                    {ent.beneficiario_o_referencia && (
                      <p className="text-[11px] text-slate-500">
                        Ref.: {ent.beneficiario_o_referencia}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}