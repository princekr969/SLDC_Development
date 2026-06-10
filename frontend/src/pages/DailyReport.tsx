import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/context/authContext.tsx';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover.tsx';
import { Button } from '@/components/ui/button.tsx';
import { Calendar as CalendarIcon, Loader2 } from 'lucide-react';
import { DateRange } from 'react-day-picker';
import { format } from 'date-fns';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs.tsx';
import capitalize from '@/utils/capitalize.ts';
import GraphLegend from '@/components/graphs/GraphLegend.tsx';
import { Calendar } from '@/components/ui/calendar.tsx';
import * as Plot from '@observablehq/plot';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table.tsx';
import { DateTime } from 'luxon';
import { DailyReportPDF } from '@/services/PDFService';
import { Skeleton } from '@/components/ui/skeleton';
import { DailyReportData } from '@/types/DailyReportData.ts';
import { dailyReportExcel } from '@/services/excelService';
import { useZoneMap } from '@/context/zoneMapContext';
import { getData, getDayAhead, getHourAhead } from '@/services/api/dataService';

const screenWidth = window.screen.width;

export default function DailyReport() {
  const auth = useAuth();
  const zoneMap = useZoneMap();
  const [zone, setZone] = useState<number>(auth.zone_id);
  const [date, setDate] = useState<DateRange | undefined>({
    from: new Date(
      DateTime.now()
        .setZone('Asia/Kolkata')
        .toUTC()
        .toString()
    ),
  });
  const [demand, setDemand] = useState<DailyReportData[]>([]);
  const graphRef = useRef<HTMLDivElement | null>(null);
  const [actualLoadPointed, setActualLoadPointed] = useState<number | null>(null);
  const [morningPointed, setMorningPointed] = useState<number | null>(null);
  const [eveningPointed, setEveningPointed] = useState<number | null>(null);
  const [hourAheadPointed, setHourAheadPointed] = useState<number | null>(null);
  const yMinRef = useRef<number>(0);
  const yMaxRef = useRef<number>(6000);
  const [actualHover, setActualHover] = useState<boolean>(false);
  const [morningHover, setMorningHover] = useState<boolean>(false);
  const [eveningHover, setEveningHover] = useState<boolean>(false);
  const [hourAheadHover, setHourAheadHover] = useState<boolean>(false);
  const [morningDisabled, setMorningDisabled] = useState<boolean>(false);
  const [eveningDisabled, setEveningDisabled] = useState<boolean>(false);
  const [hourAheadDisabled, setHourAheadDisabled] = useState<boolean>(false);
  const [morningError, setMorningError] = useState<number>(0);
  const [eveningError, setEveningError] = useState<number>(0);
  const [hourAheadError, setHourAheadError] = useState<number>(0);
  const [graphLoading, setGraphLoading] = useState<boolean>(true);

  function getError(e: number[]): number {
    e[0] = (e[0] / e[1]) * 100;
    return Math.round(e[0] * 100) / 100;
  }

  function tableCellError(
    actual: number | null,
    forecast: number | null
  ): JSX.Element {
    return (
      <TableCell>
        {actual && forecast
          ? Math.round((Math.abs(actual - forecast) / actual) * 100 * 100) /
          100 +
          ' %'
          : '-'}
      </TableCell>
    );
  }

  useEffect(() => {
    if (auth.isAdmin && zoneMap.map) {
      Object.keys(zoneMap.map).map((key) => {
        if (zoneMap.map![key] === 'TOTAL') {
          setZone(parseInt(key));
        }
      });
    } else {
      setZone(auth.zone_id);
    }
  }, [auth, zoneMap.map]);

  useEffect(() => {
    if (
      !date ||
      !date.from ||
      !zone ||
      !auth?.auth ||
      zone < 1 ||
      !zoneMap.map
    ) {
      return;
    }

    setGraphLoading(true);

    const start = new Date(date.from.toDateString());
    let end = new Date(date.from.toDateString());

    if (date.to) {
      end = date.to;
    }

    start?.setHours(0, 0, 0, 0);
    end?.setHours(23, 59, 59, 999);

    const fetchDemand = async () => {
      try {
        const [actualResponse, morningResponse, eveningResponse, hourAheadResponse] = await Promise.all([
          getData({ start: start.toISOString() || undefined, end: end.toISOString() || undefined, zone }),
          getDayAhead({ start: start.toISOString() || undefined, end: end.toISOString() || undefined, zone, type: 'morning' }),
          getDayAhead({ start: start.toISOString() || undefined, end: end.toISOString() || undefined, zone, type: 'evening' }),
          getHourAhead({ start: start.toISOString() || undefined, end: end.toISOString() || undefined, zone }),
        ]);

        const actualData = actualResponse;
        const morningData = morningResponse;
        const eveningData = eveningResponse;
        const hourAheadData = hourAheadResponse;

        const values: DailyReportData[] = [];
        yMinRef.current = 6000;
        yMaxRef.current = 0;
        const me = [0, 0];
        const ee = [0, 0];
        const he = [0, 0];

        for (let i = 0; i < actualData.length; i++) {
          const actualLoad = actualData[i].load;
          const morningLoad = morningData[i]?.load;
          const eveningLoad = eveningData[i]?.load;
          const hourAheadLoad = hourAheadData[i]?.load;

          values.push({
            time: DateTime.fromISO(actualData[i].time as unknown as string)
              .setZone('Asia/Kolkata')
              .toJSDate(),
            actual: actualLoad ?? null,
            morning: morningLoad ?? null,
            evening: eveningLoad ?? null,
            hourAhead: hourAheadLoad ?? null,
          });

          if (actualLoad !== null) {
            if (morningLoad !== null) {
              me[0] += Math.abs(actualLoad - morningLoad);
              me[1] += actualLoad;
            }

            if (eveningLoad !== null) {
              ee[0] += Math.abs(actualLoad - eveningLoad);
              ee[1] += actualLoad;
            }

            if (hourAheadLoad !== null) {
              he[0] += Math.abs(actualLoad - hourAheadLoad);
              he[1] += actualLoad;
            }
          }

          if (actualLoad !== null) {
            yMinRef.current = Math.min(yMinRef.current, actualLoad);
            yMaxRef.current = Math.max(yMaxRef.current, actualLoad);
          }

          if (morningLoad !== null) {
            yMinRef.current = Math.min(yMinRef.current, morningLoad);
            yMaxRef.current = Math.max(yMaxRef.current, morningLoad);
          }

          if (eveningLoad !== null) {
            yMinRef.current = Math.min(yMinRef.current, eveningLoad);
            yMaxRef.current = Math.max(yMaxRef.current, eveningLoad);
          }

          if (hourAheadLoad !== null) {
            yMinRef.current = Math.min(yMinRef.current, hourAheadLoad);
            yMaxRef.current = Math.max(yMaxRef.current, hourAheadLoad);
          }
        }

        setDemand(values);
        setGraphLoading(false);
        setMorningError(getError(me));
        setEveningError(getError(ee));
        setHourAheadError(getError(he));
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };

    fetchDemand();
  }, [date, zone, auth, zoneMap.map]);

  useEffect(() => {
    if (!graphRef.current || !zoneMap.map) {
      return;
    }

    const offset = (yMaxRef.current - yMinRef.current) / 10;

    const plot = Plot.plot({
      width: Math.max(500, screenWidth - 50),
      marginLeft: 50,
      marginTop: 25,
      x: {
        type: 'time',
      },
      y: {
        domain: [yMinRef.current - offset, yMaxRef.current + offset],
      },
      marks: [
        Plot.axisY({ label: 'Load (MW)' }),
        Plot.gridY({ strokeDasharray: '3', strokeOpacity: 0.5 }),
        Plot.areaY(demand, {
          x: 'time',
          y: 'actual',
          y1: yMinRef.current - offset,
          fill: 'steelblue',
          fillOpacity: actualHover
            ? 0.4
            : (morningHover && !morningDisabled) ||
              (eveningHover && !eveningDisabled) ||
              (hourAheadHover && !hourAheadDisabled)
              ? 0.05
              : 0.2,
        }),
        Plot.lineY(demand, {
          x: 'time',
          y: 'actual',
          stroke: 'steelblue',
          strokeOpacity: actualHover
            ? 1
            : (morningHover && !morningDisabled) ||
              (eveningHover && !eveningDisabled) ||
              (hourAheadHover && !hourAheadDisabled)
              ? 0.4
              : 0.8,
        }),
        morningDisabled
          ? null
          : Plot.lineY(demand, {
            x: 'time',
            y: 'morning',
            stroke: 'orange',
            strokeOpacity: morningHover
              ? 1
              : actualHover ||
                (eveningHover && !eveningDisabled) ||
                (hourAheadHover && !hourAheadDisabled)
                ? 0.4
                : 0.8,
          }),
        eveningDisabled
          ? null
          : Plot.lineY(demand, {
            x: 'time',
            y: 'evening',
            stroke: 'blue',
            strokeOpacity: eveningHover
              ? 1
              : actualHover ||
                (morningHover && !morningDisabled) ||
                (hourAheadHover && !hourAheadDisabled)
                ? 0.4
                : 0.8,
          }),
        hourAheadDisabled
          ? null
          : Plot.lineY(demand, {
            x: 'time',
            y: 'hourAhead',
            stroke: 'magenta',
            strokeOpacity: hourAheadHover
              ? 1
              : actualHover ||
                (morningHover && !morningDisabled) ||
                (eveningHover && !eveningDisabled)
                ? 0.4
                : 0.8,
          }),
        Plot.ruleX(
          demand,
          Plot.pointerX({
            x: 'time',
            stroke: 'green',
            strokeWidth: 4,
          })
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
    });

    graphRef.current.append(plot);

    plot.addEventListener('input', () => {
      if (plot.value) {
        setActualLoadPointed(plot.value.actual);
        setMorningPointed(plot.value.morning);
        setEveningPointed(plot.value.evening);
        setHourAheadPointed(plot.value.hourAhead);
      }
    });

    return () => plot.remove();
  }, [
    zone,
    date,
    demand,
    zoneMap.map,
    actualHover,
    morningHover,
    eveningHover,
    hourAheadHover,
    morningDisabled,
    eveningDisabled,
    hourAheadDisabled,
  ]);

  if (!auth || !auth.auth || !zone || !zoneMap.map) {
    return (
      <div className={'flex flex-col gap-4 m-2'}>
        <Skeleton className={'h-[80vh]'} />
      </div>
    );
  }

  const zoneOptions = auth.isAdmin ? (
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
    <div>{capitalize(zoneMap.map![auth.zone_id] || 'loading')}</div>
  );

  const legends = (
    <div
      className={`flex min-h-10 ${graphLoading ? 'blur-sm' : ''} transition-all duration-75`}
    >
      <GraphLegend
        text={'Actual demand'}
        value={actualLoadPointed}
        unit={'MW'}
        color={'steelblue'}
        setHovered={setActualHover}
      />

      <GraphLegend
        text={'Day ahead 6am'}
        value={morningPointed}
        unit={'MW'}
        color={'orange'}
        disabled={morningDisabled}
        setDisabled={setMorningDisabled}
        setHovered={setMorningHover}
      />

      <GraphLegend
        text={'Day ahead 6pm'}
        value={eveningPointed}
        unit={'MW'}
        color={'blue'}
        disabled={eveningDisabled}
        setDisabled={setEveningDisabled}
        setHovered={setEveningHover}
      />

      <GraphLegend
        text={'Hour ahead'}
        value={hourAheadPointed}
        unit={'MW'}
        color={'magenta'}
        disabled={hourAheadDisabled}
        setDisabled={setHourAheadDisabled}
        setHovered={setHourAheadHover}
      />
    </div>
  );

  const calender = (
    <div className="grid gap-2">
      <Popover>
        <PopoverTrigger asChild>
          <Button id={'data'} variant={'outline'}>
            <CalendarIcon className={'mr-2 h-4 w-4'} />
            {date?.from ? (
              date.to ? (
                <>
                  {format(date.from, 'LLL dd, y')} -{' '}
                  {format(date.to, 'LLL dd, y')}
                </>
              ) : (
                format(date.from, 'LLL dd, y')
              )
            ) : (
              <span>Pick a date</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className={'w-auto p-0'} align={'end'}>
          <Calendar
            initialFocus
            mode={'range'}
            defaultMonth={date?.from}
            selected={date}
            onSelect={setDate}
            max={7}
            toDate={
              new Date(
                DateTime.now()
                  .setZone('Asia/Kolkata')
                  .toString()
              )
            }
          />
        </PopoverContent>
      </Popover>
    </div>
  );

  const table = (
    <div className={'mt-6 mb-4 ml-4 border-2 rounded w-[90vw] self-center'}>
      <Table containerClassName={'max-h-[40vh]'}>
        <TableHeader className={'sticky'}>
          <TableRow>
            <TableHead>Time</TableHead>
            <TableHead>Actual (MW)</TableHead>
            {!morningDisabled && <TableHead>Day ahead 6AM (MW)</TableHead>}
            {!eveningDisabled && <TableHead>Day ahead 6PM (MW)</TableHead>}
            {!hourAheadDisabled && <TableHead>Hour ahead (MW)</TableHead>}
            {!morningDisabled && <TableHead>Day ahead 6AM error</TableHead>}
            {!eveningDisabled && <TableHead>Day ahead 6PM error</TableHead>}
            {!hourAheadDisabled && <TableHead>Hour ahead error</TableHead>}
          </TableRow>
        </TableHeader>
        {date && (
          <TableBody>
            {demand.map((d, i) => (
              <TableRow key={i}>
                <TableCell>
                  {!date.to || date.to.getDate() === date.from!.getDate()
                    ? format(new Date(d.time), 'HH:mm')
                    : format(new Date(d.time), 'd MMM HH:mm')}
                </TableCell>
                <TableCell>{d.actual ? d.actual : '-'}</TableCell>
                {!morningDisabled && (
                  <TableCell>{d.morning ? d.morning : '-'}</TableCell>
                )}
                {!eveningDisabled && (
                  <TableCell>{d.evening ? d.evening : '-'}</TableCell>
                )}
                {!hourAheadDisabled && (
                  <TableCell>{d.hourAhead ? d.hourAhead : '-'}</TableCell>
                )}
                {!morningDisabled && tableCellError(d.actual, d.morning)}
                {!eveningDisabled && tableCellError(d.actual, d.evening)}
                {!hourAheadDisabled && tableCellError(d.actual, d.hourAhead)}
              </TableRow>
            ))}
          </TableBody>
        )}
      </Table>
    </div>
  );

  return (
    <div className={'flex flex-col gap-4 mt-4 ml-4 px-2'}>
      <div className={'text-lg'}>Daily Report</div>
      <div className={'flex justify-between'}>
        {zoneOptions}
        <Popover>
          <PopoverTrigger asChild>
            <Button>Generate Report</Button>
          </PopoverTrigger>
          <PopoverContent className={'w-[10vw] min-w-[100px]'}>
            <div className={'flex flex-col gap-1'}>
              <Button
                variant={'secondary'}
                onClick={() =>
                  DailyReportPDF(
                    zoneMap.map![zone],
                    demand,
                    date!,
                    yMinRef.current,
                    yMaxRef.current,
                    morningError,
                    eveningError,
                    hourAheadError,
                    !morningDisabled,
                    !eveningDisabled,
                    !hourAheadDisabled
                  )
                }
              >
                PDF
              </Button>
              <Button
                variant={'secondary'}
                onClick={() =>
                  dailyReportExcel(
                    demand,
                    date!,
                    zoneMap.map![zone],
                    !morningDisabled,
                    !eveningDisabled,
                    !hourAheadDisabled
                  )
                }
              >
                Excel
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <div className={'relative'}>
        <div className={'flex justify-between'}>
          {legends}
          {calender}
        </div>
        <div
          className={`w-full mt-2 ${graphLoading ? 'blur-sm pointer-events-none' : ''} transition-all duration-75`}
          ref={graphRef}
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

      {!(morningDisabled && eveningDisabled && hourAheadDisabled) && (
        <div className={'ml-4 flex items-center cursor-default'}>
          <div className={'text-lg'}>Error-</div>
          {!morningDisabled && (
            <div className={'border-r-2 pr-2 ml-2'}>
              Day ahead 6am: {morningError ? morningError + '%' : 'NA'}
            </div>
          )}
          {!eveningDisabled && (
            <div className={'border-r-2 pr-2 ml-2'}>
              Day ahead 6pm: {eveningError ? eveningError + '%' : 'NA'}
            </div>
          )}
          {!hourAheadDisabled && (
            <div className={'border-r-2 pr-2 ml-2'}>
              Hour ahead: {hourAheadError ? hourAheadError + '%' : 'NA'}
            </div>
          )}
        </div>
      )}

      {table}
    </div>
  );
}