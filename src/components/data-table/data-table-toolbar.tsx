import type { Table } from "@tanstack/react-table"
import { Search } from "lucide-react"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"

interface DataTableToolbarProps<TData> {
  table: Table<TData>
  searchKey: string
  placeholder?: string
}

export function DataTableToolbar<TData>({
  table,
  searchKey,
  placeholder,
}: DataTableToolbarProps<TData>) {
  return (
    <InputGroup className="max-w-sm">
      <InputGroupAddon>
        <Search className="size-4" />
      </InputGroupAddon>
      <InputGroupInput
        placeholder={placeholder}
        value={(table.getColumn(searchKey)?.getFilterValue() as string) ?? ""}
        onChange={(e) => table.getColumn(searchKey)?.setFilterValue(e.target.value)}
      />
    </InputGroup>
  )
}
