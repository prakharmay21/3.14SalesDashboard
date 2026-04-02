'use client'
import { useEffect, useState } from 'react'
import { Campaign, Prospect } from '@/lib/types'
import { formatCurrency } from '@/lib/utils'
import { PriorityBadge, SectorBadge, FollowUpBadge, ModeBadge } from '@/components/Badge'
import CampaignDetail from '@/components/CampaignDetail'
import { useSession } from 'next-auth/react'
import { RefreshCw } from 'lucide-react'

interface AllData {
  current: Campaign[]
  pipeline: Campaign[]
  aspirational: Prospect[]
}

type AnyRow = Campaign | Prospect

export default function CampaignsPage() {
  const { data: session } = useSession()
  const [data, setData] = useState<AllData | null>(null)
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<AnyRow | null>(null)
  const [filterAgent, setFilterAgent] = useState('')
  const [filterSector, setFilterSector] = useState('')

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
      body: JSON.stringify({
        action: 'update',
        sheetType: selected.sheetType,
        rowIndex: selected.rowIndex,
        fields,
      }),
    })
    await load()
  }

  async function handleComment(comment: string) {
    if (!selected) return
    await fetch('/api/sheets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'comment',
        sheetType: selected.sheetType,
        rowIndex: selected.rowIndex,
        comment,
      }),
    })
    await load()
  }

  async function handlePromote() {
    if (!selected || selected.sheetType !== 'aspirational') return
    await fetch('/api/sheets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'promote', prospect: selected }),
    })
    setSelected(null)
    await load()
  }

  const filter = (rows: AnyRow[]) =>
    rows.filter(r => {
      if (filterAgent && r.salesPOC?.toLowerCase() !== filterAgent.toLowerCase()) return false
      if (filterSector && !r.sector?.toLowerCase().includes(filterSector.toLowerCase())) return false
      return true
    })

  const agents = data
    ? Array.from(new Set([...data.current, ...data.pipeline, ...data.aspirational].map(r => r.salesPOC).filter(Boolean)))
    : []

  const sectors = data
    ? Array.from(new Set([...data.current, ...data.pipeline, ...data.aspirational].map(r => r.sector).filter(Boolean)))
    : []

  if (loading) return <PageLoader />

  const columns = [
    { title: 'Aspirational', rows: filter(data?.aspirational ?? []), color: 'border-amber-400 bg-amber-50', count: data?.aspirational.length ?? 0 },
    { title: 'Pipeline', rows: filter(data?.pipeline ?? []), color: 'border-indigo-400 bg-indigo-50', count: data?.pipeline.length ?? 0 },
    { title: 'Current Campaigns', rows: filter(data?.current ?? []), color: 'border-green-400 bg-green-50', count: data?.current.length ?? 0 },
  ]

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b bg-white">
        <h1 className="text-lg font-semibold text-gray-900">Campaign Board</h1>
        <div className="flex items-center gap-2">
          {isManager && (
            <select
              className="text-sm border rounded-lg px-3 py-1.5 text-gray-600"
              value={filterAgent}
              onChange={e => setFilterAgent(e.target.value)}
            >
              <option value="">All agents</option>
              {agents.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          )}
          <select
            className="text-sm border rounded-lg px-3 py-1.5 text-gray-600"
            value={filterSector}
            onChange={e => setFilterSector(e.target.value)}
          >
            <option value="">All sectors</option>
            {sectors.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={load} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Kanban */}
      <div className="flex-1 overflow-x-auto px-6 py-4">
        <div className="flex gap-4 h-full min-w-0">
          {columns.map(col => (
            <div key={col.title} className="flex-1 min-w-72 flex flex-col">
              <div className={`rounded-t-xl border-t-4 px-4 py-2 ${col.color} flex items-center justify-between mb-0.5`}>
                <span className="font-semibold text-sm text-gray-800">{col.title}</span>
                <span className="text-xs font-bold text-gray-500">{col.rows.length}</span>
              </div>
              <div className="flex-1 overflow-y-auto space-y-2 pr-0.5 pb-4">
                {col.rows.length === 0 && (
                  <p className="text-xs text-gray-400 text-center mt-8">No records</p>
                )}
                {col.rows.map(row => (
                  <KanbanCard key={`${row.sheetType}-${row.rowIndex}`} row={row} onClick={() => setSelected(row)} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {selected && (
        <CampaignDetail
          row={selected}
          onClose={() => setSelected(null)}
          onUpdate={handleUpdate}
          onComment={handleComment}
          onPromote={selected.sheetType === 'aspirational' ? handlePromote : undefined}
          isManager={isManager}
        />
      )}
    </div>
  )
}

function KanbanCard({ row, onClick }: { row: AnyRow; onClick: () => void }) {
  const isOverdue = row.followUpStatus === 'overdue'
  return (
    <button
      onClick={onClick}
      className={`w-full text-left bg-white rounded-xl border shadow-sm hover:shadow-md transition-shadow p-4 ${isOverdue ? 'border-red-200' : 'border-gray-200'}`}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="font-semibold text-sm text-gray-900 leading-tight">{row.name}</p>
        <PriorityBadge priority={row.priority} />
      </div>
      <div className="flex flex-wrap gap-1 mb-3">
        <SectorBadge sector={row.sector} />
        <ModeBadge mode={row.mode} />
      </div>
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span className="truncate">{row.salesPOC}</span>
        <FollowUpBadge status={row.followUpStatus} daysOverdue={row.daysOverdue} />
      </div>
      {row.sheetType !== 'aspirational' && (
        <div className="mt-2 text-xs text-emerald-700 font-medium">
          {formatCurrency((row as Campaign).revenueLast)} / month
        </div>
      )}
      {row.action && (
        <p className="mt-2 text-xs text-gray-500 truncate border-t pt-2">{row.action}</p>
      )}
    </button>
  )
}

function PageLoader() {
  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
    </div>
  )
}
