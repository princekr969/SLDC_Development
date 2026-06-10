import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthDispatch } from '@/context/authContext.tsx';
import {login} from '@/services/api/authService.ts';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input.tsx';
import { Label } from '@radix-ui/react-label';
import Captcha from '@/components/Captcha';
import { Button } from './ui/button';

export default function Login() {
  const navigate = useNavigate();
  const authDispatch = useAuthDispatch();
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [error, setError] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const handleLoginClick = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      const response = await login(email, password, captchaToken);
      authDispatch({ type: 'SET_AUTH', payload: true });
      authDispatch({ type: 'SET_EMAIL', payload: email });
      authDispatch({ type: 'SET_ADMIN', payload: Boolean(response.admin) });
      authDispatch({ type: 'SET_ZONE', payload: Number(response.zone_id) });
      navigate('/');
    } catch (err: unknown) {
      setError(true);
      const message = err instanceof Error ? err.message : 'Login failed';
      if (message.toLowerCase().includes('captcha')) {
        setErrorMessage('CAPTCHA verification failed!');
      } else {
        setErrorMessage('Incorrect email or password!');
      }
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <section
      className="flex justify-center items-center h-screen"
      style={{ height: '400px' }}
    >
      <div className="">
        <h1 className="text-center text-2xl mb-8 font-semibold">Login</h1>
        <form className="max-w-sm mx-auto" onSubmit={handleLoginClick}>
          <div className="relative mb-4">
            <div className="grid w-full max-w-sm items-center gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                id="email"
                placeholder="Email"
              />
            </div>
          </div>
          <div className="relative mb-4">
            <div className="grid w-full max-w-sm items-center gap-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                id="password"
              />
              <button
                type="button"
                onClick={togglePasswordVisibility}
                className="absolute top-7 right-0 bottom-0 flex items-center px-2"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className={'text-sm mt-[-1rem] text-red-500'}>
              {errorMessage}
            </div>
          )}

          {/* <Captcha setCaptchaToken={setCaptchaToken} /> */}

          <Button type="submit">Login</Button>
        </form>
      </div>
    </section>
  );
}
