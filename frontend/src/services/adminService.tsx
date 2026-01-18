import getJWTCookie from '@/utils/getJWTCookie';
import axios from 'axios';

const baseURL = '/api';

const passwordChange = async (password: string, user_id: string) => {
  // const token = getJWTCookie(document.cookie);
  try {
    // Make an API request to change the password
    const response = await axios.post(
      `${baseURL}/admin/changePassword`,
      { password, user_id },
      {
        headers: {
          Authorization: getJWTCookie(document.cookie),
          'Content-Type': 'application/json',
        },
      }
    );
    if (response.status === 200) {
      console.log('Password changed successfully:', response.data);
      return response.status;
    }
    // You can add additional logic here, such as showing a success notification or redirecting the user
  } catch (error) {
    console.error('Error changing password:', error);
    // You can add error handling logic here, such as showing an error notification
  }
};

const signUpHandler = async (
  email: string,
  password: string,
  firstName: string,
  lastName: string,
  isAdmin: boolean,
  zoneId: number
) => {  
  try {
    console.log(zoneId);
    console.log(typeof zoneId);

    const response = await axios.post(
      `${baseURL}/admin/createuser`,
      {
        email: email,
        password: password,
        first_name: firstName,
        last_name: lastName,
        is_admin: isAdmin,
        zone_id: zoneId,
      },
      {
        headers: {
          Authorization: getJWTCookie(document.cookie),
          'Content-Type': 'application/json',
        },
        withCredentials: true,
      }
    );
    if (response.status === 200) {
      console.log({ message: `Success, Created New User:: ${email}` });
      return response.status;
    }
  } catch (err) {
    console.error(err);
  }
};

const deleteUser = async (email: string) => {
  try {
    const response = await axios.post(
      `${baseURL}/admin/deleteUser`,
      {
        email: email,
      },
      {
        headers: {
          Authorization: getJWTCookie(document.cookie),
          'Content-Type': 'application/json',
        },
        withCredentials: true,
      }
    );

    if (response.status !== 200) {
      throw new Error(response.data.message || 'Failed to delete user');
    }

    console.log('User deleted successfully:', response.status);
    // console.log(response);
    return response.status;
  } catch (error) {
    console.error('Error deleting user:', error);
    throw error;
  }
};

export { signUpHandler, passwordChange, deleteUser };
