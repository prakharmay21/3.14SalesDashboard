'use client'
import { useEffect, useState } from 'react'
import { Campaign, Prospect } from '@/lib/types'
import { formatDate, cn } from '@/lib/utils'
import { FollowUpBadge, PriorityBadge } from '@/components/Badge'
import CampaignDetail from '@/components/CampaignDetail'
import { useSession } from 'next-auth/react'
import { RefreshCw, AlertTriangle } from 'lucide-react'

type AnyRow = Campaign | Prospect

interface AllData { current: Campaign[]; pipeline: Campaign[]; aspirational: Prospect[] }

export default function FollowUpsPage() {
  const { data: session } = useSession()
  const [data, setData] = useState<AllData | null>(null)
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<AnyRow | null>(null)
  const [filterStatus, setFilterStatus] = useState('all')

  const isManager = (session as any)?.role === 'manager'

  async function load() {
    setLoading(true)
    const res = await fetch('/api/sheets')
    const json = await res.json()
    setData(json)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  async function handleUpdate(fields: Record<string, string>) {
    if (!selected) return
    await fetch('/api/sheets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update', sheetType: selected.sheetType, rowIndex: selected.rowIndex, fields }),
    })
    await load()
  }

  async function handleComment(comment: string) {
    if (!selected) return
    await fetch('/api/sheets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'comment', sheetType: selected.sheetType, rowIndex: selected.rowIndex, comment }),
    })
    await load()
  }

  if (loading) return <div className="flex-1 flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>

  const allRows: AnyRow[] = [
    ...(data?.current ?? []),
    ...(data?.pipeline ?? []),
    ...(data?.aspirational ?? []),
  ]

  const filtered = allRows
    .filter(r => {
      if (filterStatus === 'overdue') return r.followUpStatus === 'overdue'
      if (filterStatus === 'due-today') return r.followUpStatus === 'due-today'
      if (filterStatus === 'due-soon') return r.followUpStatus === 'due-soon'
      return true
    })
    .sort((a, b) => b.daysOverdue - a.daysOverdue)

  const overdueCount = allRows.filter(r => r.followUpStatus === 'overdue').length

  const sheetLabel: Record<string, string> = {
    current: 'Current',
    pipeline: 'Pipeline',
    aspirational: 'Aspirational',
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between px-6 py-4 border-b bg-white">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-semibold text-gray-900">Follow-Up Tracker</h1>
          {overdueCount > 0 && (
            <span className="flex items-center gap-1 bg-red-100 text-red-700 text-xs px-2 py-0.5 rounded-full font-medium">
              <AlertTriangle className="w-3 h-3" /> {overdueCount} overdue
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <select
            className="text-sm border rounded-lg px-3 py-1.5 text-gray-600"
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
          >
            <option value="all">All</option>
            <option value="overdue">Overdue only</option>
            <option value="due-today">Due today</option>
            <option value="due-soon">Due soon</option>
          </select>
          <button onClick={load} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto px-6 py-4">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-gray-500 border-b">
              <th className="pb-2 font-medium">Name</th>
              <th className="pb-2 font-medium">Sheet</th>
              <th className="pb-2 font-medium">Agent</th>
              <th className="pb-2 font-medium">Priority</th>
              <th className="pb-2 font-medium">Next Action</th>
              <th className="pb-2 font-medium">Follow-Up</th>
              <th className="pb-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.length === 0 && (
              <tr><td colSpan={7} className="py-8 text-center text-gray-400">All follow-ups are on track!</td></tr>
            )}
            {filtered.map(row => (
              <tr
                key={`${row.sheetType}-${row.rowIndex}`}
                onClick={() => setSelected(row)}
                className={cn(
                  'cursor-pointer hover:bg-gray-50 transition-colors',
                  row.followUpStatus === 'overdue' && 'bg-red-50 hover:bg-red-100',
                  row.followUpStatus === 'due-today' && 'bg-amber-50 hover:bg-amber-100',
                )}
              >
                <td className="py-3 pr-4">
                  <p className="font-medium text-gray-900">{row.name}</p>
                  <p className="text-xs text-gray-400">{row.sector}</p>
                </td>
                <td className="py-3 pr-4">
                  <span className="text-xs text-gray-600">{sheetLabel[row.sheetType]}</span>
                </td>
                <td className="py-3 pr-4 text-gray-700">{row.salesPOC}</td>
                <td className="py-3 pr-4">
                  <PriorityBadge priority={row.priority} />
                </td>
                <td className="py-3 pr-4 max-w-xs">
                  <p className="text-xs text-gray-600 truncate">{row.action || '—'}</p>
                </td>
                <td className="py-3 pr-4 text-gray-600 text-xs whitespace-nowrap">{formatDate(row.followup)}</td>
                <td className="py-3">
                  <FollowUpBadge status={row.followUpStatus} daysOverdue={row.daysOverdue} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <CampaignDetail
          row={selected}
          onClose={() => setSelected(null)}
          onUpdate={handleUpdate}
          onComment={handleComment}
          isManager={isManager}
        />
      )}
    </div>
  )
}
