import { MTLFGraphData } from '@/types/MainGraphData';
import { useEffect, useRef, useState } from 'react';
import * as Plot from '@observablehq/plot';
import { useTheme } from '@/context/themeContext';
import { format } from 'date-fns';
import GraphLegend from './GraphLegend';
import CircularToggle from '../CircularToggle';
import getJWTCookie from '@/utils/getJWTCookie';
import { DateTime } from 'luxon';

interface MTLFGraphProps {
  graphData?: MTLFGraphData[];
  zone?: number;
  startTime?: Date;
  endTime?: Date;
  baseURL?: string;
  width: number;
  setLatestIndex: React.Dispatch<React.SetStateAction<number>>;
}

export default function MTLFGraph({
  graphData,
  zone,
  startTime,
  endTime,
  baseURL,
  width,
  setLatestIndex,
}: MTLFGraphProps) {
  const graphRef = useRef();
  const actualMin = useRef<number>(99999999);
  const actualMax = useRef<number>(0);
  const latestIndex = useRef<number>(-1);
  const [toggleMin, setToggleMin] = useState(false);
  const [toggleMax, setToggleMax] = useState(false);
  const [weekAheadPointed, setWeekAheadPointed] = useState<number | null>();
  const [weekAheadHover, setWeekAheadHover] = useState<boolean>(false);
  const [graphHover, setGraphHover] = useState<boolean>(false);
  const themeContext = useTheme();
  const [demand, setDemand] = useState<MTLFGraphData[]>([]);
  const yMinRef = useRef<number>(0);
  const yMaxRef = useRef<number>(6000);

  useEffect(() => {
    if (!graphData) {
      const weekAheadFetch = fetch(
        `${baseURL}/data/forecast/mtlf?start=${startTime?.toISOString()}&end=${endTime?.toISOString()}&zone=${zone}&type=mtlf_week_ahead`,
        {
          mode: 'cors',
          headers: {
            Authorization: getJWTCookie(document.cookie),
          },
        }
      );

      const fetchDemand = () => {
        Promise.all([weekAheadFetch])
          .then((res) => Promise.all(res.map((r) => r.json())))
          .then((data) => {
            const [ weekAheadData ] = data;
            const values = [];
            actualMin.current = 999999;
            actualMax.current = 0;
            latestIndex.current = -1;
            yMinRef.current = 6000;
            yMaxRef.current = 0;

            for (let i = 0; i < data[0].length; i++) {
              values.push({
                time: DateTime.fromISO(weekAheadData[i].time)
                  .setZone('Asia/Kolkata')
                  .toJSDate(),
                weekAhead: weekAheadData[i].value,
              });

              if (weekAheadData[i].value) {
                actualMin.current = Math.min(
                  actualMin.current,
                  weekAheadData[i].value!
                );
                actualMax.current = Math.max(
                  actualMax.current,
                  weekAheadData[i].value!
                );
                latestIndex.current = i;
                yMinRef.current = Math.min(
                  yMinRef.current,
                  weekAheadData[i].value!
                );
                yMaxRef.current = Math.max(
                  yMaxRef.current,
                  weekAheadData[i].value!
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
        if (graphData[i].weekAhead) {
          actualMin.current = Math.min(actualMin.current, graphData[i].weekAhead!);
          actualMax.current = Math.max(actualMax.current, graphData[i].weekAhead!);
          latestIndex.current = i;
          yMinRef.current = Math.min(yMinRef.current, graphData[i].weekAhead!);
          yMaxRef.current = Math.max(yMaxRef.current, graphData[i].weekAhead!);
        }
      }

      setDemand(graphData);
      setLatestIndex(latestIndex.current);
    }
  }, [zone, graphData, startTime, endTime]);

  useEffect(() => {
    console.log(demand)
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
        ticks: width - 50 > 800 ? '4 hour' : '8 hour',
        tickFormat: demand.length == 192 ? '%H:%M' : undefined,
      },
      y: {
        domain: [yMinRef.current - offset, yMaxRef.current + offset],
      },
      marks: [
        Plot.axisY({ label: 'Load (MW)' }),
        Plot.gridY({ strokeDasharray: '3', strokeOpacity: 0.5 }),
        Plot.areaY(demand, {
          x: 'time',
          y: 'weekAhead',
          y1: yMinRef.current - offset,
          fill: 'steelblue',
          fillOpacity: weekAheadHover
            ? 0.4
              : 0.2,
        }),
        Plot.lineY(demand, {
          x: 'time',
          y: 'weekAhead',
          stroke: 'steelblue',
          strokeOpacity: 1,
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
              filter: (d: MTLFGraphData, i) => i === latestIndex.current,
              stroke: 'green',
              strokeWidth: 4,
            })
          : null,
        !graphHover
          ? Plot.textX(demand, {
              x: 'time',
              dy: -5,
              filter: (d: MTLFGraphData, i) => i === latestIndex.current,
              frameAnchor: 'bottom',
              fontSize: 15,
              text: (d: MTLFGraphData) => format(d.time, 'HH:mm'),
            })
          : null,
        toggleMin
          ? Plot.ruleX(demand, {
              x: 'time',
              y: 'weekAhead',
              filter: (d) => d.weekAhead === actualMin.current,
              stroke: 'yellow',
              strokeWidth: 2,
            })
          : null,
        toggleMin
          ? Plot.text(demand, {
              x: 'time',
              y: 'weekAhead',
              filter: (d) => d.weekAhead === actualMin.current,
              text: (d) => d.weekAhead,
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
              filter: (d) => d.weekAhead === actualMin.current,
              frameAnchor: 'bottom',
            })
          : null,
        toggleMax
          ? Plot.ruleX(demand, {
              x: 'time',
              y: 'weekAhead',
              filter: (d) => d.weekAhead === actualMax.current,
              stroke: 'orange',
              strokeWidth: 2,
            })
          : null,
        toggleMax
          ? Plot.text(demand, {
              x: 'time',
              y: 'weekAhead',
              filter: (d) => d.weekAhead === actualMax.current,
              text: (d) => d.weekAhead,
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
              filter: (d) => d.weekAhead === actualMax.current,
              frameAnchor: 'bottom',
            })
          : null,
      ],
    });

    graphRef.current.append(plot);

    plot.addEventListener('input', (e) => {
      if (plot.value) {
        setWeekAheadPointed(plot.value.weekAhead);
      }
    });

    if (!graphHover && demand.length > 0) {
      setWeekAheadPointed(
        latestIndex.current > -1 ? demand[latestIndex.current].weekAhead : null
      );
    }

    return () => plot.remove();
  }, [
    demand,
    toggleMin,
    toggleMax,
    themeContext.theme,
    weekAheadHover,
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
            value={weekAheadPointed}
            unit={'MW'}
            color={'steelblue'}
            setHovered={setWeekAheadHover}
          />
        </div>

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
