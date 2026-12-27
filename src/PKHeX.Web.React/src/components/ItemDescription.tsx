import { Suspense, useEffect, useState } from 'react'
import { useQuery } from '@pkhex-everywhere/react'
import { itemAlias, itemSlug, zCrystalName } from './itemName'

const itemApiUrl = 'https://pokeapi.co/api/v2/item'
const descriptionCache = new Map<string, string | null>()
const pendingDescriptions = new Map<string, Promise<string | null>>()
const descriptionListeners = new Map<string, Set<() => void>>()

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
  machines?: { machine?: { url?: unknown }; version_group?: { name?: unknown } }[]
}

const gen1References = new Set([
  'elixir', 'hyper-potion', 'max-elixir', 'potion', 'rare-candy', 'ss-ticket', 'super-potion',
])

const gen2References = new Set([
  'bright-powder', 'elixir', 'hyper-potion', 'leftovers', 'max-elixir', 'potion', 'rare-candy', 'ss-ticket', 'super-potion',
])

const qualifiedItems: Record<string, { apiName: string; versionGroups: string[] }> = {
  'basement-key-hg-ss': { apiName: 'basement-key', versionGroups: ['heartgold-soulsilver'] },
  'basement-key-or-as': { apiName: 'basement-key--new-mauville', versionGroups: ['omega-ruby-alpha-sapphire'] },
  'card-key-hg-ss': { apiName: 'card-key', versionGroups: ['heartgold-soulsilver'] },
  'secret-key-pt': { apiName: 'secret-key', versionGroups: ['platinum'] },
  'fishing-rod-sm': { apiName: 'fishing-rod', versionGroups: ['sun-moon', 'ultra-sun-ultra-moon'] },
  'fishing-rod-sw-sh': { apiName: 'fishing-rod--galar', versionGroups: ['sword-shield'] },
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
  const crystal = zCrystalName(name)
  if (crystal) return crystal
  const slug = itemSlug(name)
  const qualified = qualifiedItems[slug]
  if (qualified) return versionGroup && qualified.versionGroups.includes(versionGroup) ? qualified.apiName : null
  return itemAlias(slug)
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

async function jsonAt(url: string): Promise<unknown> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Item description request failed: ${response.status}`)
  return response.json()
}

function apiResourceUrl(url: unknown, resource: 'machine' | 'move'): string | null {
  if (typeof url !== 'string') return null
  const match = url.match(new RegExp(`^https://pokeapi\\.co/api/v2/${resource}/(\\d+)/?$`))
  return match ? `https://pokeapi.co/api/v2/${resource}/${match[1]}/` : null
}

async function machineDescription(data: unknown, versionGroup: string, apiName: string): Promise<string | null> {
  if (!data || typeof data !== 'object' || !('machines' in data)) return null
  const machines = (data as PokeApiItem).machines
  const machineUrl = apiResourceUrl(machines?.find((entry) => entry.version_group?.name === versionGroup)?.machine?.url, 'machine')
  if (!machineUrl) return null
  const machine = await jsonAt(machineUrl) as { item?: { name?: unknown }; move?: { url?: unknown }; version_group?: { name?: unknown } }
  if (machine?.item?.name !== apiName || machine.version_group?.name !== versionGroup) return null
  const moveUrl = apiResourceUrl(machine.move?.url, 'move')
  if (!moveUrl) return null
  const move = await jsonAt(moveUrl) as { names?: { name?: unknown; language?: { name?: unknown } }[] }
  const name = move?.names?.find((entry) => entry.language?.name === 'en')?.name
  const description = descriptionOf(move, versionGroup)
  if (typeof name !== 'string' || !name.trim()) return null
  return description ? `Move: ${name}. ${description}` : `Move: ${name}`
}

async function loadDescription(apiName: string, versionGroup: string): Promise<string | null> {
  const data = await jsonAt(`${itemApiUrl}/${apiName}`)
  const exact = descriptionOf(data, versionGroup)
  if (exact) return exact
  if (/^(tm|tr|hm)\d+$/.test(apiName))
    return machineDescription(data, versionGroup, apiName)
  const gen1 = ['red-blue', 'blue-japan', 'yellow'].includes(versionGroup)
  const gen2 = ['gold-silver', 'crystal'].includes(versionGroup)
  if ((gen1 && gen1References.has(apiName)) || (gen2 && gen2References.has(apiName))) {
    const reference = descriptionOf(data, 'ruby-sapphire')
    return reference ? `Reference description (Ruby/Sapphire): ${reference}` : null
  }
  return null
}

function getDescription(cacheKey: string, apiName: string, versionGroup: string): Promise<string | null> {
  const pending = pendingDescriptions.get(cacheKey)
  if (pending) return pending
  const request = loadDescription(apiName, versionGroup)
    .then((value) => {
      descriptionCache.set(cacheKey, value)
      descriptionListeners.get(cacheKey)?.forEach((listener) => listener())
      return value
    })
    .finally(() => pendingDescriptions.delete(cacheKey))
  pendingDescriptions.set(cacheKey, request)
  return request
}

interface ItemDescriptionProps {
  name: string
  isUnknown?: boolean
  enabled?: boolean
}

export function ItemDescription({ name, isUnknown = false, enabled = true }: ItemDescriptionProps) {
  if (!enabled) return 'Hover to load description'
  if (isUnknown) return 'No description available'
  return <Suspense fallback="Loading..."><ItemDescriptionContent name={name} /></Suspense>
}

function ItemDescriptionContent({ name }: { name: string }) {
  const game = useQuery('game.version')
  const [result, setResult] = useState<{ name: string; status: 'loading' | 'failed' | 'loaded' } | null>(null)
  const versionGroup = game && game.formatId === null ? versionGroups[game.versionId] : undefined
  const apiName = itemApiName(name, versionGroup)
  const cacheKey = `${versionGroup}:${apiName}`

  useEffect(() => {
    if (!versionGroup || !apiName) return

    let cancelled = false
    const listeners = descriptionListeners.get(cacheKey) ?? new Set()
    const notify = () => setResult({ name: cacheKey, status: 'loaded' })
    listeners.add(notify)
    descriptionListeners.set(cacheKey, listeners)

    if (descriptionCache.has(cacheKey)) {
      notify()
    } else {
      setResult({ name: cacheKey, status: 'loading' })
      void getDescription(cacheKey, apiName, versionGroup).catch(() => {
        if (!cancelled) setResult({ name: cacheKey, status: 'failed' })
      })
    }

    return () => {
      cancelled = true
      listeners.delete(notify)
      if (listeners.size === 0) descriptionListeners.delete(cacheKey)
    }
  }, [apiName, cacheKey, versionGroup])

  if (!versionGroup) return 'No description available'
  if (apiName === null) return 'No description available'
  if (!apiName) return 'Description unavailable'
  if (descriptionCache.has(cacheKey)) return descriptionCache.get(cacheKey) ?? 'No description available'
  if (result?.name === cacheKey && result.status === 'failed') return 'Description unavailable'
  return 'Loading...'
}
