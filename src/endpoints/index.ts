import { type Access, type Endpoint, type Payload } from 'payload'

import { isAdmin } from '../defaults.js'
import { OpenverseAuth } from '../lib/openverse/auth.js'
import {
  type OpenverseConfig,
  type OpenverseFilters,
  type ProviderConfig,
  type ProviderKey,
  type ProviderKeys,
  type ProviderOperation,
} from '../types.js'
import { getMediaType } from '../utils/getMediaType.js'
import { getProviders } from '../utils/getProviders.js'
import { requireAccess } from '../utils/requireAccess.js'
import { resolveProvider } from '../utils/resolveProvider.js'
import { ProviderError } from './handler/Provider.js'
import { InvalidError } from './handler/Unsplash.js'

type Request = Parameters<Endpoint['handler']>[0]
type Configured = NonNullable<ReturnType<typeof resolveProvider>>

type Options = {
  access: Access
  keys: ProviderKeys
  openverse?: OpenverseConfig
  rateLimit?: ProviderConfig['rateLimit']
}

class InvalidRequestError extends Error {}

const reply = (
  data: unknown,
  error: string | null = null,
  status = 200,
  retryAfter?: string | null
) => {
  const headers = new Headers({
    'Cache-Control': 'no-store',
  })

  if (retryAfter && retryAfter.length < 128 && !/[\r\n]/.test(retryAfter)) {
    headers.set('Retry-After', retryAfter)
  }

  return Response.json({ data, error }, { status, headers })
}

const failure = (error: unknown) => {
  if (error instanceof InvalidRequestError || error instanceof InvalidError) {
    return reply(null, error.message, 400)
  }

  if (error instanceof ProviderError && error.status === 429) {
    return reply(null, 'Provider rate limit exceeded. Try again later.', 429, error.retryAfter)
  }

  if (error instanceof Error && error.name === 'TimeoutError') {
    return reply(null, 'Provider request timed out.', 504)
  }

  return reply(null, 'Provider request failed.', 502)
}

const getText = (value: unknown, maxLength: number): string | undefined => {
  if (value === undefined) {
    return undefined
  }

  if (typeof value !== 'string' || value.length > maxLength) {
    throw new InvalidRequestError('Invalid request parameter.')
  }

  return value
}

const getPage = (value: unknown): number => {
  if (value === undefined) {
    return 1
  }

  if (typeof value !== 'number' && (typeof value !== 'string' || !/^[1-9]\d{0,2}$/.test(value))) {
    throw new InvalidRequestError('Invalid page.')
  }

  const page = Number(value)

  if (!Number.isInteger(page) || page < 1 || page > 100) {
    throw new InvalidRequestError('Invalid page.')
  }

  return page
}

const getFilters = (query: Request['query']) => {
  const media = getMediaType(query.media)

  if (query.media !== undefined && media === undefined) {
    throw new InvalidRequestError('Invalid media type.')
  }

  const usage = getText(query.usage, 32)

  if (
    usage !== undefined &&
    usage !== 'commercial' &&
    usage !== 'modification' &&
    usage !== 'commercial-modification'
  ) {
    throw new InvalidRequestError('Invalid licence filter.')
  }

  return {
    category: getText(query.category, 64),
    color: getText(query.color, 64),
    colors: getText(query.colors, 128),
    image_type: getText(query.image_type, 64),
    order: getText(query.order, 64),
    orientation: getText(query.orientation, 64),
    size: getText(query.size, 64),
    media,
    usage: usage as OpenverseFilters['usage'],
  }
}

const readBody = async (req: Request): Promise<Record<string, unknown>> => {
  if (
    req.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json' ||
    !req.body
  ) {
    throw new InvalidRequestError('Expected a JSON request body.')
  }

  const reader = req.body.getReader()
  const decoder = new TextDecoder()

  let text = ''
  let length = 0

  try {
    while (true) {
      const { done, value } = await reader.read()

      if (done) {
        break
      }

      length += value.byteLength

      if (length > 8192) {
        await reader.cancel()

        throw new InvalidRequestError('Request body is too large.')
      }

      text += decoder.decode(value, { stream: true })
    }

    text += decoder.decode()

    const data = JSON.parse(text)

    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new InvalidRequestError('Invalid JSON body.')
    }

    return data
  } catch {
    throw new InvalidRequestError('Invalid JSON body.')
  } finally {
    reader.releaseLock()
  }
}

export const createProviders = (options: Options): Endpoint[] => {
  const authByPayload = new WeakMap<Payload, OpenverseAuth>()

  const getAuth = (payload: Payload): OpenverseAuth | undefined => {
    if (!options.openverse) {
      return undefined
    }

    let auth = authByPayload.get(payload)

    if (!auth) {
      auth = new OpenverseAuth(payload, options.openverse)

      authByPayload.set(payload, auth)
    }

    return auth
  }

  const rateLimit = async (req: Request, provider: ProviderKey, operation: ProviderOperation) => {
    if (!options.rateLimit) {
      return undefined
    }

    try {
      if (await options.rateLimit({ req, provider, operation })) {
        return undefined
      }

      return reply(null, 'Too many requests. Try again later.', 429)
    } catch {
      return reply(null, 'Rate limiter unavailable.', 503)
    }
  }

  const authorized = async (req: Request) => {
    try {
      return await requireAccess(req, options.access)
    } catch {
      return reply(null, 'Access check failed.', 403)
    }
  }

  const withProvider = (
    operation: ProviderOperation,
    handler: (provider: Configured, req: Request) => Promise<unknown>
  ): Endpoint['handler'] => {
    return async (req) => {
      const denied = await authorized(req)

      if (denied) {
        return denied
      }

      const provider = resolveProvider(req, options.keys, getAuth(req.payload))

      if (!provider?.isConfigured) {
        return reply(null, 'Provider not configured.', 404)
      }

      if (provider.key === 'openverse' && req.query.media === 'video') {
        return reply(null, 'Openverse supports image search only.', 400)
      }

      const limited = await rateLimit(req, provider.key as ProviderKey, operation)

      if (limited) {
        return limited
      }

      try {
        return reply(await handler(provider, req))
      } catch (error) {
        return failure(error)
      }
    }
  }

  return [
    {
      path: '/providers',
      method: 'get',
      handler: async (req) => {
        const denied = await authorized(req)

        if (denied) {
          return denied
        }

        return reply(
          getProviders(options.keys, getAuth(req.payload)).map(({ name, key }) => {
            return { name, key }
          })
        )
      },
    },
    {
      path: '/providers/openverse/status',
      method: 'get',
      handler: async (req) => {
        const denied = await authorized(req)

        if (denied) {
          return denied
        }

        const auth = getAuth(req.payload)

        if (!auth) {
          return reply(null, 'Provider not configured.', 404)
        }

        try {
          const status = await auth.status()
          const email =
            isAdmin(req) && typeof req.user?.email === 'string' ? req.user.email : undefined

          return reply({
            status,
            canConnect: status === 'anonymous' && Boolean(email),
            email: status === 'anonymous' ? email : undefined,
          })
        } catch (error) {
          return failure(error)
        }
      },
    },
    {
      path: '/providers/openverse/connect',
      method: 'post',
      handler: async (req) => {
        const denied = await authorized(req)

        if (denied) {
          return denied
        }

        if (!isAdmin(req) || !req.user) {
          return reply(null, 'Administrator access required.', 403)
        }

        const auth = getAuth(req.payload)

        if (!auth) {
          return reply(null, 'Provider not configured.', 404)
        }

        const limited = await rateLimit(req, 'openverse', 'connect')

        if (limited) {
          return limited
        }

        try {
          const body = await readBody(req)

          if (body.confirm !== true) {
            throw new InvalidRequestError('Registration confirmation is required.')
          }

          const email = req.user.email

          if (typeof email !== 'string' || email.length > 254 || !email.includes('@')) {
            throw new InvalidRequestError('The signed-in administrator requires an email address.')
          }

          const status = await auth.register(email, String(req.user.id))

          return status === 'registration-incomplete'
            ? reply({ status }, 'Registration is incomplete. Contact an administrator.', 409)
            : reply({ status })
        } catch (error) {
          return failure(error)
        }
      },
    },
    {
      path: '/providers/:provider/featured',
      method: 'get',
      handler: withProvider('featured', (provider, req) => {
        return provider.getFeatured(getFilters(req.query))
      }),
    },
    {
      path: '/providers/:provider/search',
      method: 'get',
      handler: withProvider('search', (provider, req) => {
        return provider.getSearch(
          getText(req.query.query, 200) ?? '',
          getPage(req.query.page),
          getFilters(req.query)
        )
      }),
    },
    {
      path: '/providers/:provider/track-download',
      method: 'post',
      handler: withProvider('track-download', async (provider, req) => {
        if (provider.key !== 'unsplash') {
          throw new InvalidRequestError('Provider does not support download tracking.')
        }

        const body = await readBody(req)
        const url = getText(body.url, 4096)

        if (!url) {
          throw new InvalidRequestError('Invalid download URL.')
        }

        return provider.trackDownload(url)
      }),
    },
  ]
}
