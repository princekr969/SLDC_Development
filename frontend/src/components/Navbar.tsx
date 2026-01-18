import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, useAuthDispatch } from '../context/authContext.tsx';
import { verifyToken } from '@/services/authService.tsx';
import { ThemeToggle } from '@/components/ThemeToggle.tsx';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from '@/components/ui/navigation-menu.tsx';

export default function Navbar() {
  const authContext = useAuth();
  const authDispatch = useAuthDispatch();

  useEffect(() => {
    verifyToken().then((res) => {
      if (res != null) {
        authDispatch({ type: 'SET_AUTH', payload: true });
        authDispatch({ type: 'SET_EMAIL', payload: res.email });
        authDispatch({ type: 'SET_ADMIN', payload: res.isAdmin });
        authDispatch({ type: 'SET_ZONE', payload: res.zone_id });
      }
    });
  }, []);

  return (
    <nav className="sticky top-0 z-50  backdrop-filter backdrop-blur-lg backdrop-opacity-90 border shadow-md">
      <div className="flex justify-between items-center mx-2 p-2">
        <Link to="/" className="text-xl">
          SLDC LOAD FORECASTING
        </Link>

        <div className="flex">
          <NavigationMenu>
            <NavigationMenuList>
              {authContext.isAdmin && (
                <Link to="/admin">
                  <NavigationMenuLink className={navigationMenuTriggerStyle()}>
                    Admin Panel
                  </NavigationMenuLink>
                </Link>
              )}

              {authContext.auth ? (
                <>
                  <Link to={'/forecast'}>
                    <NavigationMenuLink className={navigationMenuTriggerStyle()}>
                      Forecast
                    </NavigationMenuLink>
                  </Link>
                  <Link to={'/weather'}>
                    <NavigationMenuLink className={navigationMenuTriggerStyle()}>
                      Weather
                    </NavigationMenuLink>
                  </Link>
                  <Link to={'/mtlf'}>
                    <NavigationMenuLink className={navigationMenuTriggerStyle()}>
                      MTLF
                    </NavigationMenuLink>
                  </Link>
                  <NavigationMenuItem>
                    <NavigationMenuTrigger>Reports</NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <ul className="p-4 w-[10rem]">
                        <li className="py-1">
                          <NavigationMenuLink>
                            <Link to="/dailyReport">Daily Report</Link>
                          </NavigationMenuLink>
                        </li>
                        <li className="py-1">
                          <NavigationMenuLink>
                            <Link to="/weatherReport">weather Report</Link>
                          </NavigationMenuLink>
                        </li>
                      </ul>
                    </NavigationMenuContent>
                  </NavigationMenuItem>

                  {/* <NavigationMenuItem>
                    <NavigationMenuTrigger>Profile</NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <ul className="p-4 w-[9rem]">
                        <li className="py-1">
                          <NavigationMenuLink>
                            <Link to="/profile">Settings</Link>
                          </NavigationMenuLink>
                        </li>
                        <li className="py-1">
                          <NavigationMenuLink>
                            <Link to="/logout">Logout</Link>
                          </NavigationMenuLink>
                        </li>
                      </ul>
                    </NavigationMenuContent>
                  </NavigationMenuItem> */}

                  <Link to={'/missingData'}>
                    <NavigationMenuLink
                      className={navigationMenuTriggerStyle()}
                    >
                      Missing Data
                    </NavigationMenuLink>
                  </Link>

                  <Link to="/logout">
                    <NavigationMenuLink
                      className={navigationMenuTriggerStyle()}
                    >
                      Logout
                    </NavigationMenuLink>
                  </Link>
                </>
              ) : (
                <NavigationMenuItem>
                  <Link to="/login">
                    <NavigationMenuLink
                      className={`mr-4 ${navigationMenuTriggerStyle()}`}
                    >
                      Login
                    </NavigationMenuLink>
                  </Link>
                </NavigationMenuItem>
              )}
            </NavigationMenuList>
          </NavigationMenu>
          <div className="ml-2">
            <ThemeToggle />
          </div>
        </div>
      </div>
    </nav>
  );
}
