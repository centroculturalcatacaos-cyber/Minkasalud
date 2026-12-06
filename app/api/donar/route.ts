import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function escaparHtml(valor: unknown): string {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function POST(req: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Falta NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en Vercel',
        },
        { status: 500 }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
    const body = await req.json();

    const { data, error } = await supabaseAdmin
      .from('donaciones')
      .insert({
        campana_id: body.campana_id,
        donante_nombre: body.donante_nombre,
        monto_paciente: Number(body.monto_paciente),
        propina_plataforma: Number(body.propina_plataforma || 0),
        metodo_pago: body.metodo_pago,
        codigo_operacion: body.codigo_operacion,
        estado: 'pendiente',
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        {
          ok: false,
          paso: 'insert_donaciones',
          error: error.message,
        },
        { status: 500 }
      );
    }

    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const chatId = process.env.TELEGRAM_CHAT_ID?.trim();

    let telegramOk = false;
    let telegramError: string | null = null;

    if (!botToken || !chatId) {
      telegramError = 'Falta TELEGRAM_BOT_TOKEN o TELEGRAM_CHAT_ID';
    } else {
      const texto = [
        `🩺 <b>Nueva Donación - Minka Salud</b>`,
        `• <b>Caso:</b> ${escaparHtml(body.campana_titulo)}`,
        `• <b>Donante:</b> ${escaparHtml(body.donante_nombre)}`,
        `• <b>Para el paciente:</b> S/ ${Number(body.monto_paciente).toFixed(2)}`,
        `• <b>Propina Minka:</b> S/ ${Number(body.propina_plataforma || 0).toFixed(2)}`,
        `• <b>Método:</b> ${escaparHtml(String(body.metodo_pago || '').toUpperCase())} | Op: <code>${escaparHtml(body.codigo_operacion)}</code>`,
      ].join('\n');

      const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: texto,
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [
              [
                { text: '✅ Aprobar y Sumar', callback_data: `aprobar_${data.id}` },
                { text: '❌ Rechazar', callback_data: `rechazar_${data.id}` },
              ],
            ],
          },
        }),
      });

      const tgData = await tgRes.json().catch(() => ({}));
      telegramOk = Boolean(tgRes.ok && tgData.ok);
      if (!telegramOk) {
        telegramError = tgData.description || `HTTP ${tgRes.status}`;
      }
    }

    return NextResponse.json({
      ok: true,
      id: data.id,
      telegram_ok: telegramOk,
      telegram_error: telegramError,
    });
  } catch (err: unknown) {
    const mensaje = err instanceof Error ? err.message : 'Error desconocido';
    return NextResponse.json(
      { ok: false, paso: 'catch_general', error: mensaje },
      { status: 500 }
    );
  }
}