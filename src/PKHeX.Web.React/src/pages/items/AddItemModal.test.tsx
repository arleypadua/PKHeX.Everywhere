import { act, type ReactNode } from 'react'
import type { AddableItem, Pouch } from '@pkhex-everywhere/engine'
import { describe, expect, it, vi } from 'vitest'
import { render } from '../../testing/render'
import { AddItemModal } from './AddItemModal'

const state = vi.hoisted(() => ({ lists: [] as AddableItem[][], saving: false }))

vi.mock('antd', () => ({
  Modal: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  Flex: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  InputNumber: ({ onChange }: { onChange: (value: number) => void }) =>
    <button onClick={() => onChange(2)}>Change quantity</button>,
}))
vi.mock('../../components/ItemSelect', () => ({
  ItemSelect: ({ items }: { items: AddableItem[] }) => {
    state.lists.push(items)
    return null
  },
}))
vi.mock('../../components/ItemDescription', () => ({ ItemDescription: () => null }))
vi.mock('./useSetItem', () => ({ useSetItem: () => ({ submit: vi.fn(), saving: state.saving }) }))

describe('AddItemModal', () => {
  it('reuses sorted choices across quantity and saving updates, and refreshes them for a new list', () => {
    state.lists = []
    state.saving = false
    const potion = { id: 1, index: 1, name: 'Potion', maxCount: 99 }
    const elixir = { id: 2, index: 2, name: 'Elixir', maxCount: 99 }
    const pouch: Pouch = { name: 'Items', items: [], addable: [potion, elixir] }
    const { container, rerender } = render(<AddItemModal pouch={pouch} onClose={() => {}} />)
    const first = state.lists.at(-1)!
    expect(first.map((item) => item.name)).toEqual(['Elixir', 'Potion'])
    expect(pouch.addable).toEqual([potion, elixir])

    act(() => container.querySelector('button')!.click())
    expect(state.lists.at(-1)).toBe(first)

    state.saving = true
    rerender(<AddItemModal pouch={pouch} onClose={() => {}} />)
    expect(state.lists.at(-1)).toBe(first)

    const nextPouch = { ...pouch, addable: [potion] }
    rerender(<AddItemModal pouch={nextPouch} onClose={() => {}} />)
    expect(state.lists.at(-1)).not.toBe(first)
    expect(state.lists.at(-1)).toEqual([potion])
  })
})
