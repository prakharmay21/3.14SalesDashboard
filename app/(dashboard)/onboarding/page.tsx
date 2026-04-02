'use client'
import { useEffect, useState } from 'react'
import { Campaign } from '@/lib/types'
import { formatDate, formatCurrency } from '@/lib/utils'
import { ModeBadge, PriorityBadge } from '@/components/Badge'
import CampaignDetail from '@/components/CampaignDetail'
import { useSession } from 'next-auth/react'
import { RefreshCw } from 'lucide-react'

function detectStage(onboarded: string): string {
  if (!onboarded || onboarded === '-' || onboarded.trim() === '') return 'Not Started'
  const lower = onboarded.toLowerCase()
  if (lower.includes('yes') || lower.includes('live')) return 'Live'
  if (lower.includes('in progress') || lower.includes('ongoing')) return 'In Progress'
  return 'In Progress'
}

const STAGES = ['Not Started', 'In Progress', 'Live']
const STAGE_STYLES: Record<string, string> = {
  'Not Started': 'border-gray-300 bg-gray-50',
  'In Progress': 'border-blue-400 bg-blue-50',
  'Live': 'border-green-400 bg-green-50',
}

export default function OnboardingPage() {
  const { data: session } = useSession()
  const [rows, setRows] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Campaign | null>(null)
  const isManager = (session as any)?.role === 'manager'

  async function load() {
    setLoading(true)
    const res = await fetch('/api/sheets')
    const json = await res.json()
    setRows([...(json.pipeline ?? []), ...(json.current ?? [])])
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

  const byStage = STAGES.map(stage => ({
    stage,
    rows: rows.filter(r => detectStage(r.onboarded) === stage),
  }))

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between px-6 py-4 border-b bg-white">
        <h1 className="text-lg font-semibold text-gray-900">Onboarding Pipeline</h1>
        <button onClick={load} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg"><RefreshCw className="w-4 h-4" /></button>
      </div>

      <div className="flex-1 overflow-x-auto px-6 py-4">
        <div className="flex gap-4 h-full">
          {byStage.map(({ stage, rows: stageRows }) => (
            <div key={stage} className="flex-1 min-w-72 flex flex-col">
              <div className={`border-t-4 rounded-t-xl px-4 py-2 ${STAGE_STYLES[stage]} flex items-center justify-between mb-1`}>
                <span className="font-semibold text-sm text-gray-800">{stage}</span>
                <span className="text-xs font-bold text-gray-500">{stageRows.length}</span>
              </div>
              <div className="flex-1 overflow-y-auto space-y-2 pb-4">
                {stageRows.length === 0 && (
                  <p className="text-xs text-center text-gray-400 mt-8">None</p>
                )}
                {stageRows.map(row => (
                  <button
                    key={`${row.sheetType}-${row.rowIndex}`}
                    onClick={() => setSelected(row)}
                    className="w-full text-left bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md p-4 transition-shadow"
                  >
                    <p className="font-semibold text-sm text-gray-900 mb-1">{row.name}</p>
                    <div className="flex gap-1 flex-wrap mb-2">
                      <ModeBadge mode={row.mode} />
                      <PriorityBadge priority={row.priority} />
                    </div>
                    <div className="text-xs text-gray-500 space-y-0.5">
                      <p>Ops: {row.opsPOC || '—'}</p>
                      <p>MMP: {row.mmp || '—'}</p>
                      <p>Revenue: {formatCurrency(row.revenueLast)}</p>
                      {row.action && <p className="text-orange-600 truncate">⚡ {row.action}</p>}
                    </div>
                    <p className="mt-2 text-[11px] text-gray-400 truncate">{row.onboarded}</p>
                  </button>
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
          isManager={isManager}
        />
      )}
    </div>
  )
}
