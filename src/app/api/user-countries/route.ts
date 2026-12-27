import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const revalidate = 300

export async function GET() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  const { data, error } = await supabase.rpc('country_counts')

  if (error) {
    return NextResponse.json([], { status: 500 })
  }

  const result = (data ?? []).map((row: { country: string; count: number | string }) => ({
    country: row.country,
    count: Number(row.count),
  }))

  return NextResponse.json(result)
}