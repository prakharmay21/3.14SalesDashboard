import { getServerSession } from 'next-auth'
import { NextRequest, NextResponse } from 'next/server'
import { authOptions } from '../auth/[...nextauth]/route'
import { fetchUpcomingEvents, createFollowUpEvent } from '@/lib/calendar'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const accessToken = (session as any).accessToken as string
  const { searchParams } = new URL(req.url)
  const days = parseInt(searchParams.get('days') ?? '30')

  const events = await fetchUpcomingEvents(accessToken, days)
  return NextResponse.json({ events })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const accessToken = (session as any).accessToken as string
  const { title, date, description, attendeeEmails } = await req.json()

  if (!title || !date) {
    return NextResponse.json({ error: 'Missing title or date' }, { status: 400 })
  }

  const eventId = await createFollowUpEvent(accessToken, {
    title,
    date: new Date(date),
    description,
    attendeeEmails,
  })

  return NextResponse.json({ success: true, eventId })
}
