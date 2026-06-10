import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useAuth } from '@/context/authContext';
import { ForecastGraphData } from '@/types/ForecastGraphData';
import { dayEnd, dayStart } from '@/utils/dates';
import { FileDown, Loader2, Sunrise, Sunset } from 'lucide-react';
import { DateTime } from 'luxon';
import { useEffect, useRef, useState } from 'react';
import * as Plot from '@observablehq/plot';
import GraphLegend from '@/components/graphs/GraphLegend';
import { format } from 'date-fns';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { ForecastReport } from '@/services/PDFService';
import { forecastExcel } from '@/services/excelService';
import { useZoneMap } from '@/context/zoneMapContext';
import { getDayAhead } from '@/services/api/dataService';

const screenWidth = window.screen.width;

function getCurrentMode(): number {
  const now = DateTime.now().setZone('Asia/Kolkata');
  if (now.hour < 6 || (now.hour === 6 && now.minute < 10)) return 1;
  if (now.hour < 18 || (now.hour === 18 && now.minute < 10)) return 2;
  return 3;
}

export default function Forecast() {
  const auth = useAuth();
  const zoneMap = useZoneMap();
  const [zone, setZone] = useState<number>();

  const [mode, setMode] = useState<number>(getCurrentMode);

  const [predictionTypes, setPredictionTypes] = useState<string[]>(() => {
    const m = getCurrentMode();
    if (m === 2) return ['morning'];
    if (m === 3) return ['evening'];
    return [];
  });
  const [morning, setMorning] = useState<boolean>(() => getCurrentMode() === 2);
  const [evening, setEvening] = useState<boolean>(() => getCurrentMode() === 3);

  const [demand, setDemand] = useState<ForecastGraphData[]>([]);
  const graphRef = useRef<HTMLDivElement | null>(null);
  const yMinRef = useRef<number>(6000);
  const yMaxRef = useRef<number>(0);
  const [morningPointed, setMorningPointed] = useState<number | null>(null);
  const [eveningPointed, setEveningPointed] = useState<number | null>(null);
  const [morningHover, setMorningHover] = useState<boolean>(false);
  const [eveningHover, setEveningHover] = useState<boolean>(false);
  const [graphLoading, setGraphLoading] = useState<boolean>(true);
  const [dataReady, setDataReady] = useState<boolean>(false);

  useEffect(() => {
    const id = setInterval(() => setMode(getCurrentMode()), 60_000);
    return () => clearInterval(id);
  }, []);

  function handlePredictionTypeChange(v: string[]) {
    if (v.length < 1) return;
    let m = false;
    let e = false;
    for (const u of v) {
      if (u === 'morning') m = true;
      else e = true;
    }
    setPredictionTypes(v);
    setMorning(m);
    setEvening(e);
  }

  useEffect(() => {
    if (!zoneMap.map) return;
    if (auth.isAdmin) {
      const totalKey = Object.keys(zoneMap.map).find(
        (k) => zoneMap.map![k] === 'TOTAL'
      );
      if (totalKey) setZone(parseInt(totalKey));
    } else {
      setZone(auth.zone_id);
    }
  }, [auth, zoneMap.map]);

  useEffect(() => {
    if (!zone || zone < 1) return;
    if (mode === 1) {
      setGraphLoading(false);
      setDataReady(true);
      return;
    }

    let cancelled = false;
    setGraphLoading(true);
    setDataReady(false);

    const now = DateTime.now().setZone('Asia/Kolkata').plus({ hours: 24 });
    const start = dayStart(now);
    const end = dayEnd(now);

    const fetchDemand = async () => {
      try {
        const [morningResponse, eveningResponse] = await Promise.all([
          getDayAhead({
            start: start.toUTC().toISO() || undefined,
            end: end.toUTC().toISO() || undefined,
            zone,
            type: 'morning',
          }),
          getDayAhead({
            start: start.toUTC().toISO() || undefined,
            end: end.toUTC().toISO() || undefined,
            zone,
            type: 'evening',
          }),
        ]);

        if (cancelled) return;

        const morningData = morningResponse;
        const eveningData = eveningResponse;

        const values: ForecastGraphData[] = [];
        let yMin = 6000;
        let yMax = 0;

        for (let i = 0; i < morningData.length; i++) {
          const morningLoad = morningData[i].load;
          const eveningLoad = eveningData[i]?.load;

          values.push({
            time: DateTime.fromISO(morningData[i].time as unknown as string)
              .setZone('Asia/Kolkata')
              .toJSDate(),
            morning: morningLoad ?? null,
            evening: eveningLoad ?? null,
          });

          if (morningLoad != null) {
            yMin = Math.min(yMin, morningLoad);
            yMax = Math.max(yMax, morningLoad);
          }
          if (eveningLoad != null) {
            yMin = Math.min(yMin, eveningLoad);
            yMax = Math.max(yMax, eveningLoad);
          }
        }

        yMinRef.current = yMin;
        yMaxRef.current = yMax;
        setDemand(values);
        setDataReady(true);
      } catch (err) {
        console.error('Forecast fetch error:', err);
        if (!cancelled) setDataReady(true);
      } finally {
        if (!cancelled) setGraphLoading(false);
      }
    };

    fetchDemand();

    return () => {
      cancelled = true;
    };
  }, [zone, mode]);

  useEffect(() => {
    if (!dataReady || !graphRef.current || !zoneMap.map || !zone) return;

    const offset =
      yMaxRef.current > yMinRef.current
        ? (yMaxRef.current - yMinRef.current) / 10
        : 50;

    const plot =
      mode !== 1
        ? Plot.plot({
            width: Math.max(500, screenWidth - 50),
            marginLeft: 50,
            marginTop: 25,
            x: { type: 'time' },
            y: {
              domain: [yMinRef.current - offset, yMaxRef.current + offset],
            },
            marks: [
              Plot.axisY({ label: 'Load (MW)' }),
              Plot.gridY({ strokeDasharray: '3', strokeOpacity: 0.5 }),
              morning && demand.some((d) => d.morning != null)
                ? Plot.lineY(demand, {
                    x: 'time',
                    y: 'morning',
                    stroke: 'orange',
                    strokeOpacity: morningHover ? 1 : eveningHover ? 0.5 : 0.8,
                  })
                : null,
              evening && demand.some((d) => d.evening != null)
                ? Plot.lineY(demand, {
                    x: 'time',
                    y: 'evening',
                    stroke: 'blue',
                    strokeOpacity: eveningHover ? 1 : morningHover ? 0.5 : 0.8,
                  })
                : null,
              Plot.ruleX(
                demand,
                Plot.pointerX({ x: 'time', stroke: 'green', strokeWidth: 4 })
              ),
              Plot.textX(
                demand,
                Plot.pointerX({
                  x: 'time',
                  dy: -5,
                  frameAnchor: 'bottom',
                  fontSize: 15,
                  text: (d) => format(d.time, 'HH:mm'),
                })
              ),
            ],
          })
        : Plot.plot({
            width: Math.max(500, screenWidth - 50),
            marginLeft: 50,
            marginTop: 25,
            marks: [
              Plot.text(['Forecast not available until 6:10 AM'], {
                frameAnchor: 'middle',
                fontSize: 20,
              }),
            ],
          });

    graphRef.current.append(plot);

    plot.addEventListener('input', () => {
      if (plot.value) {
        setMorningPointed(plot.value.morning);
        setEveningPointed(plot.value.evening);
      }
    });

    return () => plot.remove();
  }, [morning, evening, demand, dataReady, zone, zoneMap.map, morningHover, eveningHover, mode]);

  const skeleton = (
    <div className={'flex flex-col gap-4 mx-2 my-2'}>
      <Skeleton className={'h-[80vh]'} />
    </div>
  );

  if (!zoneMap.map || !auth.auth || !zone) {
    return skeleton;
  }

  const zoneOption = auth.isAdmin ? (
    <Tabs
      defaultValue={String(zone)}
      onValueChange={(v) => setZone(parseInt(v))}
    >
      <TabsList>
        {Object.keys(zoneMap.map || {}).map((key) => (
          <TabsTrigger value={key} key={key}>
            {zoneMap.map![key]}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  ) : (
    <div className={'text-xl font-medium'}>
      {zoneMap.map![auth.zone_id] + ' DEMAND' || 'loading'}
    </div>
  );

  const predictionTypeOption = (
    <ToggleGroup
      type={'multiple'}
      variant={'outline'}
      value={predictionTypes}
      onValueChange={(v) => handlePredictionTypeChange(v)}
    >
      <ToggleGroupItem value={'morning'} disabled={mode < 2}>
        <Sunrise className={'h-5 w-5'} />
      </ToggleGroupItem>
      <ToggleGroupItem value={'evening'} disabled={mode < 3}>
        <Sunset className={'h-5 w-5'} />
      </ToggleGroupItem>
    </ToggleGroup>
  );

  const reportButtons = (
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
              ForecastReport(
                zoneMap.map![zone],
                demand,
                morning,
                evening,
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
              forecastExcel(demand, zoneMap.map![zone], morning, evening)
            }
          >
            Excel
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );

  const legends = (
    <div
      className={`flex gap-2 min-h-10 ${graphLoading ? 'blur-sm' : ''} transition-all duration-50`}
    >
      {morning && (
        <GraphLegend
          text={'Morning Forecast'}
          value={morningPointed}
          unit={'MW'}
          color={'orange'}
          setHovered={setMorningHover}
        />
      )}
      {evening && (
        <GraphLegend
          text={'Evening Forecast'}
          value={eveningPointed}
          unit={'MW'}
          color={'blue'}
          setHovered={setEveningHover}
        />
      )}
    </div>
  );

  const table = (
    <div className={'mt-6 mb-4 border-2 rounded w-[90vw] self-center'}>
      <Table containerClassName={'max-h-[40vh]'}>
        <TableHeader className={'sticky'}>
          <TableRow>
            <TableHead className={'text-center'}>Time</TableHead>
            {morning && (
              <TableHead className={'text-center'}>
                Morning Forecast (MW)
              </TableHead>
            )}
            {evening && (
              <TableHead className={'text-center'}>
                Evening Forecast (MW)
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {demand.map((d, i) => (
            <TableRow key={i}>
              <TableCell className={'text-center'}>
                {format(d.time, 'HH:mm')}
              </TableCell>
              {morning && (
                <TableCell className={'text-center'}>
                  {d.morning ?? '-'}
                </TableCell>
              )}
              {evening && (
                <TableCell className={'text-center'}>
                  {d.evening ?? '-'}
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );

  return (
    <div className={'flex flex-col gap-4 px-2 mt-4 ml-4 self-center'}>
      <div className={'text-lg'}>
        Day Ahead Forecast{' '}
        {format(
          DateTime.now().setZone('Asia/Kolkata').plus({ days: 1 }).toJSDate(),
          'd MMM y'
        )}
      </div>
      <div className={'flex justify-between'}>
        <div className={'flex gap-4'}>
          {zoneOption}
          {predictionTypeOption}
        </div>
        {reportButtons}
      </div>
      <div className={'relative'}>
        {mode !== 1 && legends}

        <div
          ref={graphRef}
          className={`w-full mt-2 ${graphLoading ? 'blur-sm' : ''} transition-all duration-50`}
        />
        {graphLoading && (
          <div
            className={
              'absolute top-0 left-0 right-0 bottom-0 flex justify-center items-center'
            }
          >
            <Loader2 className={'h-6 w-6 animate-spin'} />
          </div>
        )}
      </div>

      {table}
    </div>
  );
}
