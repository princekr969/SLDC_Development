'use client';

import { z } from 'zod';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
// import { z } from "zod"

const formSchema = z.object({
  password: z.string().min(5, {
    message: 'password must be at least 5 characters.',
  }),
});
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,  
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';

import { useEffect } from 'react';

import { passwordChange } from '@/services/adminService';
import { useNavigate } from 'react-router-dom';

export function ChangePassword({ user_id }) {
  const navigate = useNavigate();
  // 1. Define your form.
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      password: '',
    },
  });
  useEffect(() => {});

  // 2. Define a submit handler.
  async function onSubmit(values: z.infer<typeof formSchema>) {
    // Do something with the form values.
    // ✅ This will be type-safe and validated.
    // console.log(values);
    const { password } = values;
    console.log(user_id);
    try {
      const response = await passwordChange(password, user_id);
      if (response === 200) {
        console.log(`Success, Password Changed`);
        navigate('/admin');
      } else {
        console.error('Error changing password');
      }
    } catch (error) {
      console.error('Error Changing', error);
    }
  }
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <Input placeholder="*******" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit">Update</Button>
      </form>
    </Form>
  );
}
