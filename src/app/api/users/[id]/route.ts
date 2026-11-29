import { NextResponse } from 'next/server';

const disabled = () => NextResponse.json({ error: 'Not Found' }, { status: 404 });

export const GET = disabled;
export const PUT = disabled;
export const DELETE = disabled;
