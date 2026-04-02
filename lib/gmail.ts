import { google } from 'googleapis'

function getGmailClient(accessToken: string) {
  const auth = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  )
  auth.setCredentials({ access_token: accessToken })
  return google.gmail({ version: 'v1', auth })
}

export interface SendEmailParams {
  accessToken: string
  to: string
  subject: string
  body: string
  campaignName?: string
  senderName?: string
}

function encodeEmail(params: SendEmailParams): string {
  const { to, subject, body, senderName } = params
  const fromHeader = senderName ? `From: ${senderName}\r\n` : ''
  const message = [
    fromHeader,
    `To: ${to}\r\n`,
    `Subject: ${subject}\r\n`,
    'Content-Type: text/plain; charset=UTF-8\r\n',
    '\r\n',
    body,
  ].join('')

  return Buffer.from(message)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

export async function sendEmail(params: SendEmailParams): Promise<string> {
  const gmail = getGmailClient(params.accessToken)
  const raw = encodeEmail(params)

  const response = await gmail.users.messages.send({
    userId: 'me',
    requestBody: { raw },
  })

  return response.data.id ?? ''
}

export async function getRecentEmails(accessToken: string, query: string, maxResults = 10) {
  const gmail = getGmailClient(accessToken)

  const list = await gmail.users.messages.list({
    userId: 'me',
    q: query,
    maxResults,
  })

  if (!list.data.messages?.length) return []

  const emails = await Promise.all(
    list.data.messages.map(async (msg) => {
      const detail = await gmail.users.messages.get({
        userId: 'me',
        id: msg.id!,
        format: 'metadata',
        metadataHeaders: ['From', 'To', 'Subject', 'Date'],
      })
      const headers = detail.data.payload?.headers ?? []
      const get = (name: string) => headers.find(h => h.name === name)?.value ?? ''
      return {
        id: msg.id,
        from: get('From'),
        to: get('To'),
        subject: get('Subject'),
        date: get('Date'),
        snippet: detail.data.snippet ?? '',
      }
    })
  )

  return emails
}
