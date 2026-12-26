import { useState } from 'react'
import { Popover, Select, Space } from 'antd'
import { ItemDescription } from './ItemDescription'
import { ItemIcon } from './ItemIcon'

interface Item {
  id: number
  name: string
  isUnknown?: boolean
}

const hasIcon = (item: Item) => item.id !== 0 && !item.isUnknown

interface ItemSelectProps<T extends Item> {
  items: T[]
  label?: string
  value?: number
  placeholder?: string
  onChange: (item: T) => void
}

export function ItemSelect<T extends Item>({ items, label, value, placeholder = 'Select an item', onChange }: ItemSelectProps<T>) {
  const [search, setSearch] = useState('')
  const uniqueItems = items.filter((item, index) => items.findIndex((candidate) => candidate.id === item.id) === index)

  return (
    <Select<number, { value: number; label: string; icon: boolean; isUnknown?: boolean }>
      value={value}
      aria-label={label}
      placeholder={placeholder}
      style={{ width: '100%' }}
      showSearch={{ searchValue: search, onSearch: setSearch, optionFilterProp: 'label' }}
      virtual
      options={uniqueItems.map((item) => ({ value: item.id, label: item.name, icon: hasIcon(item), isUnknown: item.isUnknown }))}
      optionRender={({ data }) => <ItemOption icon={data.icon} name={data.label} isUnknown={data.isUnknown} />}
      labelRender={({ value, label }) => (
        <ItemOption
          icon={uniqueItems.some((item) => item.id === Number(value) && hasIcon(item))}
          name={String(label)}
          isUnknown={uniqueItems.find((item) => item.id === Number(value))?.isUnknown}
        />
      )}
      onSelect={() => setSearch('')}
      onChange={(id) => {
        const item = items.find((item) => item.id === id)
        if (item) onChange(item)
      }}
    />
  )
}

function ItemOption({ icon, name, isUnknown }: { icon: boolean; name: string; isUnknown?: boolean }) {
  const [open, setOpen] = useState(false)

  return (
    <Popover
      title={name}
      trigger="hover"
      onOpenChange={setOpen}
      content={<ItemDescription name={name} isUnknown={isUnknown} enabled={open} />}
    >
      <Space size={5}>
        {icon && <ItemIcon name={name} />}
        <span>{name}</span>
      </Space>
    </Popover>
  )
}
