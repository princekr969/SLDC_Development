import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuthDispatch } from '@/context/authContext.tsx';

export default function Logout() {
  const navigate = useNavigate();
  const authDispatch = useAuthDispatch();

  useEffect(() => {
    async function handleLogout() {
      await fetch('/api/auth/logout');
    }

    handleLogout().then(() => {
      authDispatch({ type: 'SET_AUTH', payload: false });
      authDispatch({ type: 'SET_ADMIN', payload: false });
      navigate('/');
    });
  });

  return <></>;
}
