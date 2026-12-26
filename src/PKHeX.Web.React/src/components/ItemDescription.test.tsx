import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render } from '../testing/render'
import { ItemDescription } from './ItemDescription'

const response = (text: string) =>
  ({ ok: true, json: async () => ({ flavor_text_entries: [{ language: { name: 'en' }, text }] }) }) as Response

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
})
