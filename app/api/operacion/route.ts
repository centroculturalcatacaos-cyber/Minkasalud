import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function obtenerSupabaseAdmin() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !serviceRoleKey) {
    return null;
  }
  return createClient(supabaseUrl, serviceRoleKey);
}

async function verificarCoordinadorAprobado(
  supabaseAdmin: NonNullable<ReturnType<typeof obtenerSupabaseAdmin>>,
  credencialRaw: unknown
): Promise<{
  ok: boolean;
  coordinador?: {
    nombre: string;
    sector: string;
    distrito: string;
    rol: string;
  };
}> {
  const textoIngresado = String(credencialRaw ?? '').trim();
  if (!textoIngresado) {
    return { ok: false };
  }

  const claveMaestra = (
    process.env.COORD_EDAN_CLAVE ||
    process.env.EDAN_ACCESS_CODE ||
    ''
  ).trim();

  if (claveMaestra && textoIngresado === claveMaestra) {
    return {
      ok: true,
      coordinador: {
        nombre: 'Coordinador Aprobado',
        sector: 'Territorio',
        distrito: 'Catacaos',
        rol: 'Coordinación EDAN',
      },
    };
  }

  const soloDigitosIngresado = textoIngresado.replace(/\D+/g, '').trim();
  const digitosSin51Ingresado =
    soloDigitosIngresado.startsWith('51') && soloDigitosIngresado.length > 9
      ? soloDigitosIngresado.slice(2)
      : soloDigitosIngresado;
  const textoNormalizado = textoIngresado.toLowerCase();

  const { data: nodosActivos } = await supabaseAdmin
    .from('nodos_territoriales')
    .select('*')
    .eq('activo', true)
    .limit(200);

  const nodoMatch = ((nodosActivos ?? []) as Record<string, unknown>[]).find((n) => {
    const rawWhatsapp = String(
      n.lider_whatsapp ?? n.whatsapp ?? n.telefono ?? n.celular ?? ''
    ).replace(/\D+/g, '');
    const whatsappSin51 =
      rawWhatsapp.startsWith('51') && rawWhatsapp.length > 9
        ? rawWhatsapp.slice(2)
        : rawWhatsapp;

    if (
      soloDigitosIngresado.length >= 7 &&
      rawWhatsapp.length >= 7 &&
      (rawWhatsapp === soloDigitosIngresado ||
        whatsappSin51 === digitosSin51Ingresado ||
        rawWhatsapp.endsWith(digitosSin51Ingresado) ||
        soloDigitosIngresado.endsWith(whatsappSin51))
    ) {
      return true;
    }

    const dniFila = String(n.lider_dni ?? n.dni ?? n.documento ?? '')
      .replace(/\D+/g, '')
      .trim();
    if (soloDigitosIngresado.length >= 8 && dniFila.length >= 8 && dniFila === soloDigitosIngresado) {
      return true;
    }

    const camposCandidatos = [
      n.codigo_acceso,
      n.clave_acceso,
      n.codigo_edan,
      n.id,
      n.lider_nombre,
    ]
      .map((v) => String(v ?? '').trim().toLowerCase())
      .filter(Boolean);

    return camposCandidatos.includes(textoNormalizado);
  });

  if (nodoMatch) {
    return {
      ok: true,
      coordinador: {
        nombre: String(nodoMatch.lider_nombre || 'Coordinador de Sector'),
        sector: String(nodoMatch.sector || 'Sector'),
        distrito: String(nodoMatch.provincia_distrito || 'Catacaos'),
        rol: String(nodoMatch.rol_brigada || 'coordinador'),
      },
    };
  }

  return { ok: false };
}

export async function POST(req: NextRequest) {
  try {
    const supabaseAdmin = obtenerSupabaseAdmin();
    if (!supabaseAdmin) {
      return NextResponse.json(
        { ok: false, error: 'Faltan variables de Supabase en el servidor.' },
        { status: 500 }
      );
    }

    const body = await req.json();
    const { accion } = body;

    if (accion === 'validar_acceso_edan') {
      const credencial = body.credencial ?? body.codigo ?? body.dni ?? '';
      const validacion = await verificarCoordinadorAprobado(supabaseAdmin, credencial);

      if (!validacion.ok || !validacion.coordinador) {
        return NextResponse.json(
          {
            ok: false,
            error: 'No se encontró un coordinador aprobado con ese código o credencial.',
          },
          { status: 401 }
        );
      }

      return NextResponse.json({
        ok: true,
        coordinador: validacion.coordinador,
      });
    }

    if (accion === 'registrar_ficha_edan') {
      const credencial =
        body.credencial ?? body.codigo ?? body.dni ?? body.ficha?.credencial_coordinador ?? '';
      const validacion = await verificarCoordinadorAprobado(supabaseAdmin, credencial);

      if (!validacion.ok) {
        return NextResponse.json(
          {
            ok: false,
            error: 'Solo los coordinadores aprobados pueden registrar fichas EDAN.',
          },
          { status: 401 }
        );
      }

      const f = body.ficha ?? {};
      const region = String(f.region || 'Piura').trim();
      const provincia = String(f.provincia || 'Piura').trim();
      const distrito = String(f.distrito || 'Catacaos').trim();
      const sector = String(f.centro_poblado_sector ?? '').trim();
      const jefeNombre = String(f.jefe_familia_nombre ?? '').trim();
      const registradoPor = String(
        f.registrado_por || validacion.coordinador?.nombre || ''
      ).trim();

      if (!sector || !jefeNombre || !registradoPor) {
        return NextResponse.json(
          {
            ok: false,
            error: 'Sector/caserío, nombre del jefe(a) de familia y quien registra son obligatorios.',
          },
          { status: 400 }
        );
      }

      const condicion = ['damnificado', 'afectado'].includes(f.condicion_familia)
        ? f.condicion_familia
        : 'afectado';
      const estadoVivienda = ['destruida', 'inhabitable', 'afectada', 'sin_dano'].includes(
        f.estado_vivienda
      )
        ? f.estado_vivienda
        : 'afectada';

      const servicios = Array.isArray(f.servicios_afectados)
        ? f.servicios_afectados.map((s: unknown) => String(s).trim()).filter(Boolean)
        : [];
      const necesidades = Array.isArray(f.necesidades_urgentes)
        ? f.necesidades_urgentes.map((n: unknown) => String(n).trim()).filter(Boolean)
        : [];

      const { data: fichaCreada, error: errEdan } = await supabaseAdmin
        .from('fichas_edan')
        .insert({
          region,
          provincia,
          distrito,
          centro_poblado_sector: sector,
          referencia_direccion: f.referencia_direccion
            ? String(f.referencia_direccion).trim()
            : null,
          tipo_peligro: String(f.tipo_peligro || 'lluvias_intensas').trim(),
          jefe_familia_nombre: jefeNombre,
          jefe_familia_dni: f.jefe_familia_dni ? String(f.jefe_familia_dni).trim() : null,
          telefono_contacto: f.telefono_contacto ? String(f.telefono_contacto).trim() : null,
          total_integrantes: Math.max(1, Number(f.total_integrantes) || 1),
          ninos_menores: Math.max(0, Number(f.ninos_menores) || 0),
          adultos_mayores: Math.max(0, Number(f.adultos_mayores) || 0),
          gestantes_o_discapacidad: Math.max(0, Number(f.gestantes_o_discapacidad) || 0),
          personas_febriles_heridos: Math.max(0, Number(f.personas_febriles_heridos) || 0),
          condicion_familia: condicion,
          estado_vivienda: estadoVivienda,
          material_vivienda: String(f.material_vivienda || 'adobe_quincha').trim(),
          servicios_afectados: servicios,
          necesidades_urgentes: necesidades,
          observaciones: f.observaciones ? String(f.observaciones).trim() : null,
          registrado_por: registradoPor,
          validado: false,
        })
        .select()
        .single();

      if (errEdan || !fichaCreada) {
        return NextResponse.json(
          { ok: false, error: errEdan?.message || 'No se pudo guardar la ficha EDAN.' },
          { status: 400 }
        );
      }

      const botToken = (
        process.env.TELEGRAM_BOT_TOKEN ||
        process.env.MINKA_TELEGRAM_BOT_TOKEN ||
        ''
      ).trim();
      const chatId = (
        process.env.TELEGRAM_CHAT_ID ||
        process.env.MINKA_TELEGRAM_CHAT_ID ||
        ''
      ).trim();

      if (botToken && chatId) {
        const mensaje =
          `📋 <b>MINKA SALUD · Nueva Ficha EDAN Campo</b>\n` +
          `• Lugar: <b>${distrito} · ${sector}</b> (${region})\n` +
          `• Jefe(a) Familia: <b>${jefeNombre}</b>${fichaCreada.jefe_familia_dni ? ` (DNI: ${fichaCreada.jefe_familia_dni})` : ''}\n` +
          `• Integrantes: <b>${fichaCreada.total_integrantes}</b> · Febriles/Heridos: <b>${fichaCreada.personas_febriles_heridos}</b>\n` +
          `• Condición: <b>${condicion.toUpperCase()}</b> · Vivienda: <b>${estadoVivienda.toUpperCase()}</b>\n` +
          `• Necesidades: <i>${necesidades.length ? necesidades.join(', ') : 'Por evaluar'}</i>\n` +
          `• Brigadista/Coord.: ${registradoPor}`;

        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: mensaje,
            parse_mode: 'HTML',
          }),
        }).catch(() => {});
      }

      return NextResponse.json({ ok: true, data: fichaCreada });
    }

    if (accion === 'ofrecer_ayuda_alerta') {
      const reporteId = String(body.reporte_id ?? '').trim();
      const provinciaDistrito = String(body.provincia_distrito || 'Catacaos').trim();
      const sector = String(body.sector || 'Sector').trim();
      const tipoEvento = String(body.tipo_evento || 'Alerta').trim();
      const nivelRiesgo = String(body.nivel_riesgo || 'ambar').trim();
      const ayudanteNombre = String(body.ayudante_nombre ?? '').trim();
      const ayudanteWhatsapp = String(body.ayudante_whatsapp ?? '').trim();
      const ayudanteAporte = String(body.ayudante_aporte ?? '').trim();

      if (!reporteId || !ayudanteNombre || !ayudanteWhatsapp || !ayudanteAporte) {
        return NextResponse.json(
          { ok: false, error: 'Completa tu nombre, WhatsApp y cómo puedes ayudar.' },
          { status: 400 }
        );
      }

      const botToken = (
        process.env.TELEGRAM_BOT_TOKEN ||
        process.env.MINKA_TELEGRAM_BOT_TOKEN ||
        ''
      ).trim();
      const chatId = (
        process.env.TELEGRAM_CHAT_ID ||
        process.env.MINKA_TELEGRAM_CHAT_ID ||
        ''
      ).trim();

      if (botToken && chatId) {
        const mensaje =
          `🤝 <b>MINKA SALUD · Oferta de Ayuda en Alerta</b>\n` +
          `• Voluntario/Apoyo: <b>${ayudanteNombre}</b>\n` +
          `• WhatsApp: <b>${ayudanteWhatsapp}</b>\n` +
          `• Ofrece: <i>${ayudanteAporte}</i>\n` +
          `• Caso: <code>${reporteId.slice(0, 8)}</code> · <b>${provinciaDistrito} · ${sector}</b>\n` +
          `• Evento: <b>${tipoEvento}</b> (${nivelRiesgo.toUpperCase()})`;

        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: mensaje,
            parse_mode: 'HTML',
            reply_markup: {
              inline_keyboard: [
                [
                  {
                    text: '📦 Pasar Caso a En Ruta',
                    callback_data: `rep_ruta:${reporteId}`,
                  },
                  {
                    text: '✅ Marcar Atendido',
                    callback_data: `rep_atendido:${reporteId}`,
                  },
                ],
              ],
            },
          }),
        }).catch(() => {});
      }

      return NextResponse.json({ ok: true });
    }

    if (accion === 'registrar_reporte_territorial') {
      const rep = body.reporte ?? {};
      const region = String(rep.region || 'Piura').trim();
      const provinciaDistrito = String(rep.provincia_distrito || 'Catacaos').trim();
      const sector = String(rep.sector ?? '').trim();
      const descripcion = String(rep.descripcion ?? '').trim();

      if (!sector || !descripcion) {
        return NextResponse.json(
          { ok: false, error: 'El sector y la descripción son obligatorios.' },
          { status: 400 }
        );
      }

      const tipoEvento = String(rep.tipo_evento || 'dengue_febril').trim();
      const nivelRiesgo = ['verde', 'ambar', 'rojo'].includes(rep.nivel_riesgo)
        ? rep.nivel_riesgo
        : 'ambar';

      const { data: reporteCreado, error: errRep } = await supabaseAdmin
        .from('reportes_territoriales')
        .insert({
          region,
          provincia_distrito: provinciaDistrito,
          sector,
          referencia_ubicacion: rep.referencia_ubicacion
            ? String(rep.referencia_ubicacion).trim()
            : null,
          tipo_evento: tipoEvento,
          nivel_riesgo: nivelRiesgo,
          descripcion,
          contacto_nombre: rep.contacto_nombre ? String(rep.contacto_nombre).trim() : null,
          contacto_whatsapp: rep.contacto_whatsapp
            ? String(rep.contacto_whatsapp).trim()
            : null,
          nodo_asignado_id: rep.nodo_asignado_id || null,
          estado: 'pendiente',
        })
        .select()
        .single();

      if (errRep || !reporteCreado) {
        return NextResponse.json(
          { ok: false, error: errRep?.message || 'No se pudo guardar el reporte territorial.' },
          { status: 400 }
        );
      }

      const etiquetaRiesgo: Record<string, string> = {
        verde: '🟢 LEVE / PREVENTIVO',
        ambar: '🟡 ATENCIÓN PRIORITARIA',
        rojo: '🔴 ALARMA / DERIVACIÓN URGENTE',
      };

      const etiquetaEvento: Record<string, string> = {
        dengue_febril: 'Fiebre / Posible Dengue',
        criadero: 'Criadero / Agua Estancada',
        lluvia_aniego: 'Lluvia Intensa / Aniego',
        alerta_rio: 'Crecida / Riesgo de Río',
        solicitud_insumo: 'Apoyo / Insumo en Sector',
      };

      const botToken = (
        process.env.TELEGRAM_BOT_TOKEN ||
        process.env.MINKA_TELEGRAM_BOT_TOKEN ||
        ''
      ).trim();
      const chatId = (
        process.env.TELEGRAM_CHAT_ID ||
        process.env.MINKA_TELEGRAM_CHAT_ID ||
        ''
      ).trim();

      if (botToken && chatId) {
        const mensaje =
          `🚨 <b>MINKA SALUD · Reporte Territorial</b>\n` +
          `• Prioridad: <b>${etiquetaRiesgo[nivelRiesgo] || nivelRiesgo}</b>\n` +
          `• Evento: <b>${etiquetaEvento[tipoEvento] || tipoEvento}</b>\n` +
          `• Ubicación: <b>${provinciaDistrito} · ${sector}</b> (${region})\n` +
          (reporteCreado.referencia_ubicacion
            ? `• Ref.: ${reporteCreado.referencia_ubicacion}\n`
            : '') +
          `• Detalle: <i>${reporteCreado.descripcion}</i>\n` +
          `• Contacto: ${reporteCreado.contacto_nombre || 'Vecino'} (${reporteCreado.contacto_whatsapp || 'sin WhatsApp'})`;

        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: mensaje,
            parse_mode: 'HTML',
            reply_markup: {
              inline_keyboard: [
                [
                  {
                    text: '📦 Asignar / En Ruta',
                    callback_data: `rep_ruta:${reporteCreado.id}`,
                  },
                  {
                    text: '🏥 Derivar Posta',
                    callback_data: `rep_derivar:${reporteCreado.id}`,
                  },
                ],
                [
                  {
                    text: '✅ Marcar Atendido',
                    callback_data: `rep_atendido:${reporteCreado.id}`,
                  },
                ],
              ],
            },
          }),
        }).catch(() => {});
      }

      return NextResponse.json({ ok: true, data: reporteCreado });
    }

    if (accion === 'postular_voluntario') {
      const vol = body.voluntario ?? {};
      const nombreCompleto = String(vol.nombre_completo ?? '').trim();
      const whatsapp = String(vol.whatsapp ?? '').trim();
      const region = String(vol.region || 'Piura').trim();
      const provinciaDistrito = String(vol.provincia_distrito || 'Catacaos').trim();
      const sectorOCuadra = String(vol.sector_o_cuadra ?? '').trim();
      const areaApoyo = String(vol.area_apoyo || 'apoyo_campanas').trim();
      const disponibilidad = vol.disponibilidad
        ? String(vol.disponibilidad).trim()
        : 'Por coordinar';
      const notas = vol.notas ? String(vol.notas).trim() : null;

      if (!nombreCompleto || !whatsapp || !sectorOCuadra) {
        return NextResponse.json(
          { ok: false, error: 'Nombre, WhatsApp y sector o cuadra son obligatorios.' },
          { status: 400 }
        );
      }

      const { data: guardadoVol, error: errVol } = await supabaseAdmin
        .from('voluntarios_territoriales')
        .insert({
          nombre_completo: nombreCompleto,
          whatsapp,
          region,
          provincia_distrito: provinciaDistrito,
          sector_o_cuadra: sectorOCuadra,
          area_apoyo: areaApoyo,
          disponibilidad,
          notas,
          activo: false,
        })
        .select('id')
        .single();

      if (errVol || !guardadoVol) {
        return NextResponse.json(
          {
            ok: false,
            error:
              errVol?.message ||
              'No se pudo guardar en voluntarios_territoriales. Verifica que la tabla exista en Supabase.',
          },
          { status: 400 }
        );
      }

      const registroId = String(guardadoVol.id);

      const etiquetaArea: Record<string, string> = {
        apoyo_campanas: 'Apoyo en campañas y triaje',
        logistica_entrega: 'Logística, empadronamiento y entrega',
        prevencion_drenaje: 'Prevención, criaderos y drenaje',
        difusion_comunitaria: 'Difusión y apoyo vecinal',
      };

      const botToken = (
        process.env.TELEGRAM_BOT_TOKEN ||
        process.env.MINKA_TELEGRAM_BOT_TOKEN ||
        ''
      ).trim();
      const chatId = (
        process.env.TELEGRAM_CHAT_ID ||
        process.env.MINKA_TELEGRAM_CHAT_ID ||
        ''
      ).trim();

      if (botToken && chatId) {
        const mensaje =
          `🙋‍♂️ <b>MINKA SALUD · Nuevo Voluntario Comunitario</b>\n` +
          `• Nombre: <b>${nombreCompleto}</b>\n` +
          `• WhatsApp: <b>${whatsapp}</b>\n` +
          `• Ubicación: <b>${provinciaDistrito} · ${sectorOCuadra}</b> (${region})\n` +
          `• Área de apoyo: <b>${etiquetaArea[areaApoyo] || areaApoyo}</b>\n` +
          `• Disponibilidad: ${disponibilidad}\n` +
          (notas ? `• Detalle: <i>${notas}</i>\n` : '') +
          `• Estado: <i>Pendiente de aprobación</i>`;

        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: mensaje,
            parse_mode: 'HTML',
            reply_markup: {
              inline_keyboard: [
                [
                  {
                    text: '✅ Aprobar Voluntario',
                    callback_data: `vol_aprobar:${registroId}`,
                  },
                  {
                    text: '❌ Descartar',
                    callback_data: `vol_rechazar:${registroId}`,
                  },
                ],
              ],
            },
          }),
        }).catch(() => {});
      }

      return NextResponse.json({
        ok: true,
        data: { id: registroId, nombre_completo: nombreCompleto },
      });
    }

    if (accion === 'postular_coordinador_sector') {
      const coord = body.coordinador ?? {};
      const region = String(coord.region || 'Piura').trim();
      const provinciaDistrito = String(coord.provincia_distrito || 'Catacaos').trim();
      const sector = String(coord.sector ?? '').trim();
      const liderNombre = String(coord.lider_nombre ?? '').trim();
      const liderWhatsapp = String(coord.lider_whatsapp ?? '').trim();

      if (!sector || !liderNombre || !liderWhatsapp) {
        return NextResponse.json(
          { ok: false, error: 'Nombre, WhatsApp y sector son obligatorios.' },
          { status: 400 }
        );
      }

      const { data: postulado, error: errPost } = await supabaseAdmin
        .from('nodos_territoriales')
        .insert({
          region,
          provincia_distrito: provinciaDistrito,
          sector,
          zona_tipo: String(coord.zona_tipo || 'urbano').trim(),
          lider_nombre: liderNombre,
          lider_whatsapp: liderWhatsapp,
          rol_brigada: String(coord.rol_brigada || 'nodo_botiquin').trim(),
          stock_resumen: coord.stock_resumen ? String(coord.stock_resumen).trim() : null,
          activo: false,
        })
        .select()
        .single();

      if (errPost || !postulado) {
        return NextResponse.json(
          { ok: false, error: errPost?.message || 'No se pudo registrar la postulación.' },
          { status: 400 }
        );
      }

      const botToken = (
        process.env.TELEGRAM_BOT_TOKEN ||
        process.env.MINKA_TELEGRAM_BOT_TOKEN ||
        ''
      ).trim();
      const chatId = (
        process.env.TELEGRAM_CHAT_ID ||
        process.env.MINKA_TELEGRAM_CHAT_ID ||
        ''
      ).trim();

      if (botToken && chatId) {
        const mensaje =
          `🙋‍♂️ <b>MINKA SALUD · Nueva Postulación de Coordinador</b>\n` +
          `• Nombre: <b>${liderNombre}</b>\n` +
          `• Sector: <b>${provinciaDistrito} · ${sector}</b> (${region})\n` +
          `• WhatsApp: <b>${liderWhatsapp}</b>\n` +
          `• Rol: ${postulado.rol_brigada}\n` +
          (postulado.stock_resumen ? `• Apoyo: <i>${postulado.stock_resumen}</i>\n` : '') +
          `• Estado: <i>Pendiente de aprobación</i>`;

        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: mensaje,
            parse_mode: 'HTML',
            reply_markup: {
              inline_keyboard: [
                [
                  {
                    text: '✅ Aprobar Coordinador',
                    callback_data: `coord_aprobar:${postulado.id}`,
                  },
                  {
                    text: '❌ Descartar',
                    callback_data: `coord_rechazar:${postulado.id}`,
                  },
                ],
              ],
            },
          }),
        }).catch(() => {});
      }

      return NextResponse.json({ ok: true, data: postulado });
    }

    if (accion === 'postular_profesional_brigada') {
      const prof = body.profesional ?? {};
      const nombreCompleto = String(prof.nombre_completo ?? '').trim();
      const especialidad = String(prof.profesion_especialidad ?? '').trim();
      const whatsapp = String(prof.whatsapp ?? '').trim();
      const sectorOZona = String(prof.sector_o_zona ?? '').trim();

      if (!nombreCompleto || !especialidad || !whatsapp || !sectorOZona) {
        return NextResponse.json(
          {
            ok: false,
            error: 'Nombre, profesión/especialidad, WhatsApp y sector o zona son obligatorios.',
          },
          { status: 400 }
        );
      }

      const region = String(prof.region || 'Piura').trim();
      const provinciaDistrito = String(prof.provincia_distrito || 'Catacaos').trim();
      const colegiatura = prof.colegiatura ? String(prof.colegiatura).trim() : null;
      const modalidad = String(prof.modalidad || 'formar_brigada').trim();
      const disponibilidad = prof.disponibilidad
        ? String(prof.disponibilidad).trim()
        : 'Por coordinar';
      const notas = prof.notas ? String(prof.notas).trim() : null;

      const { data: guardadoProf, error: errProf } = await supabaseAdmin
        .from('brigadistas_salud')
        .insert({
          nombre_completo: nombreCompleto,
          profesion_especialidad: especialidad,
          colegiatura,
          whatsapp,
          region,
          provincia_distrito: provinciaDistrito,
          sector_o_zona: sectorOZona,
          modalidad,
          disponibilidad,
          notas,
          aprobado: false,
        })
        .select('id')
        .single();

      if (errProf || !guardadoProf?.id) {
        return NextResponse.json(
          {
            ok: false,
            error:
              errProf?.message ||
              'No se pudo guardar en brigadistas_salud. Verifica que la tabla exista en Supabase.',
          },
          { status: 400 }
        );
      }

      const registroId = String(guardadoProf.id);

      const etiquetaModalidad: Record<string, string> = {
        formar_brigada: 'Formar / liderar brigada médica',
        campanas_medicas: 'Participar en campañas médicas',
        ambos: 'Formar brigada y hacer campañas',
        orientacion_dengue: 'Orientación febriles / dengue',
      };

      const botToken = (
        process.env.TELEGRAM_BOT_TOKEN ||
        process.env.MINKA_TELEGRAM_BOT_TOKEN ||
        ''
      ).trim();
      const chatId = (
        process.env.TELEGRAM_CHAT_ID ||
        process.env.MINKA_TELEGRAM_CHAT_ID ||
        ''
      ).trim();

      if (botToken && chatId) {
        const mensaje =
          `🩺 <b>MINKA SALUD · Profesional para Brigadas / Campañas</b>\n` +
          `• Profesional: <b>${nombreCompleto}</b>\n` +
          `• Especialidad: <b>${especialidad}</b>` +
          (colegiatura ? ` (${colegiatura})` : '') +
          `\n` +
          `• Zona: <b>${provinciaDistrito} · ${sectorOZona}</b> (${region})\n` +
          `• Modalidad: <b>${etiquetaModalidad[modalidad] || modalidad}</b>\n` +
          `• Disponibilidad: ${disponibilidad}\n` +
          `• WhatsApp: <b>${whatsapp}</b>\n` +
          (notas ? `• Detalle: <i>${notas}</i>\n` : '');

        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: mensaje,
            parse_mode: 'HTML',
            reply_markup: {
              inline_keyboard: [
                [
                  {
                    text: '✅ Aprobar Brigadista',
                    callback_data: `brig_aprobar:${registroId}`,
                  },
                  {
                    text: '❌ Descartar',
                    callback_data: `brig_rechazar:${registroId}`,
                  },
                ],
              ],
            },
          }),
        }).catch(() => {});
      }

      return NextResponse.json({
        ok: true,
        data: { id: registroId, nombre_completo: nombreCompleto },
      });
    }

    if (accion === 'gestionar_voluntario') {
      const voluntarioId = String(body.voluntario_id ?? '').trim();
      const decision = String(body.decision ?? '').trim();

      if (!voluntarioId || !['aprobar', 'descartar'].includes(decision)) {
        return NextResponse.json(
          { ok: false, error: 'Datos inválidos para gestionar el voluntario.' },
          { status: 400 }
        );
      }

      if (decision === 'aprobar') {
        const { data: volAprobado, error: errAprobar } = await supabaseAdmin
          .from('voluntarios_territoriales')
          .update({ activo: true })
          .eq('id', voluntarioId)
          .select()
          .single();

        if (errAprobar || !volAprobado) {
          return NextResponse.json(
            { ok: false, error: errAprobar?.message || 'No se pudo aprobar el voluntario.' },
            { status: 400 }
          );
        }

        return NextResponse.json({ ok: true, data: volAprobado });
      }

      const { error: errDescartar } = await supabaseAdmin
        .from('voluntarios_territoriales')
        .delete()
        .eq('id', voluntarioId);

      if (errDescartar) {
        return NextResponse.json(
          { ok: false, error: errDescartar.message || 'No se pudo descartar el voluntario.' },
          { status: 400 }
        );
      }

      return NextResponse.json({ ok: true });
    }

    if (accion === 'gestionar_brigadista') {
      const brigadistaId = String(body.brigadista_id ?? '').trim();
      const decision = String(body.decision ?? '').trim();

      if (!brigadistaId || !['aprobar', 'descartar'].includes(decision)) {
        return NextResponse.json(
          { ok: false, error: 'Datos inválidos para gestionar el brigadista.' },
          { status: 400 }
        );
      }

      if (decision === 'aprobar') {
        const { data: brigAprobado, error: errAprobar } = await supabaseAdmin
          .from('brigadistas_salud')
          .update({ aprobado: true })
          .eq('id', brigadistaId)
          .select()
          .single();

        if (errAprobar || !brigAprobado) {
          return NextResponse.json(
            { ok: false, error: errAprobar?.message || 'No se pudo aprobar el brigadista.' },
            { status: 400 }
          );
        }

        return NextResponse.json({ ok: true, data: brigAprobado });
      }

      const { error: errDescartar } = await supabaseAdmin
        .from('brigadistas_salud')
        .delete()
        .eq('id', brigadistaId);

      if (errDescartar) {
        return NextResponse.json(
          { ok: false, error: errDescartar.message || 'No se pudo descartar el brigadista.' },
          { status: 400 }
        );
      }

      return NextResponse.json({ ok: true });
    }

    if (accion === 'crear_nodo_territorial') {
      const nodo = body.nodo ?? {};
      const region = String(nodo.region || 'Piura').trim();
      const provinciaDistrito = String(nodo.provincia_distrito || 'Catacaos').trim();
      const sector = String(nodo.sector ?? '').trim();
      const liderNombre = String(nodo.lider_nombre ?? '').trim();
      const liderWhatsapp = String(nodo.lider_whatsapp ?? '').trim();

      if (!sector || !liderNombre || !liderWhatsapp) {
        return NextResponse.json(
          { ok: false, error: 'Sector, nombre del líder y WhatsApp son obligatorios.' },
          { status: 400 }
        );
      }

      const { data: nodoCreado, error: errNodo } = await supabaseAdmin
        .from('nodos_territoriales')
        .insert({
          region,
          provincia_distrito: provinciaDistrito,
          sector,
          zona_tipo: String(nodo.zona_tipo || 'urbano').trim(),
          lider_nombre: liderNombre,
          lider_whatsapp: liderWhatsapp,
          rol_brigada: String(nodo.rol_brigada || 'nodo_botiquin').trim(),
          stock_resumen: nodo.stock_resumen ? String(nodo.stock_resumen).trim() : null,
          activo: true,
        })
        .select()
        .single();

      if (errNodo || !nodoCreado) {
        return NextResponse.json(
          { ok: false, error: errNodo?.message || 'No se pudo registrar el nodo territorial.' },
          { status: 400 }
        );
      }

      return NextResponse.json({ ok: true, data: nodoCreado });
    }

    if (accion === 'actualizar_estado_reporte') {
      const reporteId = String(body.reporte_id ?? '').trim();
      const estado = String(body.estado ?? '').trim();
      const nodoAsignadoId =
        body.nodo_asignado_id !== undefined ? body.nodo_asignado_id : undefined;

      const estadosValidos = ['pendiente', 'en_ruta', 'derivado_salud', 'atendido'];
      if (!reporteId || !estadosValidos.includes(estado)) {
        return NextResponse.json(
          { ok: false, error: 'Datos inválidos para actualizar el reporte.' },
          { status: 400 }
        );
      }

      const updatePayload: Record<string, unknown> = { estado };
      if (nodoAsignadoId !== undefined) {
        updatePayload.nodo_asignado_id = nodoAsignadoId || null;
      }

      const { data: actualizado, error: errAct } = await supabaseAdmin
        .from('reportes_territoriales')
        .update(updatePayload)
        .eq('id', reporteId)
        .select()
        .single();

      if (errAct || !actualizado) {
        return NextResponse.json(
          { ok: false, error: errAct?.message || 'No se pudo actualizar el reporte.' },
          { status: 400 }
        );
      }

      return NextResponse.json({ ok: true, data: actualizado });
    }

    if (accion === 'registrar_entrega_territorial') {
      const ent = body.entrega ?? {};
      const nodoId = String(ent.nodo_id ?? '').trim();
      const sector = String(ent.sector ?? '').trim();
      const insumosDetalle = String(ent.insumos_detalle ?? '').trim();

      if (!nodoId || !sector || !insumosDetalle) {
        return NextResponse.json(
          { ok: false, error: 'Nodo, sector y detalle de insumos son obligatorios.' },
          { status: 400 }
        );
      }

      const tipoMovimiento =
        ent.tipo_movimiento === 'reposicion_botiquin' ? 'reposicion_botiquin' : 'entrega';
      const cantidadKits = Math.max(1, Number(ent.cantidad_kits) || 1);

      const { data: entregaCreada, error: errEntrega } = await supabaseAdmin
        .from('entregas_territoriales')
        .insert({
          nodo_id: nodoId,
          reporte_id: ent.reporte_id ? String(ent.reporte_id).trim() : null,
          tipo_movimiento: tipoMovimiento,
          region: String(ent.region || 'Piura').trim(),
          provincia_distrito: String(ent.provincia_distrito || 'Catacaos').trim(),
          sector,
          insumos_detalle: insumosDetalle,
          cantidad_kits: cantidadKits,
          beneficiario_o_referencia: ent.beneficiario_o_referencia
            ? String(ent.beneficiario_o_referencia).trim()
            : null,
          evidencia_url: ent.evidencia_url ? String(ent.evidencia_url).trim() : null,
          registrado_por: ent.registrado_por
            ? String(ent.registrado_por).trim()
            : 'Coordinación Minka Salud',
        })
        .select()
        .single();

      if (errEntrega || !entregaCreada) {
        return NextResponse.json(
          { ok: false, error: errEntrega?.message || 'No se pudo registrar la entrega.' },
          { status: 400 }
        );
      }

      if (ent.reporte_id && ent.marcar_reporte_atendido === true) {
        await supabaseAdmin
          .from('reportes_territoriales')
          .update({
            estado: 'atendido',
            nodo_asignado_id: nodoId,
          })
          .eq('id', String(ent.reporte_id).trim());
      }

      return NextResponse.json({ ok: true, data: entregaCreada });
    }

    return NextResponse.json({ ok: false, error: 'Acción no reconocida' }, { status: 400 });
  } catch (err: unknown) {
    const mensaje = err instanceof Error ? err.message : 'Error interno del servidor';
    return NextResponse.json({ ok: false, error: mensaje }, { status: 500 });
  }
}