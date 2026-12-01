import { type ProviderResult, type UnsplashFilters, type UnsplashResult } from '../../types.js'
import { Provider, type Resolver } from './Provider.js'

const UTMParams = 'utm_source=rubixstudios-payload-media&utm_medium=referral'
const UNSPLASH_ORIGIN = 'https://api.unsplash.com'
const DOWNLOAD_PATH = /^\/photos\/[a-zA-Z0-9_-]+\/download$/

export class InvalidError extends Error {
  constructor() {
    super('Invalid Unsplash download URL')

    this.name = 'InvalidDownloadUrlError'
  }
}

export class Unsplash extends Provider {
  constructor(apiKey: Resolver) {
    super('unsplash', 'Unsplash', 'https://unsplash.com', apiKey)
  }

  override getFetchBaseUrl(): string {
    return UNSPLASH_ORIGIN
  }

  override getFetchHeaders(): Record<string, string> {
    return {
      Authorization: `Client-ID ${this.getApiKey()}`,
    }
  }

  override async getFeatured(filters?: UnsplashFilters): Promise<unknown> {
    if (filters?.color || filters?.orientation) {
      const params = new URLSearchParams({
        per_page: String(this.getFetchLimit()),
        query: 'featured',
      })

      if (filters?.color) {
        params.set('color', filters.color)
      }

      if (filters?.orientation) {
        params.set('orientation', filters.orientation)
      }

      const data = await this.fetch('GET', `/search/photos?${params.toString()}`)

      return {
        images: this.formatResults((data as { results: UnsplashResult[] }).results),
        countOfImages: null,
        countOfPages: null,
      }
    }

    const data = await this.fetch(
      'GET',
      `/photos/random?featured=true&count=${this.getFetchLimit()}`
    )

    return {
      images: this.formatResults(data as UnsplashResult[]),
      countOfImages: null,
      countOfPages: null,
    }
  }

  override async getSearch(
    query: string,
    page: number,
    filters?: UnsplashFilters
  ): Promise<unknown> {
    const params = new URLSearchParams({
      per_page: String(this.getFetchLimit()),
      page: String(page),
      query,
    })

    if (filters?.color) {
      params.set('color', filters.color)
    }

    if (filters?.orientation) {
      params.set('orientation', filters.orientation)
    }

    const data = (await this.fetch('GET', `/search/photos?${params.toString()}`)) as {
      results: UnsplashResult[]
      total: number
      total_pages: number
    }

    return {
      images: this.formatResults(data.results),
      totalImages: data.total,
      totalPages: Math.min(data.total_pages, 100),
    }
  }

  override async trackDownload(url: string): Promise<null> {
    if (typeof url !== 'string' || url.length > 4096 || !URL.canParse(url)) {
      throw new InvalidError()
    }

    const downloadUrl = new URL(url)

    if (
      downloadUrl.origin !== UNSPLASH_ORIGIN ||
      downloadUrl.username ||
      downloadUrl.password ||
      downloadUrl.hash ||
      !DOWNLOAD_PATH.test(downloadUrl.pathname)
    ) {
      throw new InvalidError()
    }

    await this.fetch('GET', downloadUrl.href)

    return null
  }

  override formatResults(data: UnsplashResult[]): ProviderResult[] {
    return data.map((image) => {
      return {
        id: image.id,
        alt: image.alt_description || '',
        width: image.width,
        height: image.height,
        color: image.color,
        likes: image.likes,
        avatar: image.user?.profile_image?.medium ?? undefined,
        urls: {
          view: image.urls?.thumb,
          original: image.urls?.full,
          download: `${image.links?.download}?${UTMParams}`,
          downloadLocation: image.links.download_location,
        },
        attribution: {
          name: image.user?.name,
          sourceUrl: image.links?.html,
          link: `${image.user?.links?.html}?${UTMParams}`,
        },
      }
    })
  }
}
