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
  's-s-ticket': 'ss-ticket',
}

export function itemAlias(slug: string): string {
  return itemAliases[slug] ?? slug
}
