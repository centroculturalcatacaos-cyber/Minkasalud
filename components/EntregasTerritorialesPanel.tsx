'use client';

import { useEffect, useState } from 'react';
import { PackageCheck, RefreshCw, PlusCircle } from 'lucide-react';
import { supabasePublic } from '@/lib/supabase';

type NodoOpcion = {
  id: string;
  region: string;
  provincia_distrito: string;
  sector: string;
  lider_nombre: string;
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

interface Props {
  nodos: NodoOpcion[];
  onActualizado?: () => void;
}

export default function EntregasTerritorialesPanel({ nodos, onActualizado }: Props) {
  const [entregas, setEntregas] = useState<EntregaRegistro[]>([]);
  const [nodoId, setNodoId] = useState<string>(nodos[0]?.id ?? '');
  const [tipoMovimiento, setTipoMovimiento] = useState<'entrega' | 'reposicion_botiquin'>('entrega');
  const [insumosDetalle, setInsumosDetalle] = useState('');
  const [cantidadKits, setCantidadKits] = useState<number>(1);
  const [beneficiarioRef, setBeneficiarioRef] = useState('');
  const [reporteIdVincular, setReporteIdVincular] = useState('');
  const [marcarAtendido, setMarcarAtendido] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!nodoId && nodos.length > 0) {
      setNodoId(nodos[0].id);
    }
  }, [nodos, nodoId]);

  async function cargarEntregas() {
    try {
      const { data } = await supabasePublic
        .from('entregas_territoriales')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(30);
      setEntregas((data ?? []) as EntregaRegistro[]);
    } catch {
      // Si aÃºn no se crea la tabla o polÃ­tica de lectura, no bloquea el panel
    }
  }

  useEffect(() => {
    cargarEntregas();
  }, []);

  async function guardarEntrega(e: React.FormEvent) {
    e.preventDefault();
    const nodoSel = nodos.find((n) => n.id === nodoId);
    if (!nodoSel || !insumosDetalle.trim()) {
      setErrorMsg('Selecciona un nodo activo e indica el detalle de insumos o kits.');
      return;
    }

    setGuardando(true);
    setErrorMsg(null);
    setMensaje(null);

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

      setMensaje('Movimiento registrado en trazabilidad territorial.');
      setInsumosDetalle('');
      setBeneficiarioRef('');
      setReporteIdVincular('');
      await cargarEntregas();
      onActualizado?.();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al guardar entrega.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <section className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <h2 className="text-base sm:text-lg font-extrabold text-[#0B1F3A] flex items-center gap-2">
          <PackageCheck className="w-5 h-5 text-emerald-700" />
          <span>Entregas en Ãšltima Milla y ReposiciÃ³n de Botiquines</span>
        </h2>
        <button
          type="button"
          onClick={cargarEntregas}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refrescar</span>
        </button>
      </div>

      {mensaje && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-300 px-3.5 py-2 text-xs font-bold text-emerald-950">
          {mensaje}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl bg-rose-50 border border-rose-300 px-3.5 py-2 text-xs font-semibold text-rose-800">
          {errorMsg}
        </div>
      )}

      <form onSubmit={guardarEntrega} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Nodo / Sector *</label>
          <select
            value={nodoId}
            onChange={(e) => setNodoId(e.target.value)}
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
          <label className="block text-xs font-bold text-slate-700 mb-1">Tipo de movimiento</label>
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
          <label className="block text-xs font-bold text-slate-700 mb-1">Cantidad de kits/unidades</label>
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
            placeholder="ID de reporte vinculado (opcional)"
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
          disabled={guardando || nodos.length === 0}
          className="rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-extrabold py-2.5 px-4 text-xs inline-flex items-center justify-center gap-1.5"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{guardando ? 'Registrando...' : 'Registrar Movimiento'}</span>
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
                    <p className="text-[11px] text-slate-500">Ref.: {ent.beneficiario_o_referencia}</p>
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
  );
}
