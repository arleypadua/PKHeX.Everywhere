import { act, Suspense, useState } from 'react'
import { App } from 'antd'
import { createEngine, type EngineHost } from '@pkhex-everywhere/engine'
import { EngineProvider } from '@pkhex-everywhere/react'
import { afterEach, expect, it, vi } from 'vitest'
import { render } from '../testing/render'
import { ItemDescription } from './ItemDescription'
import { ItemSelect } from './ItemSelect'

afterEach(() => vi.unstubAllGlobals())

it('keeps the surrounding interaction mounted while the first game version loads', async () => {
  let resolveVersion!: (value: { versionId: number; formatId: null }) => void
  const version = new Promise<{ versionId: number; formatId: null }>((resolve) => { resolveVersion = resolve })
  const calls = vi.fn(() => version)
  const host: EngineHost = {
    ready: async () => {},
    onChange: () => {},
    onEvent: () => {},
    onProgress: () => {},
    getAssemblyExports: async () => ({
      PKHeX: { Everywhere: { Engine: { EngineExports: {
        Call: async () => JSON.stringify({ ok: true, value: await calls() }),
      } } } },
    }),
  }
  const engine = createEngine({ host })
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      flavor_text_entries: [{ language: { name: 'en' }, version_group: { name: 'emerald' }, text: 'Restores health.' }],
    }),
  }))

  function Interaction() {
    const [open, setOpen] = useState(false)
    return <div>
      <input aria-label="Unsaved value" defaultValue="kept" />
      <button onClick={() => setOpen(true)}>Open preview</button>
      {open && <ItemDescription name="Suspense Test Potion" />}
    </div>
  }

  const { container } = render(<EngineProvider engine={engine}>
    <Suspense fallback={<p>Page loading</p>}><Interaction /></Suspense>
  </EngineProvider>)
  const input = container.querySelector<HTMLInputElement>('input')!
  input.value = 'edited'
  await act(async () => { container.querySelector('button')!.click() })
  expect(container.textContent).toContain('Loading...')
  expect(container.textContent).not.toContain('Page loading')
  expect(container.querySelector('input')).toBe(input)
  expect(input.value).toBe('edited')

  await act(async () => { resolveVersion({ versionId: 3, formatId: null }) })
  expect(container.textContent).toContain('Restores health.')
  expect(container.querySelector('input')).toBe(input)
  expect(calls).toHaveBeenCalledTimes(1)
})

it('does not request the game version for disabled or unknown descriptions', () => {
  const host: EngineHost = {
    ready: async () => {},
    onChange: () => {},
    onEvent: () => {},
    onProgress: () => {},
    getAssemblyExports: vi.fn(),
  }
  const { container } = render(<EngineProvider engine={createEngine({ host, lazy: true })}>
    <ItemDescription name="Potion" enabled={false} />
    <ItemDescription name="Unknown" isUnknown />
  </EngineProvider>)
  expect(container.textContent).toBe('Hover to load descriptionNo description available')
  expect(host.getAssemblyExports).not.toHaveBeenCalled()
})

it('keeps the item selector focused while its preview loads the game version', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }))
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  })
  let resolveVersion!: (value: { versionId: number; formatId: null }) => void
  const version = new Promise<{ versionId: number; formatId: null }>((resolve) => { resolveVersion = resolve })
  const host: EngineHost = {
    ready: async () => {},
    onChange: () => {},
    onEvent: () => {},
    onProgress: () => {},
    getAssemblyExports: async () => ({
      PKHeX: { Everywhere: { Engine: { EngineExports: {
        Call: async () => JSON.stringify({ ok: true, value: await version }),
      } } } },
    }),
  }
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      flavor_text_entries: [{ language: { name: 'en' }, version_group: { name: 'emerald' }, text: 'Selector description.' }],
    }),
  }))
  const { container } = render(<EngineProvider engine={createEngine({ host })}><App>
    <Suspense fallback={<p>Page loading</p>}>
      <ItemSelect items={[{ id: 1, name: 'Suspense Selector Potion' }]} value={1} onChange={() => {}} />
    </Suspense>
  </App></EngineProvider>)
  const input = container.querySelector<HTMLInputElement>('input[role="combobox"]')!
  await act(async () => { input.focus() })
  expect(container.querySelector('input')).toBe(input)
  expect(document.activeElement).toBe(input)
  expect(container.textContent).not.toContain('Page loading')
  expect(container.querySelector('[role="status"]')?.textContent).toContain('Loading...')

  await act(async () => { resolveVersion({ versionId: 3, formatId: null }) })
  expect(container.querySelector('[role="status"]')?.textContent).toContain('Selector description.')
  expect(document.activeElement).toBe(input)
})
