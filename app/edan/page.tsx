'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  FileSpreadsheet,
  ClipboardCheck,
  Send,
  ArrowLeft,
  CheckCircle2,
  Users,
  Home,
  HeartPulse,
  Copy,
  ShieldCheck,
  Lock,
  LogOut,
} from 'lucide-react';
import { supabasePublic } from '@/lib/supabase';

type FichaEdan = {
  id: string;
  created_at: string;
  region: string;
  provincia: string;
  distrito: string;
  centro_poblado_sector: string;
  referencia_direccion: string | null;
  tipo_peligro: string;
  jefe_familia_nombre: string;
  jefe_familia_dni: string | null;
  telefono_contacto: string | null;
  total_integrantes: number;
  ninos_menores: number;
  adultos_mayores: number;
  gestantes_o_discapacidad: number;
  personas_febriles_heridos: number;
  condicion_familia: 'damnificado' | 'afectado';
  estado_vivienda: 'destruida' | 'inhabitable' | 'afectada' | 'sin_dano';
  material_vivienda: string;
  servicios_afectados: string[];
  necesidades_urgentes: string[];
  observaciones: string | null;
  registrado_por: string;
};

type CoordinadorSesion = {
  nombre: string;
  sector: string;
  distrito: string;
  rol: string;
  credencial: string;
};

const STORAGE_KEY_EDAN = 'minka_edan_coord_sesion';

const OPCIONES_SERVICIOS = [
  'Agua potable cortada',
  'Desagüe colapsado',
  'Energía eléctrica cortada',
  'Vía de acceso bloqueada',
];

const OPCIONES_NECESIDADES = [
  'Techo (calaminas / plásticos)',
  'Abrigo (colchones / frazadas / mosquiteros)',
  'Alimentos / Víveres',
  'Agua segura / Bidones',
  'Atención médica / Medicamentos',
  'Herramientas / Motobomba / Drenaje',
];

export default function EdanCampoPage() {
  const [sesionCoord, setSesionCoord] = useState<CoordinadorSesion | null>(null);
  const [credencialInput, setCredencialInput] = useState('');
  const [verificandoAcceso, setVerificandoAcceso] = useState(false);
  const [errorAcceso, setErrorAcceso] = useState<string | null>(null);

  const [fichas, setFichas] = useState<FichaEdan[]>([]);
  const [cargando, setCargando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [mensajeOk, setMensajeOk] = useState<string | null>(null);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [copiadoResumen, setCopiadoResumen] = useState(false);

  const [region, setRegion] = useState('Piura');
  const [provincia, setProvincia] = useState('Piura');
  const [distrito, setDistrito] = useState('Catacaos');
  const [sector, setSector] = useState('');
  const [referencia, setReferencia] = useState('');
  const [tipoPeligro, setTipoPeligro] = useState('lluvias_intensas');

  const [jefeNombre, setJefeNombre] = useState('');
  const [jefeDni, setJefeDni] = useState('');
  const [telefono, setTelefono] = useState('');

  const [totalIntegrantes, setTotalIntegrantes] = useState(4);
  const [ninosMenores, setNinosMenores] = useState(1);
  const [adultosMayores, setAdultosMayores] = useState(0);
  const [gestantesDiscapacidad, setGestantesDiscapacidad] = useState(0);
  const [febrilesHeridos, setFebrilesHeridos] = useState(0);

  const [condicionFamilia, setCondicionFamilia] = useState<'damnificado' | 'afectado'>('afectado');
  const [estadoVivienda, setEstadoVivienda] = useState<
    'destruida' | 'inhabitable' | 'afectada' | 'sin_dano'
  >('afectada');
  const [materialVivienda, setMaterialVivienda] = useState('adobe_quincha');
  const [serviciosAfectados, setServiciosAfectados] = useState<string[]>([]);
  const [necesidadesUrgentes, setNecesidadesUrgentes] = useState<string[]>([]);
  const [observaciones, setObservaciones] = useState('');
  const [registradoPor, setRegistradoPor] = useState('');

  async function cargarFichas() {
    setCargando(true);
    try {
      const { data, error } = await supabasePublic
        .from('fichas_edan')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);

      if (!error && data) {
        setFichas(data as FichaEdan[]);
      }
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const guardada = sessionStorage.getItem(STORAGE_KEY_EDAN);
    if (!guardada) return;
    try {
      const parsed = JSON.parse(guardada) as CoordinadorSesion;
      if (parsed?.credencial) {
        setSesionCoord(parsed);
        if (parsed.distrito) setDistrito(parsed.distrito);
        if (parsed.sector) setSector(parsed.sector);
        if (parsed.nombre) setRegistradoPor(parsed.nombre);
        cargarFichas();
      }
    } catch {
      sessionStorage.removeItem(STORAGE_KEY_EDAN);
    }
  }, []);

  async function verificarCredencialCoordinador(e: React.FormEvent) {
    e.preventDefault();
    setErrorAcceso(null);
    const limpia = credencialInput.trim();
    if (!limpia) {
      setErrorAcceso('Ingresa tu código o credencial de coordinador aprobado.');
      return;
    }

    setVerificandoAcceso(true);
    try {
      const res = await fetch('/api/operacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accion: 'validar_acceso_edan',
          credencial: limpia,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.ok === false || !json?.coordinador) {
        throw new Error(
          json?.error || 'No se pudo validar tu acceso de coordinador aprobado.'
        );
      }

      const nuevaSesion: CoordinadorSesion = {
        nombre: String(json.coordinador.nombre || 'Coordinador Aprobado'),
        sector: String(json.coordinador.sector || ''),
        distrito: String(json.coordinador.distrito || 'Catacaos'),
        rol: String(json.coordinador.rol || 'Coordinador'),
        credencial: limpia,
      };

      setSesionCoord(nuevaSesion);
      sessionStorage.setItem(STORAGE_KEY_EDAN, JSON.stringify(nuevaSesion));
      if (nuevaSesion.distrito) setDistrito(nuevaSesion.distrito);
      if (nuevaSesion.sector) setSector(nuevaSesion.sector);
      if (nuevaSesion.nombre) setRegistradoPor(nuevaSesion.nombre);
      setCredencialInput('');
      await cargarFichas();
    } catch (err) {
      setErrorAcceso(
        err instanceof Error ? err.message : 'Error al verificar credencial.'
      );
    } finally {
      setVerificandoAcceso(false);
    }
  }

  function cerrarSesionEdan() {
    setSesionCoord(null);
    setFichas([]);
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(STORAGE_KEY_EDAN);
    }
  }

  const consolidado = useMemo(() => {
    let familiasDamnificadas = 0;
    let familiasAfectadas = 0;
    let totalPersonas = 0;
    let viviendasDestruidas = 0;
    let viviendasInhabitables = 0;
    let viviendasAfectadas = 0;
    let totalFebrilesHeridos = 0;

    for (const f of fichas) {
      if (f.condicion_familia === 'damnificado') familiasDamnificadas++;
      else familiasAfectadas++;

      totalPersonas += Number(f.total_integrantes) || 0;
      totalFebrilesHeridos += Number(f.personas_febriles_heridos) || 0;

      if (f.estado_vivienda === 'destruida') viviendasDestruidas++;
      else if (f.estado_vivienda === 'inhabitable') viviendasInhabitables++;
      else if (f.estado_vivienda === 'afectada') viviendasAfectadas++;
    }

    return {
      totalFamilias: fichas.length,
      familiasDamnificadas,
      familiasAfectadas,
      totalPersonas,
      viviendasDestruidas,
      viviendasInhabitables,
      viviendasAfectadas,
      totalFebrilesHeridos,
    };
  }, [fichas]);

  function toggleItem(lista: string[], setLista: (v: string[]) => void, item: string) {
    if (lista.includes(item)) {
      setLista(lista.filter((x) => x !== item));
    } else {
      setLista([...lista, item]);
    }
  }

  async function guardarFichaEdan(e: React.FormEvent) {
    e.preventDefault();
    setErrorForm(null);
    setMensajeOk(null);

    if (!sesionCoord?.credencial) {
      setErrorForm('Debes validar tu acceso como coordinador aprobado.');
      return;
    }

    if (!sector.trim() || !jefeNombre.trim() || !registradoPor.trim()) {
      setErrorForm('Completa el sector/caserío, el jefe(a) de familia y tu nombre.');
      return;
    }

    setEnviando(true);
    try {
      const res = await fetch('/api/operacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accion: 'registrar_ficha_edan',
          credencial: sesionCoord.credencial,
          ficha: {
            region,
            provincia,
            distrito,
            centro_poblado_sector: sector,
            referencia_direccion: referencia,
            tipo_peligro: tipoPeligro,
            jefe_familia_nombre: jefeNombre,
            jefe_familia_dni: jefeDni,
            telefono_contacto: telefono,
            total_integrantes: totalIntegrantes,
            ninos_menores: ninosMenores,
            adultos_mayores: adultosMayores,
            gestantes_o_discapacidad: gestantesDiscapacidad,
            personas_febriles_heridos: febrilesHeridos,
            condicion_familia: condicionFamilia,
            estado_vivienda: estadoVivienda,
            material_vivienda: materialVivienda,
            servicios_afectados: serviciosAfectados,
            necesidades_urgentes: necesidadesUrgentes,
            observaciones,
            registrado_por: registradoPor,
          },
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.ok === false) {
        throw new Error(json?.error || 'No se pudo guardar la ficha EDAN.');
      }

      setMensajeOk('Ficha EDAN registrada y enviada a coordinación.');
      setJefeNombre('');
      setJefeDni('');
      setTelefono('');
      setReferencia('');
      setObservaciones('');
      setServiciosAfectados([]);
      setNecesidadesUrgentes([]);
      await cargarFichas();
    } catch (err) {
      setErrorForm(err instanceof Error ? err.message : 'Error al guardar ficha.');
    } finally {
      setEnviando(false);
    }
  }

  function copiarResumenSinpad() {
    const texto = [
      'CONSOLIDADO PRE-EDAN (MINKA SALUD)',
      `Total Familias Empadronadas: ${consolidado.totalFamilias}`,
      `• Familias Damnificadas: ${consolidado.familiasDamnificadas}`,
      `• Familias Afectadas: ${consolidado.familiasAfectadas}`,
      `• Total Personas Evaluadas: ${consolidado.totalPersonas}`,
      `• Personas Febriles / Heridas: ${consolidado.totalFebrilesHeridos}`,
      `• Viviendas Destruidas: ${consolidado.viviendasDestruidas} | Inhabitables: ${consolidado.viviendasInhabitables} | Afectadas: ${consolidado.viviendasAfectadas}`,
    ].join('\n');

    navigator.clipboard.writeText(texto);
    setCopiadoResumen(true);
    setTimeout(() => setCopiadoResumen(false), 2500);
  }

  function exportarCsvEdan() {
    if (fichas.length === 0) return;

    const cabeceras = [
      'Fecha',
      'Region',
      'Provincia',
      'Distrito',
      'Sector_Caserio',
      'Referencia',
      'Peligro',
      'Jefe_Familia',
      'DNI',
      'Telefono',
      'Total_Integrantes',
      'Ninos',
      'Adultos_Mayores',
      'Gestantes_Discapacidad',
      'Febriles_Heridos',
      'Condicion_Familia',
      'Estado_Vivienda',
      'Material_Vivienda',
      'Servicios_Afectados',
      'Necesidades_Urgentes',
      'Observaciones',
      'Registrado_Por',
    ];

    const escapar = (val: unknown) => {
      const txt = String(val ?? '').replace(/"/g, '""');
      return `"${txt}"`;
    };

    const filas = fichas.map((f) =>
      [
        new Date(f.created_at).toLocaleString('es-PE'),
        f.region,
        f.provincia,
        f.distrito,
        f.centro_poblado_sector,
        f.referencia_direccion || '',
        f.tipo_peligro,
        f.jefe_familia_nombre,
        f.jefe_familia_dni || '',
        f.telefono_contacto || '',
        f.total_integrantes,
        f.ninos_menores,
        f.adultos_mayores,
        f.gestantes_o_discapacidad,
        f.personas_febriles_heridos,
        f.condicion_familia.toUpperCase(),
        f.estado_vivienda.toUpperCase(),
        f.material_vivienda,
        (f.servicios_afectados || []).join(' | '),
        (f.necesidades_urgentes || []).join(' | '),
        f.observaciones || '',
        f.registrado_por,
      ]
        .map(escapar)
        .join(',')
    );

    const contenidoCsv = '\uFEFF' + [cabeceras.join(','), ...filas].join('\n');
    const blob = new Blob([contenidoCsv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `EDAN_MinkaSalud_${new Date().toISOString().slice(0, 10)}.csv`;
    enlace.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 pb-12">
      <section className="mx-auto max-w-5xl px-4 pt-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/red-territorial"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-[#0B1F3A]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Volver a Coordinadores / Sectores</span>
          </Link>

          {sesionCoord && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={copiarResumenSinpad}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>{copiadoResumen ? '¡Resumen copiado!' : 'Copiar totales SINPAD'}</span>
              </button>

              <button
                type="button"
                onClick={exportarCsvEdan}
                disabled={fichas.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-3.5 py-2 text-xs font-extrabold text-white transition"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>Exportar Excel / CSV ({fichas.length})</span>
              </button>

              <button
                type="button"
                onClick={cerrarSesionEdan}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Salir</span>
              </button>
            </div>
          )}
        </div>

        {!sesionCoord ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm max-w-xl mx-auto space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="rounded-2xl bg-[#0B1F3A] p-2.5 text-white">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                  Acceso Restringido · Coordinadores Aprobados
                </span>
                <h1 className="text-xl font-black text-[#0B1F3A]">
                  Formulario EDAN en Campo
                </h1>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Esta herramienta está habilitada para <strong>coordinadores aprobados</strong>. Ingresa
              tu código o credencial de coordinador para ver el consolidado y registrar fichas
              EDAN.
            </p>

            {errorAcceso && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-800">
                {errorAcceso}
              </div>
            )}

            <form onSubmit={verificarCredencialCoordinador} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Código o credencial de coordinador aprobado *
                </label>
                <input
                  type="text"
                  required
                  value={credencialInput}
                  onChange={(e) => setCredencialInput(e.target.value)}
                  placeholder="Ingresa tu código o credencial asignada"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={verificandoAcceso}
                className="w-full rounded-2xl bg-[#0B1F3A] hover:bg-slate-800 disabled:opacity-50 px-4 py-3 text-xs sm:text-sm font-extrabold text-white transition"
              >
                {verificandoAcceso ? 'Verificando acceso...' : 'Ingresar al Formulario EDAN'}
              </button>
            </form>

            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>¿Necesitas enviar un aviso vecinal rápido?</span>
              <Link href="/emergencia" className="font-bold text-[#EA580C] hover:underline">
                Ir a Reportar Emergencia / Aviso →
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="rounded-3xl border border-slate-200 bg-[#0B1F3A] text-white p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="rounded-full bg-amber-500/20 px-3 py-1 text-[11px] font-extrabold text-amber-200 ring-1 ring-amber-400/40">
                    Levantamiento Rápido · Formato EDAN Perú (Formularios 1 y 2A)
                  </span>
                  <h1 className="mt-2 text-xl sm:text-2xl font-black">
                    Ficha de Campo EDAN & Consolidado para Defensa Civil
                  </h1>
                  <p className="mt-1 text-xs sm:text-sm text-slate-200">
                    Registra familias afectadas o damnificadas directo desde el celular en cada
                    caserío y descarga la sábana lista para transcribir al SINPAD.
                  </p>
                </div>

                <div className="rounded-2xl bg-white/10 px-3.5 py-2 text-xs">
                  <p className="font-extrabold text-emerald-300 flex items-center gap-1">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Coordinador aprobado</span>
                  </p>
                  <p className="font-bold text-white mt-0.5">{sesionCoord.nombre}</p>
                  <p className="text-[11px] text-slate-300">
                    {sesionCoord.distrito}
                    {sesionCoord.sector ? ` · ${sesionCoord.sector}` : ''}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-2xl bg-white/10 p-3.5">
                  <p className="text-[11px] font-bold text-slate-300 flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-amber-300" />
                    <span>Familias Empadronadas</span>
                  </p>
                  <p className="mt-1 text-xl font-black">{consolidado.totalFamilias}</p>
                  <p className="text-[11px] text-slate-300">
                    {consolidado.familiasDamnificadas} damnif. · {consolidado.familiasAfectadas}{' '}
                    afect.
                  </p>
                </div>

                <div className="rounded-2xl bg-white/10 p-3.5">
                  <p className="text-[11px] font-bold text-slate-300">Total Personas</p>
                  <p className="mt-1 text-xl font-black">{consolidado.totalPersonas}</p>
                  <p className="text-[11px] text-slate-300">Evaluadas en terreno</p>
                </div>

                <div className="rounded-2xl bg-white/10 p-3.5">
                  <p className="text-[11px] font-bold text-slate-300 flex items-center gap-1">
                    <Home className="h-3.5 w-3.5 text-orange-300" />
                    <span>Viviendas Críticas</span>
                  </p>
                  <p className="mt-1 text-xl font-black">
                    {consolidado.viviendasDestruidas + consolidado.viviendasInhabitables}
                  </p>
                  <p className="text-[11px] text-slate-300">
                    {consolidado.viviendasDestruidas} destr. · {consolidado.viviendasInhabitables}{' '}
                    inhabit.
                  </p>
                </div>

                <div className="rounded-2xl bg-white/10 p-3.5">
                  <p className="text-[11px] font-bold text-slate-300 flex items-center gap-1">
                    <HeartPulse className="h-3.5 w-3.5 text-rose-300" />
                    <span>Febriles / Heridos</span>
                  </p>
                  <p className="mt-1 text-xl font-black text-rose-300">
                    {consolidado.totalFebrilesHeridos}
                  </p>
                  <p className="text-[11px] text-slate-300">Prioridad brigada salud</p>
                </div>
              </div>
            </div>

            <form
              onSubmit={guardarFichaEdan}
              className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5"
            >
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                <ClipboardCheck className="h-5 w-5 text-orange-600" />
                <h2 className="text-base sm:text-lg font-extrabold text-[#0B1F3A]">
                  Registrar Evaluación Familiar / Sectorial (EDAN)
                </h2>
              </div>

              {mensajeOk && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-bold text-emerald-900 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span>{mensajeOk}</span>
                </div>
              )}

              {errorForm && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-bold text-rose-800">
                  {errorForm}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Región</label>
                  <input
                    type="text"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Provincia</label>
                  <input
                    type="text"
                    value={provincia}
                    onChange={(e) => setProvincia(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Distrito</label>
                  <input
                    type="text"
                    value={distrito}
                    onChange={(e) => setDistrito(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Caserío / Sector / A.H. *
                  </label>
                  <input
                    type="text"
                    required
                    value={sector}
                    onChange={(e) => setSector(e.target.value)}
                    placeholder="Ej. Narihualá / Monte Sullón"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Dirección / Referencia
                  </label>
                  <input
                    type="text"
                    value={referencia}
                    onChange={(e) => setReferencia(e.target.value)}
                    placeholder="Ej. Calle Real cuadra 3, frente a capilla"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tipo de Peligro
                  </label>
                  <select
                    value={tipoPeligro}
                    onChange={(e) => setTipoPeligro(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white"
                  >
                    <option value="lluvias_intensas">Lluvias intensas / Aniego</option>
                    <option value="inundacion_rio">Inundación / Desborde de río</option>
                    <option value="epidemia_dengue">Brote Dengue / Febriles</option>
                    <option value="vientos_fuertes">Vientos fuertes / Colapso techo</option>
                    <option value="otro">Otro evento</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Jefe(a) de Familia *
                  </label>
                  <input
                    type="text"
                    required
                    value={jefeNombre}
                    onChange={(e) => setJefeNombre(e.target.value)}
                    placeholder="Apellidos y nombres"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">DNI</label>
                  <input
                    type="text"
                    maxLength={12}
                    value={jefeDni}
                    onChange={(e) => setJefeDni(e.target.value)}
                    placeholder="8 dígitos"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Celular / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    placeholder="Ej. 944123456"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Total Integrantes
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={totalIntegrantes}
                    onChange={(e) => setTotalIntegrantes(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Niños (&lt; 12 años)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={ninosMenores}
                    onChange={(e) => setNinosMenores(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Adultos Mayores
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={adultosMayores}
                    onChange={(e) => setAdultosMayores(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Gestantes / Discap.
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={gestantesDiscapacidad}
                    onChange={(e) => setGestantesDiscapacidad(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-rose-700 mb-1">
                    Febriles / Heridos
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={febrilesHeridos}
                    onChange={(e) => setFebrilesHeridos(Number(e.target.value))}
                    className="w-full rounded-xl border border-rose-300 bg-rose-50/40 px-3 py-2 text-xs sm:text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Condición EDAN
                  </label>
                  <select
                    value={condicionFamilia}
                    onChange={(e) =>
                      setCondicionFamilia(e.target.value as 'damnificado' | 'afectado')
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white font-semibold"
                  >
                    <option value="afectado">Afectado (daño menor, sigue habitando)</option>
                    <option value="damnificado">Damnificado (perdió vivienda / inhabitable)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Estado de la Vivienda
                  </label>
                  <select
                    value={estadoVivienda}
                    onChange={(e) =>
                      setEstadoVivienda(
                        e.target.value as 'destruida' | 'inhabitable' | 'afectada' | 'sin_dano'
                      )
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white"
                  >
                    <option value="afectada">Afectada (filtración / aniego leve)</option>
                    <option value="inhabitable">Inhabitable (riesgo de colapso / inundada)</option>
                    <option value="destruida">Destruida (colapso total)</option>
                    <option value="sin_dano">Sin daño estructural</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Material Predominante
                  </label>
                  <select
                    value={materialVivienda}
                    onChange={(e) => setMaterialVivienda(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white"
                  >
                    <option value="adobe_quincha">Adobe / Quincha</option>
                    <option value="estera_madera">Estera / Madera / Triplay</option>
                    <option value="material_noble">Ladrillo / Material noble</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <p className="text-xs font-bold text-slate-700 mb-2">
                    Servicios Básicos Afectados
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {OPCIONES_SERVICIOS.map((srv) => {
                      const activo = serviciosAfectados.includes(srv);
                      return (
                        <button
                          key={srv}
                          type="button"
                          onClick={() => toggleItem(serviciosAfectados, setServiciosAfectados, srv)}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                            activo
                              ? 'border-orange-600 bg-orange-600 text-white'
                              : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {srv}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-slate-700 mb-2">
                    Necesidades Urgentes (EDAN)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {OPCIONES_NECESIDADES.map((nec) => {
                      const activo = necesidadesUrgentes.includes(nec);
                      return (
                        <button
                          key={nec}
                          type="button"
                          onClick={() =>
                            toggleItem(necesidadesUrgentes, setNecesidadesUrgentes, nec)
                          }
                          className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                            activo
                              ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white'
                              : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {nec}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Observaciones adicionales
                  </label>
                  <input
                    type="text"
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    placeholder="Ej. Niño con fiebre de 2 días, requiere suero y evaluación"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Coordinador / Brigadista que registra *
                  </label>
                  <input
                    type="text"
                    required
                    value={registradoPor}
                    onChange={(e) => setRegistradoPor(e.target.value)}
                    placeholder="Tu nombre completo"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={enviando}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-50 px-6 py-3 text-xs sm:text-sm font-extrabold text-white transition"
              >
                <Send className="h-4 w-4" />
                <span>{enviando ? 'Guardando ficha...' : 'Guardar Ficha EDAN'}</span>
              </button>
            </form>

            <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-3">
              <h3 className="text-base font-extrabold text-[#0B1F3A]">
                Últimas Fichas Levantadas en Campo ({fichas.length})
              </h3>
              {cargando ? (
                <p className="text-xs text-slate-500">Cargando registros...</p>
              ) : fichas.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Aún no hay fichas EDAN registradas. Usa el formulario superior para cargar la
                  primera.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="py-2 pr-3">Sector / Distrito</th>
                        <th className="py-2 pr-3">Jefe(a) Familia</th>
                        <th className="py-2 pr-3">Integ. / Febriles</th>
                        <th className="py-2 pr-3">Condición / Vivienda</th>
                        <th className="py-2">Necesidades</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {fichas.slice(0, 15).map((f) => (
                        <tr key={f.id}>
                          <td className="py-2.5 pr-3 font-bold text-[#0B1F3A]">
                            {f.centro_poblado_sector} ({f.distrito})
                          </td>
                          <td className="py-2.5 pr-3">
                            {f.jefe_familia_nombre}
                            {f.jefe_familia_dni ? ` · DNI ${f.jefe_familia_dni}` : ''}
                          </td>
                          <td className="py-2.5 pr-3">
                            {f.total_integrantes} pers. ·{' '}
                            <span className="font-bold text-rose-700">
                              {f.personas_febriles_heridos} feb/her
                            </span>
                          </td>
                          <td className="py-2.5 pr-3">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                                f.condicion_familia === 'damnificado'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-amber-100 text-amber-900'
                              }`}
                            >
                              {f.condicion_familia}
                            </span>{' '}
                            · {f.estado_vivienda}
                          </td>
                          <td className="py-2.5 text-slate-600">
                            {(f.necesidades_urgentes || []).join(', ') || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
