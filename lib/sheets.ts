import { google } from 'googleapis'
import { Campaign, Prospect, SheetType } from './types'
import {
  CURRENT_COLS as CC,
  ASPIRATIONAL_COLS as AC,
} from './constants'
import {
  parseFollowupDate,
  computeFollowUpStatus,
  parsePriority,
  parseNumber,
} from './utils'

// ─── Auth helper ─────────────────────────────────────────────────────────────

function getSheetsClient(accessToken: string) {
  const auth = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  )
  auth.setCredentials({ access_token: accessToken })
  return google.sheets({ version: 'v4', auth })
}

const SPREADSHEET_ID = process.env.GOOGLE_SHEET_ID!

// Sheet tab names — update these to match your actual tab names
const TAB_NAMES = {
  current: process.env.SHEET_TAB_CURRENT ?? 'Current Campaigns',
  pipeline: process.env.SHEET_TAB_PIPELINE ?? 'Pipeline',
  aspirational: process.env.SHEET_TAB_ASPIRATIONAL ?? 'Aspirational',
}

// ─── Parsers ─────────────────────────────────────────────────────────────────

function rowToCampaign(row: string[], rowIndex: number, sheetType: 'current' | 'pipeline'): Campaign {
  const followup = parseFollowupDate(row[CC.followup] ?? '')
  const { daysOverdue, status: followUpStatus } = computeFollowUpStatus(followup)
  const revenueLast = parseNumber(row[CC.revenueLast] ?? '0')
  const costingLast = parseNumber(row[CC.costingLast] ?? '0')
  const margin = revenueLast - costingLast
  const marginPct = revenueLast > 0 ? (margin / revenueLast) * 100 : 0

  return {
    rowIndex,
    sheetType,
    name: row[CC.name] ?? '',
    sector: row[CC.sector] ?? '',
    priority: parsePriority(row[CC.priority] ?? '3'),
    location: row[CC.location] ?? '',
    onboarded: row[CC.onboarded] ?? '',
    history: row[CC.history] ?? '',
    poc: row[CC.poc] ?? '',
    status: row[CC.status] ?? '',
    details: row[CC.details] ?? '',
    action: row[CC.action] ?? '',
    followup,
    salesPOC: row[CC.salesPOC] ?? '',
    opsPOC: row[CC.opsPOC] ?? '',
    mode: row[CC.mode] ?? '',
    revenueLast,
    costingLast,
    mmp: row[CC.mmp] ?? '',
    margin,
    marginPct,
    daysOverdue,
    followUpStatus,
  }
}

function rowToProspect(row: string[], rowIndex: number): Prospect {
  const followup = parseFollowupDate(row[AC.followup] ?? '')
  const { daysOverdue, status: followUpStatus } = computeFollowUpStatus(followup)

  return {
    rowIndex,
    sheetType: 'aspirational',
    name: row[AC.name] ?? '',
    sector: row[AC.sector] ?? '',
    priority: parsePriority(row[AC.priority] ?? '3'),
    location: row[AC.location] ?? '',
    reviewsAndDownloads: row[AC.reviewsAndDownloads] ?? '',
    history: row[AC.history] ?? '',
    poc: row[AC.poc] ?? '',
    status: row[AC.status] ?? '',
    details: row[AC.details] ?? '',
    action: row[AC.action] ?? '',
    followup,
    salesPOC: row[AC.salesPOC] ?? '',
    geo: row[AC.geo] ?? '',
    mode: row[AC.mode] ?? '',
    daysOverdue,
    followUpStatus,
  }
}

// ─── Fetch functions ──────────────────────────────────────────────────────────

async function fetchSheet(accessToken: string, tab: string): Promise<string[][]> {
  const sheets = getSheetsClient(accessToken)
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${tab}!A2:Z1000`, // skip header row
  })
  return (response.data.values as string[][]) ?? []
}

export async function fetchCurrentCampaigns(accessToken: string): Promise<Campaign[]> {
  const rows = await fetchSheet(accessToken, TAB_NAMES.current)
  return rows
    .filter(r => r[CC.name]?.trim())
    .map((row, i) => rowToCampaign(row, i + 2, 'current'))
}

export async function fetchPipeline(accessToken: string): Promise<Campaign[]> {
  const rows = await fetchSheet(accessToken, TAB_NAMES.pipeline)
  return rows
    .filter(r => r[CC.name]?.trim())
    .map((row, i) => rowToCampaign(row, i + 2, 'pipeline'))
}

export async function fetchAspirational(accessToken: string): Promise<Prospect[]> {
  const rows = await fetchSheet(accessToken, TAB_NAMES.aspirational)
  return rows
    .filter(r => r[AC.name]?.trim())
    .map((row, i) => rowToProspect(row, i + 2))
}

export async function fetchAllData(accessToken: string) {
  const [current, pipeline, aspirational] = await Promise.all([
    fetchCurrentCampaigns(accessToken),
    fetchPipeline(accessToken),
    fetchAspirational(accessToken),
  ])
  return { current, pipeline, aspirational }
}

// ─── Write functions ──────────────────────────────────────────────────────────

export async function updateCampaignFields(
  accessToken: string,
  sheetType: SheetType,
  rowIndex: number,
  fields: Partial<{
    action: string
    followup: string
    status: string
    details: string
  }>
) {
  const sheets = getSheetsClient(accessToken)
  const tab = TAB_NAMES[sheetType]
  const cols = sheetType === 'aspirational' ? AC : CC

  const updates: { range: string; value: string }[] = []

  if (fields.action !== undefined)
    updates.push({ range: `${tab}!${colLetter(cols.action)}${rowIndex}`, value: fields.action })
  if (fields.followup !== undefined)
    updates.push({ range: `${tab}!${colLetter(cols.followup)}${rowIndex}`, value: fields.followup })
  if (fields.status !== undefined)
    updates.push({ range: `${tab}!${colLetter(cols.status)}${rowIndex}`, value: fields.status })
  if (fields.details !== undefined)
    updates.push({ range: `${tab}!${colLetter(cols.details)}${rowIndex}`, value: fields.details })

  if (!updates.length) return

  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId: SPREADSHEET_ID,
    requestBody: {
      valueInputOption: 'USER_ENTERED',
      data: updates.map(u => ({ range: u.range, values: [[u.value]] })),
    },
  })
}

export async function appendComment(
  accessToken: string,
  sheetType: SheetType,
  rowIndex: number,
  comment: string,
  author: string
) {
  const sheets = getSheetsClient(accessToken)
  const tab = TAB_NAMES[sheetType]
  const cols = sheetType === 'aspirational' ? AC : CC

  // Read existing details
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${tab}!${colLetter(cols.details)}${rowIndex}`,
  })
  const existing = res.data.values?.[0]?.[0] ?? ''
  const timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
  const newValue = existing
    ? `${existing}\n\n[${author} — ${timestamp}]\n${comment}`
    : `[${author} — ${timestamp}]\n${comment}`

  await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `${tab}!${colLetter(cols.details)}${rowIndex}`,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: [[newValue]] },
  })
}

// Move row from Aspirational to Pipeline
export async function promoteProspect(
  accessToken: string,
  prospect: Prospect
) {
  const sheets = getSheetsClient(accessToken)

  // Append to Pipeline sheet
  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: `${TAB_NAMES.pipeline}!A:Q`,
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: [[
        prospect.name,
        prospect.sector,
        prospect.priority,
        prospect.location,
        '', // onboarded
        prospect.history,
        prospect.poc,
        prospect.status,
        prospect.details,
        prospect.action,
        prospect.followup ? prospect.followup.toLocaleDateString('en-IN') : '',
        prospect.salesPOC,
        '', // opsPOC
        prospect.mode,
        0, // revenue
        0, // costing
        '', // mmp
      ]],
    },
  })

  // Delete from Aspirational (clear row contents)
  await sheets.spreadsheets.values.clear({
    spreadsheetId: SPREADSHEET_ID,
    range: `${TAB_NAMES.aspirational}!A${prospect.rowIndex}:N${prospect.rowIndex}`,
  })
}

// ─── Utility ─────────────────────────────────────────────────────────────────

function colLetter(index: number): string {
  return String.fromCharCode(65 + index) // 0→A, 1→B, etc.
}
