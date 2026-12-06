import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();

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

    const rawData = String(callback.data);
    let accion = '';
    let donacionId = '';

    if (rawData.startsWith('ap:')) {
      accion = 'aprobar';
      donacionId = rawData.slice(3);
    } else if (rawData.startsWith('rc:')) {
      accion = 'rechazar';
      donacionId = rawData.slice(3);
    } else {
      const partes = rawData.split('_');
      accion = partes[0];
      donacionId = partes.slice(1).join('_');
    }

    const { data: donacion, error: errDonacion } = await supabaseAdmin
      .from('donaciones')
      .select('id, campana_id, monto_paciente, estado')
      .eq('id', donacionId)
      .single();

    if (errDonacion || !donacion) {
      if (botToken && callback.id) {
        await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            callback_query_id: callback.id,
            text: '⚠️ Donación no encontrada',
          }),
        });
      }
      return NextResponse.json({ ok: false, error: 'Donación no encontrada' }, { status: 404 });
    }

    let mensajeCallback = 'Acción procesada';

    if (accion === 'aprobar') {
      if (donacion.estado !== 'aprobado') {
        const { error: errUpdateDonacion } = await supabaseAdmin
          .from('donaciones')
          .update({ estado: 'aprobado' })
          .eq('id', donacion.id);

        if (errUpdateDonacion) throw errUpdateDonacion;

        const { data: campana, error: errCampana } = await supabaseAdmin
          .from('campanas')
          .select('id, monto_recaudado')
          .eq('id', donacion.campana_id)
          .single();

        if (errCampana || !campana) {
          throw errCampana || new Error('Campaña no encontrada');
        }

        const montoActual = Number(campana.monto_recaudado) || 0;
        const aportePaciente = Number(donacion.monto_paciente) || 0;
        const nuevoRecaudado = Number((montoActual + aportePaciente).toFixed(2));

        const { error: errUpdateCampana } = await supabaseAdmin
          .from('campanas')
          .update({ monto_recaudado: nuevoRecaudado })
          .eq('id', campana.id);

        if (errUpdateCampana) throw errUpdateCampana;

        mensajeCallback = `✅ Sumado +S/ ${aportePaciente.toFixed(2)} a la campaña`;
      } else {
        mensajeCallback = 'ℹ️ Esta donación ya estaba aprobada';
      }
    } else if (accion === 'rechazar') {
      const { error: errRechazar } = await supabaseAdmin
        .from('donaciones')
        .update({ estado: 'rechazado' })
        .eq('id', donacion.id);

      if (errRechazar) throw errRechazar;
      mensajeCallback = '❌ Donación rechazada';
    }

    if (botToken && callback.id) {
      await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          callback_query_id: callback.id,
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
    return NextResponse.json({ ok: false, error: mensaje }, { status: 500 });
  }
}