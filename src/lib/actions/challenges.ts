'use server'

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { todayIn } from '@/lib/tz'

export interface ChallengeRow {
  code: string
  title: string
  description: string | null
  goal: number
  starts_on: string
  ends_on: string
  my_days: number
  completers: number
}

export interface ChallengesData {
  challenges: ChallengeRow[]
  badges: string[]
  year: number
}

/** Concede insignias pendientes y devuelve retos del año + insignias del usuario. */
export async function getChallengesData(): Promise<ChallengesData> {
  const supabase = await createServerSupabaseClient()
  const today = todayIn()
  const year = Number(today.slice(0, 4))

  // Primero sincroniza para que las insignias estén al día
  await supabase.rpc('sync_challenge_badges', { p_today: today })

  const [{ data: rows }, { data: badgeRows }] = await Promise.all([
    supabase.rpc('get_challenges_overview', { p_year: year }),
    supabase.from('challenge_badges').select('code'),
  ])

  const challenges: ChallengeRow[] = (rows ?? []).map((r: any) => ({
    ...r,
    goal: Number(r.goal),
    my_days: Number(r.my_days),
    completers: Number(r.completers),
  }))

  return {
    challenges,
    badges: (badgeRows ?? []).map((b: any) => b.code),
    year,
  }
}

/** Reto cuyo rango incluye hoy (zona horaria del usuario), o null. */
export async function getCurrentChallenge(): Promise<ChallengeRow | null> {
  const { challenges } = await getChallengesData()
  const today = todayIn()
  return challenges.find(c => c.starts_on <= today && today <= c.ends_on) ?? null
}

/** Insignias de retos del usuario (tras sincronizar las pendientes). */
export async function getChallengeBadges(): Promise<{ code: string; earned_at: string }[]> {
  const supabase = await createServerSupabaseClient()
  await supabase.rpc('sync_challenge_badges', { p_today: todayIn() })
  const { data } = await supabase
    .from('challenge_badges')
    .select('code, earned_at')
    .order('earned_at', { ascending: false })
  return data ?? []
}
