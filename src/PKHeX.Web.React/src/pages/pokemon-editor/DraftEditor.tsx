import { Suspense, type ReactNode } from 'react'
import { Flex, Spin, Tabs } from 'antd'
import { draftHandle } from '@pkhex-everywhere/engine'
import { usePokemon, usePokemonDetails } from '@pkhex-everywhere/react'
import { PageHeader } from '../../components/PageHeader'
import { PokemonImage } from '../../components/PokemonImage'
import { DescriptionTab } from './DescriptionTab'
import { LegalityBanner } from './LegalityBanner'
import { MovesTab } from './MovesTab'
import { TrainerTab } from './TrainerTab'
import { MetConditionsTab } from './MetConditionsTab'
import { StatsTab } from './StatsTab'

interface DraftEditorProps {
  actions: ReactNode
}

export function DraftEditor({ actions }: DraftEditorProps) {
  const { pokemon } = usePokemon(draftHandle)
  const { details } = usePokemonDetails(draftHandle)

  return (
    <Flex vertical gap={20}>
      <PageHeader title="Pokemon" extra={<PokemonImage pokemon={pokemon} />} />
      {details.legality && <LegalityBanner legality={details.legality} />}
      <Tabs
        items={[
          { key: 'description', label: 'Description', children: <Suspense fallback={<Spin />}><DescriptionTab /></Suspense> },
          { key: 'metConditions', label: 'Met Conditions', children: <Suspense fallback={<Spin />}><MetConditionsTab /></Suspense> },
          { key: 'stats', label: 'Stats', children: <Suspense fallback={<Spin />}><StatsTab /></Suspense> },
          { key: 'moves', label: 'Moves', children: <Suspense fallback={<Spin />}><MovesTab /></Suspense> },
          { key: 'trainer', label: 'Trainer', children: <Suspense fallback={<Spin />}><TrainerTab /></Suspense> },
        ]}
      />
      <Flex justify="end">{actions}</Flex>
    </Flex>
  )
}
