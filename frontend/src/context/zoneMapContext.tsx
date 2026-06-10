import { createContext, useContext, useState, useEffect } from 'react';
import { getZones } from '@/services/api/zoneService';

interface ZoneMapProviderProps {
  children: React.ReactNode;
}

interface ZoneMapContextType {
  map: { [key: string]: string } | null;
}

const ZoneMapContext = createContext<ZoneMapContextType>({
  map: null,
});

const ZoneMapProvider = ({ children }: ZoneMapProviderProps) => {
  const [map, setMap] = useState<{ [key: string]: string }>({});

  // useEffect(() => {
  //   fetch('/api/zone')
  //     .then((res) => res.json())
  //     .then((data) => {
  //       for ( const key in data ) {
  //         const name = data[key].zone_name;
  //         setMap((prev) => ({ ...prev, [key]: name }));
  //       }
  //     });
  // }, []);
    useEffect(() => {
    const fetchZoneMap = async () => {
      try {
        const response = await getZones();
        const data = response;
        for (const key in data) {
          const name = data[key].zone_name;
          setMap((prev) => ({ ...prev, [key]: name }));
        }
      } catch (error) {
        console.error('Error fetching zone map:', error);
      }
    };

    fetchZoneMap();
  }, []);

  return (
    <ZoneMapContext.Provider value={{ map }}>
      {children}
    </ZoneMapContext.Provider>
  );
};

function useZoneMap() {
  return useContext(ZoneMapContext);
}

export { ZoneMapProvider, useZoneMap };
