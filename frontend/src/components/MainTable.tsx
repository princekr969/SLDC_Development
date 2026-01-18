import { GraphInputData } from '@/types/GraphInputData.ts';
import { useEffect, useRef, useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table.tsx';
import capitalize from '@/utils/capitalize.ts';
import { format } from 'date-fns';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { Button } from '@/components/ui/button.tsx';

interface MainTableProps {
  data: GraphInputData[];
  timestamps: string[];
  className?: string;
}

export default function MainTable({
  data,
  timestamps,
  className,
}: MainTableProps) {
  const [dataDisplay, setDataDisplay] = useState([]);
  const intermediate = useRef<GraphInputData[]>([]);
  const [columns, setColumns] = useState<ColumnDef<any>[]>();
  const table = useReactTable({
    data: dataDisplay,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  const prepData = useRef([]);

  useEffect(() => {
    intermediate.current = [];

    data.forEach((d) => {
      if (d.type === 'area') {
        intermediate.current.push(d);
      }
    });

    intermediate.current.sort((a, b) => {
      if (a.zone_name === 'all') {
        return -1;
      }
      if (b.zone_name === 'all') {
        return 1;
      }
      return a.zone_name.localeCompare(b.zone_name);
    });

    prepData.current = [];
    for (let i = 0; i < timestamps.length; i++) {
      const o = { timestamp: format(timestamps[i], 'd MMM h:mm aaa') };
      intermediate.current.forEach((d) => {
        o[d.zone_name] = d.data[i];
      });

      prepData.current.push(o);
    }

    setDataDisplay(prepData.current);

    setColumns([
      { accessorKey: 'timestamp', header: 'Time' },
      ...intermediate.current.map((d) => ({
        accessorKey: d.zone_name,
        header: capitalize(d.zone_name),
      })),
    ]);
  }, [data]);

  if (data.length === 0) {
    return (
      <Table className={'w-fit'}>
        <TableHeader>No Data</TableHeader>
      </Table>
    );
  }

  return (
    <div className={className}>
      <div className={'rounded-md border'}>
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className={'h-24 text-center'}
                >
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-end space-x-2 py-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
