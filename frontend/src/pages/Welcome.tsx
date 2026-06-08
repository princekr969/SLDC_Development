import { useEffect, useState } from 'react';
import { Load } from '@/types/Load.ts';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card.tsx';
import OutlineGraph from '@/components/graphs/OutlineGraph.tsx';
import { format } from 'date-fns';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table.tsx';
import { AllZoneLoad } from '@/types/AllZoneLoad.ts';
import capitalize from '@/utils/capitalize.ts';
import { BackgroundBeams } from '../components/ui/background-beams';
import { LampContainer } from '@/components/ui/lamp';
import { motion } from 'framer-motion';
import { useTheme } from '@/context/themeContext';
import { ContainerScroll } from '@/components/ui/container-scroll-animation';
import { latestData, latestDataAllZones } from '@/services/api/dataService';
import type { LoadDataPoint, AllZonesLoadDataPoint } from '@/services/api/dataService';
import { getZones } from '@/services/api/zoneService';

const baseURL = '/api'
const text =
  'It monitor integrated grid operation for quality, security & realiability of power supply in the state of orissa in co-ordination with erldc.it exercises supervision and control over the intra-state transmission system. It keeps accounts of the quantity of electricity transmitted through the state grids. it is responsible for carrying out real time operations for grid control and despatch of electricity within the state of orissa through secure and economic operation.';

export default function Welcome() {
  const [data, setData] = useState<LoadDataPoint[]>([]);
  const [zoneData, setZoneData] = useState<AllZonesLoadDataPoint | null>(null);
  const [zones, setZones] = useState<Record<number, string>>({});
  const [sortedZoneIds, setSortedZoneIds] = useState<number[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const theme = useTheme();

  // const tableRows = loading ? (
  //   <>Loading</>
  // ) : (
  //   zoneData?.load.map((z, i) => (
  //     <TableRow>
  //       <TableCell>{capitalize(zones[i + 1] || '')}</TableCell>
  //       <TableCell>{z}</TableCell>
  //     </TableRow>
  //   ))
  // );

const tableRows = loading ? (
    <TableRow>
      <TableCell>Loading...</TableCell>
      <TableCell></TableCell>
    </TableRow>
  ) : error ? (
    <TableRow>
      <TableCell colSpan={2} className="text-red-500">{error}</TableCell>
    </TableRow>
  ) : !zoneData ? (
    <TableRow>
      <TableCell colSpan={2}>No zone data available</TableCell>
    </TableRow>
  ) : (
    (zoneData?.load || []).map((loadVal, i) => (
      <TableRow key={i}>
        <TableCell>{capitalize(zones[sortedZoneIds[i]] || `Zone ${sortedZoneIds[i] ?? i + 1}`)}</TableCell>
        <TableCell>{loadVal ?? '--'}</TableCell>
      </TableRow>
    ))
  );

  // useEffect(() => {
  //   Promise.all([
  //     fetch(`${baseURL}/data/loadLatest?count=8`, { mode: 'cors' }),
  //     fetch(`${baseURL}/data/loadLatest/allZones`, { mode: 'cors' }),
  //     fetch(`${baseURL}/zone`, { mode: 'cors' }),
  //   ])
  //     .then(([resTotal, resZoneLoad, resZone]) => {
  //       return Promise.all([
  //         resTotal.json(),
  //         resZoneLoad.json(),
  //         resZone.json(),
  //       ]);
  //     })
  //     .then(([data, zoneData, zoneNames]) => {
  //       setData(Array.isArray(data) ? data.reverse() : []);

  //       if (zoneData && zoneData.length > 0) {
  //         setZoneData(zoneData[0]);
  //       } else {
  //         setZoneData({ time: '', load: [] });
  //       }

  //       for (const key in zoneNames) {
  //         const name = data[key].zone_name;
  //         setZones((prev) => ({ ...prev, [key]: name }));
  //       }

  //       setLoading(false);
  //       console.log("zoneData:", zoneData);
  //     })
  //     .catch(e => 
  //       console.log("Error fetching data:", e)
  //     );
  // }, []);


  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [latestLoadResponse, allZonesLoadResponse, zonesResponse] = await Promise.all([
          latestData(-1, 8),
          latestDataAllZones(1),
          getZones(),
        ]);

        const latestLoadData = latestLoadResponse;
        const allZonesLoadData = allZonesLoadResponse;
        const zonesData = zonesResponse;

        setData(
          Array.isArray(latestLoadData)
            ? [...latestLoadData]
                .reverse()
                .filter((d): d is LoadDataPoint & { load: number } => d.load != null)
            : []
        );

        // Process zone data — take the most recent entry (first after desc sort)
        if (allZonesLoadData && allZonesLoadData.length > 0) {
          setZoneData(allZonesLoadData[0]);
        } else {
          setZoneData(null);
        }
        const zoneMap: Record<number, string> = {};
        const ids: number[] = [];
        Object.entries(zonesData).forEach(([zoneId, zoneInfo]) => {
          zoneMap[Number(zoneId)] = zoneInfo.zone_name;
          ids.push(Number(zoneId));
        });
        ids.sort((a, b) => a - b);
        setZones(zoneMap);
        setSortedZoneIds(ids);

        
      } catch (err) {
        console.error('Failed to fetch data:', err);
        setError(err instanceof Error ? err.message : 'Failed to load data');
      }finally {
          setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="w-full rounded-md bg:background relative flex flex-col items-center justify-center antialiased">
      {theme.theme === 'dark' && (
        <LampContainer className="flex flex-col items-center gap-4 sm:gap-8 sm:px-0 sm:py-0">
          <motion.h1
            initial={{ opacity: 0.5, y: 100 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{
              delay: 0.3,
              duration: 0.8,
              ease: 'easeInOut',
            }}
            className="bg-gradient-to-br from-slate-300 to-slate-500 bg-clip-text text-center text-4xl font-medium tracking-tight text-transparent md:text-7xl"
          >      
          <div className="flex items-center justify-center align-items">
      About SLDC
      {/* Render the lamp component here */}
    </div>
    <p className="mt-1 text-2xl text-center">{text}</p>     
          </motion.h1>          
        </LampContainer>
      )}
      {theme.theme === 'light' && (
        <div className="mt-12 flex flex-col">
          <h1 className="flex items-center justify-center font-semibold text-5xl">
            About SLDC
          </h1>
          <p className=" flex text-center  text-xl p-16">{text}</p>
        </div>
      )}

      <div>
        <div className="flex flex-col overflow-hidden">
          <ContainerScroll titleComponent={<></>}>
            <div className="flex flex-row justify-between">
              <Card className={'hover:cursor-pointer h-fit'}>
                <CardHeader className={'text-xl text-right'}>
                  Actual Demand
                </CardHeader>
                <CardContent>
                  <p className={'text-2xl font-semibold text-right mr-7 '}>
                    {' '}
                    {loading || !data[data.length - 1]?.time ? 0 : data[data.length - 1]?.load} MW
                  </p>
                  <OutlineGraph
                    data={data.filter((d): d is LoadDataPoint & { load: number } => d.load != null)}
                    color={'#2e76b1'}
                    gradientColor={'#40a1f1'}
                  />
                  <p className={'font-light'}>
                    {loading || 
                    !data[data.length - 1]?.time ? (
                      <>Loading...</>
                    ) : (
                      <>
                        Updated{' '}
                        {format(
                          new Date(data[data.length - 1]?.time),
                          'd LLL K:m bbb'
                        )}
                      </>
                    )}
                  </p>
                </CardContent>
                <CardFooter className={'text-xs'}>Live</CardFooter>
              </Card>
              <Card className={''}>
                <CardHeader className={'text-center font-medium text-xl'}>
                  Zone Usage
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Zone</TableHead>
                        <TableHead>Demand (MW)</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>{tableRows}</TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </ContainerScroll>
        </div>
      </div>

      <BackgroundBeams />
    </div>
  );
}
