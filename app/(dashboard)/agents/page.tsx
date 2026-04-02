'use client'
import { useEffect, useState } from 'react'
import { Campaign, Prospect, AgentStats } from '@/lib/types'
import { formatCurrency } from '@/lib/utils'
import { useSession } from 'next-auth/react'
import { RefreshCw, TrendingUp, AlertTriangle, CheckCircle2, Users } from 'lucide-react'

interface AllData { current: Campaign[]; pipeline: Campaign[]; aspirational: Prospect[] }

function computeAgentStats(data: AllData): AgentStats[] {
  const allRows = [...data.current, ...data.pipeline, ...data.aspirational]
  const agents = Array.from(new Set(allRows.map(r => r.salesPOC).filter(Boolean)))

  return agents.map(name => {
    const current = data.current.filter(r => r.salesPOC === name)
    const pipeline = data.pipeline.filter(r => r.salesPOC === name)
    const aspirational = data.aspirational.filter(r => r.salesPOC === name)
    const allAgentRows = [...current, ...pipeline, ...aspirational]
    const overdueCount = allAgentRows.filter(r => r.followUpStatus === 'overdue').length
    const onTrackCount = allAgentRows.filter(r => r.followUpStatus !== 'overdue').length
    const followUpCompliance = allAgentRows.length > 0 ? (onTrackCount / allAgentRows.length) * 100 : 100
    const totalRevenue = current.reduce((sum, r) => sum + r.revenueLast, 0)
    const totalCost = current.reduce((sum, r) => sum + r.costingLast, 0)
    const avgMarginPct = current.length > 0
      ? current.reduce((sum, r) => sum + r.marginPct, 0) / current.length
      : 0
    const conversionRate = aspirational.length > 0
      ? ((current.length + pipeline.length) / aspirational.length) * 100
      : 0

    return {
      name,
      totalCampaigns: allAgentRows.length,
      currentCount: current.length,
      pipelineCount: pipeline.length,
      aspirationalCount: aspirational.length,
      overdueCount,
      followUpCompliance,
      conversionRate,
      totalRevenue,
      totalCost,
      avgMarginPct,
    }
  }).sort((a, b) => b.totalRevenue - a.totalRevenue)
}

export default function AgentsPage() {
  const { data: session } = useSession()
  const [data, setData] = useState<AllData | null>(null)
  const [loading, setLoading] = useState(true)

  const isManager = (session as any)?.role === 'manager'

  async function load() {
    setLoading(true)
    const res = await fetch('/api/sheets')
    const json = await res.json()
    setData(json)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  if (!isManager && session) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-gray-500">Manager access required.</p>
      </div>
    )
  }

  if (loading) return <div className="flex-1 flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>

  const stats = data ? computeAgentStats(data) : []

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between px-6 py-4 border-b bg-white">
        <h1 className="text-lg font-semibold text-gray-900">Agent Scorecard</h1>
        <button onClick={load} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg"><RefreshCw className="w-4 h-4" /></button>
      </div>

      {/* Summary cards */}
      <div className="px-6 py-4 grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Agents" value={String(stats.length)} icon={<Users className="w-5 h-5 text-blue-600" />} />
        <StatCard
          label="Total Revenue"
          value={formatCurrency(stats.reduce((s, a) => s + a.totalRevenue, 0))}
          icon={<TrendingUp className="w-5 h-5 text-green-600" />}
        />
        <StatCard
          label="Overdue Follow-ups"
          value={String(stats.reduce((s, a) => s + a.overdueCount, 0))}
          icon={<AlertTriangle className="w-5 h-5 text-red-500" />}
        />
        <StatCard
          label="Avg Compliance"
          value={`${(stats.reduce((s, a) => s + a.followUpCompliance, 0) / Math.max(stats.length, 1)).toFixed(0)}%`}
          icon={<CheckCircle2 className="w-5 h-5 text-emerald-600" />}
        />
      </div>

      {/* Agent table */}
      <div className="flex-1 overflow-auto px-6 pb-6">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-gray-500 border-b">
              <th className="pb-2 font-medium">Agent</th>
              <th className="pb-2 font-medium text-right">Current</th>
              <th className="pb-2 font-medium text-right">Pipeline</th>
              <th className="pb-2 font-medium text-right">Aspirational</th>
              <th className="pb-2 font-medium text-right">Overdue</th>
              <th className="pb-2 font-medium text-right">Compliance</th>
              <th className="pb-2 font-medium text-right">Conversion</th>
              <th className="pb-2 font-medium text-right">Revenue</th>
              <th className="pb-2 font-medium text-right">Margin %</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {stats.map(agent => (
              <tr key={agent.name} className="hover:bg-gray-50">
                <td className="py-3 pr-4 font-medium text-gray-900">{agent.name}</td>
                <td className="py-3 pr-4 text-right text-gray-700">{agent.currentCount}</td>
                <td className="py-3 pr-4 text-right text-gray-700">{agent.pipelineCount}</td>
                <td className="py-3 pr-4 text-right text-gray-700">{agent.aspirationalCount}</td>
                <td className="py-3 pr-4 text-right">
                  <span className={agent.overdueCount > 0 ? 'text-red-600 font-semibold' : 'text-gray-500'}>
                    {agent.overdueCount}
                  </span>
                </td>
                <td className="py-3 pr-4 text-right">
                  <ComplianceBar value={agent.followUpCompliance} />
                </td>
                <td className="py-3 pr-4 text-right text-gray-700">{agent.conversionRate.toFixed(0)}%</td>
                <td className="py-3 pr-4 text-right font-medium text-emerald-700">{formatCurrency(agent.totalRevenue)}</td>
                <td className="py-3 text-right text-gray-700">{agent.avgMarginPct.toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function StatCard({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border p-4 flex items-center gap-3">
      <div className="shrink-0">{icon}</div>
      <div>
        <p className="text-lg font-bold text-gray-900">{value}</p>
        <p className="text-xs text-gray-500">{label}</p>
      </div>
    </div>
  )
}

function ComplianceBar({ value }: { value: number }) {
  const color = value >= 80 ? 'bg-green-500' : value >= 50 ? 'bg-amber-400' : 'bg-red-500'
  return (
    <div className="flex items-center gap-2 justify-end">
      <span className="text-xs text-gray-600">{value.toFixed(0)}%</span>
      <div className="w-16 bg-gray-200 rounded-full h-1.5">
        <div className={`${color} h-1.5 rounded-full`} style={{ width: `${value}%` }} />
      </div>
    </div>
  )
}
