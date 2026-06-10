import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuthDispatch } from '@/context/authContext.tsx';
import { logout as logoutService } from '@/services/api/authService';

export default function Logout() {
  const navigate = useNavigate();
  const authDispatch = useAuthDispatch();

  useEffect(() => {
    const handleLogout = async () => {
      try {
        await logoutService();
      } catch (error) {
        console.error('Logout error:', error);
      } finally {
        authDispatch({ type: 'SET_AUTH', payload: false });
        authDispatch({ type: 'SET_ADMIN', payload: false });
        navigate('/');
      }
    };

    handleLogout();
  }, [authDispatch, navigate]);

  return <></>;
}