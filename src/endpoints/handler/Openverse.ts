import { type OpenverseAuth, openverseFetch } from '../../lib/openverse/auth.js'
import {
  type OpenverseFilters,
  type OpenverseResponse,
  type OpenverseResult,
  type ProviderResult,
} from '../../types.js'
import { Provider, ProviderError } from './Provider.js'

const httpsUrl = (value: unknown): string | undefined => {
  if (typeof value !== 'string' || !URL.canParse(value)) {
    return undefined
  }

  const url = new URL(value)

  if (url.protocol !== 'https:' || url.username || url.password) {
    return undefined
  }

  return url.href
}

export class Openverse extends Provider {
  constructor(readonly auth: OpenverseAuth) {
    super('openverse', 'Openverse', 'https://openverse.org')
  }

  override get isConfigured() {
    return true
  }

  override getFetchLimit() {
    return 20
  }

  override getFeatured(filters?: OpenverseFilters) {
    return this.getSearch('nature', 1, filters)
  }

  override async getSearch(query: string, page: number, filters?: OpenverseFilters) {
    const params = new URLSearchParams({
      q: query || 'nature',
      page: String(page),
      page_size: String(this.getFetchLimit()),
      mature: 'false',
    })

    switch (filters?.usage) {
      case 'commercial':
        params.set('license_type', 'commercial')
        break

      case 'modification':
        params.set('license_type', 'modification')
        break

      case 'commercial-modification':
        params.set('license', 'cc0,pdm,by,by-sa')
        break
    }

    const path = `/v1/images/?${params}`

    const request = (token?: string) => {
      return openverseFetch(path, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
    }

    const token = await this.auth.getToken()

    let result: unknown

    try {
      result = await request(token)
    } catch (error) {
      if (!(error instanceof ProviderError) || error.status !== 401 || !token) {
        throw error
      }

      result = await request(await this.auth.getToken(token))
    }

    const data = result as OpenverseResponse

    if (
      !data ||
      !Array.isArray(data.results) ||
      !Number.isFinite(data.page_count) ||
      !Number.isFinite(data.result_count)
    ) {
      throw new Error('Invalid Openverse search response')
    }

    return {
      images: this.formatResults(data.results),
      totalImages: data.result_count,
      totalPages: Math.min(data.page_count, 100),
    }
  }

  override formatResults(data: OpenverseResult[]): ProviderResult[] {
    const results: ProviderResult[] = []

    for (const image of data) {
      if (!image || typeof image.id !== 'string') {
        continue
      }

      const original = httpsUrl(image.url)
      const view = httpsUrl(image.thumbnail)

      if (!original || !view) {
        continue
      }

      const landing =
        httpsUrl(image.foreign_landing_url) ??
        `https://openverse.org/image/${encodeURIComponent(image.id)}`

      const creatorUrl = httpsUrl(image.creator_url)
      const licenseUrl = httpsUrl(image.license_url)
      const license = typeof image.license === 'string' ? image.license : undefined
      const licenseVersion =
        typeof image.license_version === 'string' ? image.license_version : undefined

      if (!license || !licenseUrl) {
        continue
      }

      results.push({
        id: image.id,
        alt: typeof image.title === 'string' ? image.title : '',
        width: typeof image.width === 'number' ? image.width : 0,
        height: typeof image.height === 'number' ? image.height : 0,
        color: '#ccc',
        urls: {
          original,
          view,
          download: landing,
        },
        attribution: {
          name:
            typeof image.creator === 'string' && image.creator ? image.creator : 'Unknown creator',
          link: creatorUrl ?? landing,
          sourceUrl: landing,
          license,
          licenseVersion,
          licenseUrl,
          text: typeof image.attribution === 'string' ? image.attribution : undefined,
          source: typeof image.source === 'string' ? image.source : undefined,
        },
      })
    }

    return results
  }
}
