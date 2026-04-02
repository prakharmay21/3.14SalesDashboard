'use client'
import { useEffect, useState } from 'react'
import { Prospect } from '@/lib/types'
import { PriorityBadge, SectorBadge, FollowUpBadge, ModeBadge } from '@/components/Badge'
import CampaignDetail from '@/components/CampaignDetail'
import { useSession } from 'next-auth/react'
import { RefreshCw } from 'lucide-react'

export default function AspirationalPage() {
  const { data: session } = useSession()
  const [rows, setRows] = useState<Prospect[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Prospect | null>(null)
  const [filterPriority, setFilterPriority] = useState('')
  const [filterGeo, setFilterGeo] = useState('')
  const [filterMode, setFilterMode] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [sort, setSort] = useState<'priority' | 'followup'>('priority')

  const isManager = (session as any)?.role === 'manager'

  async function load() {
    setLoading(true)
    const res = await fetch('/api/sheets')
    const json = await res.json()
    setRows(json.aspirational ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  async function handleUpdate(fields: Record<string, string>) {
    if (!selected) return
    await fetch('/api/sheets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update', sheetType: 'aspirational', rowIndex: selected.rowIndex, fields }),
    })
    await load()
  }

  async function handleComment(comment: string) {
    if (!selected) return
    await fetch('/api/sheets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'comment', sheetType: 'aspirational', rowIndex: selected.rowIndex, comment }),
    })
    await load()
  }

  async function handlePromote() {
    if (!selected) return
    await fetch('/api/sheets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'promote', prospect: selected }),
    })
    setSelected(null)
    await load()
  }

  const geos = Array.from(new Set(rows.map(r => r.geo).filter(Boolean)))
  const modes = Array.from(new Set(rows.map(r => r.mode).filter(Boolean)))
  const statuses = Array.from(new Set(rows.map(r => r.status).filter(Boolean)))

  const filtered = rows
    .filter(r => {
      if (filterPriority && String(r.priority) !== filterPriority) return false
      if (filterGeo && r.geo !== filterGeo) return false
      if (filterMode && r.mode !== filterMode) return false
      if (filterStatus && r.status !== filterStatus) return false
      return true
    })
    .sort((a, b) =>
      sort === 'priority'
        ? a.priority - b.priority
        : (a.daysOverdue > b.daysOverdue ? -1 : 1)
    )

  if (loading) return <div className="flex-1 flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between px-6 py-4 border-b bg-white flex-wrap gap-2">
        <h1 className="text-lg font-semibold text-gray-900">Aspirational ({filtered.length})</h1>
        <div className="flex flex-wrap items-center gap-2">
          <select className="text-sm border rounded-lg px-2 py-1.5 text-gray-600" value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
            <option value="">All priorities</option>
            <option value="1">P1</option><option value="2">P2</option><option value="3">P3</option>
          </select>
          <select className="text-sm border rounded-lg px-2 py-1.5 text-gray-600" value={filterGeo} onChange={e => setFilterGeo(e.target.value)}>
            <option value="">All geos</option>
            {geos.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
          <select className="text-sm border rounded-lg px-2 py-1.5 text-gray-600" value={filterMode} onChange={e => setFilterMode(e.target.value)}>
            <option value="">All modes</option>
            {modes.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
          <select className="text-sm border rounded-lg px-2 py-1.5 text-gray-600" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All statuses</option>
            {statuses.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="text-sm border rounded-lg px-2 py-1.5 text-gray-600" value={sort} onChange={e => setSort(e.target.value as any)}>
            <option value="priority">Sort: Priority</option>
            <option value="followup">Sort: Overdue first</option>
          </select>
          <button onClick={load} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg"><RefreshCw className="w-4 h-4" /></button>
        </div>
      </div>

      <div className="flex-1 overflow-auto px-6 py-4">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-gray-500 border-b">
              <th className="pb-2 font-medium">Name</th>
              <th className="pb-2 font-medium">Sector</th>
              <th className="pb-2 font-medium">P</th>
              <th className="pb-2 font-medium">Location</th>
              <th className="pb-2 font-medium">Mode</th>
              <th className="pb-2 font-medium">Status</th>
              <th className="pb-2 font-medium">Agent</th>
              <th className="pb-2 font-medium">Follow-Up</th>
              <th className="pb-2 font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.length === 0 && (
              <tr><td colSpan={9} className="py-8 text-center text-gray-400">No prospects match the filters</td></tr>
            )}
            {filtered.map(row => (
              <tr key={row.rowIndex} onClick={() => setSelected(row)} className="cursor-pointer hover:bg-gray-50">
                <td className="py-3 pr-3 font-medium text-gray-900">{row.name}</td>
                <td className="py-3 pr-3"><SectorBadge sector={row.sector} /></td>
                <td className="py-3 pr-3"><PriorityBadge priority={row.priority} /></td>
                <td className="py-3 pr-3 text-gray-600 text-xs">{row.location}</td>
                <td className="py-3 pr-3"><ModeBadge mode={row.mode} /></td>
                <td className="py-3 pr-3 text-xs text-gray-600 max-w-[120px] truncate">{row.status || '—'}</td>
                <td className="py-3 pr-3 text-gray-600">{row.salesPOC}</td>
                <td className="py-3 pr-3 whitespace-nowrap">
                  <FollowUpBadge status={row.followUpStatus} daysOverdue={row.daysOverdue} />
                </td>
                <td className="py-3 text-xs text-gray-500 max-w-[160px] truncate">{row.action || '—'}</td>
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
          onPromote={handlePromote}
          isManager={isManager}
        />
      )}
    </div>
  )
}
