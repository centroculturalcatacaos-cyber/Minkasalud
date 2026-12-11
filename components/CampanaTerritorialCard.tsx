'use client';

import { useState } from 'react';
import { ShieldCheck, PackageCheck, Coins, MapPin } from 'lucide-react';
import { calcularDesgloseTerritorial } from '@/lib/territorio-sostenibilidad';

interface Props {
  titulo?: string;
  territorioObjetivo?: string;
  costoKitDefault?: number;
  feePorcentajeDefault?: number;
}

export default function CampanaTerritorialCard({
  titulo = 'Botiquines y Respuesta Comunitaria por Sector',
  territorioObjetivo = 'Catacaos y Norte · Lluvias, Río y Dengue',
  costoKitDefault = 80,
  feePorcentajeDefault = 12,
}: Props) {
  const [aporteSimulado, setAporteSimulado] = useState<number>(400);
  const [costoKit, setCostoKit] = useState<number>(costoKitDefault);

  const desglose = calcularDesgloseTerritorial({
    aporteTotal: aporteSimulado,
    porcentajeFeeLogistica: feePorcentajeDefault,
    costoUnitarioKit: costoKit,
  });

  return (
    <section className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
            <ShieldCheck className="w-4 h-4" />
            Sostenibilidad y Trazabilidad · Minka Salud
          </span>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#0B1F3A]">{titulo}</h2>
          <p className="text-xs text-slate-600 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
            <span>{territorioObjetivo}</span>
          </p>
        </div>

        <div className="rounded-2xl bg-slate-50 border border-slate-200 px-3.5 py-2 text-right">
          <p className="text-[10px] font-bold uppercase text-slate-500">Fee de Última Milla</p>
          <p className="text-sm font-extrabold text-[#0B1F3A]">
            {desglose.porcentajeFeeLogistica}% transparente
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Aporte de campaña o patrocinio (S/)
          </label>
          <input
            type="number"
            min={10}
            step={10}
            value={aporteSimulado}
            onChange={(e) => setAporteSimulado(Number(e.target.value) || 0)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-bold text-slate-900"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Costo estimado por kit / botiquín de sector (S/)
          </label>
          <input
            type="number"
            min={10}
            step={5}
            value={costoKit}
            onChange={(e) => setCostoKit(Number(e.target.value) || 80)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-bold text-slate-900"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
          <p className="text-[11px] font-bold uppercase text-emerald-900 flex items-center gap-1">
            <PackageCheck className="w-3.5 h-3.5" />
            Insumos / Apoyo Directo
          </p>
          <p className="text-xl font-extrabold text-emerald-950 mt-1">
            S/ {desglose.montoNetoInsumos.toFixed(2)}
          </p>
          <p className="text-[11px] text-emerald-800 mt-0.5">
            Equivale a <strong>{desglose.kitsFinanciables}</strong> kits/nodos base
          </p>
        </div>

        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
          <p className="text-[11px] font-bold uppercase text-amber-900 flex items-center gap-1">
            <Coins className="w-3.5 h-3.5" />
            Coordinación y Última Milla
          </p>
          <p className="text-xl font-extrabold text-amber-950 mt-1">
            S/ {desglose.montoFeeLogistica.toFixed(2)}
          </p>
          <p className="text-[11px] text-amber-800 mt-0.5">
            Soporte operativo, enlaces y cierre trazable
          </p>
        </div>

        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Total Canalizado</p>
          <p className="text-xl font-extrabold text-[#0B1F3A] mt-1">
            S/ {desglose.aporteTotal.toFixed(2)}
          </p>
          <p className="text-[11px] text-slate-600 mt-0.5">
            Sin cargos ocultos; desglose visible antes de aportar
          </p>
        </div>
      </div>

      <p className="text-[11px] text-slate-500 leading-relaxed">
        El componente de coordinación logística y última milla sostiene la operación continua en
        campo, reposición de nodos y reporte a aliados, manteniendo la orientación sanitaria
        articulada con establecimientos oficiales (nunca sustituye diagnóstico ni prescripción
        médica).
      </p>
    </section>
  );
}