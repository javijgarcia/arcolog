'use server'

import { revalidatePath } from 'next/cache'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import type { Profile, ProgressDataPoint } from '@/types'
import { todayIn } from '@/lib/tz'
import { addDays, mondayOf, subMonths, subYears } from '@/lib/dates'

export async function getProfile() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()
  return data as Profile | null
}

export async function updateProfile(formData: FormData) {
  const supabase = await createServerSupabaseClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return { error: 'No autenticado' }
  const updates = {
    full_name: formData.get('full_name') as string,
    bow_type: formData.get('bow_type') as string,
    club_name: formData.get('club_name') as string,
    country: formData.get('country') as string || null,
    updated_at: new Date().toISOString(),
  }
  const { error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', user.id)
  if (error) return { error: error.message }
  revalidatePath('/profile')
  revalidatePath('/dashboard')
  return { success: true }
}

function getWeekRange(weeksAgo: number, today: string) {
  const start = addDays(mondayOf(today), -weeksAgo * 7)
  return { start, end: addDays(start, 6) }
}

function calculateStreak(sessions: { session_date: string }[], today: string): number {
  if (sessions.length === 0) return 0
  const dates = [...new Set(sessions.map(s => s.session_date))].sort((a, b) => b.localeCompare(a))
  const yesterday = addDays(today, -1)
  if (dates[0] !== today && dates[0] !== yesterday) return 0
  let streak = 1
  for (let i = 1; i < dates.length; i++) {
    const prev = new Date(dates[i - 1])
    const curr = new Date(dates[i])
    const diff = Math.round((prev.getTime() - curr.getTime()) / 86400000)
    if (diff === 1) streak++
    else break
  }
  return streak
}

export async function getDashboardStats() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const today = todayIn()
  const thisWeek = getWeekRange(0, today)
  const lastWeek = getWeekRange(1, today)

  const [sessionsRes, competitionsRes, thisWeekRes, lastWeekRes] = await Promise.all([
    supabase
      .from('training_sessions')
      .select('id, total_arrows, session_date, feeling_score, distance_meters')
      .eq('user_id', user.id)
      .order('session_date', { ascending: false }),
    supabase
      .from('competition_scores')
      .select('id, total_score, competition_date, competition_name')
      .eq('user_id', user.id)
      .order('competition_date', { ascending: false })
      .limit(5),
    supabase
      .from('training_sessions')
      .select('id, total_arrows, session_date, session_ends(score)')
      .eq('user_id', user.id)
      .gte('session_date', thisWeek.start)
      .lte('session_date', thisWeek.end),
    supabase
      .from('training_sessions')
      .select('id, total_arrows, session_date, session_ends(score)')
      .eq('user_id', user.id)
      .gte('session_date', lastWeek.start)
      .lte('session_date', lastWeek.end),
  ])

  const sessions = sessionsRes.data ?? []
  const competitions = competitionsRes.data ?? []
  const thisWeekSessions = thisWeekRes.data ?? []
  const lastWeekSessions = lastWeekRes.data ?? []

  const totalArrows = sessions.reduce((sum, s) => sum + (s.total_arrows ?? 0), 0)
  const personalBest = competitions.length
    ? Math.max(...competitions.map(c => c.total_score))
    : null

  // Racha
  const streak = calculateStreak(sessions, today)

  // Esta semana vs semana anterior
  const thisWeekArrows = thisWeekSessions.reduce((s, sess) => s + (sess.total_arrows ?? 0), 0)
  const lastWeekArrows = lastWeekSessions.reduce((s, sess) => s + (sess.total_arrows ?? 0), 0)

  const thisWeekScore = thisWeekSessions.reduce((s, sess) => {
    const ends = sess.session_ends as {score:number}[] ?? []
    return s + ends.reduce((a, e) => a + e.score, 0)
  }, 0)
  const lastWeekScore = lastWeekSessions.reduce((s, sess) => {
    const ends = sess.session_ends as {score:number}[] ?? []
    return s + ends.reduce((a, e) => a + e.score, 0)
  }, 0)

  const arrowsDiff = thisWeekArrows - lastWeekArrows
  const scoreDiff = thisWeekScore - lastWeekScore

  // Mejor semana histórica
  const allWeekArrows = sessions.reduce((acc: Record<string, number>, s) => {
    const key = mondayOf(s.session_date)
    acc[key] = (acc[key] ?? 0) + (s.total_arrows ?? 0)
    return acc
  }, {})
  const bestWeekArrows = Math.max(0, ...Object.values(allWeekArrows))

  return {
    totalSessions: sessions.length,
    totalArrows,
    totalCompetitions: competitions.length,
    personalBest,
    streak,
    recentSessions: sessions.slice(0, 5),
    recentCompetitions: competitions,
    thisWeek: {
      sessions: thisWeekSessions.length,
      arrows: thisWeekArrows,
      score: thisWeekScore,
    },
    lastWeek: {
      sessions: lastWeekSessions.length,
      arrows: lastWeekArrows,
      score: lastWeekScore,
    },
    arrowsDiff,
    scoreDiff,
    bestWeekArrows,
  }
}

export async function getProgressData(filter: 'semana' | 'mes' | 'año' | 'todo' = 'todo'): Promise<ProgressDataPoint[]> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  let fromDate: string | null = null
  const today = todayIn()
  if (filter === 'semana') {
    fromDate = addDays(today, -7)
  } else if (filter === 'mes') {
    fromDate = subMonths(today, 1)
  } else if (filter === 'año') {
    fromDate = subYears(today, 1)
  }

  let trainQuery = supabase
    .from('training_sessions')
    .select('session_date, session_ends(score)')
    .eq('user_id', user.id)
    .order('session_date', { ascending: true })

  let compQuery = supabase
    .from('competition_scores')
    .select('competition_date, total_score, competition_name')
    .eq('user_id', user.id)
    .order('competition_date', { ascending: true })

  if (fromDate) {
    trainQuery = trainQuery.gte('session_date', fromDate)
    compQuery = compQuery.gte('competition_date', fromDate)
  }

  const [trainRes, compRes] = await Promise.all([trainQuery, compQuery])

  const trainingPoints: ProgressDataPoint[] = (trainRes.data ?? [])
    .filter(s => s.session_ends && s.session_ends.length > 0)
    .map(s => ({
      date: s.session_date,
      score: (s.session_ends as {score:number}[]).reduce((sum, e) => sum + e.score, 0),
      type: 'training' as const,
      label: 'Entrenamiento',
    }))

  const competitionPoints: ProgressDataPoint[] = (compRes.data ?? []).map(c => ({
    date: c.competition_date,
    score: c.total_score,
    type: 'competition' as const,
    label: c.competition_name,
  }))

  return [...trainingPoints, ...competitionPoints].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  )
}

export async function getArrowsByMonth() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const [trainRes, compRes] = await Promise.all([
    supabase
      .from('training_sessions')
      .select('session_date, total_arrows')
      .eq('user_id', user.id)
      .order('session_date', { ascending: true }),
    supabase
      .from('competition_scores')
      .select('competition_date, modality, series_count, diana_count')
      .eq('user_id', user.id)
      .order('competition_date', { ascending: true }),
  ])

  const monthMap: Record<string, { training: number; competition: number }> = {}

  // Flechas de entrenamiento
  for (const s of trainRes.data ?? []) {
    const month = s.session_date.slice(0, 7)
    if (!monthMap[month]) monthMap[month] = { training: 0, competition: 0 }
    monthMap[month].training += s.total_arrows ?? 0
  }

  // Flechas de competición calculadas por modalidad
  for (const c of compRes.data ?? []) {
    const month = c.competition_date.slice(0, 7)
    if (!monthMap[month]) monthMap[month] = { training: 0, competition: 0 }

    let arrows = 0
    if (c.modality === 'sala') {
      arrows = (c.series_count ?? 2) * 10 * 3
    } else if (c.modality === 'aire_libre') {
      arrows = (c.series_count ?? 2) * 6 * 6
    } else if (c.modality === 'campo') {
      arrows = (c.diana_count ?? 0) * 3
    } else if (c.modality === '3d') {
      arrows = (c.diana_count ?? 0) * 2
    }
    monthMap[month].competition += arrows
  }

  return Object.entries(monthMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, data]) => ({
      month,
      label: new Date(month + '-01').toLocaleDateString('es-ES', { month: 'short', year: '2-digit', timeZone: 'UTC' }),
      training: data.training,
      competition: data.competition,
      total: data.training + data.competition,
    }))
}