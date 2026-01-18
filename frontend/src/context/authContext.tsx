import React, { createContext, useContext, useReducer } from 'react';

interface AuthProviderProps {
  children: React.ReactNode;
}

interface AuthContextType {
  email: string;
  zone_id: number;
  isAdmin: boolean;
  auth: boolean;
}

const AuthContext = createContext<AuthContextType>({
  email: '',
  zone_id: -2,
  isAdmin: false,
  auth: false
});
const AuthDispatchContext = createContext({});

function AuthProvider({ children }: AuthProviderProps) {
  const [authState, authDispatch] = useReducer(
    authReducer,
    {}
  );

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

function authReducer(state, action: { type: string; payload: string | boolean }) {
  switch (action.type) {
    case 'SET_EMAIL': {
      return {
        ...state,
        email: action.payload || ''
      };
    }
    case 'SET_ZONE': {
      return {
        ...state,
        zone_id: action.payload || -2
      }
    }
    case 'SET_ADMIN': {
      return {
        ...state,
        isAdmin: action.payload || false
      }
    }
    case 'SET_AUTH': {
      return {
        ...state,
        auth: action.payload || false
      };
    }
    default: {
      throw Error('Unknown action ' + action.type);
    }
  }
}

export { AuthProvider, useAuth, useAuthDispatch };
