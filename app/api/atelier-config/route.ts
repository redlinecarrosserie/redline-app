export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !anonKey) {
    return Response.json({ error: 'Supabase is not configured.' }, { status: 503 })
  }

  return Response.json(
    { url, anonKey },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
