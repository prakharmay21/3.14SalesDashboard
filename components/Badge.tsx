import { cn } from '@/lib/utils'
import { PRIORITY_COLORS, SECTOR_COLORS, FOLLOWUP_STATUS_COLORS } from '@/lib/constants'
import { FollowUpStatus, Priority } from '@/lib/types'

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', PRIORITY_COLORS[priority])}>
      P{priority}
    </span>
  )
}

export function SectorBadge({ sector }: { sector: string }) {
  const color = SECTOR_COLORS[sector] ?? SECTOR_COLORS.default
  return (
    <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', color)}>
      {sector || '—'}
    </span>
  )
}

export function FollowUpBadge({ status, daysOverdue }: { status: FollowUpStatus; daysOverdue: number }) {
  const labels: Record<FollowUpStatus, string> = {
    overdue: `${daysOverdue}d overdue`,
    'due-today': 'Due today',
    'due-soon': 'Due tomorrow',
    'on-track': 'On track',
  }
  return (
    <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', FOLLOWUP_STATUS_COLORS[status])}>
      {labels[status]}
    </span>
  )
}

export function ModeBadge({ mode }: { mode: string }) {
  const colors: Record<string, string> = {
    Affiliate: 'bg-emerald-100 text-emerald-700',
    DSP: 'bg-sky-100 text-sky-700',
    Programmatic: 'bg-violet-100 text-violet-700',
    Direct: 'bg-orange-100 text-orange-700',
  }
  const color = colors[mode] ?? 'bg-gray-100 text-gray-600'
  return (
    <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', color)}>
      {mode || '—'}
    </span>
  )
}
