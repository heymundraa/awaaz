import { NextRequest, NextResponse } from 'next/server';
import { readTake } from '@/lib/takes';

export async function GET(request: NextRequest) {
  const take = await readTake(request.nextUrl.searchParams.get('id') ?? '');
  return take ? NextResponse.json(take) : NextResponse.json({ error: 'Not found' }, { status: 404 });
}
