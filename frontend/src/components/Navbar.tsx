import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, useAuthDispatch } from '../context/authContext.tsx';
import { verifyToken } from '@/services/api/authService';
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
    verifyToken()
      .then((res) => {
        if (res != null) {
          authDispatch({ type: 'SET_AUTH', payload: true });
          authDispatch({ type: 'SET_EMAIL', payload: String(res.email ?? '') });
          authDispatch({ type: 'SET_ADMIN', payload: Boolean(res.isAdmin) });
          authDispatch({ type: 'SET_ZONE', payload: Number(res.zone_id ?? -2) });
        }
      })
      .catch(() => {
        // Token invalid or expired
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
                <NavigationMenuItem>
                  <Link to="/admin">
                    <NavigationMenuLink className={navigationMenuTriggerStyle()}>
                      Admin Panel
                    </NavigationMenuLink>
                  </Link>
                </NavigationMenuItem>
              )}

              {authContext.auth ? (
                <>
                  <NavigationMenuItem>
                    <Link to="/forecast">
                      <NavigationMenuLink className={navigationMenuTriggerStyle()}>
                        Forecast
                      </NavigationMenuLink>
                    </Link>
                  </NavigationMenuItem>
                  <NavigationMenuItem>
                    <Link to="/weather">
                      <NavigationMenuLink className={navigationMenuTriggerStyle()}>
                        Weather
                      </NavigationMenuLink>
                    </Link>
                  </NavigationMenuItem>
                  <NavigationMenuItem>
                    <Link to="/mtlf">
                      <NavigationMenuLink className={navigationMenuTriggerStyle()}>
                        MTLF
                      </NavigationMenuLink>
                    </Link>
                  </NavigationMenuItem>
                  <NavigationMenuItem>
                    <NavigationMenuTrigger>Reports</NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <ul className="p-4 w-[10rem]">
                        <li className="py-1">
                          <Link to="/dailyReport">Daily Report</Link>
                        </li>
                        <li className="py-1">
                          <Link to="/weatherReport">Weather Report</Link>
                        </li>
                      </ul>
                    </NavigationMenuContent>
                  </NavigationMenuItem>

                  <NavigationMenuItem>
                    <Link to="/missingData">
                      <NavigationMenuLink className={navigationMenuTriggerStyle()}>
                        Missing Data
                      </NavigationMenuLink>
                    </Link>
                  </NavigationMenuItem>

                  <NavigationMenuItem>
                    <Link to="/logout">
                      <NavigationMenuLink className={navigationMenuTriggerStyle()}>
                        Logout
                      </NavigationMenuLink>
                    </Link>
                  </NavigationMenuItem>
                </>
              ) : (
                <NavigationMenuItem>
                  <Link to="/login">
                    <NavigationMenuLink className={`mr-4 ${navigationMenuTriggerStyle()}`}>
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