import { Priority } from './types'

// Follow-up cadence in days per priority level
export const FOLLOWUP_CADENCE: Record<Priority, number> = {
  1: 3,
  2: 7,
  3: 14,
}

// How many days before due date to show "due-soon" warning
export const DUE_SOON_THRESHOLD = 1

// Column indices for Current / Pipeline sheet (0-indexed)
export const CURRENT_COLS = {
  name: 0,
  sector: 1,
  priority: 2,
  location: 3,
  onboarded: 4,
  history: 5,
  poc: 6,
  status: 7,
  details: 8,
  action: 9,
  followup: 10,
  salesPOC: 11,
  opsPOC: 12,
  mode: 13,
  revenueLast: 14,
  costingLast: 15,
  mmp: 16,
}

// Column indices for Aspirational sheet (0-indexed)
export const ASPIRATIONAL_COLS = {
  name: 0,
  sector: 1,
  priority: 2,
  location: 3,
  reviewsAndDownloads: 4,
  history: 5,
  poc: 6,
  status: 7,
  details: 8,
  action: 9,
  followup: 10,
  salesPOC: 11,
  geo: 12,
  mode: 13,
}

// Sector color map for UI badges
export const SECTOR_COLORS: Record<string, string> = {
  'Finance (Trading)': 'bg-blue-100 text-blue-800',
  'Finance (Loan)': 'bg-indigo-100 text-indigo-800',
  'Finance': 'bg-indigo-100 text-indigo-800',
  'Gaming': 'bg-purple-100 text-purple-800',
  'E-commerce': 'bg-orange-100 text-orange-800',
  'Healthcare': 'bg-green-100 text-green-800',
  'Travel': 'bg-teal-100 text-teal-800',
  'Food & Beverage': 'bg-yellow-100 text-yellow-800',
  'Edtech': 'bg-pink-100 text-pink-800',
  default: 'bg-gray-100 text-gray-700',
}

export const PRIORITY_COLORS: Record<number, string> = {
  1: 'bg-red-100 text-red-700 border border-red-200',
  2: 'bg-amber-100 text-amber-700 border border-amber-200',
  3: 'bg-gray-100 text-gray-600 border border-gray-200',
}

export const FOLLOWUP_STATUS_COLORS = {
  overdue: 'bg-red-100 text-red-700',
  'due-today': 'bg-amber-100 text-amber-700',
  'due-soon': 'bg-yellow-100 text-yellow-700',
  'on-track': 'bg-green-100 text-green-700',
}
