import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { createUser } from '@/services/api/adminService';
import '../styles/AddUser.css'
import {  useNavigate } from 'react-router-dom';
const formSchema = z.object({
  username: z.string().min(2, { message: 'Username must be at least 2 characters.' }),
  email: z.string().email({ message: 'Invalid email address' }),
  password: z.string().min(5, { message: 'Password must be at least 5 characters long' }),
  lastName: z.string().min(2, { message: 'Last name must be at least 2 characters.' }),
  isAdmin: z.boolean(),
  role: z.enum(['Staff', 'Supervisor']),
  zone: z.enum(['North', 'South', 'East', 'West']),
});

// Map zone name to zone ID
const zoneNameToId: Record<string, number> = {
  'North': 1,
  'South': 2,
  'East': 3,
  'West': 4,
};

export function AddUserForm() {
  const navigate = useNavigate()
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: '',
      email: '',
      password: '',
      lastName: '',
      isAdmin: false,
      role: 'Staff',
      zone: 'North',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const { username, email, password, lastName, isAdmin, role, zone } = values;

    try {
      const zoneId = zoneNameToId[zone] || 1;
      const isStaff = role === 'Staff';
      const isSupervisor = role === 'Supervisor';

      await createUser(email, password, username, lastName, zoneId, isStaff, isSupervisor, isAdmin);
      console.log(`Success, Created New User: ${email}`);
      navigate('/admin');
    } catch (error) {
      console.error('Error creating user:', error);
    }
  }
  return (
    <div className="max-h-[70vh] overflow-y-auto p-4 bg-black rounded-lg shadow-md">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <FormField control={form.control} name="username" render={({ field }) => (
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
                <Input type="password" placeholder='*********' {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />

          <FormField control={form.control} name="zone" render={({ field }) => (
            <FormItem>
              <FormLabel>Select Zone for User</FormLabel>
              <FormControl>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Zones" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="North">North</SelectItem>
                    <SelectItem value="South">South</SelectItem>
                    <SelectItem value="East">East</SelectItem>
                    <SelectItem value="West">West</SelectItem>
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />

          <FormField control={form.control} name="role" render={({ field }) => (
            <FormItem>
              <FormLabel>Select Role</FormLabel>
              <FormControl>
                <RadioGroup value={field.value} onValueChange={field.onChange}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Staff" id="Staff" />
                    <Label htmlFor="Staff">Staff</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Supervisor" id="Supervisor" />
                    <Label htmlFor="Supervisor">Supervisor</Label>
                  </div>
                </RadioGroup>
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
