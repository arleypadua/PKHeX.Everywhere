import { useEffect, useState } from 'react'
import { useQuery } from '@pkhex-everywhere/react'
import { itemSlug } from './itemName'

const itemApiUrl = 'https://pokeapi.co/api/v2/item'
const descriptionCache = new Map<string, string | null>()

const versionGroups: Record<number, string> = {
  1: 'ruby-sapphire', 2: 'ruby-sapphire', 3: 'emerald', 4: 'firered-leafgreen', 5: 'firered-leafgreen',
  7: 'heartgold-soulsilver', 8: 'heartgold-soulsilver', 10: 'diamond-pearl', 11: 'diamond-pearl', 12: 'platinum',
  20: 'black-white', 21: 'black-white', 22: 'black-2-white-2', 23: 'black-2-white-2', 24: 'x-y', 25: 'x-y',
  26: 'omega-ruby-alpha-sapphire', 27: 'omega-ruby-alpha-sapphire',
  30: 'sun-moon', 31: 'sun-moon', 32: 'ultra-sun-ultra-moon', 33: 'ultra-sun-ultra-moon',
  35: 'red-blue', 36: 'red-blue', 37: 'blue-japan', 38: 'yellow', 39: 'gold-silver', 40: 'gold-silver', 41: 'crystal',
  42: 'lets-go-pikachu-lets-go-eevee', 43: 'lets-go-pikachu-lets-go-eevee',
  44: 'sword-shield', 45: 'sword-shield', 47: 'legends-arceus',
  48: 'brilliant-diamond-shining-pearl', 49: 'brilliant-diamond-shining-pearl',
  50: 'scarlet-violet', 51: 'scarlet-violet', 52: 'legends-za', 53: 'champions',
}

interface PokeApiItem {
  flavor_text_entries?: {
    text?: unknown
    flavor_text?: unknown
    language?: { name?: unknown }
    version_group?: { name?: unknown }
  }[]
}

const qualifiedItems: Record<string, { apiName: string; versionGroups: string[] }> = {
  'storage-key-dppt': { apiName: 'storage-key', versionGroups: ['diamond-pearl', 'platinum'] },
  'storage-key-or-as': { apiName: 'storage-key--sea-mauville', versionGroups: ['omega-ruby-alpha-sapphire'] },
  's-s-ticket-hg-ss': { apiName: 'ss-ticket', versionGroups: ['heartgold-soulsilver'] },
  's-s-ticket-or-as': { apiName: 'ss-ticket--hoenn', versionGroups: ['omega-ruby-alpha-sapphire'] },
  's-s-ticket-gp-ge': { apiName: 'ss-ticket--letsgo', versionGroups: ['lets-go-pikachu-lets-go-eevee'] },
}

const itemApiName = (name: string, versionGroup: string | undefined) => {
  const machine = name.trim().match(/^(TM|TR|HM)\s*(\d+)(?:\s*\(G[1-9]\))?$/i)
  if (machine) {
    const number = machine[2].replace(/^0+(?=\d)/, '').padStart(2, '0')
    return `${machine[1].toLowerCase()}${number}`
  }
  const slug = itemSlug(name)
  const qualified = qualifiedItems[slug]
  if (qualified) return versionGroup && qualified.versionGroups.includes(versionGroup) ? qualified.apiName : null
  return slug === 's-s-ticket' ? 'ss-ticket' : slug
}

function descriptionOf(data: unknown, versionGroup: string): string | null {
  if (!data || typeof data !== 'object' || !('flavor_text_entries' in data)) return null
  const entries = (data as PokeApiItem).flavor_text_entries
  const entry = entries?.find(
    (candidate) =>
      candidate.language?.name === 'en' &&
      candidate.version_group?.name === versionGroup &&
      (typeof candidate.text === 'string' || typeof candidate.flavor_text === 'string'),
  )
  if (!entry) return null
  const text = typeof entry.text === 'string' ? entry.text : entry.flavor_text
  return typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : null
}

interface ItemDescriptionProps {
  name: string
  isUnknown?: boolean
  enabled?: boolean
}

export function ItemDescription({ name, isUnknown = false, enabled = true }: ItemDescriptionProps) {
  const game = useQuery('game.version')
  const [result, setResult] = useState<{ name: string; status: 'loading' | 'failed' | 'loaded' } | null>(null)
  const versionGroup = game && game.formatId === null ? versionGroups[game.versionId] : undefined
  const apiName = itemApiName(name, versionGroup)
  const cacheKey = `${versionGroup}:${apiName}`

  useEffect(() => {
    if (!enabled || isUnknown || !versionGroup) return
    if (!apiName || descriptionCache.has(cacheKey)) return

    let cancelled = false
    setResult({ name: cacheKey, status: 'loading' })
    void fetch(`${itemApiUrl}/${apiName}`)
      .then(async (response) => {
        if (!response.ok) throw new Error(`Item description request failed: ${response.status}`)
        return descriptionOf(await response.json(), versionGroup)
      })
      .then((value) => {
        descriptionCache.set(cacheKey, value)
        if (!cancelled) setResult({ name: cacheKey, status: 'loaded' })
      })
      .catch(() => {
        if (!cancelled) setResult({ name: cacheKey, status: 'failed' })
      })

    return () => {
      cancelled = true
    }
  }, [apiName, cacheKey, enabled, isUnknown, versionGroup])

  if (!enabled) return 'Hover to load description'
  if (isUnknown || !versionGroup) return 'No description available'
  if (apiName === null) return 'No description available'
  if (!apiName) return 'Description unavailable'
  if (descriptionCache.has(cacheKey)) return descriptionCache.get(cacheKey) ?? 'No description available'
  if (result?.name === cacheKey && result.status === 'failed') return 'Description unavailable'
  return 'Loading...'
}
