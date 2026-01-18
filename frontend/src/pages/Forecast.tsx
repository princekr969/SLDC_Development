import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useAuth } from '@/context/authContext';
import { ForecastGraphData } from '@/types/ForecastGraphData';
import { dayEnd, dayStart } from '@/utils/dates';
import getJWTCookie from '@/utils/getJWTCookie';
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

const baseURL = '/api';
const screenWidth = window.screen.width;

export default function Forecast() {
  const auth = useAuth();
  const zoneMap = useZoneMap();
  const [zone, setZone] = useState<number>();
  const modeRef = useRef<number>(1);
  const [predictionTypes, setPredictionTypes] = useState<string[]>([]);
  const [morning, setMorning] = useState<boolean>(false);
  const [evening, setEvening] = useState<boolean>(false);
  const [demand, setDemand] = useState<ForecastGraphData[]>([]);
  const graphRef = useRef<HTMLDivElement | null>(null);
  const yMinRef = useRef<number>(6000);
  const yMaxRef = useRef<number>(0);
  const [morningPointed, setMorningPointed] = useState<number | null>(null);
  const [eveningPointed, setEveningPointed] = useState<number | null>(null);
  const [morningHover, setMorningHover] = useState<boolean>(false);
  const [eveningHover, setEveningHover] = useState<boolean>(false);
  const [graphLoading, setGraphLoading] = useState<boolean>(true);

  function handlePredictionTypeChange(v: string[]) {
    if (v.length < 1) {
      return;
    }

    let m = false;
    let e = false;

    for (const u of v) {
      if (u === 'morning') {
        m = true;
      } else {
        e = true;
      }
    }

    setPredictionTypes(v);
    setMorning(m);
    setEvening(e);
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
    const updateMode = () => {
      const now = DateTime.now().setZone('Asia/Kolkata');

      if (now.hour < 6 || (now.hour === 6 && now.minute < 10)) {
        modeRef.current = 1;
      } else if (
        now.hour >= 6 &&
        (now.hour < 18 || (now.hour === 18 && now.minute < 10))
      ) {
        modeRef.current = 2;
      } else {
        modeRef.current = 3;
      }
    };

    updateMode();

    const intervalId = setInterval(updateMode, 60000);

    return () => clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (modeRef.current === 1) {
      setPredictionTypes([]);
    } else if (modeRef.current === 2) {
      setPredictionTypes(['morning']);
      setMorning(true);
    } else {
      setPredictionTypes(['evening']);
      setEvening(true);
    }
  }, []);

  useEffect(() => {
    if (!zone) {
      return;
    }

    setGraphLoading(true);
    const now = DateTime.now().setZone('Asia/Kolkata').plus({ hours: 24 });
    const start = dayStart(now);
    const end = dayEnd(now);
    console.log(start,end)

    const fetchFunction = async (type: string) =>
      fetch(
        `${baseURL}/data/forecast/dayAhead?start=${start.toUTC().toISO()}&end=${end.toUTC().toISO()}&zone=${zone}&type=${type}`,
        {
          mode: 'cors',
          headers: {
            Authorization: getJWTCookie(document.cookie),
          },
        }
      );

    function fetchDemand() {
      if (modeRef.current === 1) {
        return;
      }

      Promise.all([fetchFunction('morning'), fetchFunction('evening')])
        .then((res) => Promise.all(res.map((r) => r.json())))
        .then((data) => {
          const [morningData, eveningData] = data;
          console.log(morningData)
          const values = [];
          yMinRef.current = 6000;
          yMaxRef.current = 0;

          for (let i = 0; i < data[0].length; i++) {
            values.push({
              time: DateTime.fromISO(morningData[i].time)
                .setZone('Asia/Kolkata')
                .toJSDate(),
              morning: morningData[i].value,
              evening: eveningData[i].value,
            });

            if (morningData[i].value) {
              yMinRef.current = Math.min(yMinRef.current, morningData[i].value);
              yMaxRef.current = Math.max(yMaxRef.current, morningData[i].value);
            }

            if (eveningData[i].value) {
              yMinRef.current = Math.min(yMinRef.current, eveningData[i].value);
              yMaxRef.current = Math.max(yMaxRef.current, eveningData[i].value);
            }
          }

          setDemand(values);
          setGraphLoading(false);
        })
        .catch((err) => console.error(err));
    }

    fetchDemand();
  }, [zone]);

  useEffect(() => {
    if (!demand || !zoneMap.map || !zone) {
      return;
    }

    const offset = (yMaxRef.current - yMinRef.current) / 10;

    const plot =
      modeRef.current !== 1
        ? Plot.plot({
            width: window.screen.width - 50,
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
              morning
                ? Plot.lineY(demand, {
                    x: 'time',
                    y: 'morning',
                    stroke: 'orange',
                    strokeOpacity: morningHover ? 1 : eveningHover ? 0.5 : 0.8,
                  })
                : null,
              evening
                ? Plot.lineY(demand, {
                    x: 'time',
                    y: 'evening',
                    stroke: 'blue',
                    strokeOpacity: eveningHover ? 1 : morningHover ? 0.5 : 0.8,
                  })
                : null,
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

    graphRef.current!.append(plot);

    plot.addEventListener('input', () => {
      if (plot.value) {
        setMorningPointed(plot.value.morning);
        setEveningPointed(plot.value.evening);
      }
    });

    return () => plot.remove();
  }, [morning, evening, demand, zone, zoneMap.map, morningHover, eveningHover]);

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
      <ToggleGroupItem value={'morning'} disabled={modeRef.current < 2}>
        <Sunrise className={'h-5 w-5'} />
      </ToggleGroupItem>
      <ToggleGroupItem value={'evening'} disabled={modeRef.current < 3}>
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
                <TableCell className={'text-center'}>{d.morning}</TableCell>
              )}
              {evening && (
                <TableCell className={'text-center'}>{d.evening}</TableCell>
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
        {modeRef.current !== 1 && legends}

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
