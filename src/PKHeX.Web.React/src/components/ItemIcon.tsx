import { useState } from 'react'
import { QuestionOutlined } from '@ant-design/icons'

const spritesUrl = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items'

// PokeAPI only has per-type TM sprites and no TR sprites; the TM's move type isn't known here
const numberedTmOrTr = /^T[MR]\s*\d+$/i

const itemSpriteName = (name: string) =>
  numberedTmOrTr.test(name.trim())
    ? 'tm-normal'
    : name
        .trim()
        .toLowerCase()
        .replaceAll('é', 'e')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')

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
