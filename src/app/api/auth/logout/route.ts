import { NextRequest, NextResponse } from 'next/server';
import { appOrigin, clearSessionCookies } from '@/lib/session';

export async function GET(request: NextRequest) {
  const response = NextResponse.redirect(`${appOrigin(request)}/`);
  clearSessionCookies(response);
  return response;
}

export async function POST(request: NextRequest) {
  return GET(request);
}
