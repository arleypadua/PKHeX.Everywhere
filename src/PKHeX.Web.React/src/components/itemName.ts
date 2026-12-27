export function itemSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['\u2019]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

const itemAliases: Record<string, string> = {
  brightpowder: 'bright-powder',
  elixer: 'elixir',
  'max-elixer': 'max-elixir',
  leek: 'stick',
  'lunar-feather': 'lunar-wing',
  'silver-feather': 'silver-wing',
  'rainbow-feather': 'rainbow-wing',
  'health-feather': 'health-wing',
  'muscle-feather': 'muscle-wing',
  'resist-feather': 'resist-wing',
  'genius-feather': 'genius-wing',
  'clever-feather': 'clever-wing',
  'swift-feather': 'swift-wing',
  'pretty-feather': 'pretty-wing',
  's-s-ticket': 'ss-ticket',
  upgrade: 'up-grade',
}

const zCrystals = new Set([
  'normalium', 'firium', 'waterium', 'electrium', 'grassium', 'icium', 'fightinium', 'poisonium', 'groundium',
  'flyinium', 'psychium', 'buginium', 'rockium', 'ghostium', 'dragonium', 'darkinium', 'steelium', 'fairium',
  'pikanium', 'decidium', 'incinium', 'primarium', 'tapunium', 'marshadium', 'aloraichium', 'snorlium',
  'eevium', 'mewnium', 'pikashunium', 'solganium', 'lunalium', 'ultranecrozium', 'mimikium', 'lycanium', 'kommonium',
])

export function itemAlias(slug: string): string {
  return itemAliases[slug] ?? slug
}

export function zCrystalName(name: string): string | undefined {
  const match = name.trim().match(/^([a-z]+ium)\s+z(?:\s+(\[z\]))?$/i)
  if (!match) return undefined
  const crystal = match[1].toLowerCase()
  if (!zCrystals.has(crystal)) return undefined
  return `${crystal}-z--${match[2] ? 'bag' : 'held'}`
}
