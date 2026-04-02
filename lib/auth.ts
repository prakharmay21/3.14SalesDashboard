import { UserRole } from './types'

const MANAGER_EMAILS = (process.env.MANAGER_EMAILS ?? '')
  .split(',')
  .map(e => e.trim().toLowerCase())
  .filter(Boolean)

export function resolveRole(email: string): UserRole {
  return MANAGER_EMAILS.includes(email.toLowerCase()) ? 'manager' : 'agent'
}

export function isManager(email: string): boolean {
  return resolveRole(email) === 'manager'
}

// Match "3.14 POC" column value to the logged-in user's display name
// Normalizes both sides to lowercase for comparison
export function matchesPOC(salesPOC: string, userName: string): boolean {
  if (!salesPOC || !userName) return false
  return salesPOC.trim().toLowerCase() === userName.trim().toLowerCase()
}
