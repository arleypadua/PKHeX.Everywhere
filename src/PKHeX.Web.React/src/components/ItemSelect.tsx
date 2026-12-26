import { useId, useMemo, useState } from 'react'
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
  const [focused, setFocused] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [activeId, setActiveId] = useState<number>()
  const descriptionId = useId()
  const uniqueItems = useMemo(() => {
    const seen = new Set<number>()
    return items.filter((item) => {
      const id = item.id
      if (seen.has(id)) return false
      seen.add(id)
      return true
    })
  }, [items])
  const options = useMemo(
    () => uniqueItems.map((item) => ({ value: item.id, label: item.name, icon: hasIcon(item), isUnknown: item.isUnknown })),
    [uniqueItems],
  )
  const preview = uniqueItems.find((item) => item.id === (dropdownOpen ? activeId : value))

  return (
    <Popover
      title={preview?.name}
      trigger="focus"
      placement="right"
      open={focused && !!preview}
      onOpenChange={setFocused}
      content={preview && <ItemDescription name={preview.name} isUnknown={preview.isUnknown} enabled={focused} />}
    >
      <div style={{ width: '100%' }}>
        <Select<number, { value: number; label: string; icon: boolean; isUnknown?: boolean }>
          value={value}
          aria-label={label ?? 'Item'}
          aria-describedby={focused && preview ? descriptionId : undefined}
          placeholder={placeholder}
          style={{ width: '100%' }}
          showSearch={{ searchValue: search, onSearch: setSearch, optionFilterProp: 'label' }}
          virtual
          options={options}
          optionRender={({ data }) => <ItemOption icon={data.icon} name={data.label} isUnknown={data.isUnknown} />}
          labelRender={({ value, label }) => (
            <ItemOption
              icon={uniqueItems.some((item) => item.id === Number(value) && hasIcon(item))}
              name={String(label)}
              isUnknown={uniqueItems.find((item) => item.id === Number(value))?.isUnknown}
            />
          )}
          onActive={(id) => setActiveId(id ?? undefined)}
          onOpenChange={(open) => {
            setDropdownOpen(open)
            if (!open) setActiveId(undefined)
          }}
          onSelect={() => setSearch('')}
          onChange={(id) => {
            const item = items.find((item) => item.id === id)
            if (item) onChange(item)
          }}
        />
        {focused && preview && (
          <span id={descriptionId} role="status" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>
            {preview.name}: <ItemDescription name={preview.name} isUnknown={preview.isUnknown} />
          </span>
        )}
      </div>
    </Popover>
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
