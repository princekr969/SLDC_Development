import { Button } from '@/components/ui/button.tsx';
import { useEffect, useRef, useState } from 'react';
import { FileSpreadsheetIcon, Loader2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import { toast } from '@/components/ui/use-toast.ts';
import getJWTCookie from '@/utils/getJWTCookie.ts';
import { useZoneMap } from '@/context/zoneMapContext';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/context/authContext';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { MissingDataType } from '@/types/MissingDataType';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { DateTime } from 'luxon';

const baseURL = '/api';

export default function MissingData() {
  const fileInputRef = useRef(null);
  const [file, setFile] = useState<File | null>(null);
  const [payload, setPayload] = useState<object[]>([]);
  const zoneMap = useZoneMap();
  const [uploading, setUploading] = useState<boolean | undefined>(undefined);
  const [inserted, setInserted] = useState<number | undefined>(undefined);
  const [updated, setUpdated] = useState<number | undefined>(undefined);
  const auth = useAuth();
  const [month, setMonth] = useState<string | undefined>(undefined);
  const [year, setYear] = useState<string | undefined>(
    DateTime.now().setZone('Asia/Kolkata').year.toString()
  );
  const [fetching, setFetching] = useState<boolean>(false);
  const [missingData, setMissingData] = useState<MissingDataType[]>(null);

  useEffect(() => {
    if (file) {
      parseExcel(file);
    }
  }, [file]);

  if (!auth || !auth.auth || !zoneMap.map) {
    return (
      <div className={'flex flex-col gap-4 m-2'}>
        <Skeleton className={'h-[80vh]'} />
      </div>
    );
  }

  function handleFileButton() {
    fileInputRef.current.click();
  }

  function handleInputChange(e) {
    setFile(e.target.files[0]);
  }

  function parseExcel(file: File) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { cellDates: true, raw: true });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const json = XLSX.utils.sheet_to_json(sheet);
      preparePayload(json);
    };
    reader.readAsArrayBuffer(file);
  }

  function preparePayload(data) {
    if (!zoneMap.map) {
      toast({
        description: 'Unable to fetch zones',
      });

      return;
    }
    const p: object[] = [];
    const colMap = new Map<string, string>();

    Object.keys(data[0]).forEach((col) => {
      const colName = data[0][col].split(' ')[0].toUpperCase();

      Object.keys(zoneMap.map!).forEach((z) => {
        if (colName === zoneMap.map![z]) {
          colMap.set(zoneMap.map![z], col);
        }
      });

      if (data[0][col] === 'Timestamp') {
        colMap.set('timestamp', col);
      }
    });

    for (let i = 1; i < data.length; i++) {
      const r = {};
      const t: Date = data[i][colMap.get('timestamp')].toISOString();

      if (!t) {
        continue;
      }

      r['timestamp'] = t;

      Object.keys(zoneMap.map).forEach((z) => {
        r[z] = data[i][colMap.get(zoneMap.map![z])];
      });

      p.push(r);
    }

    setPayload(p);
  }

  function handleUpload() {
    setUploading(true);

    fetch(`${baseURL}/data/missing/fill`, {
      mode: 'cors',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: getJWTCookie(document.cookie),
      },
      body: JSON.stringify({ data: payload }),
    })
      .then((res) => res.json())
      .then((res) => {
        setUploading(false);
        setInserted(res.inserted);
        setUpdated(res.updated);
      })
      .catch((e) => {
        setUploading(undefined);
        toast({
          description: 'Unable to upload data',
        });
      });
  }

  function handleYearInput(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.value.match(/^[0-9]{0,4}$/)) {
      setYear(e.target.value);
    }
  }

  function handleMissingFetch() {
    if (!month || !year) {
      toast({
        description: 'Please select month and year',
        duration: 4000,
      });

      return;
    }

    setFetching(true);

    fetch(`${baseURL}/data/missing?month=${month}&year=${year}`, {
      mode: 'cors',
      credentials: 'include',
    })
      .then((res) => {
        if (res.ok) {
          return res.json();
        } else {
          toast({
            variant: 'destructive',
            description: 'Unable to fetch data',
            duration: 4000,
          });
        }
      })
      .then((res) => {
        if (!res) {
          return;
        }

        setMissingData(res);
      })
      .catch(() => {
        toast({
          variant: 'destructive',
          description: 'Unable to fetch data',
          duration: 4000,
        });
      })
      .finally(() => setFetching(false));
  }

  const monthSelector = (
    <Select onValueChange={(v) => setMonth(v)}>
      <SelectTrigger className={'max-w-36'} aria-label={'Month'}>
        <SelectValue placeholder={'Select Month'} />
      </SelectTrigger>
      <SelectContent className={'md:max-h-[30vh]'}>
        {[
          'January',
          'February',
          'March',
          'April',
          'May',
          'June',
          'July',
          'August',
          'September',
          'October',
          'November',
          'December',
        ].map((month, i) => (
          <SelectItem key={i} value={(i + 1).toString()}>
            {month}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  const table = missingData && (
    <Table
      containerClassName={
        'md:max-w-[80vw] max-h-[60vh] self-center border-2 mt-1 rounded'
      }
    >
      <TableHeader>
        <TableRow>
          <TableHead className={'text-center'}>Date</TableHead>
          <TableHead className={'text-center'}>Missing Blocks</TableHead>
        </TableRow>
      </TableHeader>
      {missingData.length > 0 && (
        <TableBody>
          {missingData.map((d, i) => (
            <TableRow key={i}>
              <TableCell className={'text-center'}>
                {DateTime.fromISO(d.date).toFormat('d LLL yyyy')}
              </TableCell>
              <TableCell className={'text-center'}>{d.count}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      )}
      {missingData.length === 0 && (
        <TableBody>
          <TableRow>
            <TableCell className={'text-center'} colSpan={2}>
              No block Missing
            </TableCell>
          </TableRow>
        </TableBody>
      )}
    </Table>
  );

  return (
    <div className={'flex flex-col gap-2 py-2 mx-4'}>
      <h1 className={'text-xl'}>Missing Data</h1>
      <div className={'flex flex-col gap-1'}>
        <h1 className="text-lg font-semibold">Upload data</h1>
        <div className={'flex gap-2 items-center'}>
          <Button onClick={handleFileButton}>
            <input
              ref={fileInputRef}
              type={'file'}
              accept={
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
              }
              className={'hidden w-0 h-0'}
              onChange={(e) => handleInputChange(e)}
            />
            <FileSpreadsheetIcon className={'w-4 h-4'} /> Select File
          </Button>
          {file && <div>{file?.name}</div>}
        </div>
        {payload.length > 0 && <div> Records found: {payload.length} </div>}
        {payload.length > 0 && (
          <div>
            <Button onClick={handleUpload}>
              Upload Data{' '}
              {uploading && <Loader2 className={'ml-2 h-4 w-4 animate-spin'} />}
            </Button>
          </div>
        )}
        {uploading === false && (
          <div>
            <div>Inserted: {inserted}</div>
            <div>Updated: {updated}</div>
          </div>
        )}
      </div>
      <div className={'flex flex-col gap-1 mt-2'}>
        <h1 className={'text-lg font-semibold'}>Missing Blocks per Month</h1>
        <div className={'flex gap-2'}>
          {monthSelector}
          <Input
            placeholder="YYYY"
            className={'max-w-16'}
            maxLength={4}
            value={year}
            onChange={handleYearInput}
          />
          <Button onClick={handleMissingFetch}>
            Get
            {fetching && <Loader2 className={'ml-2 h-4 w-4 animate-spin'} />}
          </Button>
        </div>
        {table}
      </div>
    </div>
  );
}
