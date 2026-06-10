import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { verifyToken } from '@/services/api/authService';

interface AuthProviderProps {
  children: React.ReactNode;
}

interface AuthContextType {
  email: string;
  zone_id: number;
  isAdmin: boolean;
  auth: boolean;
}

type AuthAction =
  | { type: 'SET_EMAIL'; payload: string }
  | { type: 'SET_ZONE'; payload: number }
  | { type: 'SET_ADMIN'; payload: boolean }
  | { type: 'SET_AUTH'; payload: boolean };

const initialAuthState: AuthContextType = {
  email: '',
  zone_id: -2,
  isAdmin: false,
  auth: false,
};

const AuthContext = createContext<AuthContextType>(initialAuthState);
const AuthDispatchContext = createContext<React.Dispatch<AuthAction>>(() => {});

function AuthProvider({ children }: AuthProviderProps) {
  const [authState, authDispatch] = useReducer(authReducer, initialAuthState);
  
  useEffect(() => {

    const restoreAuth = async () => {

      try {
        const data = await verifyToken();
        authDispatch({ type: 'SET_AUTH', payload: true });
        authDispatch({ type: 'SET_EMAIL', payload: data.email });
        authDispatch({ type: 'SET_ADMIN', payload: data.isAdmin });
        authDispatch({ type: 'SET_ZONE', payload: data.zone_id });
      } catch {
        authDispatch({ type: 'SET_AUTH', payload: false });
        authDispatch({ type: 'SET_EMAIL', payload: '' });
        authDispatch({ type: 'SET_ADMIN', payload: false });
        authDispatch({ type: 'SET_ZONE', payload: -2 });
      }

    };

    restoreAuth();

  }, []);



  return (
    <AuthContext.Provider value={authState}>
      <AuthDispatchContext.Provider value={authDispatch}>
        {children}
      </AuthDispatchContext.Provider>
    </AuthContext.Provider>
  );
}

function useAuth() {
  return useContext(AuthContext);
}

function useAuthDispatch() {
  return useContext(AuthDispatchContext);
}

function authReducer(state: AuthContextType, action: AuthAction): AuthContextType {
  switch (action.type) {
    case 'SET_EMAIL':
      return { ...state, email: action.payload };
    case 'SET_ZONE':
      return { ...state, zone_id: action.payload };
    case 'SET_ADMIN':
      return { ...state, isAdmin: action.payload };
    case 'SET_AUTH':
      return { ...state, auth: action.payload };
    default:
      throw Error('Unknown action: ' + (action as AuthAction).type);
  }
}

export { AuthProvider, useAuth, useAuthDispatch };
