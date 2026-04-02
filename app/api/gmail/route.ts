import { getServerSession } from 'next-auth'
import { NextRequest, NextResponse } from 'next/server'
import { authOptions } from '../auth/[...nextauth]/route'
import { sendEmail, getRecentEmails } from '@/lib/gmail'

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const accessToken = (session as any).accessToken as string
  const senderName = session.user?.name ?? undefined

  const { to, subject, body, campaignName } = await req.json()

  if (!to || !subject || !body) {
    return NextResponse.json({ error: 'Missing required fields: to, subject, body' }, { status: 400 })
  }

  const messageId = await sendEmail({
    accessToken,
    to,
    subject,
    body,
    campaignName,
    senderName,
  })

  return NextResponse.json({ success: true, messageId })
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const accessToken = (session as any).accessToken as string
  const { searchParams } = new URL(req.url)
  const query = searchParams.get('q') ?? ''

  const emails = await getRecentEmails(accessToken, query)
  return NextResponse.json({ emails })
}
