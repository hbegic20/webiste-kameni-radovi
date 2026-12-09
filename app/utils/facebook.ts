export const FACEBOOK_PAGE_NAME = 'Kameni Radovi Begic'
export const FACEBOOK_REELS_URL = 'https://www.facebook.com/profile.php?id=100039497037087&sk=reels_tab'

export const FACEBOOK_STATS = {
  views: 500_000,
  followers: 1_500,
  reels: 11,
} as const

export interface Reel {
  image: string
  views: number
}

export const REELS: readonly Reel[] = [
  { image: '/images/reels/reel-rostilj-vatra.jpg', views: 73_000 },
  { image: '/images/reels/reel-rostilj-cigla.jpg', views: 61_000 },
  { image: '/images/reels/reel-ljetna-kuhinja.jpg', views: 57_000 },
  { image: '/images/reels/reel-poplocavanje.jpg', views: 2_200 },
  { image: '/images/reels/reel-stepenice.jpg', views: 1_500 },
  { image: '/images/reels/reel-bunar.jpg', views: 1_100 },
]

export function formatCompact(value: number, locale: string): string {
  const separator = locale === 'en' ? '.' : ','
  const scaled = (n: number, unit: string) => {
    const rounded = n >= 100 ? Math.round(n) : Math.round(n * 10) / 10
    const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace('.', separator)
    return `${text}${unit}`
  }
  if (value >= 1_000_000) return scaled(value / 1_000_000, 'M')
  if (value >= 1_000) return scaled(value / 1_000, 'K')
  return String(Math.round(value))
}
