import { google } from 'googleapis'
import { CalendarEvent } from './types'

function getCalendarClient(accessToken: string) {
  const auth = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  )
  auth.setCredentials({ access_token: accessToken })
  return google.calendar({ version: 'v3', auth })
}

export async function fetchUpcomingEvents(
  accessToken: string,
  daysAhead = 30
): Promise<CalendarEvent[]> {
  const calendar = getCalendarClient(accessToken)

  const timeMin = new Date().toISOString()
  const timeMax = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString()

  const response = await calendar.events.list({
    calendarId: 'primary',
    timeMin,
    timeMax,
    singleEvents: true,
    orderBy: 'startTime',
    maxResults: 100,
  })

  const events = response.data.items ?? []

  return events
    .filter(e => e.start?.dateTime || e.start?.date)
    .map(e => ({
      id: e.id ?? '',
      title: e.summary ?? '(No title)',
      start: new Date(e.start?.dateTime ?? e.start?.date ?? ''),
      end: new Date(e.end?.dateTime ?? e.end?.date ?? ''),
      description: e.description ?? undefined,
      attendees: (e.attendees ?? []).map(a => a.email ?? '').filter(Boolean),
      meetLink: e.hangoutLink ?? undefined,
      linkedCampaign: undefined, // will be matched in UI layer
    }))
}

export async function createFollowUpEvent(
  accessToken: string,
  params: {
    title: string
    date: Date
    description?: string
    attendeeEmails?: string[]
  }
): Promise<string> {
  const calendar = getCalendarClient(accessToken)

  const start = new Date(params.date)
  start.setHours(10, 0, 0, 0) // default 10am
  const end = new Date(start)
  end.setHours(10, 30, 0, 0) // 30 min slot

  const response = await calendar.events.insert({
    calendarId: 'primary',
    requestBody: {
      summary: params.title,
      description: params.description,
      start: { dateTime: start.toISOString(), timeZone: 'Asia/Kolkata' },
      end: { dateTime: end.toISOString(), timeZone: 'Asia/Kolkata' },
      attendees: params.attendeeEmails?.map(email => ({ email })),
      conferenceData: {
        createRequest: { requestId: Math.random().toString(36).slice(2) },
      },
    },
    conferenceDataVersion: 1,
  })

  return response.data.id ?? ''
}
