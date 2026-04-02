'use client'
import { useState } from 'react'
import { Campaign, Prospect } from '@/lib/types'
import { formatDate, formatCurrency, cn } from '@/lib/utils'
import { PriorityBadge, SectorBadge, FollowUpBadge, ModeBadge } from './Badge'
import { X, Send, Calendar, MessageSquare, Edit3, ArrowUpCircle } from 'lucide-react'
import EmailComposer from './EmailComposer'

type Row = Campaign | Prospect

interface Props {
  row: Row
  onClose: () => void
  onUpdate: (fields: Record<string, string>) => Promise<void>
  onComment: (comment: string) => Promise<void>
  onPromote?: () => Promise<void>
  isManager: boolean
}

export default function CampaignDetail({ row, onClose, onUpdate, onComment, onPromote, isManager }: Props) {
  const [editing, setEditing] = useState(false)
  const [action, setAction] = useState(row.action)
  const [followup, setFollowup] = useState(row.followup ? formatDate(row.followup) : '')
  const [status, setStatus] = useState(row.status)
  const [comment, setComment] = useState('')
  const [showEmail, setShowEmail] = useState(false)
  const [saving, setSaving] = useState(false)
  const [commenting, setCommenting] = useState(false)

  const isCampaign = row.sheetType !== 'aspirational'

  async function handleSave() {
    setSaving(true)
    await onUpdate({ action, followup, status })
    setSaving(false)
    setEditing(false)
  }

  async function handleComment() {
    if (!comment.trim()) return
    setCommenting(true)
    await onComment(comment)
    setComment('')
    setCommenting(false)
  }

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/30 z-40" onClick={onClose} />

      {/* Panel */}
      <div className="fixed right-0 top-0 h-full w-full max-w-xl bg-white shadow-2xl z-50 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b bg-gray-50">
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-semibold text-gray-900 truncate">{row.name}</h2>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              <PriorityBadge priority={row.priority} />
              <SectorBadge sector={row.sector} />
              <ModeBadge mode={row.mode} />
              <FollowUpBadge status={row.followUpStatus} daysOverdue={row.daysOverdue} />
            </div>
          </div>
          <button onClick={onClose} className="ml-3 text-gray-400 hover:text-gray-600 shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">

          {/* Key info */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <Info label="Location" value={row.location} />
            <Info label="POC" value={row.poc || '—'} />
            <Info label="Sales Owner" value={row.salesPOC} />
            {isCampaign && <Info label="Ops Owner" value={(row as Campaign).opsPOC} />}
            {isCampaign && <Info label="MMP" value={(row as Campaign).mmp} />}
            {'geo' in row && <Info label="Geography" value={(row as Prospect).geo} />}
            {'reviewsAndDownloads' in row && (
              <Info label="Reviews / Downloads" value={(row as Prospect).reviewsAndDownloads || '—'} />
            )}
          </div>

          {/* Revenue (campaigns only) */}
          {isCampaign && (
            <div className="bg-gray-50 rounded-lg p-4 grid grid-cols-3 gap-3 text-center">
              <Stat label="Revenue" value={formatCurrency((row as Campaign).revenueLast)} color="text-green-700" />
              <Stat label="Cost" value={formatCurrency((row as Campaign).costingLast)} color="text-red-600" />
              <Stat label="Margin %" value={`${(row as Campaign).marginPct.toFixed(1)}%`} color="text-blue-700" />
            </div>
          )}

          {/* Onboarded */}
          {isCampaign && (row as Campaign).onboarded && (
            <Detail label="Onboarding" value={(row as Campaign).onboarded} />
          )}

          {/* Details / Progress */}
          <Detail label="Progress / Notes" value={row.details || '—'} mono />

          {/* Editable fields */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Follow-up & Action</span>
              <button
                onClick={() => setEditing(!editing)}
                className="flex items-center gap-1 text-xs text-blue-600 hover:underline"
              >
                <Edit3 className="w-3 h-3" /> {editing ? 'Cancel' : 'Edit'}
              </button>
            </div>

            {editing ? (
              <div className="space-y-2">
                <input
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Status"
                  value={status}
                  onChange={e => setStatus(e.target.value)}
                />
                <textarea
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  rows={2}
                  placeholder="Next action"
                  value={action}
                  onChange={e => setAction(e.target.value)}
                />
                <input
                  type="text"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Follow-up date (DD/MM/YY)"
                  value={followup}
                  onChange={e => setFollowup(e.target.value)}
                />
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="w-full bg-blue-600 text-white rounded-lg py-2 text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <Info label="Status" value={row.status || '—'} />
                <Info label="Next Action" value={row.action || '—'} />
                <Info label="Follow-up Date" value={formatDate(row.followup)} />
              </div>
            )}
          </div>

          {/* Comment box */}
          <div className="space-y-2">
            <span className="text-sm font-medium text-gray-700 flex items-center gap-1">
              <MessageSquare className="w-4 h-4" /> Add comment
            </span>
            <textarea
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              rows={2}
              placeholder="Add a note…"
              value={comment}
              onChange={e => setComment(e.target.value)}
            />
            <button
              onClick={handleComment}
              disabled={!comment.trim() || commenting}
              className="bg-gray-800 text-white rounded-lg px-4 py-1.5 text-sm font-medium hover:bg-gray-900 disabled:opacity-40"
            >
              {commenting ? 'Posting…' : 'Post comment'}
            </button>
          </div>
        </div>

        {/* Footer actions */}
        <div className="border-t px-6 py-3 flex gap-2 flex-wrap">
          <button
            onClick={() => setShowEmail(true)}
            className="flex items-center gap-1.5 bg-blue-600 text-white px-3 py-2 rounded-lg text-sm hover:bg-blue-700"
          >
            <Send className="w-4 h-4" /> Email Client
          </button>

          {row.sheetType === 'aspirational' && onPromote && (
            <button
              onClick={onPromote}
              className="flex items-center gap-1.5 bg-green-600 text-white px-3 py-2 rounded-lg text-sm hover:bg-green-700"
            >
              <ArrowUpCircle className="w-4 h-4" /> Move to Pipeline
            </button>
          )}
        </div>
      </div>

      {showEmail && (
        <EmailComposer
          toEmail=""
          toName={row.poc}
          subject={`Re: ${row.name}`}
          onClose={() => setShowEmail(false)}
        />
      )}
    </>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-400 mb-0.5">{label}</p>
      <p className="text-sm text-gray-800">{value || '—'}</p>
    </div>
  )
}

function Detail({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className={cn('text-sm text-gray-700 whitespace-pre-wrap bg-gray-50 rounded-lg p-3', mono && 'font-mono text-xs')}>
        {value}
      </p>
    </div>
  )
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div>
      <p className={cn('text-base font-bold', color)}>{value}</p>
      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
    </div>
  )
}
