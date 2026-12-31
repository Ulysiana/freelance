const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')

function load(file, overrides = {}, env = {}) {
  const exports = {}
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  }).outputText
  vm.runInNewContext(code, {
    exports, process: { env }, console: { error() {} }, URL,
    require: name => Object.hasOwn(overrides, name) ? overrides[name] : require(name),
  }, { filename: file })
  return exports
}

const env = { RESEND_API_KEY: 're_test_placeholder', RESEND_FROM_EMAIL: 'noreply@example.com' }
const message = { to: 'recipient@example.com', replyTo: 'visitor@example.net', subject: 'Test', html: '<p>Hello</p>' }

function mailer(result, config = env) {
  const calls = []
  class Resend {
    constructor(key) {
      calls.push({ key })
      this.emails = { send: async body => { calls.push(body); if (result instanceof Error) throw result; return result } }
    }
  }
  return { ...load('lib/email.ts', { resend: { Resend } }, config), calls }
}

test('requires server configuration without invoking the provider', async () => {
  for (const config of [{}, { RESEND_API_KEY: 'key' }, { ...env, RESEND_FROM_EMAIL: '  ' }]) {
    const m = mailer({}, config)
    await assert.rejects(m.sendEmail(message), /Missing RESEND/)
    assert.equal(m.calls.length, 0)
  }
})

test('uses configured sender and preserves visitor reply-to', async () => {
  const m = mailer({ data: { id: 'accepted-id' }, error: null })
  assert.equal(await m.sendEmail(message), 'accepted-id')
  assert.equal(m.calls[1].from, env.RESEND_FROM_EMAIL)
  assert.equal(m.calls[1].replyTo, message.replyTo)
  assert.equal(m.calls[1].to, message.to)
})

test('provider rejection, missing ID and network failure cannot become success', async () => {
  for (const result of [{ error: { name: 'validation_error', message: 'private details' } }, { data: {} }, new Error('network failure')]) {
    const m = mailer(result)
    await assert.rejects(m.sendEmail(message))
  }
})

const next = { NextResponse: { json: (body, options) => ({ body, status: options?.status ?? 200 }) } }
const validContact = { name: 'Visitor', email: 'visitor@example.net', message: 'Test message' }
function contact(sendEmail, limited = null) {
  return load('app/api/contact/route.ts', {
    'next/server': next, '@/lib/email': { sendEmail }, '@/lib/security': { rateLimit: () => limited },
  })
}

test('contact rejects invalid input, honeypots and rate limit without sending', async () => {
  let calls = 0
  const handler = contact(async () => { calls++ })
  assert.equal((await handler.POST({ json: async () => ({ ...validContact, email: 'bad' }) })).status, 400)
  assert.equal((await handler.POST({ json: async () => ({ ...validContact, company: 'bot' }) })).status, 200)
  assert.equal((await contact(async () => { calls++ }, { status: 429 }).POST({})).status, 429)
  assert.equal(calls, 0)
})

test('contact reports provider failure as 500 and accepted send as 200', async () => {
  const req = { json: async () => validContact }
  const failure = await contact(async () => { throw new Error('provider failed') }).POST(req)
  assert.equal(failure.status, 500)
  assert.equal(failure.body.ok, undefined)
  let sent
  const success = await contact(async m => { sent = m; return 'id' }).POST(req)
  assert.equal(success.status, 200)
  assert.equal(sent.replyTo, validContact.email)
})

test('invitation requiring email fails before database write when unconfigured', async () => {
  let created = 0
  const h = load('app/api/admin/invitations/route.ts', {
    'next/server': next,
    'next/headers': { cookies: async () => ({ get: () => ({ value: 'session' }) }) },
    '@/lib/db/users': { validateSession: async () => ({ id: 'admin', role: 'ADMIN' }) },
    '@/lib/db/prisma': { prisma: { invitation: { create: async () => { created++; return {} } } } },
    '@/lib/email': { requireEmailConfiguration: () => { throw new Error('missing key') } },
  })
  const result = await h.POST({ json: async () => ({ role: 'CLIENT', email: message.to, sendEmail: true }) })
  assert.equal(result.status, 503)
  assert.equal(created, 0)
})

test('password reset sends through new provider and propagates delivery failure', async () => {
  const request = { json: async () => ({ email: message.to }), nextUrl: { origin: 'https://example.com' } }
  for (const shouldFail of [false, true]) {
    let sent
    const h = load('app/api/auth/password-reset/request/route.ts', {
      'next/server': next,
      '@/lib/db/prisma': { prisma: { user: { findUnique: async () => ({ id: 'test', email: message.to, name: 'Test', passwordHash: 'placeholder' }) } } },
      '@/lib/password-reset': { createPasswordResetToken: () => 'test-only-token', PASSWORD_RESET_TOKEN_MAX_AGE_MS: 3600000 },
      '@/lib/security': { rateLimit: () => null },
      '@/lib/email': { sendEmail: async m => { sent = m; if (shouldFail) throw new Error('rejected'); return 'id' } },
    })
    const result = await h.POST(request)
    assert.equal(result.status, shouldFail ? 500 : 200)
    assert.equal(sent.to, message.to)
    assert.match(sent.text, /https:\/\/example.com\/mot-de-passe-oublie\/test-only-token/)
  }
})

test('invitation sends through new provider only when requested', async () => {
  for (const requested of [false, true]) {
    let sends = 0
    const h = load('app/api/admin/invitations/route.ts', {
      'next/server': next,
      'next/headers': { cookies: async () => ({ get: () => ({ value: 'session' }) }) },
      '@/lib/db/users': { validateSession: async () => ({ id: 'admin', role: 'ADMIN' }) },
      '@/lib/db/prisma': { prisma: { invitation: { create: async () => ({ id: 'invitation' }) } } },
      '@/lib/email': { requireEmailConfiguration() {}, sendEmail: async m => { sends++; assert.equal(m.to, message.to); return 'id' } },
    })
    const result = await h.POST({ json: async () => ({ role: 'CLIENT', email: message.to, sendEmail: requested }) })
    assert.equal(result.status, 200)
    assert.equal(sends, requested ? 1 : 0)
  }
})
