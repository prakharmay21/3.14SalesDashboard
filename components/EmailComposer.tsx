'use client'
import { useState } from 'react'
import { X, Send } from 'lucide-react'

interface Props {
  toEmail: string
  toName: string
  subject: string
  onClose: () => void
  onSent?: () => void
}

export default function EmailComposer({ toEmail, toName, subject, onClose, onSent }: Props) {
  const [to, setTo] = useState(toEmail)
  const [subj, setSubj] = useState(subject)
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  async function handleSend() {
    if (!to.trim() || !subj.trim() || !body.trim()) {
      setError('Please fill in To, Subject, and message body.')
      return
    }
    setSending(true)
    setError('')
    try {
      const res = await fetch('/api/gmail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to, subject: subj, body }),
      })
      if (!res.ok) throw new Error('Send failed')
      setSent(true)
      onSent?.()
      setTimeout(onClose, 1500)
    } catch {
      setError('Failed to send email. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-50" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg">
          <div className="flex items-center justify-between px-5 py-4 border-b">
            <h3 className="font-semibold text-gray-900">Compose Email</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
          </div>

          {sent ? (
            <div className="px-5 py-10 text-center">
              <div className="text-green-600 text-4xl mb-2">✓</div>
              <p className="text-gray-700 font-medium">Email sent successfully!</p>
            </div>
          ) : (
            <div className="px-5 py-4 space-y-3">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">To</label>
                <input
                  type="email"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={to}
                  onChange={e => setTo(e.target.value)}
                  placeholder="recipient@email.com"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Subject</label>
                <input
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={subj}
                  onChange={e => setSubj(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Message</label>
                <textarea
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  rows={6}
                  value={body}
                  onChange={e => setBody(e.target.value)}
                  placeholder={`Hi ${toName || 'there'},\n\n`}
                />
              </div>
              {error && <p className="text-red-500 text-xs">{error}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">
                  Cancel
                </button>
                <button
                  onClick={handleSend}
                  disabled={sending}
                  className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  {sending ? 'Sending…' : 'Send'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
