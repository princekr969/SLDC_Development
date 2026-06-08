import axiosClient from './axiosClient';


export interface User {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  zone_id: number;
  is_staff: boolean;
  is_supervisor: boolean;
  is_admin: boolean;
  is_active: boolean;
  created_at: Date;
  last_login: Date | null;
}

export const getAllUsers = async ()=> {
  try {
    const response = await axiosClient.post('/admin/allUser', {});

    return {
      data: response.data,
    };
  } catch (error) {
    throw error;
  }
};

export const createUser = async (
  email: string,
  password: string,
  firstName: string,
  lastName: string,
  zoneId: number,
  isStaff: boolean,
  isSupervisor: boolean,
  isAdmin: boolean
) => {
  try {
    const body = {
      email,
      password,
      first_name: firstName,
      last_name: lastName,
      zone_id: zoneId,
      is_staff: isStaff,
      is_supervisor: isSupervisor,
      is_admin: isAdmin,
    };

    const response = await axiosClient.post(
      '/admin/createUser',
      body
    );

    return {
      data: response.data,
    };
  } catch (error) {
    throw error;
  }
};

export const deleteUser = async (
  email: string
) => {
  try {
    

    const response = await axiosClient.post(
      '/admin/deleteUser',
      {email}
    );

    return {
      data: response.data,
    };
  } catch (error) {
    throw error;
  }
};

export const editUser = async (
  userId: number,
  isStaff: boolean,
  isSupervisor: boolean,
  isActive: boolean
) => {
  try {
    const body = {
      is_staff: isStaff,
      is_supervisor: isSupervisor,
      is_active: isActive,
    };

    const response = await axiosClient.post(
      `/admin/editUser/${userId}`,
      body
    );

    return {
      data: response.data,
    };
  } catch (error) {
    throw error;
  }
};

export const changePassword = async (
  userId: number,
  password: string
) => {
  try {
    const body = {
      user_id: userId,
      password,
    };

    const response = await axiosClient.post(
      '/admin/changePassword',
      body
    );

    return {
      data: response.data,
    };
  } catch (error) {
    throw error;
  }
};