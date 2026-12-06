'use client';

import { useState, useEffect } from 'react';

export default function AdminCasosPage() {
  const [secret, setSecret] = useState('');
  const [autenticado, setAutenticado] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  const [campanas, setCampanas] = useState<any[]>([]);
  const [aliados, setAliados] = useState<any[]>([]);

  // Formulario de Campaña
  const [editId, setEditId] = useState<string | null>(null);
  const [titulo, setTitulo] = useState('');
  const [pacienteNombre, setPacienteNombre] = useState('');
  const [edad, setEdad] = useState('');
  const [diagnostico, setDiagnostico] = useState('');
  const [ubicacion, setUbicacion] = useState('Catacaos, Piura');
  const [historia, setHistoria] = useState('');
  const [metaMonto, setMetaMonto] = useState('');
  const [esEmergencia, setEsEmergencia] = useState(false);
  const [estado, setEstado] = useState('activa');
  const [aliadoId, setAliadoId] = useState('');
  const [fotoUrl, setFotoUrl] = useState('');
  const [docUrl, setDocUrl] = useState('');
  const [notaCierre, setNotaCierre] = useState('');
  const [comprobanteUrl, setComprobanteUrl] = useState('');

  // Modal / sección rápida para nuevo Aliado Médico
  const [mostrarNuevoAliado, setMostrarNuevoAliado] = useState(false);
  const [aliadoNombre, setAliadoNombre] = useState('');
  const [aliadoTipo, setAliadoTipo] = useState('Farmacia / Botica');
  const [aliadoDireccion, setAliadoDireccion] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('minka_admin_secret');
    if (saved) {
      setSecret(saved);
      cargarDatos(saved);
    }
  }, []);

  async function cargarDatos(clave: string) {
    setCargando(true);
    setMensaje('');
    try {
      const res = await fetch('/api/admin', {
        headers: { 'x-admin-secret': clave },
      });
      const data = await res.json();
      if (!data.ok) {
        setAutenticado(false);
        setMensaje(data.error || 'Clave incorrecta');
        localStorage.removeItem('minka_admin_secret');
      } else {
        setAutenticado(true);
        localStorage.setItem('minka_admin_secret', clave);
        setCampanas(data.campanas);
        setAliados(data.aliados);
      }
    } catch {
      setMensaje('Error de conexión con el servidor');
    } finally {
      setCargando(false);
    }
  }

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    cargarDatos(secret);
  }

  function limpiarFormulario() {
    setEditId(null);
    setTitulo('');
    setPacienteNombre('');
    setEdad('');
    setDiagnostico('');
    setUbicacion('Catacaos, Piura');
    setHistoria('');
    setMetaMonto('');
    setEsEmergencia(false);
    setEstado('activa');
    setAliadoId('');
    setFotoUrl('');
    setDocUrl('');
    setNotaCierre('');
    setComprobanteUrl('');
  }

  function seleccionarCampana(c: any) {
    setEditId(c.id);
    setTitulo(c.titulo || '');
    setPacienteNombre(c.paciente_nombre || '');
    setEdad(c.edad ? String(c.edad) : '');
    setDiagnostico(c.diagnostico || '');
    setUbicacion(c.ubicacion || 'Catacaos, Piura');
    setHistoria(c.historia || '');
    setMetaMonto(c.meta_monto ? String(c.meta_monto) : '');
    setEsEmergencia(Boolean(c.es_emergencia_nino));
    setEstado(c.estado || 'activa');
    setAliadoId(c.aliado_id || '');
    setFotoUrl(c.foto_url || '');
    setDocUrl(c.documento_medico_url || '');
    setNotaCierre(c.nota_cierre || '');
    setComprobanteUrl(c.comprobante_desembolso_url || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function subirArchivo(file: File, setter: (url: string) => void) {
    setCargando(true);
    setMensaje('Subiendo archivo...');
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'x-admin-secret': secret },
        body: formData,
      });
      const data = await res.json();
      if (data.ok) {
        setter(data.url);
        setMensaje('✅ Archivo subido correctamente');
      } else {
        setMensaje(`❌ Error al subir: ${data.error}`);
      }
    } catch {
      setMensaje('❌ Error de red al subir archivo');
    } finally {
      setCargando(false);
    }
  }

  async function handleCrearAliado(e: React.FormEvent) {
    e.preventDefault();
    if (!aliadoNombre.trim()) return;
    setCargando(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-secret': secret,
        },
        body: JSON.stringify({
          accion: 'crear_aliado',
          nombre: aliadoNombre,
          tipo: aliadoTipo,
          ciudad: ubicacion,
          direccion: aliadoDireccion,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setAliados([...aliados, data.aliado]);
        setAliadoId(data.aliado.id);
        setAliadoNombre('');
        setAliadoDireccion('');
        setMostrarNuevoAliado(false);
        setMensaje('✅ Aliado médico registrado y seleccionado');
      } else {
        setMensaje(`❌ ${data.error}`);
      }
    } finally {
      setCargando(false);
    }
  }

  async function handleGuardarCampana(e: React.FormEvent) {
    e.preventDefault();
    setCargando(true);
    setMensaje('');
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-secret': secret,
        },
        body: JSON.stringify({
          accion: 'guardar_campana',
          id: editId,
          titulo,
          paciente_nombre: pacienteNombre,
          edad,
          diagnostico,
          ubicacion,
          historia,
          meta_monto: metaMonto,
          es_emergencia_nino: esEmergencia,
          estado,
          aliado_id: aliadoId,
          foto_url: fotoUrl,
          documento_medico_url: docUrl,
          nota_cierre: notaCierre,
          comprobante_desembolso_url: comprobanteUrl,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setMensaje(editId ? '✅ Caso actualizado con éxito' : '✅ Nuevo caso publicado en la web');
        if (!editId) limpiarFormulario();
        await cargarDatos(secret);
      } else {
        setMensaje(`❌ Error: ${data.error}`);
      }
    } finally {
      setCargando(false);
    }
  }

  if (!autenticado) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center gap-2.5">
            <img src="/Solidario.png" alt="Logo" className="h-9 w-9 rounded-xl" />
            <div>
              <h1 className="font-bold text-slate-900">Panel Minka Salud</h1>
              <p className="text-xs text-slate-500">Gestión de casos y aliados</p>
            </div>
          </div>

          <input
            type="password"
            placeholder="Ingresa clave de administrador"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            required
          />

          {mensaje && <p className="text-xs font-medium text-red-600">{mensaje}</p>}

          <button
            type="submit"
            disabled={cargando}
            className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-50"
          >
            {cargando ? 'Verificando...' : 'Ingresar'}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 pb-12 text-slate-900">
      <header className="border-b border-slate-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src="/Solidario.png" alt="Logo" className="h-8 w-8 rounded-lg" />
            <span className="font-bold text-slate-900">Admin · Minka Salud</span>
          </div>
          <div className="flex items-center gap-3 text-xs sm:text-sm">
            <a href="/" target="_blank" className="font-semibold text-orange-600 hover:underline">
              Ver web pública ↗
            </a>
            <button
              onClick={() => {
                localStorage.removeItem('minka_admin_secret');
                setAutenticado(false);
              }}
              className="rounded-lg border border-slate-300 px-2.5 py-1 text-slate-600 hover:bg-slate-100"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto mt-6 grid max-w-6xl grid-cols-1 gap-6 px-4 lg:grid-cols-12">
        {/* Columna Izquierda: Lista de Casos */}
        <aside className="space-y-3 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
              Casos ({campanas.length})
            </h2>
            <button
              onClick={limpiarFormulario}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              + Nuevo caso
            </button>
          </div>

          <div className="space-y-2.5">
            {campanas.map((c) => (
              <div
                key={c.id}
                onClick={() => seleccionarCampana(c)}
                className={`cursor-pointer rounded-xl border p-3.5 transition ${
                  editId === c.id
                    ? 'border-orange-500 bg-orange-50/50'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={`rounded-full px-2 py-0.5 font-semibold ${
                      c.estado === 'completada'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {c.estado}
                  </span>
                  <span className="font-bold text-slate-700">
                    S/ {Number(c.monto_recaudado || 0).toFixed(0)} / S/ {Number(c.meta_monto).toFixed(0)}
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-1 text-sm font-bold text-slate-900">{c.titulo}</p>
                <p className="text-xs text-slate-500">
                  {c.paciente_nombre} · {c.foto_url ? '🖼️ Con foto' : '⚠️ Sin foto'}
                </p>
              </div>
            ))}
          </div>
        </aside>

        {/* Columna Derecha: Formulario */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 lg:col-span-8">
          <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-lg font-extrabold text-slate-900">
              {editId ? 'Editar Caso Existente' : 'Publicar Nuevo Caso Solidario'}
            </h2>
            {editId && (
              <button
                type="button"
                onClick={limpiarFormulario}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Cancelar edición
              </button>
            )}
          </div>

          {mensaje && (
            <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-medium text-slate-800">
              {mensaje}
            </div>
          )}

          <form onSubmit={handleGuardarCampana} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700">Título de la campaña *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Medicinas urgentes para la Sra. Rosa en Catacaos"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">Nombre del paciente *</label>
                <input
                  type="text"
                  required
                  value={pacienteNombre}
                  onChange={(e) => setPacienteNombre(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700">Edad</label>
                  <input
                    type="number"
                    value={edad}
                    onChange={(e) => setEdad(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700">Meta (S/) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={metaMonto}
                    onChange={(e) => setMetaMonto(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">Diagnóstico *</label>
                <input
                  type="text"
                  required
                  value={diagnostico}
                  onChange={(e) => setDiagnostico(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">Ubicación *</label>
                <input
                  type="text"
                  required
                  value={ubicacion}
                  onChange={(e) => setUbicacion(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">Historia del caso *</label>
              <textarea
                rows={4}
                required
                value={historia}
                onChange={(e) => setHistoria(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            {/* Aliado Médico / Farmacia */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">
                  Farmacia o Centro Médico Aliado (Opcional)
                </label>
                <button
                  type="button"
                  onClick={() => setMostrarNuevoAliado(!mostrarNuevoAliado)}
                  className="text-xs font-bold text-orange-600 hover:underline"
                >
                  {mostrarNuevoAliado ? 'Cancelar' : '+ Registrar nueva farmacia/clínica'}
                </button>
              </div>

              {mostrarNuevoAliado ? (
                <div className="mt-3 space-y-2 rounded-lg border border-orange-200 bg-white p-3">
                  <input
                    type="text"
                    placeholder="Nombre (Ej: Botica Virgen del Carmen)"
                    value={aliadoNombre}
                    onChange={(e) => setAliadoNombre(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={aliadoTipo}
                      onChange={(e) => setAliadoTipo(e.target.value)}
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    >
                      <option>Farmacia / Botica</option>
                      <option>Policlínico / Clínica</option>
                      <option>Laboratorio Clínico</option>
                      <option>Posta / Centro de Salud</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Dirección (Ej: Jr. Comercio 310)"
                      value={aliadoDireccion}
                      onChange={(e) => setAliadoDireccion(e.target.value)}
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleCrearAliado}
                    className="rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Guardar y vincular aliado
                  </button>
                </div>
              ) : (
                <select
                  value={aliadoId}
                  onChange={(e) => setAliadoId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">-- Coordinación directa sin aliado fijo --</option>
                  {aliados.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nombre} ({a.tipo}) - {a.direccion}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Archivos: Foto del caso y Receta/Cotización */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-3">
                <label className="block text-xs font-bold text-slate-700">Foto del caso</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => e.target.files?.[0] && subirArchivo(e.target.files[0], setFotoUrl)}
                  className="mt-1.5 w-full text-xs"
                />
                {fotoUrl && (
                  <img src={fotoUrl} alt="Vista previa" className="mt-2 h-24 w-full rounded-lg object-cover" />
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-3">
                <label className="block text-xs font-bold text-slate-700">
                  Receta / Cotización médica
                </label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => e.target.files?.[0] && subirArchivo(e.target.files[0], setDocUrl)}
                  className="mt-1.5 w-full text-xs"
                />
                {docUrl && (
                  <a href={docUrl} target="_blank" className="mt-2 inline-block text-xs font-semibold text-emerald-700 underline">
                    📄 Archivo cargado (Ver)
                  </a>
                )}
              </div>
            </div>

            {/* Estado y Cierre de Caso de Éxito */}
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-700">Estado de la campaña</label>
                <select
                  value={estado}
                  onChange={(e) => setEstado(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="activa">🟢 Activa (Recibiendo donaciones)</option>
                  <option value="completada">✅ Completada (Caso de éxito)</option>
                  <option value="borrador">⏸️ Borrador / Oculta</option>
                </select>
              </div>

              <div className="flex items-center pt-5">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={esEmergencia}
                    onChange={(e) => setEsEmergencia(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-orange-500"
                  />
                  Etiqueta "Emergencia Lluvias / El Niño"
                </label>
              </div>

              {estado === 'completada' && (
                <>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-emerald-800">
                      Nota de cierre / Entrega al paciente
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Ej: Se pagó directamente a Policlínico Solidario y se entregaron los 2 inhaladores y antibióticos a la mamá de Mateo."
                      value={notaCierre}
                      onChange={(e) => setNotaCierre(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-emerald-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-emerald-800">
                      Subir boleta de pago o foto de entrega
                    </label>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) =>
                        e.target.files?.[0] && subirArchivo(e.target.files[0], setComprobanteUrl)
                      }
                      className="mt-1 w-full text-xs"
                    />
                  </div>
                </>
              )}
            </div>

            <button
              type="submit"
              disabled={cargando}
              className="w-full rounded-xl bg-orange-500 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-orange-600 disabled:opacity-50"
            >
              {cargando ? 'Guardando...' : editId ? 'Guardar cambios del caso' : 'Publicar caso ahora'}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}