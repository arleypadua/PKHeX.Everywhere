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
  const [failed, setFailed] = useState(false)

  if (!name) return null
  if (failed) return <QuestionOutlined aria-label={name} />

  return (
    <img
      alt={name}
      src={`${spritesUrl}/${itemSpriteName(name)}.png`}
      style={{ width: 30 }}
      onError={() => setFailed(true)}
    />
  )
}
