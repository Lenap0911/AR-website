import {artwork} from './artwork'
import {galleryOrder, siteSettings, storyText} from './singletons'

export const SINGLETON_TYPES = ['galleryOrder', 'siteSettings', 'storyText'] as const

export const schemaTypes = [artwork, galleryOrder, siteSettings, storyText]
