import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from '../testing/render'
import { ItemDescription } from './ItemDescription'

const game = vi.hoisted(() => ({ versionId: 3, formatId: null as string | null }))
vi.mock('@pkhex-everywhere/react', () => ({ useQuery: () => game }))

const response = (text: string) =>
  ({ ok: true, json: async () => ({ flavor_text_entries: [{ language: { name: 'en' }, version_group: { name: 'emerald' }, text }] }) }) as Response

beforeEach(() => {
  game.versionId = 3
  game.formatId = null
})
afterEach(() => vi.unstubAllGlobals())

describe('ItemDescription', () => {
  it('shows cached text after switching from a pending or failed request', async () => {
    let resolvePending!: (response: Response) => void
    const pending = new Promise<Response>((resolve) => { resolvePending = resolve })
    const fetch = vi.fn()
      .mockResolvedValueOnce(response('Restores health.'))
      .mockReturnValueOnce(pending)
      .mockRejectedValueOnce(new Error('Offline'))
    vi.stubGlobal('fetch', fetch)

    const { container, rerender } = render(<ItemDescription name="Cache Test Potion" />)
    await act(async () => {})
    expect(container.textContent).toBe('Restores health.')

    rerender(<ItemDescription name="Pending Test Item" />)
    expect(container.textContent).toBe('Loading...')
    rerender(<ItemDescription name="Cache Test Potion" />)
    expect(container.textContent).toBe('Restores health.')
    await act(async () => resolvePending(response('Other item.')))
    expect(container.textContent).toBe('Restores health.')

    rerender(<ItemDescription name="Failed Test Item" />)
    await act(async () => {})
    expect(container.textContent).toBe('Description unavailable')
    rerender(<ItemDescription name="Cache Test Potion" />)
    expect(container.textContent).toBe('Restores health.')
  })

  it('does not show an official description for an unknown item', async () => {
    const fetch = vi.fn().mockResolvedValue(response('Official item description.'))
    vi.stubGlobal('fetch', fetch)
    const { container, rerender } = render(<ItemDescription name="Official Test Item" />)
    await act(async () => {})
    expect(container.textContent).toBe('Official item description.')

    rerender(<ItemDescription name="Official Test Item" isUnknown />)
    expect(container.textContent).toBe('No description available')
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('does not show a pending result after the item becomes unknown', async () => {
    let resolvePending!: (response: Response) => void
    const fetch = vi.fn().mockReturnValue(new Promise<Response>((resolve) => { resolvePending = resolve }))
    vi.stubGlobal('fetch', fetch)
    const { container, rerender } = render(<ItemDescription name="Pending Unknown Test Item" />)
    expect(container.textContent).toBe('Loading...')
    rerender(<ItemDescription name="Pending Unknown Test Item" isUnknown />)
    expect(container.textContent).toBe('No description available')
    await act(async () => resolvePending(response('Official item description.')))
    expect(container.textContent).toBe('No description available')
  })

  it.each([
    ['TM01', 'tm01', 3],
    ['TR 1', 'tr01', 3],
    ['TM009', 'tm09', 3],
    ['TR000', 'tr00', 3],
    ['TM100', 'tm100', 3],
    ["King's Rock", 'kings-rock', 3],
    ['King\u2019s Rock', 'kings-rock', 1],
    ['Upgrade', 'up-grade', 3],
    ['Leek', 'stick', 44],
    ['Health Feather', 'health-wing', 20],
    ['Lunar Feather', 'lunar-wing', 10],
  ])('looks up %s with the PokeAPI name %s', async (name, slug, versionId) => {
    const fetch = vi.fn().mockResolvedValue(response('Item description.'))
    vi.stubGlobal('fetch', fetch)
    game.versionId = versionId
    render(<ItemDescription name={name} />)
    await act(async () => {})
    expect(fetch).toHaveBeenCalledWith(`https://pokeapi.co/api/v2/item/${slug}`)
  })

  it.each([
    ['Basement Key (HG/SS)', 'basement-key', 7, 'heartgold-soulsilver'],
    ['Basement Key (OR/AS)', 'basement-key--new-mauville', 26, 'omega-ruby-alpha-sapphire'],
    ['Card Key (HG/SS)', 'card-key', 7, 'heartgold-soulsilver'],
    ['Secret Key (Pt)', 'secret-key', 12, 'platinum'],
    ['Fishing Rod (SM)', 'fishing-rod', 30, 'sun-moon'],
    ['Fishing Rod (SM)', 'fishing-rod', 32, 'ultra-sun-ultra-moon'],
    ['Fishing Rod (SW/SH)', 'fishing-rod--galar', 44, 'sword-shield'],
    ['Storage Key (DPPt)', 'storage-key', 10, 'diamond-pearl'],
    ['Storage Key (DPPt)', 'storage-key', 12, 'platinum'],
    ['Storage Key (OR/AS)', 'storage-key--sea-mauville', 26, 'omega-ruby-alpha-sapphire'],
    ['S.S. Ticket (HG/SS)', 'ss-ticket', 7, 'heartgold-soulsilver'],
    ['S.S. Ticket (OR/AS)', 'ss-ticket--hoenn', 26, 'omega-ruby-alpha-sapphire'],
    ['S.S. Ticket (GP/GE)', 'ss-ticket--letsgo', 42, 'lets-go-pikachu-lets-go-eevee'],
    ['S.S. Ticket', 'ss-ticket', 3, 'emerald'],
  ])('looks up %s for %s in the selected game', async (name, slug, versionId, group) => {
    game.versionId = versionId
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        flavor_text_entries: [
          { language: { name: 'en' }, version_group: { name: 'other-game' }, text: 'Wrong game.' },
          { language: { name: 'en' }, version_group: { name: group }, text: `${group} description.` },
        ],
      }),
    })
    vi.stubGlobal('fetch', fetch)
    const { container } = render(<ItemDescription name={name} />)
    await act(async () => {})
    expect(fetch).toHaveBeenCalledWith(`https://pokeapi.co/api/v2/item/${slug}`)
    expect(container.textContent).toBe(`${group} description.`)
  })

  it.each([
    ['Basement Key (HG/SS)', 3],
    ['Basement Key (OR/AS)', 7],
    ['Card Key (HG/SS)', 4],
    ['Secret Key (Pt)', 4],
    ['Fishing Rod (SM)', 44],
    ['Fishing Rod (SW/SH)', 30],
    ['Storage Key (DPPt)', 3],
    ['Storage Key (OR/AS)', 10],
    ['S.S. Ticket (HG/SS)', 4],
    ['S.S. Ticket (OR/AS)', 7],
    ['S.S. Ticket (GP/GE)', 26],
  ])('does not use %s for a different game', (name, versionId) => {
    game.versionId = versionId
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    const { container } = render(<ItemDescription name={name} />)
    expect(container.textContent).toBe('No description available')
    expect(fetch).not.toHaveBeenCalled()
  })

  it.each([
    ['BrightPowder', 'bright-powder', 'Lowers the opposing Pokémon’s accuracy.'],
    ['Elixer', 'elixir', 'Restores 10 PP to all moves.'],
    ['Max Elixer', 'max-elixir', 'Fully restores the PP of all moves.'],
    ['Potion', 'potion', 'Restores 20 HP.'],
    ['Super Potion', 'super-potion', 'Restores 50 HP.'],
    ['Hyper Potion', 'hyper-potion', 'Restores 200 HP.'],
    ['Leftovers', 'leftovers', 'Restores HP during battle.'],
    ['S.S. Ticket', 'ss-ticket', 'The ticket required for sailing on a ferry.'],
  ])('uses the verified Crystal reference for %s', async (name, slug, text) => {
    game.versionId = 41
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        flavor_text_entries: [
          { language: { name: 'en' }, version_group: { name: 'sun-moon' }, text: 'Different game.' },
          { language: { name: 'en' }, version_group: { name: 'ruby-sapphire' }, text },
        ],
      }),
    })
    vi.stubGlobal('fetch', fetch)
    const { container } = render(<ItemDescription name={name} />)
    await act(async () => {})
    expect(fetch).toHaveBeenCalledWith(`https://pokeapi.co/api/v2/item/${slug}`)
    expect(container.textContent).toBe(`Reference description (Ruby/Sapphire): ${text}`)
  })

  it('prefers a Crystal description when one becomes available', async () => {
    game.versionId = 41
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        flavor_text_entries: [
          { language: { name: 'en' }, version_group: { name: 'ruby-sapphire' }, text: 'Reference.' },
          { language: { name: 'en' }, version_group: { name: 'crystal' }, text: 'Crystal description.' },
        ],
      }),
    })
    vi.stubGlobal('fetch', fetch)
    const { container } = render(<ItemDescription name="Rare Candy" />)
    await act(async () => {})
    expect(container.textContent).toBe('Crystal description.')
  })

  it('does not use a reference description for an unverified Crystal item', async () => {
    game.versionId = 41
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        flavor_text_entries: [{ language: { name: 'en' }, version_group: { name: 'ruby-sapphire' }, text: 'Unverified description.' }],
      }),
    })
    vi.stubGlobal('fetch', fetch)
    const { container } = render(<ItemDescription name="Unverified Crystal Item" />)
    await act(async () => {})
    expect(container.textContent).toBe('No description available')
  })

  it('loads the move for a Crystal TM instead of using a later game TM', async () => {
    game.versionId = 41
    const fetch = vi.fn(async (url: string) => {
      if (url.endsWith('/item/tm01')) return {
        ok: true,
        json: async () => ({
          flavor_text_entries: [{ language: { name: 'en' }, version_group: { name: 'ruby-sapphire' }, text: 'Focus Punch.' }],
          machines: [
            { version_group: { name: 'ruby-sapphire' }, machine: { url: 'https://pokeapi.co/api/v2/machine/6/' } },
            { version_group: { name: 'crystal' }, machine: { url: 'https://pokeapi.co/api/v2/machine/5/' } },
          ],
        }),
      }
      if (url.endsWith('/machine/5/')) return {
        ok: true,
        json: async () => ({ item: { name: 'tm01' }, version_group: { name: 'crystal' }, move: { url: 'https://pokeapi.co/api/v2/move/223/' } }),
      }
      if (url.endsWith('/move/223/')) return {
        ok: true,
        json: async () => ({
          names: [{ language: { name: 'en' }, name: 'Dynamic Punch' }],
          flavor_text_entries: [{ language: { name: 'en' }, version_group: { name: 'crystal' }, flavor_text: 'An attack that always confuses.' }],
        }),
      }
      throw new Error(`Unexpected request: ${url}`)
    })
    vi.stubGlobal('fetch', fetch)
    const { container } = render(<ItemDescription name="TM01" />)
    await act(async () => {})
    expect(container.textContent).toBe('Move: Dynamic Punch. An attack that always confuses.')
    expect(fetch).toHaveBeenCalledTimes(3)
  })

  it('does not use a machine from a different game', async () => {
    game.versionId = 41
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        machines: [{ version_group: { name: 'ruby-sapphire' }, machine: { url: 'https://pokeapi.co/api/v2/machine/6/' } }],
      }),
    })
    vi.stubGlobal('fetch', fetch)
    const { container } = render(<ItemDescription name="TM02" />)
    await act(async () => {})
    expect(container.textContent).toBe('No description available')
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('does not follow a machine URL outside PokeAPI', async () => {
    game.versionId = 41
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        machines: [{ version_group: { name: 'crystal' }, machine: { url: 'https://example.com/api/v2/machine/5/' } }],
      }),
    })
    vi.stubGlobal('fetch', fetch)
    const { container } = render(<ItemDescription name="TM03" />)
    await act(async () => {})
    expect(container.textContent).toBe('No description available')
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('does not use a Crystal reference for a ROM hack', () => {
    game.versionId = 41
    game.formatId = 'custom'
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    const { container } = render(<ItemDescription name="Potion" />)
    expect(container.textContent).toBe('No description available')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('shares an in-flight lookup and updates every subscriber', async () => {
    let resolve!: (value: Response) => void
    const fetch = vi.fn().mockReturnValue(new Promise<Response>((done) => { resolve = done }))
    vi.stubGlobal('fetch', fetch)
    const { container } = render(
      <>
        <ItemDescription name="Concurrent Test Item" />
        <ItemDescription name="Concurrent Test Item" />
      </>,
    )
    expect(fetch).toHaveBeenCalledTimes(1)
    await act(async () => resolve(response('Shared description.')))
    expect(container.textContent).toBe('Shared description.Shared description.')
  })

  it('shares all requests in an in-flight machine lookup', async () => {
    game.versionId = 41
    let resolveMachine!: (value: unknown) => void
    const fetch = vi.fn(async (url: string) => {
      if (url.endsWith('/item/tm04')) return {
        ok: true,
        json: async () => ({ machines: [{ version_group: { name: 'crystal' }, machine: { url: 'https://pokeapi.co/api/v2/machine/50/' } }] }),
      }
      if (url.endsWith('/machine/50/')) return {
        ok: true,
        json: () => new Promise((resolve) => { resolveMachine = resolve }),
      }
      if (url.endsWith('/move/200/')) return {
        ok: true,
        json: async () => ({
          names: [{ language: { name: 'en' }, name: 'Test Move' }],
          flavor_text_entries: [{ language: { name: 'en' }, version_group: { name: 'crystal' }, flavor_text: 'Crystal move.' }],
        }),
      }
      throw new Error(`Unexpected request: ${url}`)
    })
    vi.stubGlobal('fetch', fetch)
    const { container, rerender } = render(<ItemDescription name="TM04" />)
    await act(async () => {})
    rerender(<><ItemDescription name="TM04" /><ItemDescription name="TM04" /></>)
    expect(fetch).toHaveBeenCalledTimes(2)
    await act(async () => resolveMachine({
      item: { name: 'tm04' }, version_group: { name: 'crystal' }, move: { url: 'https://pokeapi.co/api/v2/move/200/' },
    }))
    expect(fetch).toHaveBeenCalledTimes(3)
    expect(container.textContent).toBe('Move: Test Move. Crystal move.Move: Test Move. Crystal move.')
  })

  it('retries a shared lookup after a failure', async () => {
    const fetch = vi.fn().mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce(response('Recovered.'))
    vi.stubGlobal('fetch', fetch)
    const { container, rerender } = render(
      <>
        <ItemDescription name="Retry Shared Test Item" />
        <ItemDescription name="Retry Shared Test Item" />
      </>,
    )
    await act(async () => {})
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(container.textContent).toBe('Description unavailableDescription unavailable')
    rerender(<ItemDescription name="Retry Shared Test Item" enabled={false} />)
    rerender(<ItemDescription name="Retry Shared Test Item" />)
    await act(async () => {})
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(container.textContent).toBe('Recovered.')
  })

  it.each([
    ['Retry Notification Test Item', response('Recovered for both.'), 'Recovered for both.'],
    ['Retry Empty Notification Test Item', response(''), 'No description available'],
  ])('updates an existing failed description when another subscriber retries %s', async (name, successfulResponse, expected) => {
    let resolve!: (value: Response) => void
    const fetch = vi.fn()
      .mockRejectedValueOnce(new Error('Offline'))
      .mockReturnValueOnce(new Promise<Response>((done) => { resolve = done }))
    vi.stubGlobal('fetch', fetch)
    const { container, rerender } = render(<><ItemDescription name={name} /><ItemDescription name={name} enabled={false} /></>)

    await act(async () => {})
    expect(container.textContent).toBe('Description unavailableHover to load description')
    rerender(<><ItemDescription name={name} /><ItemDescription name={name} /></>)
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(container.textContent).toBe('Description unavailableLoading...')
    await act(async () => resolve(successfulResponse))
    expect(container.textContent).toBe(expected + expected)
  })

  it('reuses an in-flight lookup when its subscriber remounts', async () => {
    let resolve!: (value: Response) => void
    const fetch = vi.fn().mockReturnValue(new Promise<Response>((done) => { resolve = done }))
    vi.stubGlobal('fetch', fetch)
    const { container, rerender } = render(<ItemDescription name="Reopened Test Item" />)
    rerender(<ItemDescription name="Reopened Test Item" enabled={false} />)
    rerender(<ItemDescription name="Reopened Test Item" />)
    expect(fetch).toHaveBeenCalledTimes(1)
    await act(async () => resolve(response('Reopened description.')))
    expect(container.textContent).toBe('Reopened description.')
  })

  it('keeps held and key-item Z-Crystal descriptions separate', async () => {
    game.versionId = 30
    const fetch = vi.fn(async (url: string) => ({
      ok: true,
      json: async () => ({
        flavor_text_entries: url.endsWith('--held')
          ? [{ language: { name: 'en' }, version_group: { name: 'sun-moon' }, text: 'Held crystal.' }]
          : [{ language: { name: 'en' }, version_group: { name: 'ultra-sun-ultra-moon' }, text: 'Key crystal.' }],
      }),
    }))
    vi.stubGlobal('fetch', fetch)
    const { container, rerender } = render(<ItemDescription name="Normalium Z" />)
    await act(async () => {})
    expect(container.textContent).toBe('Held crystal.')
    rerender(<ItemDescription name="Normalium Z [Z]" />)
    await act(async () => {})
    expect(container.textContent).toBe('No description available')
    game.versionId = 32
    rerender(<ItemDescription name="Normalium Z [Z]" />)
    await act(async () => {})
    expect(container.textContent).toBe('Key crystal.')
    expect(fetch).toHaveBeenCalledWith('https://pokeapi.co/api/v2/item/normalium-z--held')
    expect(fetch).toHaveBeenCalledWith('https://pokeapi.co/api/v2/item/normalium-z--bag')
    expect(fetch).toHaveBeenCalledTimes(3)
  })

  it.each([
    ['red-blue', 35],
    ['blue-japan', 37],
    ['yellow', 38],
    ['gold-silver', 39],
  ])('uses the verified item reference in %s', async (_group, versionId) => {
    game.versionId = versionId
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        flavor_text_entries: [
          { language: { name: 'en' }, version_group: { name: 'ruby-sapphire' }, text: 'Restores 50 HP.' },
          { language: { name: 'en' }, version_group: { name: 'sun-moon' }, text: 'Restores 60 HP.' },
        ],
      }),
    })
    vi.stubGlobal('fetch', fetch)
    const { container } = render(<ItemDescription name="Super Potion" />)
    await act(async () => {})
    expect(container.textContent).toBe('Reference description (Ruby/Sapphire): Restores 50 HP.')
  })

  it('uses the original-game TM move name without a later-game description', async () => {
    game.versionId = 35
    const fetch = vi.fn(async (url: string) => {
      if (url.endsWith('/item/tm01')) return {
        ok: true,
        json: async () => ({
          machines: [{ version_group: { name: 'red-blue' }, machine: { url: 'https://pokeapi.co/api/v2/machine/1/' } }],
        }),
      }
      if (url.endsWith('/machine/1/')) return {
        ok: true,
        json: async () => ({ item: { name: 'tm01' }, version_group: { name: 'red-blue' }, move: { url: 'https://pokeapi.co/api/v2/move/5/' } }),
      }
      if (url.endsWith('/move/5/')) return {
        ok: true,
        json: async () => ({
          names: [{ language: { name: 'en' }, name: 'Mega Punch' }],
          flavor_text_entries: [{ language: { name: 'en' }, version_group: { name: 'ruby-sapphire' }, flavor_text: 'Later game move description.' }],
        }),
      }
      throw new Error(`Unexpected request: ${url}`)
    })
    vi.stubGlobal('fetch', fetch)
    const { container } = render(<ItemDescription name="TM01" />)
    await act(async () => {})
    expect(container.textContent).toBe('Move: Mega Punch')
  })

  it('uses a matching machine when a later game has no item description', async () => {
    game.versionId = 44
    const fetch = vi.fn(async (url: string) => {
      if (url.endsWith('/item/tr02')) return {
        ok: true,
        json: async () => ({
          machines: [{ version_group: { name: 'sword-shield' }, machine: { url: 'https://pokeapi.co/api/v2/machine/100/' } }],
        }),
      }
      if (url.endsWith('/machine/100/')) return {
        ok: true,
        json: async () => ({ item: { name: 'tr02' }, version_group: { name: 'sword-shield' }, move: { url: 'https://pokeapi.co/api/v2/move/1/' } }),
      }
      if (url.endsWith('/move/1/')) return {
        ok: true,
        json: async () => ({
          names: [{ language: { name: 'en' }, name: 'Test Move' }],
          flavor_text_entries: [{ language: { name: 'en' }, version_group: { name: 'sword-shield' }, flavor_text: 'Matching description.' }],
        }),
      }
      throw new Error(`Unexpected request: ${url}`)
    })
    vi.stubGlobal('fetch', fetch)
    const { container } = render(<ItemDescription name="TR02" />)
    await act(async () => {})
    expect(container.textContent).toBe('Move: Test Move. Matching description.')
  })

  it('uses the game-specific description for an HM with a generation suffix', async () => {
    game.versionId = 12
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        flavor_text_entries: [
          { language: { name: 'en' }, version_group: { name: 'emerald' }, text: 'Dive.' },
          { language: { name: 'en' }, version_group: { name: 'platinum' }, text: 'Rock Climb.' },
        ],
      }),
    })
    vi.stubGlobal('fetch', fetch)
    const { container } = render(<ItemDescription name="HM08 (G4)" />)
    await act(async () => {})
    expect(fetch).toHaveBeenCalledWith('https://pokeapi.co/api/v2/item/hm08')
    expect(container.textContent).toBe('Rock Climb.')
  })

  it('uses the loaded game version and keeps cached descriptions separate', async () => {
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        flavor_text_entries: [
          { language: { name: 'en' }, version_group: { name: 'ruby-sapphire' }, text: 'Older description.' },
          { language: { name: 'en' }, version_group: { name: 'emerald' }, text: 'Emerald description.' },
          { language: { name: 'en' }, version_group: { name: 'black-white' }, text: 'Black and White description.' },
        ],
      }),
    })
    vi.stubGlobal('fetch', fetch)
    const { container, rerender } = render(<ItemDescription name="Versioned Test Item" />)
    await act(async () => {})
    expect(container.textContent).toBe('Emerald description.')

    game.versionId = 21
    rerender(<ItemDescription name="Versioned Test Item" />)
    await act(async () => {})
    expect(container.textContent).toBe('Black and White description.')

    game.versionId = 3
    rerender(<ItemDescription name="Versioned Test Item" />)
    expect(container.textContent).toBe('Emerald description.')
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('does not substitute a different game description when the version is missing', async () => {
    const fetch = vi.fn().mockResolvedValue(response('Emerald description.'))
    vi.stubGlobal('fetch', fetch)
    game.versionId = 21
    const { container } = render(<ItemDescription name="Missing Version Test Item" />)
    await act(async () => {})
    expect(container.textContent).toBe('No description available')
  })

  it('does not fetch official descriptions for ROM hacks or unsupported games', () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    game.formatId = 'unbound'
    const { container, rerender } = render(<ItemDescription name="Potion" />)
    expect(container.textContent).toBe('No description available')
    game.formatId = null
    game.versionId = 255
    rerender(<ItemDescription name="Potion" />)
    expect(container.textContent).toBe('No description available')
    expect(fetch).not.toHaveBeenCalled()
  })
})
