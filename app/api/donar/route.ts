import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const { data, error } = await supabaseAdmin
      .from('donaciones')
      .insert({
        campana_id: body.campana_id,
        donante_nombre: body.donante_nombre,
        monto_paciente: body.monto_paciente,
        propina_plataforma: body.propina_plataforma,
        metodo_pago: body.metodo_pago,
        codigo_operacion: body.codigo_operacion,
        estado: 'pendiente',
      })
      .select()
      .single();

    if (error) throw error;

    // Notificación instantánea a tu Telegram con botón de aprobación
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    if (botToken && chatId) {
      const texto = [
        `🩺 *Nueva Donación - Minka Salud*`,
        `• *Caso:* ${body.campana_titulo}`,
        `• *Donante:* ${body.donante_nombre}`,
        `• *Para el paciente:* S/ ${Number(body.monto_paciente).toFixed(2)}`,
        `• *Propina Minka:* S/ ${Number(body.propina_plataforma).toFixed(2)}`,
        `• *Método:* ${body.metodo_pago.toUpperCase()} | Op: \`${body.codigo_operacion}\``,
      ].join('\n');

      await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: texto,
          parse_mode: 'Markdown',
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
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}