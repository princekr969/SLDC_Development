import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
  } from '@/components/ui/card';
//   import {
//     Popover,
//     PopoverContent,
//     PopoverTrigger,
//   } from '@/components/ui/popover';
//   import { EllipsisVertical } from 'lucide-react';
//   import { Button } from './ui/button';
//   import { ChangePassword } from './ChangePassword';
//   import axios from 'axios';
//   import { useState } from 'react';
//   import { deleteUser } from '@/services/adminService';
//   import { useNavigate } from 'react-router-dom';
  
  // interface Props {
  //   user: any;
  //   zoneName: string;
  //   refreshData: () => Promise<void>;
  //   onUserDelete: ()=> Promise<void>;
  // }
  export default function SimpleCard({ user, zoneName }:{ user:any, zoneName: string, }) {
    
  
  
    // const handleDelete = async () => {
    //   try {
    //     const response = await deleteUser(user.email);
    //     console.log(response);
    //     if (response === 200) {
    //       console.log('User deleted successfully');
    //       refreshData(); // Refresh data after successful deletion
    //       onUserDelete();
    //       // navigate('/admin');
    //     } else {
    //       throw new Error('Failed to delete user');
    //     }
    //   } catch (error) {
    //     setError(error.message);
    //   }
    // };
    return (
      <Card>
        <div className="flex justify-between items-center w-full m-0 p-0">
          <CardHeader className={'flex-row justify-around'}>
            <CardTitle>
              <div>{`${user.first_name} ${user.last_name}`}</div>
            </CardTitle>
          </CardHeader>
          {/* <Button onClick={handleDelete} className='ml-2'>Delete</Button> */}
          {/* <Popover>
            <PopoverTrigger>
              <EllipsisVertical />
            </PopoverTrigger>
            <PopoverContent className="w-22">
              <Popover>
                <PopoverTrigger>
                  <Button>Edit</Button>
                </PopoverTrigger>
                <PopoverContent className="w-22">
                  <div>
                    <ChangePassword user_id={user.id} />
                  </div>
                </PopoverContent>
              </Popover>            
            </PopoverContent>
          </Popover> */}
        </div>
        <CardContent>
          <CardDescription>Email: {user.email}</CardDescription>
          <div className="flex justify-between items-center w-full m-0 p-0 gap-2">
            <p>{zoneName}</p>
            {/* <p>{user.is_admin ? 'Admin' : 'User'}</p> */}
          </div>
        </CardContent>    
      </Card>
    );
  }
  