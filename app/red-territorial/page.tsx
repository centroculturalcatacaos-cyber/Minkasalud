'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  MapPin,
  PhoneCall,
  AlertTriangle,
  ShieldCheck,
  Search,
  Users,
  UserPlus,
  Stethoscope,
  HandHeart,
  ClipboardCheck,
  X,
  CheckCircle2,
  Lock,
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
  nodo_botiquin: 'Botiquín y Apoyo en Sector',
  salud_dengue: 'Coordinación Salud / Dengue',
  alerta_rio: 'Alerta de Río / Lluvia',
  drenaje: 'Prevención y Drenaje',
  evacuacion_rescate: 'Apoyo y Resguardo',
  logistica_albergue: 'Apoyo y Refugio',
};

const BADGE_SEMAFORO: Record<'rojo' | 'ambar' | 'verde', { label: string; clase: string }> = {
  rojo: {
    label: 'Alerta Alta',
    clase: 'bg-rose-100 text-rose-900 border-rose-300',
  },
  ambar: {
    label: 'Atención Activa',
    clase: 'bg-amber-100 text-amber-950 border-amber-300',
  },
  verde: {
    label: 'Seguimiento / Preventivo',
    clase: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
};

function soloDigitosTelefono(raw?: string | null): string {
  if (!raw) return '';
  const digitos = raw.replace(/\D/g, '');
  if (!digitos) return '';
  if (digitos.startsWith('51') && digitos.length >= 11) {
    return digitos.slice(2, 11);
  }
  return digitos.slice(-9);
}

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
  const router = useRouter();
  const [nodos, setNodos] = useState<NodoPublico[]>([]);
  const [sectoresResumen, setSectoresResumen] = useState<ResumenSectorPublico[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [regionFiltro, setRegionFiltro] = useState('todas');
  const [cargando, setCargando] = useState(true);

  const [modalEdanAccesoAbierto, setModalEdanAccesoAbierto] = useState(false);
  const [edanWhatsapp, setEdanWhatsapp] = useState('');
  const [edanSector, setEdanSector] = useState('');
  const [verificandoEdan, setVerificandoEdan] = useState(false);
  const [errorEdanAcceso, setErrorEdanAcceso] = useState<string | null>(null);

  const [modalCoordAbierto, setModalCoordAbierto] = useState(false);
  const [nombrePostulante, setNombrePostulante] = useState('');
  const [whatsappPostulante, setWhatsappPostulante] = useState('');
  const [regionPostulante, setRegionPostulante] = useState('Piura');
  const [distritoPostulante, setDistritoPostulante] = useState('Catacaos');
  const [sectorPostulante, setSectorPostulante] = useState('');
  const [zonaTipoPostulante, setZonaTipoPostulante] = useState('urbano');
  const [rolPostulante, setRolPostulante] = useState('nodo_botiquin');
  const [apoyoPostulante, setApoyoPostulante] = useState('');
  const [enviandoPostulacion, setEnviandoPostulacion] = useState(false);
  const [errorPostulacion, setErrorPostulacion] = useState<string | null>(null);
  const [postulacionEnviada, setPostulacionEnviada] = useState(false);

  const [modalSaludAbierto, setModalSaludAbierto] = useState(false);
  const [profNombre, setProfNombre] = useState('');
  const [profEspecialidad, setProfEspecialidad] = useState('');
  const [profColegiatura, setProfColegiatura] = useState('');
  const [profWhatsapp, setProfWhatsapp] = useState('');
  const [profRegion, setProfRegion] = useState('Piura');
  const [profDistrito, setProfDistrito] = useState('Catacaos');
  const [profSector, setProfSector] = useState('');
  const [profModalidad, setProfModalidad] = useState('formar_brigada');
  const [profDisponibilidad, setProfDisponibilidad] = useState('Fines de semana / Campañas');
  const [profNotas, setProfNotas] = useState('');
  const [enviandoSalud, setEnviandoSalud] = useState(false);
  const [errorSalud, setErrorSalud] = useState<string | null>(null);
  const [saludEnviada, setSaludEnviada] = useState(false);

  const [modalVoluntarioAbierto, setModalVoluntarioAbierto] = useState(false);
  const [volNombre, setVolNombre] = useState('');
  const [volWhatsapp, setVolWhatsapp] = useState('');
  const [volRegion, setVolRegion] = useState('Piura');
  const [volDistrito, setVolDistrito] = useState('Catacaos');
  const [volSector, setVolSector] = useState('');
  const [volArea, setVolArea] = useState('apoyo_campanas');
  const [volDisponibilidad, setVolDisponibilidad] = useState('Fines de semana');
  const [volNotas, setVolNotas] = useState('');
  const [enviandoVoluntario, setEnviandoVoluntario] = useState(false);
  const [errorVoluntario, setErrorVoluntario] = useState<string | null>(null);
  const [voluntarioEnviado, setVoluntarioEnviado] = useState(false);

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
          const peso = (n: 'rojo' | 'ambar' | 'verde') =>
            n === 'rojo' ? 3 : n === 'ambar' ? 2 : 1;
          return peso(b.nivelDominante) - peso(a.nivelDominante) || b.total - a.total;
        });

        setSectoresResumen(ordenados);

        if (typeof window !== 'undefined') {
          const params = new URLSearchParams(window.location.search);
          if (params.get('brigada') === '1') {
            setSaludEnviada(false);
            setErrorSalud(null);
            setModalSaludAbierto(true);
          } else if (params.get('voluntario') === '1') {
            setVoluntarioEnviado(false);
            setErrorVoluntario(null);
            setModalVoluntarioAbierto(true);
          }
        }
      } catch {
        // Mantiene la vista pública usable aunque falte alguna tabla o fila
      } finally {
        setCargando(false);
      }
    }

    cargarVistaPublica();
  }, []);

  async function verificarAccesoEdan(e: React.FormEvent) {
    e.preventDefault();
    setErrorEdanAcceso(null);

    const telIngresado = soloDigitosTelefono(edanWhatsapp);
    if (!telIngresado || telIngresado.length < 7) {
      setErrorEdanAcceso('Ingresa el número de WhatsApp registrado como coordinador aprobado.');
      return;
    }

    setVerificandoEdan(true);
    try {
      const [{ data: nodosActivos }, { data: brigAprobados }] = await Promise.all([
        supabasePublic
          .from('nodos_territoriales')
          .select('id, lider_nombre, lider_whatsapp, sector, provincia_distrito')
          .eq('activo', true),
        supabasePublic
          .from('brigadistas_salud')
          .select('id, nombre_completo, whatsapp, sector_o_zona, provincia_distrito')
          .eq('aprobado', true),
      ]);

      const sectorFiltro = edanSector.trim().toLowerCase();

      const matchNodo = ((nodosActivos ?? []) as {
        id: string;
        lider_nombre: string;
        lider_whatsapp: string;
        sector: string;
        provincia_distrito: string;
      }[]).find((n) => {
        const mismoTel = soloDigitosTelefono(n.lider_whatsapp) === telIngresado;
        const okSector =
          !sectorFiltro || String(n.sector || '').toLowerCase().includes(sectorFiltro);
        return mismoTel && okSector;
      });

      const matchBrig = ((brigAprobados ?? []) as {
        id: string;
        nombre_completo: string;
        whatsapp: string;
        sector_o_zona: string;
        provincia_distrito: string;
      }[]).find((b) => {
        const mismoTel = soloDigitosTelefono(b.whatsapp) === telIngresado;
        const okSector =
          !sectorFiltro || String(b.sector_o_zona || '').toLowerCase().includes(sectorFiltro);
        return mismoTel && okSector;
      });

      const aprobadoMatch = matchNodo
        ? {
            nombre: matchNodo.lider_nombre,
            sector: matchNodo.sector,
            distrito: matchNodo.provincia_distrito,
            rol: 'Coordinador de Sector Aprobado',
          }
        : matchBrig
          ? {
              nombre: matchBrig.nombre_completo,
              sector: matchBrig.sector_o_zona,
              distrito: matchBrig.provincia_distrito,
              rol: 'Brigadista de Salud Aprobado',
            }
          : null;

      if (!aprobadoMatch) {
        setErrorEdanAcceso(
          'Este WhatsApp no figura como coordinador o brigadista aprobado. El Formulario EDAN está reservado para coordinadores ya aprobados.'
        );
        return;
      }

      if (typeof window !== 'undefined') {
        sessionStorage.setItem('minka_edan_coordinador_aprobado', JSON.stringify(aprobadoMatch));
      }

      setModalEdanAccesoAbierto(false);
      router.push('/edan');
    } catch {
      setErrorEdanAcceso('No se pudo verificar el acceso en este momento. Intenta de nuevo.');
    } finally {
      setVerificandoEdan(false);
    }
  }

  async function enviarPostulacion(e: React.FormEvent) {
    e.preventDefault();
    if (!nombrePostulante.trim() || !whatsappPostulante.trim() || !sectorPostulante.trim()) {
      setErrorPostulacion('Completa tu nombre, WhatsApp y el sector que deseas apoyar.');
      return;
    }

    setEnviandoPostulacion(true);
    setErrorPostulacion(null);

    try {
      const res = await fetch('/api/operacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accion: 'postular_coordinador_sector',
          coordinador: {
            lider_nombre: nombrePostulante.trim(),
            lider_whatsapp: whatsappPostulante.trim(),
            region: regionPostulante.trim() || 'Piura',
            provincia_distrito: distritoPostulante.trim() || 'Catacaos',
            sector: sectorPostulante.trim(),
            zona_tipo: zonaTipoPostulante,
            rol_brigada: rolPostulante,
            stock_resumen: apoyoPostulante.trim() || null,
          },
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.ok === false) {
        throw new Error(json?.error || 'No se pudo enviar tu solicitud.');
      }

      setPostulacionEnviada(true);
      setNombrePostulante('');
      setWhatsappPostulante('');
      setSectorPostulante('');
      setApoyoPostulante('');
    } catch (err) {
      setErrorPostulacion(err instanceof Error ? err.message : 'Error al enviar solicitud.');
    } finally {
      setEnviandoPostulacion(false);
    }
  }

  async function enviarRegistroProfesional(e: React.FormEvent) {
    e.preventDefault();
    if (
      !profNombre.trim() ||
      !profEspecialidad.trim() ||
      !profWhatsapp.trim() ||
      !profSector.trim()
    ) {
      setErrorSalud(
        'Completa nombre, profesión/especialidad, WhatsApp y sector o zona de campaña.'
      );
      return;
    }

    setEnviandoSalud(true);
    setErrorSalud(null);

    try {
      const res = await fetch('/api/operacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accion: 'postular_profesional_brigada',
          profesional: {
            nombre_completo: profNombre.trim(),
            profesion_especialidad: profEspecialidad.trim(),
            colegiatura: profColegiatura.trim() || null,
            whatsapp: profWhatsapp.trim(),
            region: profRegion.trim() || 'Piura',
            provincia_distrito: profDistrito.trim() || 'Catacaos',
            sector_o_zona: profSector.trim(),
            modalidad: profModalidad,
            disponibilidad: profDisponibilidad.trim() || 'Por coordinar',
            notas: profNotas.trim() || null,
          },
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.ok === false) {
        throw new Error(json?.error || 'No se pudo registrar tu disponibilidad.');
      }

      setSaludEnviada(true);
      setProfNombre('');
      setProfEspecialidad('');
      setProfColegiatura('');
      setProfWhatsapp('');
      setProfSector('');
      setProfNotas('');
    } catch (err) {
      setErrorSalud(err instanceof Error ? err.message : 'Error al enviar registro.');
    } finally {
      setEnviandoSalud(false);
    }
  }

  async function enviarRegistroVoluntario(e: React.FormEvent) {
    e.preventDefault();
    if (!volNombre.trim() || !volWhatsapp.trim() || !volSector.trim()) {
      setErrorVoluntario('Completa tu nombre, WhatsApp y el sector o cuadra donde apoyas.');
      return;
    }

    setEnviandoVoluntario(true);
    setErrorVoluntario(null);

    try {
      const res = await fetch('/api/operacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accion: 'postular_voluntario',
          voluntario: {
            nombre_completo: volNombre.trim(),
            whatsapp: volWhatsapp.trim(),
            region: volRegion.trim() || 'Piura',
            provincia_distrito: volDistrito.trim() || 'Catacaos',
            sector_o_cuadra: volSector.trim(),
            area_apoyo: volArea,
            disponibilidad: volDisponibilidad.trim() || 'Por coordinar',
            notas: volNotas.trim() || null,
          },
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.ok === false) {
        throw new Error(json?.error || 'No se pudo enviar tu registro de voluntario.');
      }

      setVoluntarioEnviado(true);
      setVolNombre('');
      setVolWhatsapp('');
      setVolSector('');
      setVolNotas('');
    } catch (err) {
      setErrorVoluntario(
        err instanceof Error ? err.message : 'Error al enviar el registro de voluntario.'
      );
    } finally {
      setEnviandoVoluntario(false);
    }
  }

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
        <header className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-7 shadow-sm flex flex-col gap-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                <ShieldCheck className="w-4 h-4" />
                Minka Salud · Brigada Médica Humanitaria
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
                Coordinadores por Sector y Estado del Territorio
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
                Ubica al coordinador de tu sector en Catacaos y otras zonas del norte ante lluvias,
                crecida de río o fiebre/dengue, envía un aviso rápido, regístrate como voluntario,
                postula como coordinador o súmate a brigadas médicas.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Link
              href="/emergencia"
              className="inline-flex items-center gap-2 rounded-2xl bg-[#EA580C] hover:bg-orange-700 text-white font-extrabold px-4 py-2.5 text-xs sm:text-sm transition shadow-sm"
            >
              <AlertTriangle className="w-4 h-4" />
              <span>Reportar Emergencia / Aviso</span>
            </Link>

            <button
              type="button"
              onClick={() => {
                setVoluntarioEnviado(false);
                setErrorVoluntario(null);
                setModalVoluntarioAbierto(true);
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold px-4 py-2.5 text-xs sm:text-sm transition shadow-sm"
            >
              <HandHeart className="w-4 h-4" />
              <span>Quiero ser Voluntario</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPostulacionEnviada(false);
                setErrorPostulacion(null);
                setModalCoordAbierto(true);
              }}
              className="inline-flex items-center gap-2 rounded-2xl border border-[#0B1F3A] bg-white hover:bg-slate-50 text-[#0B1F3A] font-extrabold px-4 py-2.5 text-xs sm:text-sm transition"
            >
              <UserPlus className="w-4 h-4 text-emerald-700" />
              <span>Quiero ser Coordinador de Sector</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSaludEnviada(false);
                setErrorSalud(null);
                setModalSaludAbierto(true);
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold px-4 py-2.5 text-xs sm:text-sm transition shadow-sm"
            >
              <Stethoscope className="w-4 h-4" />
              <span>Sumarme a Brigadas y Campañas</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setErrorEdanAcceso(null);
                setModalEdanAccesoAbierto(true);
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#0B1F3A] hover:bg-slate-800 text-white font-extrabold px-4 py-2.5 text-xs sm:text-sm transition shadow-sm"
            >
              <ClipboardCheck className="w-4 h-4 text-amber-300" />
              <span>Formulario EDAN</span>
              <Lock className="w-3.5 h-3.5 text-slate-300" />
            </button>
          </div>
        </header>

        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 leading-relaxed">
          <strong>Orientación comunitaria:</strong> Los voluntarios, coordinadores de sector y
          brigadas apoyan en aviso temprano, coordinación local y campañas o apoyo con insumos;{' '}
          <strong>no sustituyen la evaluación ni receta médica</strong>. Ante signos de alarma por
          dengue o emergencia grave, acude de inmediato al establecimiento de salud más cercano.
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar sector, caserío, distrito (Catacaos, Piura...) o botiquín..."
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

        <section className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 space-y-3 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-extrabold text-[#0B1F3A]">
              Estado por Sector
            </h2>
            <span className="text-[11px] font-bold text-slate-500">
              Resumen de avisos en campo
            </span>
          </div>

          {cargando ? (
            <p className="text-xs text-slate-500 py-3">Cargando estado de sectores...</p>
          ) : sectoresFiltrados.length === 0 ? (
            <p className="text-xs text-slate-500 py-3">
              Aún no hay avisos agrupados para este filtro. Si necesitas informar algo, usa{' '}
              <Link href="/emergencia" className="underline font-bold text-[#EA580C]">
                Reportar Emergencia / Aviso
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
                          {sec.distrito} · {sec.region}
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
                      {sec.enRuta > 0 && <span>· {sec.enRuta} en ruta</span>}
                      {sec.derivadosSalud > 0 && <span>· {sec.derivadosSalud} a salud</span>}
                      {sec.atendidos > 0 && <span>· {sec.atendidos} atendidos</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-extrabold text-[#0B1F3A] flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-700" />
              <span>Coordinadores Activos por Sector ({nodosFiltrados.length})</span>
            </h2>
          </div>

          {cargando ? (
            <div className="rounded-3xl bg-white border border-slate-200 p-6 text-xs text-slate-500">
              Cargando coordinadores de sector...
            </div>
          ) : nodosFiltrados.length === 0 ? (
            <div className="rounded-3xl bg-white border border-slate-200 p-6 text-center space-y-2">
              <p className="text-sm font-bold text-[#0B1F3A]">
                Aún no hay coordinadores registrados en este filtro.
              </p>
              <p className="text-xs text-slate-600">
                Puedes enviar tu aviso desde emergencias, registrarte como voluntario, postular como
                coordinador o sumarte a brigadas médicas.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {nodosFiltrados.map((nodo) => {
                const waUrl = construirUrlWhatsApp(
                  nodo.lider_whatsapp,
                  `Hola ${nodo.lider_nombre}, te escribo desde ${nodo.provincia_distrito} · Sector ${nodo.sector} para coordinar por Minka Salud.`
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
                          {nodo.provincia_distrito} · {nodo.sector}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-extrabold">
                          {ETIQUETA_ROL[nodo.rol_brigada] || nodo.rol_brigada}
                        </span>
                      </div>

                      <p className="text-sm font-extrabold text-slate-900">
                        Coordinador de sector: {nodo.lider_nombre}
                      </p>

                      {nodo.stock_resumen && (
                        <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                          <strong>Botiquín / apoyo en el sector:</strong> {nodo.stock_resumen}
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
                        <span>Contactar al Coordinador por WhatsApp</span>
                      </a>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {modalEdanAccesoAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-6">
          <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0B1F3A] flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5 text-amber-600" />
                  Acceso Reservado · Coordinadores Aprobados
                </span>
                <h2 className="text-lg font-extrabold text-[#0B1F3A] mt-0.5">
                  Validar Ingreso a Formulario EDAN
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalEdanAccesoAbierto(false)}
                className="rounded-xl border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Ingresa tu número de WhatsApp aprobado como coordinador o brigadista para abrir el
              levantamiento EDAN y consolidado SINPAD.
            </p>

            <form onSubmit={verificarAccesoEdan} className="space-y-3 text-xs">
              {errorEdanAcceso && (
                <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 font-semibold text-rose-800">
                  {errorEdanAcceso}
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  WhatsApp de coordinador aprobado *
                </label>
                <input
                  type="tel"
                  required
                  value={edanWhatsapp}
                  onChange={(e) => setEdanWhatsapp(e.target.value)}
                  placeholder="Ej. 948263586"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Sector o caserío asignado (opcional)
                </label>
                <input
                  type="text"
                  value={edanSector}
                  onChange={(e) => setEdanSector(e.target.value)}
                  placeholder="Ej. Narihualá / Monte Sullón"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <button
                type="submit"
                disabled={verificandoEdan}
                className="w-full rounded-2xl bg-[#0B1F3A] hover:bg-slate-800 disabled:opacity-50 text-white font-extrabold py-3 text-xs sm:text-sm transition"
              >
                {verificandoEdan ? 'Verificando aprobación...' : 'Verificar y abrir Formulario EDAN'}
              </button>
            </form>
          </div>
        </div>
      )}

      {modalVoluntarioAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-6">
          <div className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
                  Voluntariado Comunitario · Brigada Médica Humanitaria
                </span>
                <h2 className="text-lg font-extrabold text-[#0B1F3A]">
                  Registro de Voluntarios
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalVoluntarioAbierto(false)}
                className="rounded-xl border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {voluntarioEnviado ? (
              <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 space-y-2 text-emerald-950">
                <div className="flex items-center gap-2 font-extrabold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                  <span>Registro de voluntario enviado</span>
                </div>
                <p className="text-xs leading-relaxed">
                  Gracias por sumarte. Tu ficha llegó a coordinación para convocarte a tareas o
                  campañas puntuales en tu sector o cuadra.
                </p>
                <button
                  type="button"
                  onClick={() => setModalVoluntarioAbierto(false)}
                  className="mt-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-4 py-2 text-xs"
                >
                  Listo
                </button>
              </div>
            ) : (
              <form onSubmit={enviarRegistroVoluntario} className="space-y-3 text-xs">
                {errorVoluntario && (
                  <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 font-semibold text-rose-800">
                    {errorVoluntario}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Nombre completo *</label>
                    <input
                      type="text"
                      required
                      value={volNombre}
                      onChange={(e) => setVolNombre(e.target.value)}
                      placeholder="Ej. Carlos Silva"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">WhatsApp *</label>
                    <input
                      type="tel"
                      required
                      value={volWhatsapp}
                      onChange={(e) => setVolWhatsapp(e.target.value)}
                      placeholder="Ej. 948263586"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Región</label>
                    <input
                      type="text"
                      value={volRegion}
                      onChange={(e) => setVolRegion(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Distrito</label>
                    <input
                      type="text"
                      value={volDistrito}
                      onChange={(e) => setVolDistrito(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Sector o cuadra *
                    </label>
                    <input
                      type="text"
                      required
                      value={volSector}
                      onChange={(e) => setVolSector(e.target.value)}
                      placeholder="Ej. Cuadra 5 Comercio / Narihualá"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Tipo de apoyo</label>
                    <select
                      value={volArea}
                      onChange={(e) => setVolArea(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    >
                      <option value="apoyo_campanas">Apoyo en campañas y triaje</option>
                      <option value="logistica_entrega">Logística, empadronamiento y entrega</option>
                      <option value="prevencion_drenaje">Prevención, criaderos y drenaje</option>
                      <option value="difusion_comunitaria">Difusión y apoyo vecinal</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Disponibilidad</label>
                    <input
                      type="text"
                      value={volDisponibilidad}
                      onChange={(e) => setVolDisponibilidad(e.target.value)}
                      placeholder="Ej. Fines de semana / Tardes"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Habilidad, movilidad o detalle útil (opcional)
                  </label>
                  <input
                    type="text"
                    value={volNotas}
                    onChange={(e) => setVolNotas(e.target.value)}
                    placeholder="Ej. Moto, apoyo con adultos mayores, registro en tablet"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <button
                  type="submit"
                  disabled={enviandoVoluntario}
                  className="w-full rounded-2xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-extrabold py-3 text-xs sm:text-sm transition"
                >
                  {enviandoVoluntario ? 'Enviando registro...' : 'Enviar registro de voluntario'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {modalCoordAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-6">
          <div className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                  Brigada Médica Humanitaria · Minka Salud
                </span>
                <h2 className="text-lg font-extrabold text-[#0B1F3A]">
                  Quiero ser Coordinador de Sector
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalCoordAbierto(false)}
                className="rounded-xl border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {postulacionEnviada ? (
              <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 space-y-2 text-emerald-950">
                <div className="flex items-center gap-2 font-extrabold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                  <span>Solicitud enviada a coordinación</span>
                </div>
                <p className="text-xs leading-relaxed">
                  Ya llegó el aviso a la Brigada para revisión. Una vez que se apruebe, aparecerás
                  en la lista de Coordinadores por Sector.
                </p>
                <button
                  type="button"
                  onClick={() => setModalCoordAbierto(false)}
                  className="mt-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-4 py-2 text-xs"
                >
                  Listo
                </button>
              </div>
            ) : (
              <form onSubmit={enviarPostulacion} className="space-y-3 text-xs">
                {errorPostulacion && (
                  <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 font-semibold text-rose-800">
                    {errorPostulacion}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Nombre completo *</label>
                    <input
                      type="text"
                      required
                      value={nombrePostulante}
                      onChange={(e) => setNombrePostulante(e.target.value)}
                      placeholder="Ej. María Mendoza"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">WhatsApp *</label>
                    <input
                      type="tel"
                      required
                      value={whatsappPostulante}
                      onChange={(e) => setWhatsappPostulante(e.target.value)}
                      placeholder="Ej. 948263586"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Región</label>
                    <input
                      type="text"
                      value={regionPostulante}
                      onChange={(e) => setRegionPostulante(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Distrito</label>
                    <input
                      type="text"
                      value={distritoPostulante}
                      onChange={(e) => setDistritoPostulante(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Sector / Caserío *</label>
                    <input
                      type="text"
                      required
                      value={sectorPostulante}
                      onChange={(e) => setSectorPostulante(e.target.value)}
                      placeholder="Ej. Monte Sullón"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Tipo de apoyo</label>
                    <select
                      value={rolPostulante}
                      onChange={(e) => setRolPostulante(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    >
                      <option value="nodo_botiquin">Botiquín y Apoyo en Sector</option>
                      <option value="salud_dengue">Coordinación Salud / Dengue</option>
                      <option value="alerta_rio">Alerta de Río / Lluvia</option>
                      <option value="drenaje">Prevención y Drenaje</option>
                      <option value="evacuacion_rescate">Apoyo y Resguardo</option>
                      <option value="logistica_albergue">Apoyo y Refugio</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Tipo de zona</label>
                    <select
                      value={zonaTipoPostulante}
                      onChange={(e) => setZonaTipoPostulante(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    >
                      <option value="urbano">Urbano</option>
                      <option value="caserio">Caserío / Rural</option>
                      <option value="ribera">Ribera / Río</option>
                      <option value="asentamiento">Asentamiento Humano</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Con qué apoyas en tu sector (opcional)
                  </label>
                  <input
                    type="text"
                    value={apoyoPostulante}
                    onChange={(e) => setApoyoPostulante(e.target.value)}
                    placeholder="Ej. Botiquín comunitario, aviso vecinal, movilidad"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <button
                  type="submit"
                  disabled={enviandoPostulacion}
                  className="w-full rounded-2xl bg-[#0B1F3A] hover:bg-slate-800 disabled:opacity-50 text-white font-extrabold py-3 text-xs sm:text-sm transition"
                >
                  {enviandoPostulacion ? 'Enviando solicitud...' : 'Enviar solicitud por Telegram'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {modalSaludAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-6">
          <div className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                  Equipo Asistencial · Brigada Médica Humanitaria
                </span>
                <h2 className="text-lg font-extrabold text-[#0B1F3A]">
                  Brigadas y Campañas Médicas
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalSaludAbierto(false)}
                className="rounded-xl border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {saludEnviada ? (
              <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 space-y-2 text-emerald-950">
                <div className="flex items-center gap-2 font-extrabold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                  <span>Registro enviado a coordinación médica</span>
                </div>
                <p className="text-xs leading-relaxed">
                  Gracias por sumarte. Llegó el aviso a la Brigada para coordinar contigo la
                  formación de brigadas o próximas campañas médicas.
                </p>
                <button
                  type="button"
                  onClick={() => setModalSaludAbierto(false)}
                  className="mt-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-4 py-2 text-xs"
                >
                  Listo
                </button>
              </div>
            ) : (
              <form onSubmit={enviarRegistroProfesional} className="space-y-3 text-xs">
                {errorSalud && (
                  <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 font-semibold text-rose-800">
                    {errorSalud}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Nombre completo *
                    </label>
                    <input
                      type="text"
                      required
                      value={profNombre}
                      onChange={(e) => setProfNombre(e.target.value)}
                      placeholder="Ej. Dra. Lucía Paredes"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">WhatsApp *</label>
                    <input
                      type="tel"
                      required
                      value={profWhatsapp}
                      onChange={(e) => setProfWhatsapp(e.target.value)}
                      placeholder="Ej. 969123456"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Profesión / Especialidad *
                    </label>
                    <input
                      type="text"
                      required
                      value={profEspecialidad}
                      onChange={(e) => setProfEspecialidad(e.target.value)}
                      placeholder="Ej. Medicina / Pediatría / Enfermería"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      CMP / Colegiatura (opcional)
                    </label>
                    <input
                      type="text"
                      value={profColegiatura}
                      onChange={(e) => setProfColegiatura(e.target.value)}
                      placeholder="Ej. CMP 012345 / CEP / Interno"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Región</label>
                    <input
                      type="text"
                      value={profRegion}
                      onChange={(e) => setProfRegion(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Distrito</label>
                    <input
                      type="text"
                      value={profDistrito}
                      onChange={(e) => setProfDistrito(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Sector / Zona de apoyo *
                    </label>
                    <input
                      type="text"
                      required
                      value={profSector}
                      onChange={(e) => setProfSector(e.target.value)}
                      placeholder="Ej. Catacaos / Narihualá"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Cómo deseas participar</label>
                    <select
                      value={profModalidad}
                      onChange={(e) => setProfModalidad(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    >
                      <option value="formar_brigada">Formar / liderar brigada médica</option>
                      <option value="campanas_medicas">Participar en campañas médicas</option>
                      <option value="ambos">Formar brigada y hacer campañas</option>
                      <option value="orientacion_dengue">Orientación febriles / dengue</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Disponibilidad</label>
                    <input
                      type="text"
                      value={profDisponibilidad}
                      onChange={(e) => setProfDisponibilidad(e.target.value)}
                      placeholder="Ej. Sábados / Tardes / Emergencias"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Comentario o insumos que puedes aportar (opcional)
                  </label>
                  <input
                    type="text"
                    value={profNotas}
                    onChange={(e) => setProfNotas(e.target.value)}
                    placeholder="Ej. Triage, ecografía, despistaje, apoyo con colegas"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <button
                  type="submit"
                  disabled={enviandoSalud}
                  className="w-full rounded-2xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-extrabold py-3 text-xs sm:text-sm transition"
                >
                  {enviandoSalud ? 'Registrando...' : 'Registrarme para Brigadas y Campañas'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
