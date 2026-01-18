import { useAuth } from '@/context/authContext.tsx';
import { useEffect, useState } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs.tsx';
import capitalize from '@/utils/capitalize.ts';
import { Skeleton } from '@/components/ui/skeleton.tsx';
import { format } from 'date-fns';
import { DateTime } from 'luxon';
import getJWTCookie from '@/utils/getJWTCookie';
import { WeatherGraphData } from '@/types/WeatherGraphData';
import WeatherGraph from '@/components/graphs/WeatherGraph.tsx';
import { Button } from '@/components/ui/button';
import WeatherComparisionGraph from '@/components/graphs/WeatherComparisonGraph';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CalendarRange, CalendarIcon, FileSpreadsheet, FileText } from 'lucide-react';
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { DateRange } from "react-day-picker";
import { weatherReportExcel } from "@/services/weatherexcelService";
import { weatherReportPdf } from "@/services/weatherPDFService";

const screenWidth = window.screen.width;
const baseURL = '/api';

export default function WeatherReport() {
    const auth = useAuth();
    const [zoneMap, setZoneMap] = useState<{ [key: string]: string }>({});
    const [metricMap, setMetricMap] = useState<{ [key: string]: string }>({
        "temperature": "Temperature",
        "humidity": "Humidity",
        "wind_speed": "Wind Speed",
        "surface_pressure": "Surface pressure",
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
    console.log(comparision);
    const [date, setDate] = useState<DateRange | undefined>({
        from: new Date(),
    });

    useEffect(() => {
        fetch(`${baseURL}/zone`, { mode: 'cors' })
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
            .catch(err => console.error("Failed to fetch zones:", err));
    }, []);

    useEffect(() => {
        if (zone === -1 || metric === -1) return;

        let start = date?.from
            ? DateTime.fromJSDate(date.from).setZone("Asia/Kolkata").startOf("day")
            : DateTime.now().setZone("Asia/Kolkata").startOf("day");

        let end = date?.to
            ? DateTime.fromJSDate(date.to).setZone("Asia/Kolkata").endOf("day")
            : start.endOf("day");

        let now = DateTime.now().setZone('Asia/Kolkata');

        const actualLoadFetch = fetch(
            `${baseURL}/weather/load?start=${start.toUTC().toISO()}&end=${end.toUTC().toISO()}&zone=${zone}&district=${district}`,
            { mode: 'cors', headers: { Authorization: getJWTCookie(document.cookie) } }
        );

        const dayAheadFetch = fetch(
            `${baseURL}/weather/forecast/dayAhead?start=${start.toUTC().toISO()}&end=${end.plus({ hours: 24 }).toUTC().toISO()}&zone=${zone}`,
            { mode: 'cors', headers: { Authorization: getJWTCookie(document.cookie) } }
        );

        const dayAheadFetch2 = fetch(
            `${baseURL}/weather/forecast/dayAhead?start=${start.toUTC().toISO()}&end=${end.toUTC().toISO()}&zone=${zone}&district=${district}`,
            { mode: 'cors', headers: { Authorization: getJWTCookie(document.cookie) } }
        );

        const hourAheadFetch = fetch(
            `${baseURL}/weather/forecast/hourAhead?start=${start.toUTC().toISO()}&end=${end.toUTC().toISO()}&zone=${zone}`,
            { mode: 'cors', headers: { Authorization: getJWTCookie(document.cookie) } }
        );

        function fetchDemand() {
            Promise.all([actualLoadFetch, dayAheadFetch, hourAheadFetch, dayAheadFetch2])
                .then((res) => Promise.all(res.map((r) => r.json())))
                .then((data) => {
                    const [actualData, dayAheadData, hourAheadData, dayAheadFetch2] = data;

                    const values: WeatherGraphData[] = [];
                    const hourAheadTable = [];
                    let hourAheadCount = 0;

                    for (let i = 0; i < actualData.length; i++) {
                        values.push({
                            time: DateTime.fromISO(actualData[i].time).setZone('Asia/Kolkata').toJSDate(),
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
                })
                .catch((err) => console.log(err));
        }

        fetchDemand();

        if (!date?.to && DateTime.now().hasSame(start, 'day')) {
            const interval = setInterval(fetchDemand, 60000);
            return () => clearInterval(interval);
        }
    }, [zone, district, date, metric]);

    const skeleton = (
        <div className="flex flex-col gap-4 mx-4">
            <Skeleton className="w-[40vw] h-[5rem]" />
            <Skeleton className="w-[90] h-[75vh]" />
        </div>
    );

    const calendarPicker = (
        <Popover>
            <PopoverTrigger asChild>
                <Button variant="outline" className="ml-2">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date?.from ? (
                        date.to ? (
                            <>
                                {format(date.from, "LLL dd, y")} - {format(date.to, "LLL dd, y")}
                            </>
                        ) : (
                            format(date.from, "LLL dd, y")
                        )
                    ) : (
                        <span>Pick a date</span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                    initialFocus
                    mode="range"
                    defaultMonth={date?.from}
                    selected={date}
                    onSelect={setDate}
                    toDate={new Date()}
                />
            </PopoverContent>
        </Popover>
    );

    const zoneOption =
        auth.isAdmin && !loading ? (
            <Tabs
                defaultValue={String(zone)}
                onValueChange={(v) => {
                    setZone(parseInt(v));
                    setDistrict(Number(Object.entries(districtMap[parseInt(v)])[0][0]));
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
                    setWhichMetricMap(v);
                }}
                className="w-full"
            >
                <TabsList className="flex flex-wrap gap-2">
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

    const graph = comparision ? (
        <div className={'flex'}>
            <WeatherComparisionGraph
                zone={zone}
                district={district}
                metric={metric}
                baseURL={baseURL}
                width={screenWidth / 2 - 25}
            />
            <WeatherComparisionGraph
                zone={zone}
                district={district}
                metric={metric}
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

    if (loading && !zoneMap) return skeleton;

    const handleExport = (formatType: 'excel' | 'pdf') => {
        const districtName = districtMap[zone]?.[district] || 'Unknown District';
        if (formatType === 'excel') {
            weatherReportExcel(demand, date!, zoneMap[zone], districtName, metric);
        } else if (formatType === 'pdf') {
            weatherReportPdf(demand, date!, zoneMap[zone], districtName, metric);
        }
    };

    return (
        <div className="flex flex-col px-2 gap-4 ml-4 mt-4">
            <div className={'flex justify-between'}>
                <div className={'flex flex-col gap-2'}>
                    {metricOption}
                    {zoneOption}
                    {districtOption}
                </div>
                <div className="flex gap-2">
                    {calendarPicker}
                    {comparision && (
                        <Button variant={'destructive'} onClick={() => setComparison(false)}>
                            Close Comparison
                        </Button>
                    )}
                </div>
            </div>

            {graph}

            <div className="flex gap-2 mt-4">
                <Button
                    onClick={() => {
                        console.log('Compare Period clicked');
                        setComparison(!comparision);
                        console.log(comparision)
                    }}
                >
                    <CalendarRange className="mr-1" /> Compare Period
                </Button>

                <Popover>
                    <PopoverTrigger asChild>
                        <Button variant="outline">
                            <FileSpreadsheet className="mr-2 h-4 w-4" /> Export
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                        <div className="flex flex-col p-2">
                            <Button
                                variant="ghost"
                                onClick={() => handleExport('excel')}
                            >
                                <FileSpreadsheet className="mr-2 h-4 w-4" /> Export to Excel
                            </Button>
                            <Button
                                variant="ghost"
                                onClick={() => handleExport('pdf')}
                            >
                                <FileText className="mr-2 h-4 w-4" /> Export to PDF
                            </Button>
                        </div>
                    </PopoverContent>
                </Popover>
            </div>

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
                                <TableRow key={d.time.toString()}>
                                    <TableCell>
                                        {format(
                                            d.time,
                                            demand.length > 96 ? 'HH:mm, d MMM' : 'HH:mm'
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        {d.actual?.[metric as keyof typeof d.actual] ?? '-'}
                                    </TableCell>
                                    <TableCell>
                                        {d.dayAhead2?.[metric as keyof typeof d.dayAhead2] ?? '-'}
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