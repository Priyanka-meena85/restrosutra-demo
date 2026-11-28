import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { requireRole } from '@/lib/auth';
import { checkRateLimit, validateImageUpload, verifySameOrigin } from '@/lib/security';
import { UserRole } from '@prisma/client';

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  const rl = checkRateLimit(req, 'upload:image', 20, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: 'Too many upload requests' }, { status: 429 });
  }

  const { error, session } = await requireRole([
    UserRole.OWNER,
    UserRole.BRANCH_MANAGER,
    UserRole.SUPER_ADMIN,
  ]);
  if (error || !session) return error!;

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Image file is required' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const check = validateImageUpload(buffer, file.type);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const safeName = `${session.user.restaurantId || 'shared'}/${crypto.randomUUID()}.${ext}`;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (supabaseUrl && supabaseKey) {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const { error: uploadErr } = await supabase.storage
        .from('menu-images')
        .upload(safeName, buffer, { contentType: file.type, upsert: false });

      if (uploadErr) {
        return NextResponse.json({ error: 'Storage upload failed' }, { status: 500 });
      }

      const { data: pub } = supabase.storage.from('menu-images').getPublicUrl(safeName);
      return NextResponse.json({ url: pub.publicUrl }, { status: 201 });
    }

    return NextResponse.json({
      url: `/uploads/${safeName}`,
      validated: true,
      note: 'Validated magic bytes; configure SUPABASE_SERVICE_ROLE_KEY for cloud storage.',
    });
  } catch (err) {
    console.error('Upload error:', err);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
