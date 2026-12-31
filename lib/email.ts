import { Resend } from 'resend'

type EmailMessage = {
  to: string
  subject: string
  html: string
  text?: string
  replyTo?: string
}

export function requireEmailConfiguration() {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  const from = process.env.RESEND_FROM_EMAIL?.trim()
  if (!apiKey || !from) {
    throw new Error('Missing RESEND_API_KEY or RESEND_FROM_EMAIL')
  }
  return { apiKey, from }
}

// Server-side only. Never log the API key, email body or password-reset links.
export async function sendEmail(message: EmailMessage) {
  const { apiKey, from } = requireEmailConfiguration()
  const resend = new Resend(apiKey)
  const { data, error } = await resend.emails.send({ ...message, from })
  if (error) {
    // Resend may return an error without throwing. Do not report false success.
    throw new Error(`Email delivery rejected by Resend (${error.name})`)
  }
  if (!data?.id) throw new Error('Resend did not return an email ID')
  return data.id
}
