import { randomUUID } from 'node:crypto'
import { type Payload } from 'payload'

import { ProviderError } from '../../endpoints/handler/Provider.js'
import { type OpenverseConfig, type OpenverseStatus } from '../../types.js'
import { type Credentials } from './encryption.js'
import {
  configuredCredentials,
  getRecord,
  loadCredentials,
  persistCredentials,
  reserveRegistration,
} from './storage.js'

const origin = 'https://api.openverse.org'

export const openverseFetch = async (path: string, init: RequestInit = {}) => {
  const url = new URL(path, origin)

  if (url.origin !== origin || url.username || url.password || !url.pathname.startsWith('/v1/')) {
    throw new Error('Invalid Openverse API URL')
  }

  const response = await fetch(url, {
    ...init,
    redirect: 'error',
    signal: AbortSignal.timeout(15_000),
  })

  if (!response.ok) {
    throw new ProviderError(response.status, response.headers.get('retry-after'))
  }

  return response.json() as Promise<unknown>
}

const object = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid Openverse response')
  }

  return value as Record<string, unknown>
}

const parseCredentials = (data: unknown): Credentials => {
  const value = object(data)

  if (
    typeof value.client_id !== 'string' ||
    !value.client_id ||
    typeof value.client_secret !== 'string' ||
    !value.client_secret
  ) {
    throw new Error('Invalid Openverse registration response')
  }

  return {
    clientId: value.client_id,
    clientSecret: value.client_secret,
  }
}

type Token = {
  value: string
  expiresAt: number
}

export class OpenverseAuth {
  private token?: Token
  private pending?: Promise<Token | undefined>

  constructor(
    private readonly payload: Payload,
    private readonly options: OpenverseConfig
  ) {}

  async status(): Promise<OpenverseStatus> {
    if (configuredCredentials(this.options)) {
      return 'configured'
    }

    const record = await getRecord(this.payload)

    if (!record) {
      return 'anonymous'
    }

    if (record.status !== 'registered') {
      return 'registration-incomplete'
    }

    await loadCredentials(this.payload, this.options)

    return 'registered'
  }

  async register(email: string, userId: string): Promise<OpenverseStatus> {
    if (configuredCredentials(this.options)) {
      return 'configured'
    }

    const status = await this.status()

    if (status !== 'anonymous') {
      return status
    }

    if (!(this.options.encryptionSecret ?? this.payload.config.secret)?.trim()) {
      throw new Error('Missing credential encryption secret')
    }

    let reservation: Awaited<ReturnType<typeof reserveRegistration>>

    try {
      reservation = await reserveRegistration(this.payload, userId)
    } catch (error) {
      const existing = await this.status()

      if (existing !== 'anonymous') {
        return existing
      }

      throw error
    }

    const credentials = parseCredentials(
      await openverseFetch('/v1/auth_tokens/register/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: `payload-media-${randomUUID()}`,
          description: 'Media discovery in Payload CMS',
          email,
        }),
      })
    )

    await persistCredentials(this.payload, this.options, reservation.id, credentials)

    this.token = undefined

    return 'registered'
  }

  private async issue(): Promise<Token | undefined> {
    const credentials = await loadCredentials(this.payload, this.options)

    if (!credentials) {
      return undefined
    }

    const data = object(
      await openverseFetch('/v1/auth_tokens/token/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: credentials.clientId,
          client_secret: credentials.clientSecret,
        }),
      })
    )

    if (
      typeof data.access_token !== 'string' ||
      !data.access_token ||
      typeof data.expires_in !== 'number' ||
      !Number.isFinite(data.expires_in) ||
      data.expires_in <= 0 ||
      (typeof data.token_type === 'string' && data.token_type.toLowerCase() !== 'bearer')
    ) {
      throw new Error('Invalid Openverse token response')
    }

    const lifetime = data.expires_in * 1000

    return {
      value: data.access_token,
      expiresAt: Date.now() + lifetime - Math.min(60_000, lifetime / 10),
    }
  }

  async getToken(rejected?: string): Promise<string | undefined> {
    if (rejected && this.token?.value === rejected) {
      this.token = undefined
    }

    if (this.token && this.token.expiresAt > Date.now()) {
      return this.token.value
    }

    if (!this.pending) {
      this.pending = this.issue()
        .then((token) => {
          this.token = token

          return token
        })
        .finally(() => {
          this.pending = undefined
        })
    }

    return (await this.pending)?.value
  }
}
