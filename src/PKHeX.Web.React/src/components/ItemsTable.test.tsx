import { act } from 'react'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { OwnedItem } from '@pkhex-everywhere/engine'
import { render } from '../testing/render'
import { ItemsTable } from './ItemsTable'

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

describe('ItemsTable', () => {
  it('opens item metadata on keyboard focus', async () => {
    const item = { id: 1, index: 4, name: 'Potion', count: 2, maxCount: 99, isUnknown: false } as OwnedItem
    const { container } = render(<ItemsTable items={[item]} onEdit={() => {}} />)
    const button = Array.from(container.querySelectorAll('button')).find((element) => element.textContent === 'Potion')!
    await act(async () => { button.focus() })
    const descriptionId = button.getAttribute('aria-describedby')
    expect(descriptionId).toBeTruthy()
    const tooltip = document.getElementById(descriptionId!)
    expect(tooltip?.textContent).toContain('Max')
    expect(tooltip?.textContent).toContain('99')
    expect(tooltip?.textContent).toContain('Description of Potion')
  })
})
