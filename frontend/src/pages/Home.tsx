import { useAuth } from '@/context/authContext.tsx';
import { useEffect, useState } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs.tsx';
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
import { MainGraphData } from '@/types/MainGraphData';
import HomeGraph from '@/components/graphs/HomeGraph';
import { Button } from '@/components/ui/button';
import { CalendarRange } from 'lucide-react';
import ComparisionGraph from '@/components/graphs/ComparisionGraph';
import { cn } from '@/lib/utils';
import { getZones } from '@/services/api/zoneService';
import { getData, getDayAhead, getHourAhead } from '@/services/api/dataService';

const screenWidth = window.screen.width;
const BLOCKS = 96;

export default function Home() {
  const auth = useAuth();
  const [zoneMap, setZoneMap] = useState<{ [key: string]: string }>({});
  const [zone, setZone] = useState(auth.zone_id);
  const [loading, setLoading] = useState(true);
  const [demand, setDemand] = useState<MainGraphData[]>([]);
  const [comparision, setComparison] = useState<boolean>(false);
  const [hourAheadTableIndex, setHourAheadTableIndex] = useState<number[]>([]);
  const [latestIndex, setLatestIndex] = useState<number>(-1);

  useEffect(() => {
    const fetchZoneMap = async () => {
      try {
        const response = await getZones();
        const data = response;
        for (const key in data) {
          const name = data[Number(key)].zone_name;
          setZoneMap((prev) => ({ ...prev, [key]: name }));
        }
        Object.keys(data).map((key) => {
          if (data[Number(key)].zone_name.toLowerCase() === 'total') {
            setZone(Number(key));
          }
        });
        setLoading(false);
      } catch (error) {
        console.error('Failed to fetch zones:', error);
        setLoading(false);
      }
    };

    fetchZoneMap();
  }, []);

  useEffect(() => {
    if (zone < 1) {
      return;
    }

    let now = DateTime.now().setZone('Asia/Kolkata');
    let start = now.set({ minute: 0, second: 0, millisecond: 0 });
    start = now.hour < 6 ? start.minus({ hours: 6 }) : start.set({ hour: 0 });
    const end = now.set({
      hour: 23,
      minute: 59,
      second: 59,
      millisecond: 999,
    });
    let hourAheadCount = 0;
    now = now.set({ minute: 15, second: 0, millisecond: 0 });

    const fetchDemand = async () => {
      try {
        const [actualResponse, dayAheadResponse, hourAheadResponse, yesterdayResponse] = await Promise.all([
          getData({ start: start.toUTC().toISO() || undefined, end: end.toUTC().toISO() || undefined, zone }),
          getDayAhead({ start: start.toUTC().toISO() || undefined, end: end.plus({ hours: 24 }).toUTC().toISO() || undefined, zone }),
          getHourAhead({ start: start.toUTC().toISO() || undefined, end: end.toUTC().toISO() || undefined, zone }),
          getData({ start: start.minus({ hours: 24 }).toUTC().toISO() || undefined, end: end.minus({ hours: 24 }).toUTC().toISO() || undefined, zone }),
        ]);

        const actualData = actualResponse;
        const dayAheadData = dayAheadResponse;
        const hourAheadData = hourAheadResponse;
        const yesterdayData = yesterdayResponse ;

        const values: MainGraphData[] = [];
        const hourAheadTable: number[] = [];

        for (let i = 0; i < actualData.length; i++) {
          const actualLoad = actualData[i].load;
          const dayAheadLoad = dayAheadData[i]?.load;
          const hourAheadLoad = hourAheadData[i]?.load;
          const yesterdayLoad = yesterdayData[i]?.load;

          values.push({
            time: DateTime.fromISO(actualData[i].time as unknown as string)
              .setZone('Asia/Kolkata')
              .toJSDate(),
            actual: actualLoad ?? null,
            dayAhead: dayAheadLoad ?? null,
            hourAhead: hourAheadLoad ?? null,
            yesterday: yesterdayLoad ?? null,
          });

          if (
            now.toJSDate().toString() === values[i].time.toString() &&
            hourAheadCount < 12
          ) {
            hourAheadTable.push(i);
            now = now.plus({ minutes: 15 });
            hourAheadCount++;
          }
        }

        if (hourAheadCount < 12) {
          setHourAheadTableIndex([...Array(12).keys()].map((x) => x + 84));
        } else {
          setHourAheadTableIndex(hourAheadTable);
        }

        setDemand(values);
      } catch (err) {
        console.log(err);
      }
    };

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
          Current Data {format(demand[latestIndex].time, 'H:m')}
        </div>
        <div className={'flex gap-2'}>
          {currentValuesDiv('Acutal', demand[latestIndex].actual)}
          {currentValuesDiv('Day Ahead', demand[latestIndex].dayAhead)}
          {currentValuesDiv('Hour Ahead', demand[latestIndex].hourAhead)}
        </div>
      </div>
    ) : (
      <></>
    );

  const graph = comparision ? (
    <div className={'flex'}>
      <ComparisionGraph
        zone={zone}
        width={screenWidth / 2 - 25}
      />
      <ComparisionGraph
        zone={zone}
        width={screenWidth / 2 - 25}
      />
    </div>
  ) : (
    <HomeGraph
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
        {comparision && (
          <Button variant={'destructive'} onClick={() => setComparison(false)}>
            Close Comparision
          </Button>
        )}
      </div>

      {graph}

      <div>
        <Button onClick={() => setComparison(!comparision)}>
          <CalendarRange className={'mr-1'} /> Compare Period
        </Button>
      </div>

      <div className={'flex justify-around gap-4 mt-8 mb-4 justify-center'}>
        <div className={'border-2 rounded pt-1 px-1'}>
          <h2 className={'text-center'}>Today's Demand</h2>
          <Table containerClassName={'max-h-[40vh] w-[60vw]'}>
            <TableHeader className={'sticky'}>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Actual (MW)</TableHead>
                <TableHead>Forecast (MW)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {demand.map((d) => (
                <TableRow key={d.time.toString()}>
                  <TableCell>
                    {format(
                      d.time,
                      demand.length > 96 ? 'HH:mm, d MMM' : 'HH:mm'
                    )}
                  </TableCell>
                  <TableCell>{d.actual ? d.actual : '-'}</TableCell>
                  <TableCell>{d.dayAhead ? d.dayAhead : '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className={'border-2 rounded pt-1 px-1'}>
          <h2 className={'text-center'}>Hour Ahead Forecast</h2>
          <Table containerClassName={'max-h-[40vh] w-[30vw]'}>
            <TableHeader className={'sticky'}>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>{capitalize(zoneMap[zone] || '')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {hourAheadTableIndex
              .filter((i) => demand[i])
              .map((i) => (
                <TableRow key={i}>
                  <TableCell>
                    {format(new Date(demand[i].time), 'HH:mm')}
                  </TableCell>
                  <TableCell>
                    {demand[i].hourAhead ? demand[i].hourAhead : '-'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}