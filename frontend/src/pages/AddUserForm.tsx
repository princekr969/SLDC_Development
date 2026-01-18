import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { signUpHandler } from '../services/adminService';
import '../styles/AddUser.css';
import { useNavigate } from 'react-router-dom';

interface ZoneMap {
  [key: string]: string;
}

interface FormValues {
  firstName: string;
  email: string;
  password: string;
  lastName: string;
  isAdmin: boolean;
  zoneId: string;
}

const createSchema = (zones: ZoneMap) =>
  z.object({
    firstName: z.string().min(2, { message: 'First name must be at least 2 characters.' }),
    email: z.string().email({ message: 'Invalid email address' }),
    password: z.string().min(5, { message: 'Password must be at least 5 characters long' }),
    lastName: z.string().min(2, { message: 'Last name must be at least 2 characters.' }),
    isAdmin: z.boolean(),
    zoneId: z.number().int().refine((val) => Object.keys(zones).includes(val.toString()), {
      message: 'Invalid zone',
    }),
  });

export function AddUserForm({ zones, refreshData, onUserAdded }: { zones: ZoneMap, refreshData: () => void, onUserAdded:()=> void }) {
  const navigate = useNavigate();
  const schema = createSchema(zones);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: '',
      email: '',
      password: '',
      lastName: '',
      isAdmin: false,
      zoneId: parseInt(Object.keys(zones)[0]), // Set the first zone ID as the default value
    },
  });

  async function onSubmit(values: FormValues) {
    const { firstName, email, password, lastName, isAdmin, zoneId } = values;
    
    try {
      const response = await signUpHandler(email, password, firstName, lastName, isAdmin, zoneId);
      if (response === 200) {
        console.log(`Success, Created New User: ${email}`);
        refreshData();
        onUserAdded();
        // navigate('/admin');
      } else {
        console.error('Error creating user');
      }
    } catch (error) {
      console.error('Error creating user:', error);
    }
  }

  return (
    <div className="max-h-[70vh] overflow-y-auto p-4  rounded-lg shadow-md">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <FormField control={form.control} name="firstName" render={({ field }) => (
            <FormItem>
              <FormLabel>First Name</FormLabel>
              <FormControl>
                <Input placeholder="User" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />

          <FormField control={form.control} name="lastName" render={({ field }) => (
            <FormItem>
              <FormLabel>Last Name</FormLabel>
              <FormControl>
                <Input placeholder="Sldc" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />

          <FormField control={form.control} name="email" render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input placeholder="sldc@sldc.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />

          <FormField control={form.control} name="password" render={({ field }) => (
            <FormItem>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <Input type="password" placeholder="*********" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />

          <FormField control={form.control} name="zoneId" render={({ field }) => (
            <FormItem>
              <FormLabel>Select Zone for User</FormLabel>
              <FormControl>
                <Select
                  onValueChange={(value) => field.onChange(parseInt(value))}
                  defaultValue={field.value.toString()}
                  value={field.value.toString()}
                >
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Zones" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.keys(zones).map(key => (
                      <SelectItem value={key} key={key}>{zones[key]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />

          <FormField control={form.control} name="isAdmin" render={({ field }) => (
            <FormItem>
              <FormControl>
                <div className="items-top flex space-x-2">
                  <Checkbox id="admin" checked={field.value} onCheckedChange={field.onChange} />
                  <div className="grid gap-1.5 leading-none">
                    <Label htmlFor="admin" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                      Make Admin
                    </Label>
                  </div>
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />

          <Button type="submit">Submit</Button>
        </form>
      </Form>
    </div>
  );
}
