import { CalendarIcon } from 'lucide-react';
import { Button } from '../ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { useEffect, useRef, useState } from 'react';
import { DateRange } from 'react-day-picker';
import { DateTime } from 'luxon';
import { format } from 'date-fns';
import { Calendar } from '../ui/calendar';
import * as Plot from '@observablehq/plot';
import { MainGraphData } from '@/types/MainGraphData';
import { useTheme } from '@/context/themeContext';
import CircularToggle from '../CircularToggle';
import GraphLegend from './GraphLegend';
import { getData, getDayAhead, getHourAhead } from '@/services/api/dataService';

interface ComparisionGraphProps {
  zone: number;
  width: number;
}

export default function ComparisionGraph({
  zone,
  width,
}: ComparisionGraphProps) {
  const graphRef = useRef<HTMLDivElement | null>(null);
  const actualMin = useRef<number>(99999999);
  const actualMax = useRef<number>(0);
  const latestIndex = useRef<number>(-1);
  const [toggleMin, setToggleMin] = useState(false);
  const [toggleMax, setToggleMax] = useState(false);
  const [actualLoadPointed, setActualLoadPointed] = useState<number | null>();
  const [dayAheadPointed, setDayAheadPointed] = useState<number | null>();
  const [hourAheadPointed, setHourAheadPointed] = useState<number | null>();
  const [actualLoadHover, setActualLoadHover] = useState<boolean>(false);
  const [dayAheadHover, setDayAheadHover] = useState<boolean>(false);
  const [hourAheadHover, setHourAheadHover] = useState<boolean>(false);
  const [dayAheadDisabled, setDayAheadDisabled] = useState<boolean>(false);
  const [hourAheadDisabled, setHourAheadDisabled] = useState<boolean>(false);
  const themeContext = useTheme();
  const [demand, setDemand] = useState<MainGraphData[]>([]);
  const [date, setDate] = useState<DateRange | undefined>({
    from: new Date(DateTime.now().setZone('Asia/Kolkata').toUTC().toString()),
  });
  const yMinRef = useRef<number>(6000);
  const yMaxRef = useRef<number>(0);

  if (date && date.from?.toDateString() == date.to?.toDateString()) {
    setDate({ from: date?.from, to: undefined });
  }

  useEffect(() => {
    if (!date || !zone) {
      return;
    }

    const start = new Date(date.from!);
    let end = new Date(start);

    if (date.to) {
      end = date.to;
    }

    start?.setHours(0, 0, 0, 0);
    end?.setHours(23, 59, 59, 0);

    const fetchDemand = async () => {
      try {
        const [actualResponse, dayAheadResponse, hourAheadResponse] = await Promise.all([
          getData({ start: start?.toISOString(), end: end?.toISOString(), zone }),
          getDayAhead({ start: start?.toISOString(), end: end?.toISOString(), zone }),
          getHourAhead({ start: start?.toISOString(), end: end?.toISOString(), zone }),
        ]);

        const actualData = actualResponse;
        const dayAheadData = dayAheadResponse;
        const hourAheadData = hourAheadResponse;

        const values: MainGraphData[] = [];
        actualMin.current = 999999;
        actualMax.current = 0;
        latestIndex.current = -1;
        yMinRef.current = 6000;
        yMaxRef.current = 0;

        for (let i = 0; i < actualData.length; i++) {
          const actualLoad = actualData[i].load;
          const dayAheadLoad = dayAheadData[i]?.load;
          const hourAheadLoad = hourAheadData[i]?.load;

          values.push({
            time: DateTime.fromISO(actualData[i].time as unknown as string)
              .setZone('Asia/Kolkata')
              .toJSDate(),
            actual: actualLoad ?? null,
            dayAhead: dayAheadLoad ?? null,
            hourAhead: hourAheadLoad ?? null,
            yesterday: null,
          });

          if (actualLoad !== null) {
            actualMin.current = Math.min(actualMin.current, actualLoad);
            actualMax.current = Math.max(actualMax.current, actualLoad);
            latestIndex.current = i;
            yMinRef.current = Math.min(yMinRef.current, actualLoad);
            yMaxRef.current = Math.max(yMaxRef.current, actualLoad);
          }

          if (dayAheadLoad !== null) {
            yMinRef.current = Math.min(yMinRef.current, dayAheadLoad);
            yMaxRef.current = Math.max(yMaxRef.current, dayAheadLoad);
          }

          if (hourAheadLoad !== null) {
            yMinRef.current = Math.min(yMinRef.current, hourAheadLoad);
            yMaxRef.current = Math.max(yMaxRef.current, hourAheadLoad);
          }
        }

        setDemand(values);
      } catch (err) {
        console.log(err);
      }
    };

    fetchDemand();

    const interval = setInterval(fetchDemand, 60000);

    return () => clearInterval(interval);
  }, [zone, date, width]);

  useEffect(() => {
    if (!demand) {
      return;
    }

    const offset = (yMaxRef.current - yMinRef.current) / 10;

    const plot = Plot.plot({
      // height: 500,
      width: Math.max(500, width),
      marginLeft: 50,
      marginTop: 25,
      x: {
        type: 'time',
        tickFormat: '%H:%M',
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
          fillOpacity: actualLoadHover
            ? 0.4
            : dayAheadHover || hourAheadHover
              ? 0.05
              : 0.2,
        }),
        Plot.lineY(demand, {
          x: 'time',
          y: 'actual',
          stroke: 'steelblue',
          strokeOpacity: actualLoadHover
            ? 1
            : dayAheadHover || hourAheadHover
              ? 0.4
              : 0.8,
        }),
        dayAheadDisabled
          ? null
          : Plot.lineY(demand, {
              x: 'time',
              y: 'dayAhead',
              stroke: themeContext.theme === 'dark' ? 'white' : '#000000',
              strokeOpacity: dayAheadHover
                ? 1
                : actualLoadHover || hourAheadHover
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
                : actualLoadHover || dayAheadHover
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
            text: (d) => {
              if (demand.length > 96) {
                return format(d.time, 'HH:mm d MMM');
              }

              return format(d.time, 'HH:mm');
            },
          })
        ),
        toggleMin
          ? Plot.ruleX(demand, {
              x: 'time',
              y: 'actual',
              filter: (d) => d.actual === actualMin.current,
              stroke: 'yellow',
              strokeWidth: 2,
            })
          : null,
        toggleMin
          ? Plot.text(demand, {
              x: 'time',
              y: 'actual',
              filter: (d) => d.actual === actualMin.current,
              text: (d) => d.actual,
              fontSize: 15,
              lineAnchor: 'bottom',
              dy: -15,
            })
          : null,
        toggleMin
          ? Plot.textX(demand, {
              x: 'time',
              dy: -5,
              fontSize: 15,
              text: (d) => format(d.time, 'HH:mm'),
              filter: (d) => d.actual === actualMin.current,
              frameAnchor: 'bottom',
            })
          : null,
        toggleMax
          ? Plot.ruleX(demand, {
              x: 'time',
              y: 'actual',
              filter: (d) => d.actual === actualMax.current,
              stroke: 'orange',
              strokeWidth: 2,
            })
          : null,
        toggleMax
          ? Plot.text(demand, {
              x: 'time',
              y: 'actual',
              filter: (d) => d.actual === actualMax.current,
              text: (d) => d.actual,
              fontSize: 15,
              lineAnchor: 'bottom',
              dy: -10,
            })
          : null,
        toggleMax
          ? Plot.textX(demand, {
              x: 'time',
              dy: -5,
              fontSize: 15,
              text: (d) => format(d.time, 'HH:mm'),
              filter: (d) => d.actual === actualMax.current,
              frameAnchor: 'bottom',
            })
          : null,
      ],
    });

    graphRef.current!.append(plot);

    plot.addEventListener('input', (e) => {
      if (plot.value) {
        setActualLoadPointed(plot.value.actual);
        setDayAheadPointed(dayAheadDisabled ? null : plot.value.dayAhead);
        setHourAheadPointed(hourAheadDisabled ? null : plot.value.hourAhead);
      }
    });

    if (demand.length > 0) {
      setActualLoadPointed(
        latestIndex.current > -1 ? demand[latestIndex.current].actual : null
      );
      setDayAheadPointed(
        latestIndex.current > -1 ? demand[latestIndex.current].dayAhead : null
      );
      setHourAheadPointed(
        latestIndex.current > -1 ? demand[latestIndex.current].hourAhead : null
      );
    }

    return () => plot.remove();
  }, [
    demand,
    toggleMin,
    toggleMax,
    themeContext.theme,
    actualLoadHover,
    dayAheadHover,
    hourAheadHover,
    dayAheadDisabled,
    hourAheadDisabled,
    latestIndex,
    width,
  ]);

  const calender = (
    <div className="grid gap-2 w-[25%] mb-2">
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
            toDate={new Date(DateTime.now().setZone('Asia/Kolkata').toString())}
          />
        </PopoverContent>
      </Popover>
    </div>
  );

  return (
    <div>
      <div className={'flex justify-between'}>
        <div className="flex">
          <GraphLegend
            text={'Actual demand'}
            value={actualLoadPointed}
            unit={'MW'}
            color={'steelblue'}
            setHovered={setActualLoadHover}
          />
          <GraphLegend
            text={'Day Ahead'}
            value={dayAheadPointed}
            unit={'MW'}
            color={themeContext.theme === 'dark' ? 'white' : '#000000'}
            setHovered={setDayAheadHover}
            disabled={dayAheadDisabled}
            setDisabled={setDayAheadDisabled}
          />
          <GraphLegend
            text={'Hour Ahead'}
            value={hourAheadPointed}
            unit={'MW'}
            color={'magenta'}
            setHovered={setHourAheadHover}
            disabled={hourAheadDisabled}
            setDisabled={setHourAheadDisabled}
          />
        </div>

        {/* min max group*/}
        <div className="flex justify-center items-center gap-2 mr-8">
          <CircularToggle
            text={'min'}
            value={toggleMin}
            setValue={setToggleMin}
          />
          <CircularToggle
            text={'max'}
            value={toggleMax}
            setValue={setToggleMax}
          />
        </div>
        {/*  min max group end*/}
      </div>

      {calender}
      <div ref={graphRef} />
    </div>
  );
}
