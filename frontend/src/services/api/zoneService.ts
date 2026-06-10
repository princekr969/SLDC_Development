import axiosClient from './axiosClient';

export interface ZoneInfo {
  zone_name: string;
  districts: {
    [district_id: number]: string;
  };
}

export interface ZoneResponse {
  [zone_id: number]: ZoneInfo;
}

export const getZones = async (): Promise<ZoneResponse> => {
  try {
    const response = await axiosClient.get<ZoneResponse>('/zone/');

    return response.data;
  } catch (error) {
    throw error;
  }
};