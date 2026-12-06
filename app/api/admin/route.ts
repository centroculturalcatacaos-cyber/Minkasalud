import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) throw new Error('Faltan credenciales de Supabase en el servidor');
  return createClient(url, key);
}

function verificarClave(req: Request) {
  const secret = process.env.ADMIN_SECRET?.trim() || 'MinkaAdmin2026';
  const authHeader = req.headers.get('x-admin-secret')?.trim();
  return authHeader === secret;
}

function generarSlug(titulo: string): string {
  const base = String(titulo || 'caso-solidario')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);

  const sufijo = Math.random().toString(36).substring(2, 7);
  return `${base || 'caso'}-${sufijo}`;
}

// Obtener campañas y aliados existentes
export async function GET(req: Request) {
  try {
    if (!verificarClave(req)) {
      return NextResponse.json({ ok: false, error: 'Clave incorrecta' }, { status: 401 });
    }

    const supabase = getAdminClient();
    const [{ data: campanas }, { data: aliados }] = await Promise.all([
      supabase.from('campanas').select('*').order('created_at', { ascending: false }),
      supabase.from('aliados_medicos').select('*').order('nombre', { ascending: true }),
    ]);

    return NextResponse.json({ ok: true, campanas: campanas || [], aliados: aliados || [] });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}

// Crear/Actualizar campaña, registrar aliado o subir archivo
export async function POST(req: Request) {
  try {
    if (!verificarClave(req)) {
      return NextResponse.json({ ok: false, error: 'Clave incorrecta' }, { status: 401 });
    }

    const supabase = getAdminClient();
    const contentType = req.headers.get('content-type') || '';

    // 1. Subida de archivos (fotos, recetas, comprobantes)
    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file') as File | null;
      if (!file) {
        return NextResponse.json({ ok: false, error: 'No se recibió ningún archivo' }, { status: 400 });
      }

      const ext = file.name.split('.').pop() || 'jpg';
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const { error: uploadError } = await supabase.storage
        .from('campanas')
        .upload(fileName, buffer, {
          contentType: file.type || 'application/octet-stream',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage.from('campanas').getPublicUrl(fileName);
      return NextResponse.json({ ok: true, url: publicUrlData.publicUrl });
    }

    // 2. Operaciones JSON (Crear aliado, crear campaña o actualizar campaña)
    const body = await req.json();

    if (body.accion === 'crear_aliado') {
      const { data, error } = await supabase
        .from('aliados_medicos')
        .insert({
          nombre: body.nombre,
          tipo: body.tipo || 'Farmacia / Botica',
          ciudad: body.ciudad || 'Catacaos, Piura',
          direccion: body.direccion,
        })
        .select()
        .single();

      if (error) throw error;
      return NextResponse.json({ ok: true, aliado: data });
    }

    if (body.accion === 'guardar_campana') {
      const payload: Record<string, any> = {
        titulo: body.titulo,
        paciente_nombre: body.paciente_nombre,
        edad: body.edad ? Number(body.edad) : null,
        diagnostico: body.diagnostico,
        ubicacion: body.ubicacion,
        historia: body.historia,
        meta_monto: Number(body.meta_monto),
        es_emergencia_nino: Boolean(body.es_emergencia_nino),
        estado: body.estado || 'activa',
        aliado_id: body.aliado_id || null,
        foto_url: body.foto_url || null,
        documento_medico_url: body.documento_medico_url || null,
        nota_cierre: body.nota_cierre || null,
        comprobante_desembolso_url: body.comprobante_desembolso_url || null,
      };

      if (body.id) {
        const { error } = await supabase.from('campanas').update(payload).eq('id', body.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('campanas').insert({
          ...payload,
          slug: generarSlug(body.titulo),
          monto_recaudado: 0,
        });
        if (error) throw error;
      }

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false, error: 'Acción no reconocida' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}