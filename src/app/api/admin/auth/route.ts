import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  attachAdminSessionCookie,
  clearAdminSessionCookie,
  createAdminSessionToken,
  isRequestAdminAuthenticated,
  isUsingDefaultAdminPassword,
  verifyPassword,
} from '@/lib/admin/auth';

const LoginSchema = z.object({
  password: z.string().min(1),
});

export async function GET(req: NextRequest) {
  const authenticated = isRequestAdminAuthenticated(req);
  return NextResponse.json({
    authenticated,
    usingDefaultPassword: isUsingDefaultAdminPassword(),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Vui lòng nhập mật khẩu quản trị.' }, { status: 400 });
    }

    if (!verifyPassword(parsed.data.password)) {
      return NextResponse.json({ error: 'Mật khẩu quản trị không đúng.' }, { status: 401 });
    }

    const token = createAdminSessionToken();
    const res = NextResponse.json({
      authenticated: true,
      usingDefaultPassword: isUsingDefaultAdminPassword(),
    });
    attachAdminSessionCookie(res, token, req);
    return res;
  } catch {
    return NextResponse.json({ error: 'Yêu cầu đăng nhập không hợp lệ.' }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const res = NextResponse.json({ authenticated: false });
  clearAdminSessionCookie(res, req);
  return res;
}
