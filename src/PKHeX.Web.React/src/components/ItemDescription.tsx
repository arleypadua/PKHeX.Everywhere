import { useEffect, useState } from 'react'

const itemApiUrl = 'https://pokeapi.co/api/v2/item'
const descriptionCache = new Map<string, string | null>()

interface PokeApiItem {
  flavor_text_entries?: {
    text?: unknown
    flavor_text?: unknown
    language?: { name?: unknown }
  }[]
}

const itemApiName = (name: string) => {
  const tmOrTr = name.trim().match(/^T([MR])\s*(\d+)$/i)
  if (tmOrTr) return `${tmOrTr[1].toLowerCase()}${tmOrTr[2].padStart(2, '0')}`
  return name
    .trim()
    .toLowerCase()
    .replaceAll('é', 'e')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function descriptionOf(data: unknown): string | null {
  if (!data || typeof data !== 'object' || !('flavor_text_entries' in data)) return null
  const entries = (data as PokeApiItem).flavor_text_entries
  const entry = entries?.find(
    (candidate) =>
      candidate.language?.name === 'en' && (typeof candidate.text === 'string' || typeof candidate.flavor_text === 'string'),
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
  const [description, setDescription] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!enabled || isUnknown) return

    const apiName = itemApiName(name)
    if (!apiName) {
      setFailed(true)
      return
    }

    const cached = descriptionCache.get(apiName)
    if (cached !== undefined) {
      setDescription(cached)
      return
    }

    let cancelled = false
    setLoading(true)
    setFailed(false)
    void fetch(`${itemApiUrl}/${apiName}`)
      .then(async (response) => {
        if (!response.ok) throw new Error(`Item description request failed: ${response.status}`)
        return descriptionOf(await response.json())
      })
      .then((value) => {
        descriptionCache.set(apiName, value)
        if (!cancelled) setDescription(value)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [enabled, isUnknown, name])

  if (!enabled) return 'Hover to load description'
  if (loading) return 'Loading...'
  if (failed) return 'Description unavailable'
  return description ?? 'No description available'
}
