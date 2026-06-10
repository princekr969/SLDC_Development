import axios from 'axios';
import axiosClient from './axiosClient';

const baseURL = '/api';

export const login = async (
  email: string,
  password: string,
  captchaToken?: string | null
) => {
  try {
    const response = await axiosClient.post('/auth/login', {
      email,
      password,
      captchaToken,
    });

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      const message = error.response.data || 'Login failed';
      throw new Error(message);
    }
    throw new Error('Network error during login');
  }
};

export const refreshToken = async (): Promise<void> => {
  try {
    await axios.post(
      `${baseURL}/auth/refresh`,
      {},
      {
        withCredentials: true,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(error.response.data || 'Token refresh failed');
    }
    throw new Error('Network error during token refresh');
  }
};

export const verifyToken = async () => {
  try {
    const response = await axiosClient.get('/auth/verify');
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      const message = error.response.data || 'Token verification failed';
      throw new Error(message);
    }
    throw new Error('Network error during token verification');
  }
};

export const logout = async () => {
  try {
    await axiosClient.get('/auth/logout');
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(error.response.data || 'Logout failed');
    }
    throw new Error('Network error during logout');
  }
};
