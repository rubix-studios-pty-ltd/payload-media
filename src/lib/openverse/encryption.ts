import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto'

export type Credentials = {
  clientId: string
  clientSecret: string
}

const context = 'payload-media/openverse/credentials/v1'

const key = (secret: string) => {
  if (!secret.trim()) {
    throw new Error('Missing credential encryption secret')
  }

  return Buffer.from(hkdfSync('sha256', secret, 'payload-media', context, 32))
}

export const encryptCredentials = (credentials: Credentials, secret: string): string => {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(secret), iv)

  cipher.setAAD(Buffer.from(context))

  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(credentials), 'utf8'),
    cipher.final(),
  ])

  return JSON.stringify({
    version: 1,
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    ciphertext: ciphertext.toString('base64'),
  })
}

export const decryptCredentials = (stored: string, secret: string): Credentials => {
  const envelope = JSON.parse(stored)

  if (envelope.version !== 1) {
    throw new Error('Unsupported credential version')
  }

  const iv = Buffer.from(envelope.iv, 'base64')
  const tag = Buffer.from(envelope.tag, 'base64')

  if (iv.length !== 12 || tag.length !== 16) {
    throw new Error('Invalid credential envelope')
  }

  const decipher = createDecipheriv('aes-256-gcm', key(secret), iv, {
    authTagLength: 16,
  })

  decipher.setAAD(Buffer.from(context))
  decipher.setAuthTag(tag)

  const value = JSON.parse(
    Buffer.concat([
      decipher.update(Buffer.from(envelope.ciphertext, 'base64')),
      decipher.final(),
    ]).toString('utf8')
  )

  if (
    typeof value.clientId !== 'string' ||
    !value.clientId ||
    typeof value.clientSecret !== 'string' ||
    !value.clientSecret
  ) {
    throw new Error('Invalid stored credentials')
  }

  return {
    clientId: value.clientId,
    clientSecret: value.clientSecret,
  }
}
