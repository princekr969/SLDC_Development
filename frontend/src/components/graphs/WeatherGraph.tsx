import { WeatherGraphData } from '@/types/WeatherGraphData';
import { useEffect, useRef, useState } from 'react';
import * as Plot from '@observablehq/plot';
import { useTheme } from '@/context/themeContext';
import { format } from 'date-fns';
import GraphLegend from './GraphLegend';
import CircularToggle from '../CircularToggle';
import getJWTCookie from '@/utils/getJWTCookie';
import { DateTime } from 'luxon';
import { off } from 'process';

interface WeatherGraphProps {
  graphData?: WeatherGraphData[];
  district: number;
  metric: string;
  zone?: number;
  startTime?: Date;
  endTime?: Date;
  baseURL?: string;
  width: number;
  setLatestIndex: React.Dispatch<React.SetStateAction<number>>;
  whichMetricMap: string;
}

export default function WeatherGraph({
  graphData,
  district,
  metric,
  zone,
  startTime,
  endTime,
  baseURL,
  width,
  setLatestIndex,
  whichMetricMap,
}: WeatherGraphProps) {
  const graphRef = useRef();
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
  const [graphHover, setGraphHover] = useState<boolean>(false);
  const themeContext = useTheme();
  const [demand, setDemand] = useState<WeatherGraphData[]>([]);
  const yMinRef = useRef<number>(0);
  const yMaxRef = useRef<number>(6000);
  useEffect(() => {
    console.log("data2", graphData)
    if (graphData?.length == 0) {
      const actualFetch = fetch(
        `${baseURL}/weather/load?start=${startTime?.toISOString()}&end=${endTime?.toISOString()}&zone=${zone}&district=${district}`,
        {
          mode: 'cors',
          headers: {
            Authorization: getJWTCookie(document.cookie),
          },
        }
      );

      const dayAheadFetch = fetch(
        `${baseURL}/weather/forecast/dayAhead?start=${startTime?.toISOString()}&end=${endTime?.toISOString()}&zone=${zone}`,
        {
          mode: 'cors',
          headers: {
            Authorization: getJWTCookie(document.cookie),
          },
        }
      );
      const hourAheadFetch = fetch(
        `${baseURL}/weather/forecast/hourAhead?start=${startTime?.toISOString()}&end=${endTime?.toISOString()}&zone=${zone}`,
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
                actual: actualData[i].values,
                dayAhead: dayAheadData[i] ? dayAheadData[i].values : null,
                hourAhead: hourAheadData[i] ? hourAheadData[i].values : null,
                yesterday: null,
              });

              if (actualData[i].values) {
                actualMin.current = Math.min(
                  actualMin.current,
                  actualData[i].values[metric]!
                );
                actualMax.current = Math.max(
                  actualMax.current,
                  actualData[i].values[metric]!
                );
                latestIndex.current = i;
                yMinRef.current = Math.min(
                  yMinRef.current,
                  actualData[i].values[metric]!
                );
                yMaxRef.current = Math.max(
                  yMaxRef.current,
                  actualData[i].values[metric]!
                );
              }

              if (dayAheadData[i].values) {
                yMinRef.current = Math.min(
                  yMinRef.current,
                  dayAheadData[i].values[metric]!
                );
                yMaxRef.current = Math.max(
                  yMaxRef.current,
                  dayAheadData[i].values[metric]!
                );
              }

              if (hourAheadData[i].values) {
                yMinRef.current = Math.min(
                  yMinRef.current,
                  hourAheadData[i].values[metric]!
                );
                yMaxRef.current = Math.max(
                  yMaxRef.current,
                  hourAheadData[i].values[metric]!
                );
              }

            }
            setDemand(values);
          })
          .catch((err) => console.log(err));
      };
      console.log("in")
      fetchDemand();
      console.log("out")

      const interval = setInterval(fetchDemand, 60000);

      return () => clearInterval(interval);
    } else {
      actualMin.current = 999999;
      actualMax.current = 0;
      latestIndex.current = -1;
      yMinRef.current = 6000;
      yMaxRef.current = 0;

      for (let i = 0; i < graphData.length; i++) {
        if (graphData[i].actual[metric]!) {
          actualMin.current = Math.min(actualMin.current, graphData[i].actual![metric]!);
          actualMax.current = Math.max(actualMax.current, graphData[i].actual![metric]!);
          latestIndex.current = i;
          yMinRef.current = Math.min(yMinRef.current, graphData[i].actual![metric]!);
          yMaxRef.current = Math.max(yMaxRef.current, graphData[i].actual![metric]!);
        }

        if (graphData[i].dayAhead) {
          yMinRef.current = Math.min(yMinRef.current, graphData[i].dayAhead![metric]!);
          yMaxRef.current = Math.max(yMaxRef.current, graphData[i].dayAhead![metric]!);
        }

        if (graphData[i].hourAhead) {
          yMinRef.current = Math.min(yMinRef.current, graphData[i].hourAhead![metric]!);
          yMaxRef.current = Math.max(yMaxRef.current, graphData[i].hourAhead![metric]!);
        }

        if (graphData[i].dayAhead2) {
          yMinRef.current = Math.min(yMinRef.current, graphData[i].dayAhead2![metric]!);
          yMaxRef.current = Math.max(yMaxRef.current, graphData[i].dayAhead2![metric]!);
        }
      }
      console.log("yes")

      setDemand(graphData);
      setLatestIndex(latestIndex.current);
    }
  }, [zone, graphData, startTime, endTime, district, metric]);

  useEffect(() => {
    if (!demand) {
      return;
    }

    const offset = yMaxRef.current === yMinRef.current
      ? Math.max(1, yMaxRef.current * 0.1 || 1)
      : (yMaxRef.current - yMinRef.current) / 10;
    console.log("WhichMetriMap", whichMetricMap)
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
        Plot.axisY({ label: whichMetricMap == 'temperature' ? 'Celsisus' : whichMetricMap == 'humidity' ? '%' : whichMetricMap == 'surface_pressure' ? 'hPa' : whichMetricMap == 'wind_speed' ? 'kmph' : 'mm' }),
        Plot.gridY({ strokeDasharray: '3', strokeOpacity: 0.5 }),
        Plot.areaY(demand, {
          x: 'time',
          y: d => d.actual && d.actual[metric] !== undefined ? d.actual[metric] : null,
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
          y: d => d.actual && d.actual[metric] !== undefined ? d.actual[metric] : null,
          stroke: 'steelblue',
          strokeOpacity: actualLoadHover
            ? 1
            : dayAheadHover || hourAheadHover
              ? 0.4
              : 0.8,
        }),
        Plot.lineY(demand, {
          x: 'time',
          y: d => d.dayAhead2?.[metric] ?? null,
          stroke: 'orange',
          strokeOpacity: 0.6,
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
            text: (d) => format(d.time, 'HH:mm'),
          })
        ),
        !graphHover
          ? Plot.ruleX(demand, {
            x: 'time',
            filter: (d: WeatherGraphData, i) => i === latestIndex.current,
            stroke: 'green',
            strokeWidth: 4,
          })
          : null,
        !graphHover
          ? Plot.textX(demand, {
            x: 'time',
            dy: -5,
            filter: (d: WeatherGraphData, i) => i === latestIndex.current,
            frameAnchor: 'bottom',
            fontSize: 15,
            text: (d: WeatherGraphData) => format(d.time, 'HH:mm'),
          })
          : null,
        toggleMin
          ? Plot.ruleX(demand, {
            x: 'time',
            y: d => d.actual![metric] || null,
            filter: (d) => d.actual[metric] === actualMin.current,
            stroke: 'yellow',
            strokeWidth: 2,
          })
          : null,
        toggleMin
          ? Plot.text(demand, {
            x: 'time',
            y: d => d.actual![metric] || null,
            filter: (d) => d.actual[metric] === actualMin.current,
            text: (d) => d.actual[metric],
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
            filter: (d) => d.actual[metric] === actualMin.current,
            frameAnchor: 'bottom',
          })
          : null,
        toggleMax
          ? Plot.ruleX(demand, {
            x: 'time',
            y: d => d.actual![metric] || null,
            filter: (d) => d.actual[metric] === actualMax.current,
            stroke: 'orange',
            strokeWidth: 2,
          })
          : null,
        toggleMax
          ? Plot.text(demand, {
            x: 'time',
            y: d => d.actual![metric] || null,
            filter: (d) => d.actual[metric] === actualMax.current,
            text: (d) => d.actual[metric],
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
            filter: (d) => d.actual[metric] === actualMax.current,
            frameAnchor: 'bottom',
          })
          : null,
      ],
    });

    graphRef.current.append(plot);

    plot.addEventListener('input', (e) => {
      if (plot.value) {
        console.log(plot.value);
        setActualLoadPointed(plot.value.actual[metric]);
        setDayAheadPointed(plot.value.dayAhead2[metric]);
        setHourAheadPointed(hourAheadDisabled ? null : plot.value.hourAhead[metric]);
      }
    });

    if (!graphHover && demand.length > 0) {
      setActualLoadPointed(
        latestIndex.current > -1 ? demand[latestIndex.current].actual[metric] : null
      );
      setDayAheadPointed(
        latestIndex.current > -1 ? demand[latestIndex.current].dayAhead2[metric] : null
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
    graphHover,
    width,
    metric,
  ]);

  return (
    <div>
      <div className={'flex justify-between'}>
        <div className="flex">
          <GraphLegend
            text={'Actual'}
            value={actualLoadPointed}
            unit={whichMetricMap == 'temperature' ? 'Celsisus' : whichMetricMap == 'humidity' ? '%' : whichMetricMap == 'surface_pressure' ? 'hPa' : whichMetricMap == 'wind_speed' ? 'kmph' : 'mm'}
            color={'steelblue'}
            setHovered={setActualLoadHover}
          />
          <GraphLegend
            text={'Forecast'}
            value={dayAheadPointed}
            unit={whichMetricMap == 'temperature' ? 'Celsisus' : whichMetricMap == 'humidity' ? '%' : whichMetricMap == 'surface_pressure' ? 'hPa' : whichMetricMap == 'wind_speed' ? 'kmph' : 'mm'}
            color={'orange'}
            setHovered={setDayAheadHover}
          />
          {/* <GraphLegend
            text={'City 2'}
            value={dayAheadPointed}
            unit={'MW'}
            color={themeContext.theme === 'dark' ? 'white' : '#000000'}
            setHovered={setDayAheadHover}
            disabled={dayAheadDisabled}
            setDisabled={setDayAheadDisabled}
          /> */}
          {/* <GraphLegend
            text={'Hour Ahead'}
            value={hourAheadPointed}
            unit={'MW'}
            color={'magenta'}
            setHovered={setHourAheadHover}
            disabled={hourAheadDisabled}
            setDisabled={setHourAheadDisabled}
          /> */}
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
