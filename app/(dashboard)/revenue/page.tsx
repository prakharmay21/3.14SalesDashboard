'use client'
import { useEffect, useState } from 'react'
import { Campaign } from '@/lib/types'
import { formatCurrency } from '@/lib/utils'
import { useSession } from 'next-auth/react'
import { RefreshCw, TrendingUp, TrendingDown, DollarSign, Percent } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts'

const COLORS = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#ec4899','#84cc16']

export default function RevenuePage() {
  const { data: session } = useSession()
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)

  const isManager = (session as any)?.role === 'manager'

  async function load() {
    setLoading(true)
    const res = await fetch('/api/sheets')
    const json = await res.json()
    setCampaigns(json.current ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  if (!isManager && session) {
    return <div className="flex-1 flex items-center justify-center"><p className="text-gray-500">Manager access required.</p></div>
  }

  if (loading) return <div className="flex-1 flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>

  const totalRevenue = campaigns.reduce((s, c) => s + c.revenueLast, 0)
  const totalCost = campaigns.reduce((s, c) => s + c.costingLast, 0)
  const totalMargin = totalRevenue - totalCost
  const avgMarginPct = totalRevenue > 0 ? (totalMargin / totalRevenue) * 100 : 0

  // Revenue by agent
  const agentMap: Record<string, number> = {}
  campaigns.forEach(c => {
    agentMap[c.salesPOC] = (agentMap[c.salesPOC] ?? 0) + c.revenueLast
  })
  const agentData = Object.entries(agentMap)
    .map(([name, revenue]) => ({ name, revenue }))
    .sort((a, b) => b.revenue - a.revenue)

  // Revenue by sector
  const sectorMap: Record<string, number> = {}
  campaigns.forEach(c => {
    sectorMap[c.sector || 'Other'] = (sectorMap[c.sector || 'Other'] ?? 0) + c.revenueLast
  })
  const sectorData = Object.entries(sectorMap).map(([name, value]) => ({ name, value }))

  // Top clients
  const topClients = [...campaigns]
    .sort((a, b) => b.revenueLast - a.revenueLast)
    .slice(0, 10)

  return (
    <div className="h-full flex flex-col overflow-auto">
      <div className="flex items-center justify-between px-6 py-4 border-b bg-white sticky top-0 z-10">
        <h1 className="text-lg font-semibold text-gray-900">Revenue Dashboard</h1>
        <button onClick={load} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg"><RefreshCw className="w-4 h-4" /></button>
      </div>

      <div className="px-6 py-4 space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <KPICard label="Total Revenue" value={formatCurrency(totalRevenue)} sub="This month" icon={<DollarSign className="w-5 h-5 text-green-600" />} color="text-green-700" />
          <KPICard label="Total Cost" value={formatCurrency(totalCost)} sub="This month" icon={<TrendingDown className="w-5 h-5 text-red-500" />} color="text-red-600" />
          <KPICard label="Gross Margin" value={formatCurrency(totalMargin)} sub="Revenue - Cost" icon={<TrendingUp className="w-5 h-5 text-blue-600" />} color="text-blue-700" />
          <KPICard label="Avg Margin %" value={`${avgMarginPct.toFixed(1)}%`} sub="Across all campaigns" icon={<Percent className="w-5 h-5 text-purple-600" />} color="text-purple-700" />
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Revenue by agent */}
          <div className="bg-white rounded-xl border p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Revenue by Agent</h2>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={agentData} margin={{ left: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={v => formatCurrency(v)} tick={{ fontSize: 10 }} width={70} />
                <Tooltip formatter={(v: any) => formatCurrency(Number(v))} />
                <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Revenue by sector */}
          <div className="bg-white rounded-xl border p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Revenue by Sector</h2>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={sectorData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ percent }: { percent?: number }) => `${((percent ?? 0) * 100).toFixed(0)}%`}>
                  {sectorData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: any) => formatCurrency(Number(v))} />
                <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top clients table */}
        <div className="bg-white rounded-xl border">
          <div className="px-5 py-3 border-b">
            <h2 className="text-sm font-semibold text-gray-700">Top Clients by Revenue</h2>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-500 border-b">
                <th className="px-5 pb-2 pt-3 font-medium">#</th>
                <th className="pb-2 pt-3 font-medium">Client</th>
                <th className="pb-2 pt-3 font-medium">Agent</th>
                <th className="pb-2 pt-3 font-medium">Mode</th>
                <th className="pb-2 pt-3 font-medium text-right pr-5">Revenue</th>
                <th className="pb-2 pt-3 font-medium text-right pr-5">Cost</th>
                <th className="pb-2 pt-3 font-medium text-right pr-5">Margin %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {topClients.map((c, i) => (
                <tr key={c.rowIndex} className="hover:bg-gray-50">
                  <td className="px-5 py-3 text-gray-400 text-xs">{i + 1}</td>
                  <td className="py-3 pr-4">
                    <p className="font-medium text-gray-900">{c.name}</p>
                    <p className="text-xs text-gray-400">{c.sector}</p>
                  </td>
                  <td className="py-3 pr-4 text-gray-600">{c.salesPOC}</td>
                  <td className="py-3 pr-4 text-gray-600">{c.mode}</td>
                  <td className="py-3 pr-5 text-right font-medium text-emerald-700">{formatCurrency(c.revenueLast)}</td>
                  <td className="py-3 pr-5 text-right text-gray-600">{formatCurrency(c.costingLast)}</td>
                  <td className="py-3 pr-5 text-right">
                    <span className={c.marginPct >= 50 ? 'text-green-700 font-semibold' : c.marginPct >= 20 ? 'text-amber-600' : 'text-red-600'}>
                      {c.marginPct.toFixed(1)}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function KPICard({ label, value, sub, icon, color }: { label: string; value: string; sub: string; icon: React.ReactNode; color: string }) {
  return (
    <div className="bg-white rounded-xl border p-4">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs text-gray-500">{label}</p>
        {icon}
      </div>
      <p className={`text-xl font-bold ${color}`}>{value}</p>
      <p className="text-xs text-gray-400 mt-0.5">{sub}</p>
    </div>
  )
}
