import axiosClient from './axiosClient';
import { Weather } from '@/types/WeatherGraphData';

export interface WeatherDataPoint {
  time: Date;
  values: Weather;
}

interface GetDataQueryParams {
  start?: string;
  end?: string;
  district: number;
}

interface GetForecastQueryParams extends GetDataQueryParams {
  zone: number;
  type?: 'morning' | 'evening';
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
): Promise<WeatherDataPoint[]> => {
  try {
    const response = await axiosClient.get<WeatherDataPoint[]>(
      '/weather/load',
      {
        params: {
          start: params.start || undefined,
          end: params.end || undefined,
          district: params.district,
        },
      }
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};

export const latestData = async (
  zone: number = -1,
  count: number = 1
): Promise<WeatherDataPoint[]> => {
  try {
    const response = await axiosClient.get<WeatherDataPoint[]>(
      '/weather/loadLatest',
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
): Promise<WeatherDataPoint[]> => {
  try {
    const response = await axiosClient.get<WeatherDataPoint[]>(
      '/weather/loadLatest/allZones',
      {
        params: {
          count,
        },
      }
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getForecast = async (
  params: GetForecastQueryParams
): Promise<WeatherDataPoint[]> => {
  try {
    const response = await axiosClient.get<WeatherDataPoint[]>(
      '/weather/forecast/',
      {
        params: {
          start: params.start || undefined,
          end: params.end || undefined,
          zone: params.zone,
          district: params.district,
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
): Promise<WeatherDataPoint[]> => {
  try {
    const response = await axiosClient.get<WeatherDataPoint[]>(
      '/weather/forecast/dayAhead',
      {
        params: {
          start: params.start || undefined,
          end: params.end || undefined,
          zone: params.zone,
          district: params.district,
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
  params: GetForecastQueryParams
): Promise<WeatherDataPoint[]> => {
  try {
    const response = await axiosClient.get<WeatherDataPoint[]>(
      '/weather/forecast/hourAhead',
      {
        params: {
          start: params.start || undefined,
          end: params.end || undefined,
          zone: params.zone,
          district: params.district,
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
      '/weather/missing',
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
      '/weather/missing/fill',
      body
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};