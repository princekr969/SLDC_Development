import axiosClient from './axiosClient';

export interface LoadDataPoint {
  time: Date;
  load: number | null;
}

export interface AllZonesLoadDataPoint {
  time: Date;
  load: number[];
}

interface GetDataQueryParams {
  start?: string;
  end?: string;
  zone: number;
}

interface GetForecastQueryParams extends GetDataQueryParams {
  type?: 'morning' | 'evening';
}

interface GetMtlfQueryParams extends GetDataQueryParams {
  type: 'mtlf_week_ahead' | 'mtlf_month_ahead';
}

interface MissingDataPoint {
  date: Date;
  count: number;
}

interface FillMissingDataRequest {
  data: {
    timestamp: string;
    [zone_id: string]: string | number;
  }[];
}

interface FillMissingDataResponse {
  inserted: number;
  updated: number;
}

export const getData = async (
  params: GetDataQueryParams
): Promise<LoadDataPoint[]> => {
  try {
    const response = await axiosClient.get<LoadDataPoint[]>('/data/load', {
      params: {
        start: params.start || undefined,
        end: params.end || undefined,
        zone: params.zone,
      },
    });

    return response.data;
  } catch (error) {
    throw error;
  }
};

export const latestData = async (
  zone: number = -1,
  count: number = 1
): Promise<LoadDataPoint[]> => {
  try {
    const response = await axiosClient.get<LoadDataPoint[]>(
      '/data/loadLatest',
      {
        params: {
          zone,
          count,
        },
      }
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};

export const latestDataAllZones = async (
  count: number = 1
): Promise<AllZonesLoadDataPoint[]> => {
  try {
    const response = await axiosClient.get<AllZonesLoadDataPoint[]>(
      '/data/loadLatest/allZones',
      {
        params: {
          count,
        },
      }
    );
    console.log('Fetched latest load data for all zones:', response);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getForecast = async (
  params: GetDataQueryParams
): Promise<LoadDataPoint[]> => {
  try {
    const response = await axiosClient.get<LoadDataPoint[]>(
      '/data/forecast/',
      {
        params: {
          start: params.start || undefined,
          end: params.end || undefined,
          zone: params.zone,
        },
      }
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getDayAhead = async (
  params: GetForecastQueryParams
): Promise<LoadDataPoint[]> => {
  try {
    const response = await axiosClient.get<LoadDataPoint[]>(
      '/data/forecast/dayAhead',
      {
        params: {
          start: params.start || undefined,
          end: params.end || undefined,
          zone: params.zone,
          type: params.type,
        },
      }
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getHourAhead = async (
  params: GetDataQueryParams
): Promise<LoadDataPoint[]> => {
  try {
    const response = await axiosClient.get<LoadDataPoint[]>(
      '/data/forecast/hourAhead',
      {
        params: {
          start: params.start || undefined,
          end: params.end || undefined,
          zone: params.zone,
        },
      }
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getMidTermData = async (
  params: GetMtlfQueryParams
): Promise<LoadDataPoint[]> => {
  try {
    const response = await axiosClient.get<LoadDataPoint[]>(
      '/data/forecast/mtlf',
      {
        params: {
          start: params.start || undefined,
          end: params.end || undefined,
          zone: params.zone,
          type: params.type,
        },
      }
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};

export const missingDataGet = async (
  year: number,
  month: number
): Promise<MissingDataPoint[]> => {
  try {
    const response = await axiosClient.get<MissingDataPoint[]>(
      '/data/missing',
      {
        params: {
          year,
          month,
        },
      }
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};

export const fillMissingData = async (
  data: FillMissingDataRequest['data']
): Promise<FillMissingDataResponse> => {
  try {
    const body: FillMissingDataRequest = {
      data,
    };

    const response = await axiosClient.post<FillMissingDataResponse>(
      '/data/missing/fill',
      body
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};