import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, parse, differenceInDays, isValid } from 'date-fns'
import { FollowUpStatus, Priority } from './types'
import { DUE_SOON_THRESHOLD } from './constants'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function parseFollowupDate(raw: string): Date | null {
  if (!raw || !raw.trim()) return null
  // Try DD/MM/YY first, then DD/MM/YYYY
  const formats = ['dd/MM/yy', 'dd/MM/yyyy', 'MM/dd/yyyy', 'd/M/yy', 'd/M/yyyy']
  for (const fmt of formats) {
    try {
      const d = parse(raw.trim(), fmt, new Date())
      if (isValid(d)) return d
    } catch {
      // try next format
    }
  }
  // Fallback: native Date parse
  const d = new Date(raw.trim())
  return isValid(d) ? d : null
}

export function computeFollowUpStatus(followup: Date | null): {
  daysOverdue: number
  status: FollowUpStatus
} {
  if (!followup) return { daysOverdue: 0, status: 'on-track' }
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diff = differenceInDays(today, followup) // positive = past due
  if (diff > 0) return { daysOverdue: diff, status: 'overdue' }
  if (diff === 0) return { daysOverdue: 0, status: 'due-today' }
  if (diff >= -DUE_SOON_THRESHOLD) return { daysOverdue: diff, status: 'due-soon' }
  return { daysOverdue: diff, status: 'on-track' }
}

export function formatCurrency(amount: number): string {
  if (!amount || isNaN(amount)) return '₹0'
  if (amount >= 1_00_00_000) return `₹${(amount / 1_00_00_000).toFixed(1)}Cr`
  if (amount >= 1_00_000) return `₹${(amount / 1_00_000).toFixed(1)}L`
  if (amount >= 1_000) return `₹${(amount / 1_000).toFixed(1)}K`
  return `₹${amount}`
}

export function parsePriority(raw: string): Priority {
  const n = parseInt(raw)
  if (n === 1 || n === 2 || n === 3) return n
  return 3
}

export function parseNumber(raw: string): number {
  if (!raw) return 0
  return parseFloat(raw.replace(/[^0-9.-]/g, '')) || 0
}

export function formatDate(date: Date | null): string {
  if (!date) return '—'
  return format(date, 'dd MMM yy')
}
