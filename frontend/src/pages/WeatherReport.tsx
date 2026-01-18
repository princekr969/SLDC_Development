import { useAuth } from '@/context/authContext.tsx';
import { useEffect, useState } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs.tsx';
import capitalize from '@/utils/capitalize.ts';
import { Skeleton } from '@/components/ui/skeleton.tsx';
import { format } from 'date-fns';
import { DateTime } from 'luxon';
// import {
//   Table,
//   TableBody,
//   TableCell,
//   TableHead,
//   TableHeader,
//   TableRow,
// } from '@/components/ui/table.tsx';
import getJWTCookie from '@/utils/getJWTCookie';
import { WeatherGraphData } from '@/types/WeatherGraphData';
// import HomeGraph from '@/components/graphs/HomeGraph';
import WeatherGraph from '@/components/graphs/WeatherGraph.tsx';
import { Button } from '@/components/ui/button';
// import { CalendarRange } from 'lucide-react';
// import ComparisionGraph from '@/components/graphs/ComparisionGraph';
import WeatherComparisionGraph from '@/components/graphs/WeatherComparisonGraph';
import { cn } from '@/lib/utils';
import { get } from 'http';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CalendarRange } from 'lucide-react';
import { dayEnd } from '@/utils/dates';

const screenWidth = window.screen.width;
const baseURL = '/api';
// let whichmetricMap='temperature';
// const BLOCKS = 96;

export default function WeatherReport() {
  const auth = useAuth();
  const [zoneMap, setZoneMap] = useState<{ [key: string]: string }>({});
  const [metricMap, setMetricMap] = useState<{ [key: string]: string }>({
    "temperature": "Temperature",
    "humidity": "Humidity",
    "wind_speed": "Wind Speed",
    "surface_pressure": "Surface pressure",
    // "wind_direction":"Wind Direction",
    "precipitation": "Precipitation",
  });
  const [whichMetricMap, setWhichMetricMap] = useState('temperature');
  const [districtMap, setDistrictMap] = useState<{ [key: string]: { [key: string]: string } }>({});
  const [zone, setZone] = useState(auth.zone_id || 1);
  const [metric, setMetric] = useState("temperature");
  const [district, setDistrict] = useState(1);
  const [loading, setLoading] = useState(true);
  const [demand, setDemand] = useState<WeatherGraphData[]>([]);
  const [comparision, setComparison] = useState<boolean>(false);
  const [hourAheadTableIndex, setHourAheadTableIndex] = useState<number[]>([]);
  const [latestIndex, setLatestIndex] = useState<number>(-1);

  useEffect(() => {
    fetch(`${baseURL}/zone`, {
      mode: 'cors',
    })
      .then((res) => res.json())
      .then((data) => {
        for (const key in data) {
          const name = data[key].zone_name;
          if (name.toLowerCase() === 'tpcodl') {
            setDistrict(Number(Object.keys(data[key].districts)[0]));
            setZone(Number(key));
          }
          if (name.toLowerCase() !== 'total') {
            setZoneMap((prev) => ({ ...prev, [key]: name }));
            const districts = data[key].districts;
            setDistrictMap((prev) => ({ ...prev, [key]: districts }));
          }
        }
        setLoading(false);
      })
  }, []);

  useEffect(() => {
    if (zone === -1 || metric === -1) {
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
    const acutalLoadFetch = fetch(
      `${baseURL}/weather/load?start=${start.toUTC().toISO()}&end=${end.toUTC().toISO()}&zone=${zone}&district=${district}`,
      {
        mode: 'cors',
        headers: {
          Authorization: getJWTCookie(document.cookie),
        },
      }
    );
    const dayAheadFetch = fetch(
      `${baseURL}/weather/forecast/dayAhead?start=${start.toUTC().toISO()}&end=${end.plus({ hours: 24 }).toUTC().toISO()}&zone=${zone}`,
      {
        mode: 'cors',
        headers: {
          Authorization: getJWTCookie(document.cookie),
        },
      }
    );

    const dayAheadFetch2 = fetch(
      `${baseURL}/weather/forecast/dayAhead?start=${start.toUTC().toISO()}&end=${end.toUTC().toISO()}&zone=${zone}&district=${district}`,
      {
        mode: 'cors',
        headers: {
          Authorization: getJWTCookie(document.cookie),
        },
      }
    );

    const hourAheadFetch = fetch(
      `${baseURL}/weather/forecast/hourAhead?start=${start.toUTC().toISO()}&end=${end.toUTC().toISO()}&zone=${zone}`,
      {
        mode: 'cors',
        headers: {
          Authorization: getJWTCookie(document.cookie),
        },
      }
    );

    function fetchDemand() {
      Promise.all([acutalLoadFetch, dayAheadFetch, hourAheadFetch, dayAheadFetch2])
        .then((res) => Promise.all(res.map((r) => r.json())))
        .then((data) => {
          const [actualData, dayAheadData, hourAheadData, dayAheadFetch2] = data;
          console.log("hellooo", dayAheadFetch2)
          console.log("dayahead: ", dayAheadData);
          console.log("actual data: ", actualData);
          console.log("HOurahead: ", hourAheadData);
          const values = [];
          const hourAheadTable = [];
          for (let i = 0; i < actualData.length; i++) {
            values.push({
              time: DateTime.fromISO(actualData[i].time)
                .setZone('Asia/Kolkata')
                .toJSDate(),
              actual: actualData[i].values,
              dayAhead: dayAheadData[i] ? dayAheadData[i].values : null,
              hourAhead: hourAheadData[i] ? hourAheadData[i].values : null,
              dayAhead2: dayAheadFetch2[i] ? dayAheadFetch2[i].values : null,
              yesterday: null,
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
          setLatestIndex(values.length - 1);
        })
        .catch((err) => console.log(err));
    }

    fetchDemand();

    const interval = setInterval(fetchDemand, 60000);

    return () => clearInterval(interval);
  }, [zone, district, metric]);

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
        onValueChange={(v) => {
          setZone(parseInt(v))
          setDistrict(Number(Object.entries(districtMap[parseInt(v)])[0][0]))
        }}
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

  const metricOption =
    auth.isAdmin && !loading ? (
      <Tabs
        defaultValue={String(metric)}
        onValueChange={(v) => {
          setMetric(v);
          setWhichMetricMap(v);  // <== assign key here
        }}
        className="w-full"
      >
        <TabsList>
          {Object.entries(metricMap).map(([key, label]) => (
            <TabsTrigger
              value={key}
              key={key}
              className="px-3 py-1 text-sm rounded-md"
              title={label}
            >
              {capitalize(label)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    ) : (
      <div className="text-xl font-medium">
        {capitalize(metricMap[metric] || 'Loading')} Demand
      </div>
    );

  const districtOption =
    auth.isAdmin && !loading ? (
      <Tabs
        value={String(district)}
        defaultValue={String(district)}
        onValueChange={(v) => setDistrict(parseInt(v))}
        className="w-full"
      >
        <TabsList className="flex flex-wrap gap-2">
          {Object.entries(districtMap[zone] || {}).map(([key, label]) => (
            <TabsTrigger
              value={key}
              key={key}
              className="px-3 py-1 text-sm rounded-md"
              title={label}
            >
              {capitalize(label)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    ) : (
      <div className="text-xl font-medium">
        {districtMap[zone] ? capitalize(Object.values(districtMap[zone])[0]) + ' Demand' : 'Loading...'}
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
          Current Data {demand[latestIndex] ? format(demand[latestIndex]?.time, 'H:m') : ""}
        </div>
        <div className={'flex gap-2'}>
          {currentValuesDiv('Actual', demand[latestIndex]?.actual[metric])}
          {currentValuesDiv('Day Ahead', demand[latestIndex]?.dayAhead ? demand[latestIndex]?.dayAhead[metric] : null)}
          {currentValuesDiv('Hour Ahead', demand[latestIndex]?.hourAhead ? demand[latestIndex]?.hourAhead[metric] : null)}
        </div>
      </div>
    ) : (
      <></>
    );

  const graph = comparision ? (
    <div className={'flex'}>
      <WeatherComparisionGraph
        zone={zone}
        district={district}
        baseURL={baseURL}
        width={screenWidth / 2 - 25}
      />
      <WeatherComparisionGraph
        zone={zone}
        district={district}
        baseURL={baseURL}
        width={screenWidth / 2 - 25}
      />
    </div>
  ) : (
    <WeatherGraph
      graphData={demand}
      district={district}
      metric={metric}
      width={screenWidth - 50}
      setLatestIndex={setLatestIndex}
      whichMetricMap={whichMetricMap}
    />
  );

  if (loading && !zoneMap) {
    return skeleton;
  }

  return (
    <div className="flex flex-col px-2 gap-4 ml-4 mt-4">
      <div className={'flex justify-between'}>
        <div className={'flex flex-col gap-2'}>
          {metricOption}
          {zoneOption}
          {districtOption}
          {/* {currentValues} */}
        </div>
        {comparision && (
          <Button variant={'destructive'} onClick={() => setComparison(false)}>
            Close Comparision
          </Button>
        )}
      </div>

      {graph}

      {/* <div>
        <Button onClick={() => setComparison(!comparision)}>
          <CalendarRange className={'mr-1'} /> Compare Period
        </Button>
      </div> */}

      <div className={'flex justify-around gap-4 mt-8 mb-4 justify-center'}>
        <div className={'border-2 rounded pt-1 px-1'}>
          <Table containerClassName={'max-h-[40vh] w-[95vw]'}>
            <TableHeader className={'sticky'}>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>{capitalize(metricMap[metric] || '')}</TableHead>
                <TableHead>Predicted</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {demand.map((d) => (
                <TableRow key={d.time}>
                  <TableCell>
                    {format(
                      d.time,
                      demand.length > 96 ? 'HH:mm, d MMM' : 'HH:mm'
                    )}
                  </TableCell>
                  <TableCell>
                    {d.actual && d.actual[metric] !== null && d.actual[metric] !== undefined
                      ? d.actual[metric]
                      : '-'}
                  </TableCell>
                  <TableCell>
                    {d.dayAhead2 && d.dayAhead2[metric] !== null && d.dayAhead2[metric] !== undefined
                      ? d.dayAhead2[metric]
                      : '-'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* <div className={'border-2 rounded pt-1 px-1'}>
          <h2 className={'text-center'}>Week Ahead Forecast</h2>
          <Table containerClassName={'max-h-[40vh] w-[45vw]'}>
            <TableHeader className={'sticky'}>
              <TableRow>
                <TableHead>Day</TableHead>
                <TableHead>{capitalize(metricMap[metric] || '')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {hourAheadTableIndex.map((i) => (
                <TableRow key={i}>
                  <TableCell>
                    {format(demand[i].time, 'EEEE')}
                  </TableCell>
                  <TableCell>
                    {demand[i].hourAhead && demand[i].hourAhead[metric] ? demand[i].hourAhead[metric] : '-'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div> */}
      </div>
    </div>
  );
}
