import { type Access, type PayloadRequest } from 'payload'

export type MediaType = 'image' | 'video'

export type MediaOption = {
  label: string
  value: MediaType
}

export const MediaOptions: MediaOption[] = [
  { label: 'Images', value: 'image' },
  { label: 'Videos', value: 'video' },
]

export type ProviderConfig = {
  access?: Access
  disabled?: boolean
  openverse?: boolean | OpenverseConfig
  collections?: string[]
  attribution?: boolean
  rateLimit?: (args: {
    req: PayloadRequest
    provider: ProviderKey
    operation: ProviderOperation
  }) => boolean | Promise<boolean>
  pexels?: string
  pixabay?: string
  unsplash?: string
}

export type ProviderKeys = {
  unsplash?: string
  pexels?: string
  pixabay?: string
}

export type ProviderKey = 'unsplash' | 'pexels' | 'pixabay' | 'openverse'

export type ProviderOperation = 'featured' | 'search' | 'track-download' | 'connect'

export type OpenverseConfig = {
  clientId?: string
  clientSecret?: string
  encryptionSecret?: string
}

export type OpenverseStatus = 'anonymous' | 'registered' | 'configured' | 'registration-incomplete'

export type OpenverseFilters = {
  usage?: 'commercial' | 'modification' | 'commercial-modification'
}

export type MediaAttribution = ProviderResult['attribution'] & {
  provider: ProviderKey
  id: string
  originalUrl: string
}

export type ProviderOption = {
  label: string
  value: ProviderKey
}

export type ProviderFilters =
  | { provider: 'unsplash'; options: UnsplashFilters }
  | { provider: 'pexels'; options: PexelsFilters }
  | { provider: 'pixabay'; options: PixabayFilters }
  | { provider: 'openverse'; options: OpenverseFilters }

export interface ProviderResult {
  alt: string
  attribution: {
    name: string
    link: string
    sourceUrl?: string
    license?: string
    licenseVersion?: string
    licenseUrl?: string
    text?: string
    source?: string
  }
  avatar?: string
  color: string
  height: number
  id: string
  likes?: number
  urls: {
    view: string
    original: string
    download: string
    downloadLocation?: string
  }
  width: number
}

export type PexelsFilters = {
  orientation?: string
  size?: string
  media?: MediaType
  color?: string
}

export const PexelsColours = [
  { label: 'Black', value: 'black' },
  { label: 'Blue', value: 'blue' },
  { label: 'Brown', value: 'brown' },
  { label: 'Gray', value: 'gray' },
  { label: 'Green', value: 'green' },
  { label: 'Orange', value: 'orange' },
  { label: 'Pink', value: 'pink' },
  { label: 'Red', value: 'red' },
  { label: 'Turquoise', value: 'turquoise' },
  { label: 'Violet', value: 'violet' },
  { label: 'White', value: 'white' },
  { label: 'Yellow', value: 'yellow' },
]

export const PexelsOrientation = [
  { label: 'Landscape', value: 'landscape' },
  { label: 'Portrait', value: 'portrait' },
  { label: 'Square', value: 'square' },
]

export const PexelsSize = [
  { label: 'Small (4MP)', value: 'small' },
  { label: 'Medium (12MP)', value: 'medium' },
  { label: 'Large (24MP)', value: 'large' },
]

export const PexelsVideoSize = [
  { label: 'Large (4K)', value: 'large' },
  { label: 'Medium (Full HD)', value: 'medium' },
  { label: 'Small (HD)', value: 'small' },
]

export interface PexelsResult {
  alt: string
  avg_color: string
  height: number
  id: string
  photographer: string
  photographer_url: string
  src: {
    medium: string
    original: string
  }
  url: string
  width: number
}

interface PexelsVideoUser {
  id: number
  name: string
  url: string
}

interface PexelsVideoFile {
  file_type: string
  fps: number
  height: number
  id: number
  link: string
  quality: 'hd' | 'sd'
  width: number
}

interface PexelsVideoPicture {
  id: number
  nr: number
  picture: string
}

export interface PexelsVideo {
  duration: number
  height: number
  id: number
  image: string
  url: string
  user: PexelsVideoUser
  video_files: PexelsVideoFile[]
  video_pictures: PexelsVideoPicture[]
  width: number
}

export interface PexelsVideoResponse {
  page: number
  per_page: number
  total_results: number
  url: string
  videos: PexelsVideo[]
}

export type PixabayFilters = {
  image_type?: string
  orientation?: string
  category?: string
  colors?: string
  order?: string
  media?: MediaType
}

export const PixabayCategories = [
  { label: 'Animals', value: 'animals' },
  { label: 'Backgrounds', value: 'backgrounds' },
  { label: 'Buildings', value: 'buildings' },
  { label: 'Business', value: 'business' },
  { label: 'Computer', value: 'computer' },
  { label: 'Education', value: 'education' },
  { label: 'Fashion', value: 'fashion' },
  { label: 'Feelings', value: 'feelings' },
  { label: 'Food', value: 'food' },
  { label: 'Health', value: 'health' },
  { label: 'Industry', value: 'industry' },
  { label: 'Music', value: 'music' },
  { label: 'Nature', value: 'nature' },
  { label: 'People', value: 'people' },
  { label: 'Places', value: 'places' },
  { label: 'Religion', value: 'religion' },
  { label: 'Science', value: 'science' },
  { label: 'Sports', value: 'sports' },
  { label: 'Transportation', value: 'transportation' },
  { label: 'Travel', value: 'travel' },
]

export const PixabayColours = [
  { label: 'Black', value: 'black' },
  { label: 'Blue', value: 'blue' },
  { label: 'Brown', value: 'brown' },
  { label: 'Grayscale', value: 'grayscale' },
  { label: 'Gray', value: 'gray' },
  { label: 'Green', value: 'green' },
  { label: 'Lilac', value: 'lilac' },
  { label: 'Orange', value: 'orange' },
  { label: 'Pink', value: 'pink' },
  { label: 'Red', value: 'red' },
  { label: 'Transparent', value: 'transparent' },
  { label: 'Turquoise', value: 'turquoise' },
  { label: 'White', value: 'white' },
  { label: 'Yellow', value: 'yellow' },
]

export const PixabayImageType = [
  { label: 'Photo', value: 'photo' },
  { label: 'Illustration', value: 'illustration' },
  { label: 'Vector', value: 'vector' },
]

export const PixabayOrder = [
  { label: 'Popular', value: 'popular' },
  { label: 'Latest', value: 'latest' },
]

export const PixabayOrientation = [
  { label: 'Landscape', value: 'horizontal' },
  { label: 'Portrait', value: 'vertical' },
]

export interface PixabayResult {
  id: string
  imageHeight: number
  imageURL: string
  imageWidth: number
  largeImageURL: string
  likes: number
  pageURL?: string
  user: string
  user_id: number
  userImageURL: string
  webformatURL: string
}

interface PixabayVideoFormat {
  height: number
  size: number
  thumbnail: string
  url: string
  width: number
}

interface PixabayVideoFormats {
  large: PixabayVideoFormat
  medium: PixabayVideoFormat
  small: PixabayVideoFormat
  tiny: PixabayVideoFormat
}

export interface PixabayVideo {
  comments: number
  downloads: number
  duration?: number
  id: number
  likes: number
  pageURL: string
  tags?: string
  type?: string
  user: string
  user_id: number
  userImageURL: string
  videos: PixabayVideoFormats
  views: number
}

export interface PixabayVideoResponse {
  hits: PixabayVideo[]
  total: number
  totalHits: number
}

export type UnsplashFilters = {
  color?: string
  orientation?: string
  media?: MediaType
}

export const UnsplashColours = [
  { label: 'Black', value: 'black' },
  { label: 'Blue', value: 'blue' },
  { label: 'Grayscale', value: 'black_and_white' },
  { label: 'Green', value: 'green' },
  { label: 'Magenta', value: 'magenta' },
  { label: 'Orange', value: 'orange' },
  { label: 'Purple', value: 'purple' },
  { label: 'Red', value: 'red' },
  { label: 'Teal', value: 'teal' },
  { label: 'White', value: 'white' },
  { label: 'Yellow', value: 'yellow' },
]

export const UnsplashOrientation = [
  { label: 'Landscape', value: 'landscape' },
  { label: 'Portrait', value: 'portrait' },
  { label: 'Square', value: 'squarish' },
]

export interface UnsplashResult {
  alt_description: string
  color: string
  height: number
  id: string
  likes?: number
  links: {
    html?: string
    download: string
    download_location: string
  }
  urls: {
    thumb: string
    full: string
  }
  user: {
    name: string
    profile_image?: {
      small: string
      medium: string
      large: string
    }
    links: {
      html: string
    }
  }
  width: number
}

export interface OpenverseResult {
  attribution?: string | null
  background_color?: string | null
  creator: string | null
  creator_url: string | null
  foreign_landing_url: string | null
  height: number
  id: string
  license?: string
  license_url?: string
  license_version?: string
  source: string
  thumbnail: string
  title: string | null
  url: string
  width: number
}

export interface OpenverseResponse {
  page: number
  page_count: number
  page_size: number
  result_count: number
  results: OpenverseResult[]
}
