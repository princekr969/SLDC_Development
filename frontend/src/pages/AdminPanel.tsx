import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import UserCard from '@/components/UserCard';
import SimpleCard from '@/components/SimpleCard'
import { AddUserForm } from './AddUserForm';
import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import getJWTCookie from '@/utils/getJWTCookie';

interface User {
  id: number;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  zone_id: number | null;
  date_joined: string;
  is_active: boolean;
  is_staff: boolean;
  is_supervisor: boolean;
  last_login: string | null;
  password: string;
}

interface Zone {
  [key: number]: string;
}

const baseURL = '/api'

export default function AdminPanel() {
  const [zones, setZones] = useState<Zone>({});
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [currentView, setCurrentView] = useState<string>('allUsers');
  const [isInitialLoad, setIsInitialLoad] = useState<boolean>(true);
  const [searchPerformed, setSearchPerformed] = useState<boolean>(false);

  const fetchZones = useCallback(async () => {
    try {
      const response = await fetch(`${baseURL}/zone/`, { mode: 'cors' });
      const data = await response.json();
      const zoneNames = Object.fromEntries(Object.entries(data).map(([key, value]) => [key, value.zone_name]));
      setZones(zoneNames);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching zones:', error);
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      const headers = {
        Authorization: getJWTCookie(document.cookie),
        'Content-Type': 'application/json',
      };
      const response = await axios.post(`${baseURL}/admin/allUser`, {}, { headers });
      // console.log(response.data);
      setUsers(response.data);
      setFilteredUsers(response.data); // Initialize filtered users with fetched data
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  }, []);

  useEffect(() => {
    fetchZones();
    fetchUsers();
  }, [fetchZones, fetchUsers]);

  const refreshData = async () => {
    setLoading(true);
    await fetchZones();
    await fetchUsers();
    setLoading(false);
  };

  const handleSearch = () => {
    setSearchPerformed(true);
    if (searchQuery.trim() === '') {
      setFilteredUsers(users);
    } else {
      const filtered = users.filter(user =>
        (user.email ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (user.first_name ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (user.last_name ?? '').toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredUsers(filtered);
    }
  };

  const handleUserAdded = () => {
    setCurrentView('allUsers');
    refreshData();
  };
  const handleDeleteUser = ()=>{  
    setCurrentView('updateUser');
    refreshData();
  }

  const renderContent = () => {
    if (isInitialLoad) {
      return (
        <div className="flex justify-center items-center p-8">
          <p className="text-xl font-semibold">Hello Admin, navigate to the left sidebar to manage users and zones.</p>
        </div>
      );
    }
    switch (currentView) {
      case 'addUser':
        return (
          <div className='w-full max-w-xl p-8 border rounded-md shadow-lg'>
            <div className=''>
              <h1 className="text-3xl font-bold mb-4 text-center">Add User to SLDC</h1>
              <AddUserForm zones={zones} refreshData={refreshData} onUserAdded={handleUserAdded}/>
            </div>
          </div>
        );
      case 'searchUsers':
        return (
          <div className="">
            <div className="flex w-full max-w-sm items-center space-x-2">
              <Input
                type="search"
                placeholder="Search User"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <Button type="button" onClick={handleSearch}>
                <Search />
              </Button>
            </div>
            {searchPerformed ? (
              filteredUsers.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 items-center hover:cursor-pointer mt-5">
                  {filteredUsers.map((user) => (
                    <SimpleCard key={user.id} user={user} zoneName={zones[user.zone_id ?? 0]} />
                  ))}
                </div>
              ) : (
                <div className="flex justify-center items-center mt-5">
                  <p>No Users Found!</p>
                </div>
              )
            ) : (
              <div className="flex justify-center items-center mt-5">
                <p>Search by email or firstname</p>
              </div>
            )}
          </div>
        );
      case 'updateUser':
        return loading ? (
          <div className='flex flex-row items-center justify-center'>Loading...</div>
        ) : (
          <div className="p-4">
            <h1 className="text-2xl font-bold mb-4 text-center">Edit or Delete Users</h1>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 items-center hover:cursor-pointer p-[1rem]">
              {users.map((user) => (
                <UserCard key={user.id} user={user} zoneName={zones[user.zone_id ?? 0]} refreshData={refreshData} onUserDelete={handleDeleteUser} />
              ))}
            </div>
          </div>
        ); // Replace with your Update User UI component
      case 'allUsers':
      default:
        return loading ? (
          <div className='flex flex-row items-center justify-center'>Loading...</div>
        ) : (
          <div className="p-4">
            <h1 className="text-2xl font-bold mb-4 text-center">All Users</h1>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 items-center hover:cursor-pointer p-[1rem]">
              {users.map((user) => (
                <SimpleCard key={user.id} user={user} zoneName={zones[user.zone_id ?? 0]} />
              ))}
            </div>
          </div>
        );
    }
  };

  const handleClick = (view: string) => {
    setCurrentView(view);
    setIsInitialLoad(false);
    if (view === 'searchUsers') {
      setSearchPerformed(false);
      setFilteredUsers([]);
      setSearchQuery('');
    }
  };

  return (
    <div className={'w-[100vw] min-h-[100vh] flex'}>
      <div className="w-[20%] min-h-[100vh] p-4 border-r">
        <div className="flex flex-col space-y-2">
          <Button onClick={() => handleClick('searchUsers')}>Search Users</Button>
          <Button onClick={() => handleClick('addUser')}>Add User</Button>
          <Button onClick={() => handleClick('updateUser')}>Update User</Button>
          <Button onClick={() => handleClick('allUsers')}>All Users</Button>
        </div>
      </div>
      <div className="w-[80%] p-4">
      <div className='flex items-align justify-center'>
        {renderContent()}
        </div>
      </div>
    </div>
  );
}
