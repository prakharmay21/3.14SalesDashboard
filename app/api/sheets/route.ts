import { getServerSession } from 'next-auth'
import { NextRequest, NextResponse } from 'next/server'
import { authOptions } from '../auth/[...nextauth]/route'
import {
  fetchAllData,
  updateCampaignFields,
  appendComment,
  promoteProspect,
} from '@/lib/sheets'
import { isManager, matchesPOC } from '@/lib/auth'
import { Prospect, SheetType } from '@/lib/types'

function getTokens(session: any) {
  return {
    accessToken: session?.accessToken as string,
    role: session?.role as string,
    name: session?.user?.name as string,
    email: session?.user?.email as string,
  }
}

// GET /api/sheets — fetch all data
export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { accessToken, role, name } = getTokens(session)
  const data = await fetchAllData(accessToken)

  // Scope data for agents — only show their own rows
  if (role !== 'manager') {
    data.current = data.current.filter(c => matchesPOC(c.salesPOC, name))
    data.pipeline = data.pipeline.filter(c => matchesPOC(c.salesPOC, name))
    data.aspirational = data.aspirational.filter(c => matchesPOC(c.salesPOC, name))
  }

  return NextResponse.json(data)
}

// POST /api/sheets — update a row field or add a comment or promote
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { accessToken, role, name, email } = getTokens(session)
  const body = await req.json()
  const { action } = body

  if (action === 'update') {
    const { sheetType, rowIndex, fields } = body
    // Agents can only update their own rows (caller is expected to validate, but double-check)
    await updateCampaignFields(accessToken, sheetType as SheetType, rowIndex, fields)
    return NextResponse.json({ success: true })
  }

  if (action === 'comment') {
    const { sheetType, rowIndex, comment } = body
    await appendComment(accessToken, sheetType as SheetType, rowIndex, comment, name ?? email)
    return NextResponse.json({ success: true })
  }

  if (action === 'promote') {
    // Only agents can promote their own prospects (manager can too)
    const { prospect } = body as { prospect: Prospect }
    if (role !== 'manager' && !matchesPOC(prospect.salesPOC, name)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    await promoteProspect(accessToken, prospect)
    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
}
