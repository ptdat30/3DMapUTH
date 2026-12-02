import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { recordTelemetryEvent } from '@/lib/admin/storage';

const TelemetryInputSchema = z.object({
  eventType: z.enum([
    'page_view',
    'search',
    'search_zero_result',
    'room_select',
    'building_click',
    'qr_scan',
    'ai_chat',
    'ai_where_am_i',
    'ai_schedule_scan',
    'ai_notice_parse',
    'ai_tour',
    'ai_gpa_scan',
    'open_2d_map',
    'twin_toggle',
    'campus_switch',
  ]),
  campus: z.enum(['cs1', 'cs3']).default('cs1'),
  sessionId: z.string().min(4).max(80).default('anon'),
  device: z.enum(['mobile', 'desktop', 'pwa']).default('desktop'),
  query: z.string().max(160).optional(),
  buildingCode: z.string().max(40).optional(),
  roomCode: z.string().max(40).optional(),
  qrCode: z.string().max(80).optional(),
  aiStatus: z.enum(['ok', 'fallback', 'error']).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = TelemetryInputSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid telemetry payload' }, { status: 400 });
    }

    await recordTelemetryEvent(parsed.data);
    return NextResponse.json({ ok: true }, { status: 202 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
