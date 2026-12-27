import { act } from 'react'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { render } from '../testing/render'
import { ItemSelect } from './ItemSelect'

vi.mock('./ItemDescription', () => ({
  ItemDescription: ({ name, enabled = true }: { name: string; enabled?: boolean }) => enabled ? `Description of ${name}` : 'Not loaded',
}))

beforeAll(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }))
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  })
})

describe('ItemSelect', () => {
  it('deduplicates large item lists without repeatedly scanning earlier entries', async () => {
    let idReads = 0
    const items = Array.from({ length: 200 }, (_, id) => ({
      get id() { idReads++; return id },
      name: `Item ${id}`,
    }))

    const { container } = render(<ItemSelect items={items} value={1} onChange={() => {}} />)
    expect(idReads).toBeLessThan(items.length * 30)

    const initialReads = idReads
    const input = container.querySelector<HTMLInputElement>('input[role="combobox"]')!
    await act(async () => { input.focus() })
    await act(async () => { input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', keyCode: 40, bubbles: true })) })
    expect(idReads - initialReads).toBeLessThan(items.length * 2)
  })

  it('keeps the first duplicate and updates when the item list changes', async () => {
    const { container, rerender } = render(
      <ItemSelect items={[{ id: 1, name: 'First' }, { id: 1, name: 'Duplicate' }]} value={1} onChange={() => {}} />,
    )
    const input = container.querySelector<HTMLInputElement>('input[role="combobox"]')!
    await act(async () => { input.focus() })
    expect(container.querySelector('[role="status"]')?.textContent).toBe('First: Description of First')

    rerender(<ItemSelect items={[{ id: 1, name: 'Updated' }, { id: 1, name: 'Duplicate' }]} value={1} onChange={() => {}} />)
    expect(container.querySelector('[role="status"]')?.textContent).toBe('Updated: Description of Updated')
  })

  it('exposes the selected and keyboard-highlighted descriptions', async () => {
    const { container } = render(
      <ItemSelect items={[{ id: 1, name: 'Potion' }, { id: 2, name: 'Elixir' }]} value={2} onChange={() => {}} />,
    )
    const input = container.querySelector<HTMLInputElement>('input[role="combobox"]')!
    expect(input.getAttribute('aria-label')).toBe('Item')
    await act(async () => { input.focus() })
    const status = () => container.querySelector('[role="status"]')
    expect(status()?.textContent).toBe('Elixir: Description of Elixir')
    expect(input.getAttribute('aria-describedby')).toBe(status()?.id)

    await act(async () => { input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', keyCode: 40, bubbles: true })) })
    await act(async () => {})
    expect(status()?.textContent).toContain('Description of')

    await act(async () => { input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', keyCode: 38, bubbles: true })) })
    await act(async () => {})
    expect(status()?.textContent).toBe('Potion: Description of Potion')
  })
})
