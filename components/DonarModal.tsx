'use client';

import { useState } from 'react';

interface Props {
  campanaId: string;
  campanaTitulo: string;
}

export default function DonarModal({ campanaId, campanaTitulo }: Props) {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [montoPaciente, setMontoPaciente] = useState<number>(20);
  const [propina, setPropina] = useState<number>(3);
  const [nombre, setNombre] = useState('');
  const [metodo, setMetodo] = useState<'yape' | 'plin' | 'transferencia'>('yape');
  const [codigoOp, setCodigoOp] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  const total = Number(montoPaciente || 0) + Number(propina || 0);

  async function handleSubmit(e: React.FormEvent) {
    setEnviando(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/donar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campana_id: campanaId,
          campana_titulo: campanaTitulo,
          donante_nombre: nombre.trim() || 'Anónimo solidario',
          monto_paciente: Number(montoPaciente),
          propina_plataforma: Number(propina || 0),
          metodo_pago: metodo,
          codigo_operacion: codigoOp.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.ok) {
        setEnviado(true);
      } else {
        setErrorMsg(data.error || `Error del servidor (${res.status})`);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error de conexión al enviar la donación');
    } finally {
      setEnviando(false);
    }
    e.preventDefault();
    if (!montoPaciente || montoPaciente <= 0 || !codigoOp.trim()) return;

    setEnviando(true);
    try {
      const res = await fetch('/api/donar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campana_id: campanaId,
          campana_titulo: campanaTitulo,
          donante_nombre: nombre.trim() || 'Anónimo solidario',
          monto_paciente: Number(montoPaciente),
          propina_plataforma: Number(propina || 0),
          metodo_pago: metodo,
          codigo_operacion: codigoOp.trim(),
        }),
      });

      if (res.ok) {
        setEnviado(true);
      }
    } finally {
      setEnviando(false);
    }
  }

  if (enviado) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
        <p className="text-base font-bold text-emerald-900">¡Gracias por sumar tu apoyo!</p>
        <p className="mt-1 text-xs text-emerald-800">
          Validaremos tu operación <strong>{codigoOp}</strong> en unos minutos y aparecerá en la
          barra de progreso.
        </p>
        <button
          onClick={() => {
            setEnviado(false);
            setCodigoOp('');
          }}
          className="mt-3 text-xs font-semibold text-emerald-700 underline"
        >
          Hacer otro aporte
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
        1. Elige tu aporte para el paciente
      </p>
      <div className="grid grid-cols-4 gap-2">
        {[10, 20, 50, 100].map((val) => (
          <button
            type="button"
            key={val}
            onClick={() => setMontoPaciente(val)}
            className={`rounded-lg py-2 text-sm font-bold transition ${
              montoPaciente === val
                ? 'bg-emerald-600 text-white'
                : 'border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
            }`}
          >
            S/ {val}
          </button>
        ))}
      </div>

      <input
        type="number"
        min="1"
        step="1"
        value={montoPaciente}
        onChange={(e) => setMontoPaciente(Number(e.target.value))}
        placeholder="Otro monto en soles"
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
      />

      {/* Propina voluntaria opcional */}
      <div className="rounded-lg bg-amber-50/70 p-2.5 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-medium text-slate-700">
            Apoyo voluntario a Minka Salud (opcional):
          </span>
          <select
            value={propina}
            onChange={(e) => setPropina(Number(e.target.value))}
            className="rounded border border-slate-300 bg-white px-2 py-1 font-bold text-slate-800"
          >
            <option value={0}>S/ 0</option>
            <option value={2}>S/ 2</option>
            <option value={3}>S/ 3</option>
            <option value={5}>S/ 5</option>
            <option value={10}>S/ 10</option>
          </select>
        </div>
      </div>

      {/* Datos Yape / Plin */}
      <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-center text-xs">
        <p className="font-bold text-slate-800">
          Transfiere el total: <span className="text-base text-emerald-700">S/ {total.toFixed(2)}</span>
        </p>
        <p className="mt-1 text-slate-600">
          Yape / Plin: <strong>999 999 999</strong> (Titular: Minka Salud)
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <select
          value={metodo}
          onChange={(e) => setMetodo(e.target.value as any)}
          className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-medium"
        >
          <option value="yape">Yape</option>
          <option value="plin">Plin</option>
          <option value="transferencia">Transferencia</option>
        </select>

        <input
          type="text"
          required
          value={codigoOp}
          onChange={(e) => setCodigoOp(e.target.value)}
          placeholder="N° de operación *"
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
        />
      </div>

      <input
        type="text"
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        placeholder="Tu nombre (o déjalo vacío para Anónimo)"
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
      />
      {errorMsg && (
        <p className="rounded-lg bg-red-50 p-2.5 text-xs font-medium text-red-700">
          {errorMsg}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
      >
        {enviando ? 'Registrando...' : `Confirmar donación de S/ ${total.toFixed(2)}`}
      </button>
    </form>
  );
}