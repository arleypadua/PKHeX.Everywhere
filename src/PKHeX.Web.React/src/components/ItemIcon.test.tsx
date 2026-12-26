import { describe, expect, it } from 'vitest'
import { failToLoad, render } from '../testing/render'
import { ItemIcon } from './ItemIcon'

describe('ItemIcon', () => {
  it('tries the new sprite when an item changes after an error', () => {
    const { container, rerender } = render(<ItemIcon name="Missing item" />)
    failToLoad(container.querySelector('img')!)
    expect(container.querySelector('img')).toBeNull()

    rerender(<ItemIcon name="Potion" />)
    expect(container.querySelector('img')?.getAttribute('src')).toContain('/potion.png')
  })

  it.each(["King's Rock", 'King\u2019s Rock'])('uses the correct sprite for %s', (name) => {
    const { container } = render(<ItemIcon name={name} />)
    expect(container.querySelector('img')?.getAttribute('src')).toContain('/kings-rock.png')
  })

  it.each([
    ['BrightPowder', 'bright-powder'],
    ['Elixer', 'elixir'],
    ['Max Elixer', 'max-elixir'],
    ['S.S. Ticket', 'ss-ticket'],
    ['S.S. Ticket (HG/SS)', 'ss-ticket'],
    ['S.S. Ticket (OR/AS)', 'ss-ticket--hoenn'],
    ['S.S. Ticket (GP/GE)', 'ss-ticket--letsgo'],
    ['Storage Key (DPPt)', 'storage-key'],
    ['Storage Key (OR/AS)', 'storage-key--sea-mauville'],
  ])('uses the PokeAPI sprite for %s', (name, sprite) => {
    const { container } = render(<ItemIcon name={name} />)
    expect(container.querySelector('img')?.getAttribute('src')).toContain(`/${sprite}.png`)
  })
})
