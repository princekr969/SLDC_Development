import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import App from './App.tsx';
import Welcome from './pages/Welcome.tsx';
import Home from '@/pages/Home.tsx';
import { useAuth } from '@/context/authContext.tsx';
import AdminPanel from '@/pages/AdminPanel.tsx';
import Login from '@/components/Login.tsx';
import DailyReport from '@/pages/DailyReport.tsx';
import MissingData from '@/pages/MissingData.tsx';
import Logout from './components/Logout.tsx';
import Forecast from './pages/Forecast.tsx';
import WeatherReport from './pages/WeatherReport.tsx';
import MTLF from './pages/MTLF.tsx';
import Dwreport from './pages/Dwreport.tsx';
// import Hello from './pages/test.tsx';
// import Testservice from './pages/test.tsx';
export default function Router() {
  const authContext = useAuth();
  const router = createBrowserRouter([
    {
      path: '/',
      element: <App />,
      children: [
        {
          path: '/',
          element: authContext.auth ? <Home /> : <Welcome />,
        },
        {
          path: '/admin',
          element: <AdminPanel />,
        },
        {
          path: '/login',
          element: <Login />,
        },
        {
          path: '/dailyReport',
          element: <DailyReport />,
        },
        {
          path: '/weather',
          element: <WeatherReport />,
        },
        {
          path: '/missingData',
          element: <MissingData />,
        },
        {
          path: '/logout',
          element: <Logout />,
        },
        {
          path: '/forecast',
          element: <Forecast />
        },
        {
          path: '/mtlf',
          element: <MTLF />
        },
        {
          path: '/weatherReport',
          element: <Dwreport />
        },
      ],
    },
  ]);

  return <RouterProvider router={router} />;
}
