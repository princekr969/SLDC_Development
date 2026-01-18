import { createContext, useContext, useState, useEffect } from 'react';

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

  useEffect(() => {
    fetch('/api/zone')
      .then((res) => res.json())
      .then((data) => {
        for ( const key in data ) {
          const name = data[key].zone_name;
          setMap((prev) => ({ ...prev, [key]: name }));
        }
      });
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
