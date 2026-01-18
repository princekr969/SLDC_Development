import { useAuth } from '@/context/authContext.tsx';
import { useEffect, useState, useRef } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs.tsx';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover.tsx';
import capitalize from '@/utils/capitalize.ts';
import { Skeleton } from '@/components/ui/skeleton.tsx';
import { format } from 'date-fns';
import { DateTime } from 'luxon';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table.tsx';
import { FileDown } from 'lucide-react';
import { MTLFReport } from '@/services/PDFService';
import { MTLFExcel } from '@/services/excelService';
import { MTLFGraphData } from '@/types/MainGraphData';
import MTLFGraph from '@/components/graphs/MTLFGraph';
import { Button } from '@/components/ui/button';
import { CalendarRange } from 'lucide-react';
import ComparisionGraph from '@/components/graphs/ComparisionGraph';
import { cn } from '@/lib/utils';

const screenWidth = window.screen.width;
const baseURL = '/api';

export default function MTLF() {
  const auth = useAuth();
  const [zoneMap, setZoneMap] = useState<{ [key: number]: string }>({});
  const [zone, setZone] = useState(auth.zone_id);
  const [loading, setLoading] = useState(true);
  const [demand, setDemand] = useState<MTLFGraphData[]>([]);
  const yMinRef = useRef<number>(10000);
  const yMaxRef = useRef<number>(0);
  const [comparision, setComparison] = useState<boolean>(false);
  const [latestIndex, setLatestIndex] = useState<number>(-1);
  const [groupedDemand, setGroupedDemand] = useState<{ [hour: number]: { [day: number]: number | null } }>({});

  useEffect(() => {
    fetch(`${baseURL}/zone`, {
      mode: 'cors',
    })
      .then((res) => res.json())
      .then((data) => {
        for (const key in data) {
          const name = data[key].zone_name;
          setZoneMap((prev) => ({ ...prev, [key]: name }));
        }
        setLoading(false);
        Object.keys(data).map((key) => {
          if (data[key].zone_name.toLowerCase() === 'total') {
            setZone(Number(key));
          }
        });
      });
  }, []);

  useEffect(() => {
    if (zone === -1) {
      return;
    }

    let now = DateTime.now().setZone('Asia/Kolkata');
    const start = now.set({ hour: 0, minute: 0, second: 0, millisecond: 0 });
    const end = start.plus({ day: 7 }).minus({hour: 1});
    now = now.set({ minute: 15, second: 0, millisecond: 0 });

    const weekAheadFetch = fetch(
      `${baseURL}/data/forecast/mtlf?start=${start.toUTC().toISO()}&end=${end.toUTC().toISO()}&zone=${zone}&type=mtlf_week_ahead`,
      {
        mode: 'cors',
        credentials: 'include',
      }
    );

    // const monthAheadFetch = fetch(
    //     `${baseURL}/data/forecast/mtlf?start=${start.toUTC().toISO()}&end=${end.toUTC().toISO()}&zone=${zone}&type=mtlf_month_ahead`,
    //     {
    //       mode: 'cors',
    //       credentials: 'include',
    //     }
    //   );

    function fetchDemand() {
      Promise.all([
        weekAheadFetch,
        // monthAheadFetch
      ])
        .then((res) => Promise.all(res.map((r) => r.json())))
        .then((data) => {
          const [weekAheadData] = data;
          const values: MTLFGraphData[] = [];
          yMaxRef.current = 0;
          yMinRef.current = 10000;
          const grouped: { [hour: number]: { [day: number]: number | null } } = {};
    
          for (let i = 0; i < weekAheadData.length; i++) {
            const timeObj = DateTime.fromISO(weekAheadData[i].time).setZone('Asia/Kolkata');
            
            const date = timeObj.toJSDate();
            const hour = timeObj.hour;
            const dayDiff = Math.floor(timeObj.diff(DateTime.now().startOf('day'), 'days').days);
    
            if (dayDiff >= 0 && dayDiff < 7) {
              if (!grouped[hour]) {
                grouped[hour] = {};
              }
              grouped[hour][dayDiff] = weekAheadData[i].value ?? null;
            }
    
            values.push({
              time: date,
              weekAhead: weekAheadData[i].value,
            });

            if (weekAheadData[i].value) {
              yMinRef.current = Math.min(yMinRef.current, weekAheadData[i].value);
              yMaxRef.current = Math.max(yMaxRef.current, weekAheadData[i].value);
            }
          }
    
          setGroupedDemand(grouped);
          setDemand(values);
        })
        .catch((err) => console.log(err));
    }
    

    fetchDemand();

    const interval = setInterval(fetchDemand, 60000);

    return () => clearInterval(interval);
  }, [zone]);

  const skeleton = (
    <div className="flex flex-col gap-4 mx-4">
      <Skeleton className="w-[40vw] h-[5rem]" />
      <Skeleton className="w-[90] h-[75vh]" />
    </div>
  );

  const zoneOption =
    auth.isAdmin && !loading ? (
      <Tabs
        defaultValue={String(zone)}
        onValueChange={(v) => setZone(parseInt(v))}
      >
        <TabsList>
          {Object.keys(zoneMap).map((key) => (
            <TabsTrigger value={key} key={key}>
              {capitalize(zoneMap[key])}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    ) : (
      <div className={'text-xl font-medium'}>
        {capitalize(zoneMap[auth.zone_id] + ' DEMAND' || 'loading')}
      </div>
    );

  const currentValuesDiv = (
    title: string,
    value: number | null,
    className?: string
  ) => (
    <div className={cn('flex flex-col justify-center items-center', className)}>
      <div>{title}</div>
      <div>{value ? value : '-'}</div>
    </div>
  );

  const currentValues =
    demand && latestIndex >= 0 ? (
      <div className={'flex flex-col text-xs'}>
        <div className={'border-b-2 text-center'}>
          Current Data {format(demand[latestIndex].time, 'dd-MM-yy HH:mm')}
        </div>
        <div className={'flex gap-2'}>
          {currentValuesDiv('Week Ahead Data', demand[latestIndex].weekAhead)}
        </div>
      </div>
    ) : (
      <></>
    );

  const graph = comparision ? (
    <div className={'flex'}>
      <ComparisionGraph
        zone={zone}
        baseURL={baseURL}
        width={screenWidth / 2 - 25}
      />
      <ComparisionGraph
        zone={zone}
        baseURL={baseURL}
        width={screenWidth / 2 - 25}
      />
    </div>
  ) : (
    <MTLFGraph
      graphData={demand}
      width={screenWidth - 50}
      setLatestIndex={setLatestIndex}
    />
  );

  if (loading && !zoneMap) {
    return skeleton;
  }

  return (
    <div className="flex flex-col px-2 gap-4 ml-4 mt-4">
      <div className={'flex justify-between'}>
        <div className={'flex gap-4'}>
          {zoneOption}
          {currentValues}
        </div>   
        <Popover>
          <PopoverTrigger asChild>
            <Button>
              Download <FileDown className={'ml-2'} />
            </Button>
          </PopoverTrigger>
          <PopoverContent className={'w-[10vw] min-w-[100px]'}>
            <div className={'flex flex-col gap-1'}>
              <Button
                variant={'secondary'}
                onClick={() =>
                  MTLFReport(
                    zoneMap[zone],
                    demand,
                    yMinRef.current,
                    yMaxRef.current
                  )
                }
              >
                PDF
              </Button>
              <Button
                variant={'secondary'}
                onClick={() =>
                  MTLFExcel(demand, zoneMap[zone])
                }
              >
                Excel
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {graph}

      <div className={'flex gap-4 mt-8 mb-4 justify-center'}>
        <div className={'border-2 rounded pt-1 px-1'}>
          <h2 className={'text-center'}>Current Week's Demand</h2>
          <Table containerClassName={'max-h-[40vh] w-[90vw]'}>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                {Array.from({ length: 7 }).map((_, dayIdx) => (
                  <TableHead key={dayIdx}>{DateTime.now().plus({day: dayIdx}).day}</TableHead>
                ))}
              </TableRow>
            </TableHeader>

            <TableBody>
              {Array.from({ length: 24 }).map((_, hourIdx) => (
                <TableRow key={hourIdx}>
                  <TableCell>{`${hourIdx.toString().padStart(2, '0')}:00`}</TableCell>

                  {Array.from({ length: 7 }).map((_, dayIdx) => (
                    <TableCell key={dayIdx}>
                      {groupedDemand[hourIdx]?.[dayIdx] ?? '-'}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
