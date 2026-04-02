// ─── Shared across all sheets ───────────────────────────────────────────────

export type SheetType = 'current' | 'pipeline' | 'aspirational'

export type Priority = 1 | 2 | 3

export type FollowUpStatus = 'overdue' | 'due-today' | 'due-soon' | 'on-track'

// ─── Current Campaigns & Pipeline ────────────────────────────────────────────

export interface Campaign {
  rowIndex: number
  sheetType: 'current' | 'pipeline'
  name: string
  sector: string
  priority: Priority
  location: string
  onboarded: string
  history: string
  poc: string
  status: string
  details: string
  action: string
  followup: Date | null
  salesPOC: string       // "3.14 POC" column
  opsPOC: string
  mode: string
  revenueLast: number    // Revenue (Last Month)
  costingLast: number    // Costing (Last Month)
  mmp: string
  // computed
  margin: number
  marginPct: number
  daysOverdue: number
  followUpStatus: FollowUpStatus
}

// ─── Aspirational ─────────────────────────────────────────────────────────────

export interface Prospect {
  rowIndex: number
  sheetType: 'aspirational'
  name: string
  sector: string
  priority: Priority
  location: string
  reviewsAndDownloads: string
  history: string
  poc: string
  status: string
  details: string
  action: string
  followup: Date | null
  salesPOC: string       // "3.14 POC" column
  geo: string
  mode: string
  // computed
  daysOverdue: number
  followUpStatus: FollowUpStatus
}

export type CRMRow = Campaign | Prospect

// ─── Auth / User ──────────────────────────────────────────────────────────────

export type UserRole = 'manager' | 'agent'

export interface CRMUser {
  email: string
  name: string
  image?: string
  role: UserRole
  accessToken: string
  refreshToken?: string
}

// ─── Calendar ────────────────────────────────────────────────────────────────

export interface CalendarEvent {
  id: string
  title: string
  start: Date
  end: Date
  description?: string
  attendees: string[]
  meetLink?: string
  linkedCampaign?: string   // matched from campaign name
}

// ─── Agent Stats ─────────────────────────────────────────────────────────────

export interface AgentStats {
  name: string
  email?: string
  totalCampaigns: number
  currentCount: number
  pipelineCount: number
  aspirationalCount: number
  overdueCount: number
  followUpCompliance: number   // percentage on-track
  conversionRate: number       // (current+pipeline) / aspirational
  totalRevenue: number
  totalCost: number
  avgMarginPct: number
}
