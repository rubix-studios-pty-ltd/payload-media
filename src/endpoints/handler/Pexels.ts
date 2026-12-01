import {
  type PexelsFilters,
  type PexelsResult,
  type PexelsVideo,
  type PexelsVideoResponse,
  type ProviderResult,
} from '../../types.js'
import { Provider, type Resolver } from './Provider.js'

export class Pexels extends Provider {
  constructor(apiKey: Resolver) {
    super('pexels', 'Pexels', 'https://www.pexels.com/', apiKey)
  }

  override getFetchBaseUrl(): string {
    return 'https://api.pexels.com'
  }

  override getFetchHeaders(): Record<string, string> {
    return {
      Authorization: this.getApiKey(),
    }
  }

  override async getFeatured(filters?: PexelsFilters): Promise<unknown> {
    if (filters?.media === 'video') {
      const data = await this.fetch('GET', `/videos/popular?per_page=${this.getFetchLimit()}`)

      return {
        images: this.formatVideoResults((data as PexelsVideoResponse).videos),
        totalImages: null,
        totalPages: null,
      }
    }

    if (filters?.color || filters?.orientation || filters?.size) {
      return this.getSearch('featured', 1, filters)
    }

    const data = await this.fetch('GET', `/v1/curated?per_page=${this.getFetchLimit()}`)

    return {
      images: this.formatResults((data as { photos: PexelsResult[] }).photos),
      totalImages: null,
      totalPages: null,
    }
  }

  override async getSearch(query: string, page: number, filters?: PexelsFilters): Promise<unknown> {
    const isVideo = filters?.media === 'video'

    const params = new URLSearchParams({
      query: query || 'featured',
      page: String(page),
      per_page: String(this.getFetchLimit()),
    })

    if (!isVideo && filters?.color) {
      params.set('color', filters.color)
    }

    if (filters?.size) {
      params.set('size', filters.size)
    }

    if (filters?.orientation) {
      params.set('orientation', filters.orientation)
    }

    const endpoint = isVideo ? '/videos/search' : '/v1/search'
    const data = await this.fetch('GET', `${endpoint}?${params.toString()}`)

    const totalResults = (data as { total_results: number }).total_results

    return {
      images: isVideo
        ? this.formatVideoResults((data as PexelsVideoResponse).videos)
        : this.formatResults((data as { photos: PexelsResult[] }).photos),
      totalImages: totalResults,
      totalPages: Math.min(Math.ceil(totalResults / this.getFetchLimit()), 100),
    }
  }

  formatVideoResults(data: PexelsVideo[]): ProviderResult[] {
    return data.map((video) => {
      const file =
        video.video_files.find((file) => {
          return file.quality === 'hd' && file.file_type === 'video/mp4'
        }) ??
        video.video_files.find((file) => {
          return file.file_type === 'video/mp4'
        })

      return {
        id: String(video.id),
        alt: video.url || '',
        width: file?.width || video.width || 0,
        height: file?.height || video.height || 0,
        color: '#000',
        urls: {
          view: video.image || '',
          original: file?.link || video.url || '',
          download: file?.link || video.url || '',
        },
        attribution: {
          name: video.user?.name || '',
          sourceUrl: video.url,
          link: video.user?.url || '',
        },
      }
    })
  }

  override formatResults(data: PexelsResult[]): ProviderResult[] {
    return data.map((image) => {
      return {
        id: image.id,
        alt: image.alt || '',
        width: image.width,
        height: image.height,
        color: image.avg_color,
        urls: {
          view: image.src.medium,
          original: image.src.original,
          download: image.url,
        },
        attribution: {
          name: image.photographer,
          sourceUrl: image.url,
          link: image.photographer_url,
        },
      }
    })
  }
}
