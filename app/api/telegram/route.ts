import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: Request) {
  let botToken = '';
  let callbackId = '';

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    botToken =
      process.env.TELEGRAM_BOT_TOKEN?.trim() ||
      process.env.MINKA_TELEGRAM_BOT_TOKEN?.trim() ||
      '';

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { ok: false, error: 'Faltan variables de Supabase' },
        { status: 500 }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
    const update = await req.json();
    const callback = update.callback_query;

    if (!callback?.data) {
      return NextResponse.json({ ok: true });
    }

    callbackId = String(callback.id || '');
    const rawData = String(callback.data);

    if (rawData.startsWith('vol_aprobar:') || rawData.startsWith('vol_rechazar:')) {
      const idx = rawData.indexOf(':');
      const accionVol = rawData.slice(0, idx);
      const volId = rawData.slice(idx + 1);
      const esUuid =
        typeof volId === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(volId);

      if (!esUuid) {
        throw new Error('ID de voluntario inválido');
      }

      let nombreVol = '';
      if (accionVol === 'vol_aprobar') {
        const { data: volAct, error: errVolAprobar } = await supabaseAdmin
          .from('voluntarios_territoriales')
          .update({ activo: true })
          .eq('id', volId)
          .select('nombre_completo, provincia_distrito, sector_o_cuadra')
          .maybeSingle();

        if (errVolAprobar) {
          throw new Error(`Aprobar voluntario: ${errVolAprobar.message}`);
        }

        if (volAct?.nombre_completo) {
          nombreVol = `<b>${volAct.nombre_completo}</b> (${volAct.provincia_distrito} · ${volAct.sector_o_cuadra})`;
        }
      } else {
        const { error: errVolRechazar } = await supabaseAdmin
          .from('voluntarios_territoriales')
          .delete()
          .eq('id', volId)
          .eq('activo', false);

        if (errVolRechazar) {
          throw new Error(`Descartar voluntario: ${errVolRechazar.message}`);
        }
      }

      if (botToken && callbackId) {
        await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            callback_query_id: callbackId,
            text:
              accionVol === 'vol_aprobar'
                ? '✅ Voluntario aprobado'
                : '❌ Voluntario descartado',
          }),
        });

        const chatId = callback.message?.chat?.id;
        const messageId = callback.message?.message_id;

        if (chatId && messageId) {
          await fetch(`https://api.telegram.org/bot${botToken}/editMessageReplyMarkup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: chatId,
              message_id: messageId,
              reply_markup: { inline_keyboard: [] },
            }),
          });

          await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: chatId,
              text:
                accionVol === 'vol_aprobar'
                  ? `🙋‍♂️ Voluntario aprobado: ${nombreVol || `<code>${volId.slice(0, 14)}</code>`}`
                  : `❌ Postulación de voluntario <code>${volId.slice(0, 14)}</code> descartada.`,
              parse_mode: 'HTML',
            }),
          });
        }
      }

      return NextResponse.json({ ok: true });
    }

    if (rawData.startsWith('brig_aprobar:') || rawData.startsWith('brig_rechazar:')) {
      const idx = rawData.indexOf(':');
      const accionBrig = rawData.slice(0, idx);
      const brigId = rawData.slice(idx + 1);
      const esUuid =
        typeof brigId === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(brigId);

      let nombreBrig = '';
      if (esUuid) {
        if (accionBrig === 'brig_aprobar') {
          const { data: profAct } = await supabaseAdmin
            .from('brigadistas_salud')
            .update({ aprobado: true })
            .eq('id', brigId)
            .select('nombre_completo, profesion_especialidad')
            .maybeSingle();
          if (profAct?.nombre_completo) {
            nombreBrig = `<b>${profAct.nombre_completo}</b> (${profAct.profesion_especialidad})`;
          }
        } else {
          await supabaseAdmin
            .from('brigadistas_salud')
            .delete()
            .eq('id', brigId)
            .eq('aprobado', false);
        }
      }

      if (botToken && callbackId) {
        await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            callback_query_id: callbackId,
            text:
              accionBrig === 'brig_aprobar'
                ? '✅ Brigadista aprobado'
                : '❌ Postulación descartada',
          }),
        });

        const chatId = callback.message?.chat?.id;
        const messageId = callback.message?.message_id;

        if (chatId && messageId) {
          await fetch(`https://api.telegram.org/bot${botToken}/editMessageReplyMarkup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: chatId,
              message_id: messageId,
              reply_markup: { inline_keyboard: [] },
            }),
          });

          await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: chatId,
              text:
                accionBrig === 'brig_aprobar'
                  ? `🩺 Brigadista aprobado para campañas: ${nombreBrig || `<code>${brigId.slice(0, 14)}</code>`}`
                  : `❌ Postulación de brigadista <code>${brigId.slice(0, 14)}</code> descartada.`,
              parse_mode: 'HTML',
            }),
          });
        }
      }

      return NextResponse.json({ ok: true });
    }

    if (rawData.startsWith('coord_aprobar:') || rawData.startsWith('coord_rechazar:')) {
      const [accionCoord, coordId] = rawData.split(':');

      if (!coordId) {
        throw new Error('ID de coordinador inválido');
      }

      if (accionCoord === 'coord_aprobar') {
        const { data: coordAprobado, error: errCoord } = await supabaseAdmin
          .from('nodos_territoriales')
          .update({ activo: true })
          .eq('id', coordId)
          .select('lider_nombre, sector, provincia_distrito')
          .maybeSingle();

        if (errCoord) {
          throw new Error(`Aprobar coordinador: ${errCoord.message}`);
        }

        if (botToken && callbackId) {
          await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              callback_query_id: callbackId,
              text: '✅ Coordinador aprobado y activo',
            }),
          });

          const chatId = callback.message?.chat?.id;
          const messageId = callback.message?.message_id;

          if (chatId && messageId) {
            await fetch(`https://api.telegram.org/bot${botToken}/editMessageReplyMarkup`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chat_id: chatId,
                message_id: messageId,
                reply_markup: { inline_keyboard: [] },
              }),
            });

            const detalleCoord = coordAprobado
              ? `<b>${coordAprobado.lider_nombre}</b> (${coordAprobado.provincia_distrito} · ${coordAprobado.sector})`
              : `<code>${coordId.slice(0, 8)}</code>`;

            await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chat_id: chatId,
                text: `✅ Coordinador de sector aprobado: ${detalleCoord}`,
                parse_mode: 'HTML',
              }),
            });
          }
        }

        return NextResponse.json({ ok: true });
      }

      if (accionCoord === 'coord_rechazar') {
        const { error: errRechazarCoord } = await supabaseAdmin
          .from('nodos_territoriales')
          .delete()
          .eq('id', coordId)
          .eq('activo', false);

        if (errRechazarCoord) {
          throw new Error(`Descartar coordinador: ${errRechazarCoord.message}`);
        }

        if (botToken && callbackId) {
          await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              callback_query_id: callbackId,
              text: '❌ Postulación descartada',
            }),
          });

          const chatId = callback.message?.chat?.id;
          const messageId = callback.message?.message_id;

          if (chatId && messageId) {
            await fetch(`https://api.telegram.org/bot${botToken}/editMessageReplyMarkup`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chat_id: chatId,
                message_id: messageId,
                reply_markup: { inline_keyboard: [] },
              }),
            });

            await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chat_id: chatId,
                text: `❌ Postulación de coordinador <code>${coordId.slice(0, 8)}</code> descartada.`,
                parse_mode: 'HTML',
              }),
            });
          }
        }

        return NextResponse.json({ ok: true });
      }
    }

    if (
      rawData.startsWith('rep_ruta:') ||
      rawData.startsWith('rep_derivar:') ||
      rawData.startsWith('rep_atendido:')
    ) {
      const [accionRep, reporteId] = rawData.split(':');
      const nuevoEstado =
        accionRep === 'rep_ruta'
          ? 'en_ruta'
          : accionRep === 'rep_derivar'
            ? 'derivado_salud'
            : 'atendido';

      const etiquetaEstado =
        nuevoEstado === 'en_ruta'
          ? 'EN RUTA / ASIGNADO A NODO'
          : nuevoEstado === 'derivado_salud'
            ? 'DERIVADO A ESTABLECIMIENTO DE SALUD'
            : 'ATENDIDO Y CERRADO';

      const { error: errUpdateReporte } = await supabaseAdmin
        .from('reportes_territoriales')
        .update({ estado: nuevoEstado })
        .eq('id', reporteId);

      if (errUpdateReporte) {
        throw new Error(`Update reportes_territoriales: ${errUpdateReporte.message}`);
      }

      if (botToken && callbackId) {
        await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            callback_query_id: callbackId,
            text: `Estado: ${etiquetaEstado}`,
          }),
        });

        const chatId = callback.message?.chat?.id;
        const messageId = callback.message?.message_id;

        if (chatId && messageId) {
          await fetch(`https://api.telegram.org/bot${botToken}/editMessageReplyMarkup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: chatId,
              message_id: messageId,
              reply_markup: { inline_keyboard: [] },
            }),
          });

          await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: chatId,
              text: `Reporte <code>${reporteId.slice(0, 8)}</code> actualizado: <b>${etiquetaEstado}</b>`,
              parse_mode: 'HTML',
            }),
          });
        }
      }

      return NextResponse.json({ ok: true });
    }

    let accion = '';
    let donacionId = '';

    if (rawData.startsWith('ap:')) {
      accion = 'aprobar';
      donacionId = rawData.slice(3);
    } else if (rawData.startsWith('rc:')) {
      accion = 'rechazar';
      donacionId = rawData.slice(3);
    } else if (rawData.startsWith('aprobar_')) {
      accion = 'aprobar';
      donacionId = rawData.slice('aprobar_'.length);
    } else if (rawData.startsWith('rechazar_')) {
      accion = 'rechazar';
      donacionId = rawData.slice('rechazar_'.length);
    }

    if (!accion || !donacionId) {
      if (botToken && callbackId) {
        await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            callback_query_id: callbackId,
            text: `⚠️ Callback inválido: ${rawData}`,
            show_alert: true,
          }),
        });
      }
      return NextResponse.json({ ok: true });
    }

    const { data: donacion, error: errDonacion } = await supabaseAdmin
      .from('donaciones')
      .select('id, campana_id, monto_paciente, estado')
      .eq('id', donacionId)
      .maybeSingle();

    if (errDonacion || !donacion) {
      if (botToken && callbackId) {
        await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            callback_query_id: callbackId,
            text: `⚠️ No se halló id=${donacionId} (${errDonacion?.message || 'sin fila'})`,
            show_alert: true,
          }),
        });
      }
      return NextResponse.json({ ok: true });
    }

    let mensajeCallback = 'Acción procesada';
    const aportePaciente = Number(donacion.monto_paciente) || 0;

    if (accion === 'aprobar') {
      if (donacion.estado !== 'aprobado') {
        const { error: errUpdateDonacion } = await supabaseAdmin
          .from('donaciones')
          .update({ estado: 'aprobado' })
          .eq('id', donacion.id);

        if (errUpdateDonacion) {
          throw new Error(`Update donaciones: ${errUpdateDonacion.message}`);
        }

        mensajeCallback = `✅ Aprobado y sumado +S/ ${aportePaciente.toFixed(2)}`;
      } else {
        mensajeCallback = 'ℹ️ Esta donación ya estaba aprobada';
      }
    } else if (accion === 'rechazar') {
      const { error: errRechazar } = await supabaseAdmin
        .from('donaciones')
        .update({ estado: 'rechazado' })
        .eq('id', donacion.id);

      if (errRechazar) {
        throw new Error(`Rechazar donacion: ${errRechazar.message}`);
      }
      mensajeCallback = '❌ Donación rechazada';
    }

    if (botToken && callbackId) {
      await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          callback_query_id: callbackId,
          text: mensajeCallback,
        }),
      });

      if (callback.message?.chat?.id && callback.message?.message_id) {
        await fetch(`https://api.telegram.org/bot${botToken}/editMessageReplyMarkup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: callback.message.chat.id,
            message_id: callback.message.message_id,
            reply_markup: { inline_keyboard: [] },
          }),
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const mensaje = err instanceof Error ? err.message : 'Error en webhook de Telegram';
    console.error('Error en /api/telegram:', mensaje);

    if (botToken && callbackId) {
      await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          callback_query_id: callbackId,
          text: `❌ Error: ${mensaje}`.slice(0, 190),
          show_alert: true,
        }),
      }).catch(() => {});
    }

    return NextResponse.json({ ok: false, error: mensaje }, { status: 500 });
  }
}
