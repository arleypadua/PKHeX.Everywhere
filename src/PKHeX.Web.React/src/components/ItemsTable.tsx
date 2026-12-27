import { useState } from 'react'
import { Button, Descriptions, Popover, Table, type TableColumnsType } from 'antd'
import type { OwnedItem } from '@pkhex-everywhere/engine'
import { ItemDescription } from './ItemDescription'
import { ItemIcon } from './ItemIcon'
import { NumberFilter } from './filters/NumberFilter'
import { containsText } from './filters/containsText'
import { TextFilter } from './filters/TextFilter'

interface ItemsTableProps {
  items: OwnedItem[]
  onEdit: (item: OwnedItem) => void
}

export function ItemsTable({ items, onEdit }: ItemsTableProps) {
  const columns: TableColumnsType<OwnedItem> = [
    {
      key: 'icon',
      width: 60,
      render: (_, item) => !item.isUnknown && <ItemIcon name={item.name} />,
    },
    {
      title: 'Name',
      dataIndex: 'name',
      render: (_, item) => <ItemInfo item={item} />,
      sorter: (a, b) => a.name.localeCompare(b.name),
      filterDropdown: (props) => <TextFilter {...props} placeholder="Name" />,
      onFilter: (value, item) => containsText(item.name, value),
    },
    {
      title: 'Description',
      key: 'description',
      render: (_, item) => <ItemDescription name={item.name} isUnknown={item.isUnknown} />,
    },
    {
      title: 'Amount',
      dataIndex: 'count',
      sorter: (a, b) => a.count - b.count,
      filterDropdown: (props) => <NumberFilter {...props} placeholder="Amount" min={0} />,
      onFilter: (value, item) => item.count === value,
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, item) => (
        <Button type="link" onClick={() => onEdit(item)}>
          Edit
        </Button>
      ),
    },
  ]

  return (
    <Table
      rowKey={(item) => (item.isUnknown ? item.name : item.id)}
      dataSource={items}
      columns={columns}
      size="small"
      scroll={{ x: 'max-content' }}
      pagination={{ hideOnSinglePage: true }}
    />
  )
}

function ItemInfo({ item }: { item: OwnedItem }) {
  const [open, setOpen] = useState(false)

  return (
    <Popover
      title={item.name}
      trigger={['hover', 'focus']}
      onOpenChange={setOpen}
      content={
        <Descriptions
          size="small"
          column={1}
          items={[
            { key: 'id', label: 'ID', children: item.id },
            { key: 'index', label: 'Index', children: item.index },
            { key: 'amount', label: 'Amount', children: item.count },
            { key: 'max', label: 'Max', children: item.maxCount },
            {
              key: 'description',
              label: 'Description',
              children: <ItemDescription name={item.name} isUnknown={item.isUnknown} enabled={open} />,
            },
          ]}
        />
      }
    >
      <button type="button" style={{ cursor: 'help', background: 'none', border: 0, padding: 0, color: 'inherit', font: 'inherit' }}>
        {item.name}
      </button>
    </Popover>
  )
}
