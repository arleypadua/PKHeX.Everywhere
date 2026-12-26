import { useState } from 'react'
import { QuestionOutlined } from '@ant-design/icons'
import { itemAlias, itemSlug, zCrystalName } from './itemName'

const spritesUrl = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items'

// PokeAPI only has per-type TM sprites and no TR sprites; the TM's move type isn't known here
const numberedTmOrTr = /^T[MR]\s*\d+$/i

const qualifiedSprites: Record<string, string> = {
  'basement-key-hg-ss': 'basement-key',
  'basement-key-or-as': 'basement-key--new-mauville',
  'card-key-hg-ss': 'card-key',
  'secret-key-pt': 'secret-key',
  'fishing-rod-sm': 'fishing-rod',
  'fishing-rod-sw-sh': 'fishing-rod--galar',
  'storage-key-dppt': 'storage-key',
  'storage-key-or-as': 'storage-key--sea-mauville',
  's-s-ticket-hg-ss': 'ss-ticket',
  's-s-ticket-or-as': 'ss-ticket--hoenn',
  's-s-ticket-gp-ge': 'ss-ticket--letsgo',
}

const itemSpriteName = (name: string) => {
  if (numberedTmOrTr.test(name.trim())) return 'tm-normal'
  const crystal = zCrystalName(name)
  if (crystal) return crystal
  const slug = itemSlug(name)
  return qualifiedSprites[slug] ?? itemAlias(slug)
}

interface ItemIconProps {
  name: string
}

export function ItemIcon({ name }: ItemIconProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  if (!name) return null
  const src = `${spritesUrl}/${itemSpriteName(name)}.png`
  if (src === failedSrc) return <QuestionOutlined aria-label={name} />

  return (
    <img
      alt={name}
      src={src}
      style={{ width: 30 }}
      onError={() => setFailedSrc(src)}
    />
  )
}
