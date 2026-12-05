import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  const update = await req.json();
  const callback = update.callback_query;

  if (!callback) return NextResponse.json({ ok: true });

  const [accion, donacionId] = callback.data.split('_');
  const nuevoEstado = accion === 'aprobar' ? 'aprobado' : 'rechazado';

  await supabaseAdmin
    .from('donaciones')
    .update({ estado: nuevoEstado })
    .eq('id', donacionId);

  const botToken = process.env.TELEGRAM_BOT_TOKEN!;
  await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      callback_query_id: callback.id,
      text: nuevoEstado === 'aprobado' ? '✅ Donación publicada en la web' : '❌ Donación rechazada',
    }),
  });

  await fetch(`https://api.telegram.org/bot${botToken}/editMessageReplyMarkup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: callback.message.chat.id,
      message_id: callback.message.message_id,
      reply_markup: { inline_keyboard: [] },
    }),
  });

  return NextResponse.json({ ok: true });
}