import { MainGraphData } from '@/types/MainGraphData';
import { useEffect, useRef, useState } from 'react';
import * as Plot from '@observablehq/plot';
import { useTheme } from '@/context/themeContext';
import { format } from 'date-fns';
import GraphLegend from './GraphLegend';
import CircularToggle from '../CircularToggle';
import getJWTCookie from '@/utils/getJWTCookie';
import { DateTime } from 'luxon';

interface HomeGraphProps {
  graphData?: MainGraphData[];
  zone?: number;
  startTime?: Date;
  endTime?: Date;
  baseURL?: string;
  width: number;
  setLatestIndex: React.Dispatch<React.SetStateAction<number>>;
}

export default function HomeGraph({
  graphData,
  zone,
  startTime,
  endTime,
  baseURL,
  width,
  setLatestIndex,
}: HomeGraphProps) {
  const graphRef = useRef();
  const actualMin = useRef<number>(99999999);
  const actualMax = useRef<number>(0);
  const latestIndex = useRef<number>(-1);
  const [toggleMin, setToggleMin] = useState(false);
  const [toggleMax, setToggleMax] = useState(false);
  const [actualLoadPointed, setActualLoadPointed] = useState<number | null>();
  const [dayAheadPointed, setDayAheadPointed] = useState<number | null>();
  const [hourAheadPointed, setHourAheadPointed] = useState<number | null>();
  const [yesterdayPointed, setYesterdayPointed] = useState<number | null>();
  const [actualLoadHover, setActualLoadHover] = useState<boolean>(false);
  const [dayAheadHover, setDayAheadHover] = useState<boolean>(false);
  const [hourAheadHover, setHourAheadHover] = useState<boolean>(false);
  const [yesterdayHover, setYesterdayHover] = useState<boolean>(false);
  const [dayAheadDisabled, setDayAheadDisabled] = useState<boolean>(false);
  const [hourAheadDisabled, setHourAheadDisabled] = useState<boolean>(false);
  const [yesterdayDisabled, setYesterdayDisabled] = useState<boolean>(false);
  const [graphHover, setGraphHover] = useState<boolean>(false);
  const themeContext = useTheme();
  const [demand, setDemand] = useState<MainGraphData[]>([]);
  const yMinRef = useRef<number>(0);
  const yMaxRef = useRef<number>(6000);

  useEffect(() => {
    if (!graphData) {
      const actualFetch = fetch(
        `${baseURL}/data/load?start=${startTime?.toISOString()}&end=${endTime?.toISOString()}&zone=${zone}`,
        {
          mode: 'cors',
          headers: {
            Authorization: getJWTCookie(document.cookie),
          },
        }
      );
      const dayAheadFetch = fetch(
        `${baseURL}/data/forecast/dayAhead?start=${startTime?.toISOString()}&end=${endTime?.toISOString()}&zone=${zone}`,
        {
          mode: 'cors',
          headers: {
            Authorization: getJWTCookie(document.cookie),
          },
        }
      );
      const hourAheadFetch = fetch(
        `${baseURL}/data/forecast/hourAhead?start=${startTime?.toISOString()}&end=${endTime?.toISOString()}&zone=${zone}`,
        {
          mode: 'cors',
          headers: {
            Authorization: getJWTCookie(document.cookie),
          },
        }
      );

      const fetchDemand = () => {
        Promise.all([actualFetch, dayAheadFetch, hourAheadFetch])
          .then((res) => Promise.all(res.map((r) => r.json())))
          .then((data) => {
            const [actualData, dayAheadData, hourAheadData] = data;
            const values = [];
            actualMin.current = 999999;
            actualMax.current = 0;
            latestIndex.current = -1;
            yMinRef.current = 6000;
            yMaxRef.current = 0;

            for (let i = 0; i < data[0].length; i++) {
              values.push({
                time: DateTime.fromISO(actualData[i].time)
                  .setZone('Asia/Kolkata')
                  .toJSDate(),
                actual: actualData[i].value,
                dayAhead: dayAheadData[i].value,
                hourAhead: hourAheadData[i].value,
              });

              if (actualData[i].value) {
                actualMin.current = Math.min(
                  actualMin.current,
                  actualData[i].value!
                );
                actualMax.current = Math.max(
                  actualMax.current,
                  actualData[i].value!
                );
                latestIndex.current = i;
                yMinRef.current = Math.min(
                  yMinRef.current,
                  actualData[i].value!
                );
                yMaxRef.current = Math.max(
                  yMaxRef.current,
                  actualData[i].value!
                );
              }

              if (dayAheadData[i].value) {
                yMinRef.current = Math.min(
                  yMinRef.current,
                  dayAheadData[i].value!
                );
                yMaxRef.current = Math.max(
                  yMaxRef.current,
                  dayAheadData[i].value!
                );
              }

              if (hourAheadData[i].value) {
                yMinRef.current = Math.min(
                  yMinRef.current,
                  hourAheadData[i].value!
                );
                yMaxRef.current = Math.max(
                  yMaxRef.current,
                  hourAheadData[i].value!
                );
              }
            }

            setDemand(values);
          })
          .catch((err) => console.log(err));
      };

      fetchDemand();

      const interval = setInterval(fetchDemand, 60000);

      return () => clearInterval(interval);
    } else {
      actualMin.current = 999999;
      actualMax.current = 0;
      latestIndex.current = -1;
      yMinRef.current = 6000;
      yMaxRef.current = 0;

      for (let i = 0; i < graphData.length; i++) {
        if (graphData[i].actual) {
          actualMin.current = Math.min(actualMin.current, graphData[i].actual!);
          actualMax.current = Math.max(actualMax.current, graphData[i].actual!);
          latestIndex.current = i;
          yMinRef.current = Math.min(yMinRef.current, graphData[i].actual!);
          yMaxRef.current = Math.max(yMaxRef.current, graphData[i].actual!);
        }

        if (graphData[i].dayAhead) {
          yMinRef.current = Math.min(yMinRef.current, graphData[i].dayAhead!);
          yMaxRef.current = Math.max(yMaxRef.current, graphData[i].dayAhead!);
        }

        if (graphData[i].hourAhead) {
          yMinRef.current = Math.min(yMinRef.current, graphData[i].hourAhead!);
          yMaxRef.current = Math.max(yMaxRef.current, graphData[i].hourAhead!);
        }

        if (graphData[i].yesterday) {
          yMinRef.current = Math.min(yMinRef.current, graphData[i].yesterday!);
          yMaxRef.current = Math.max(yMaxRef.current, graphData[i].yesterday!);
        }
      }

      setDemand(graphData);
      setLatestIndex(latestIndex.current);
    }
  }, [zone, graphData, startTime, endTime]);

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
        ticks: width - 50 > 800 ? '1 hour' : '2 hour',
        tickFormat: demand.length == 96 ? '%H:%M' : undefined,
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
            : dayAheadHover || hourAheadHover || yesterdayHover
              ? 0.05
              : 0.2,
        }),
        Plot.lineY(demand, {
          x: 'time',
          y: 'actual',
          stroke: 'steelblue',
          strokeOpacity: actualLoadHover
            ? 1
            : dayAheadHover || hourAheadHover || yesterdayHover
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
                : actualLoadHover || hourAheadHover || yesterdayHover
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
                : actualLoadHover || dayAheadHover || yesterdayHover
                  ? 0.4
                  : 0.8,
            }),
        yesterdayDisabled
          ? null
          : Plot.lineY(demand, {
              x: 'time',
              y: 'yesterday',
              stroke: 'gold',
              strokeOpacity: yesterdayHover
                ? 1
                : actualLoadHover || dayAheadHover || hourAheadHover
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
        !graphHover
          ? Plot.ruleX(demand, {
              x: 'time',
              filter: (d: MainGraphData, i) => i === latestIndex.current,
              stroke: 'green',
              strokeWidth: 4,
            })
          : null,
        !graphHover
          ? Plot.textX(demand, {
              x: 'time',
              dy: -5,
              filter: (d: MainGraphData, i) => i === latestIndex.current,
              frameAnchor: 'bottom',
              fontSize: 15,
              text: (d: MainGraphData) => format(d.time, 'HH:mm'),
            })
          : null,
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

    graphRef.current.append(plot);

    plot.addEventListener('input', (e) => {
      if (plot.value) {
        setActualLoadPointed(plot.value.actual);
        setDayAheadPointed(dayAheadDisabled ? null : plot.value.dayAhead);
        setHourAheadPointed(hourAheadDisabled ? null : plot.value.hourAhead);
        setYesterdayPointed(yesterdayDisabled ? null : plot.value.yesterday);
      }
    });

    if (!graphHover && demand.length > 0) {
      setActualLoadPointed(
        latestIndex.current > -1 ? demand[latestIndex.current].actual : null
      );
      setDayAheadPointed(
        latestIndex.current > -1 ? demand[latestIndex.current].dayAhead : null
      );
      setHourAheadPointed(
        latestIndex.current > -1 ? demand[latestIndex.current].hourAhead : null
      );
      setYesterdayPointed(
        latestIndex.current > -1 ? demand[latestIndex.current].yesterday : null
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
    yesterdayHover,
    dayAheadDisabled,
    hourAheadDisabled,
    yesterdayDisabled,
    graphHover,
    latestIndex,
    width,
  ]);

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
          <GraphLegend
            text={'Yesterday'}
            value={yesterdayPointed}
            unit={'MW'}
            color={'gold'}
            setHovered={setYesterdayHover}
            disabled={yesterdayDisabled}
            setDisabled={setYesterdayDisabled}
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

      <div
        ref={graphRef}
        className={'width-full mt-4'}
        onMouseEnter={() => setGraphHover(true)}
        onMouseLeave={() => setGraphHover(false)}
      />
    </div>
  );
}
