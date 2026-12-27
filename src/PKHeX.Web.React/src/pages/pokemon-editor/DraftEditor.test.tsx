import { act, Suspense } from 'react'
import { beforeAll, expect, it, vi } from 'vitest'
import { render } from '../../testing/render'
import { DraftEditor } from './DraftEditor'

const state = vi.hoisted(() => ({ pending: null as Promise<void> | null }))
vi.mock('@pkhex-everywhere/react', () => ({
  usePokemon: () => ({ pokemon: {} }),
  usePokemonDetails: () => ({ details: { legality: null } }),
}))
vi.mock('../../components/PageHeader', () => ({ PageHeader: () => <div>Pokemon editor</div> }))
vi.mock('../../components/PokemonImage', () => ({ PokemonImage: () => null }))
vi.mock('./DescriptionTab', () => ({ DescriptionTab: () => <p>Description content</p> }))
vi.mock('./MetConditionsTab', () => ({ MetConditionsTab: () => <p>Met content</p> }))
vi.mock('./StatsTab', () => ({ StatsTab: () => <p>Stats content</p> }))
vi.mock('./TrainerTab', () => ({ TrainerTab: () => <p>Trainer content</p> }))
vi.mock('./MovesTab', () => ({
  MovesTab: () => {
    if (state.pending) throw state.pending
    return <p>Moves content</p>
  },
}))

beforeAll(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }))
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  })
})

it('keeps the editor and save action visible while a tab loads', async () => {
  let resolve!: () => void
  state.pending = new Promise<void>((done) => { resolve = done })
  const { container } = render(<Suspense fallback={<p>Page loading</p>}>
    <DraftEditor actions={<button>Save</button>} />
  </Suspense>)
  const tab = [...container.querySelectorAll<HTMLElement>('[role="tab"]')].find((item) => item.textContent === 'Moves')!
  await act(async () => { tab.click() })
  expect(container.textContent).toContain('Pokemon editor')
  expect(container.textContent).toContain('Save')
  expect(container.textContent).not.toContain('Page loading')
  expect(container.querySelector('.ant-spin')).not.toBeNull()

  await act(async () => {
    state.pending = null
    resolve()
  })
  expect(container.textContent).toContain('Moves content')
})
