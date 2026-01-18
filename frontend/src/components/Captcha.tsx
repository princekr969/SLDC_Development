import { useTheme } from '@/context/themeContext';
import { Turnstile } from '@marsidev/react-turnstile';
import React from 'react';

interface CaptchaProps {
  setCaptchaToken: React.Dispatch<React.SetStateAction<string | null>>;
}

const siteKey = '0x4AAAAAAAb8A2zFgrm0eA0F';

export default function Captcha({ setCaptchaToken }: CaptchaProps) {
  const theme = useTheme();
  const ref = React.useRef();

  return (
    <div className={'my-4'}>
      <Turnstile
        ref={ref}
        siteKey={siteKey}
        onSuccess={setCaptchaToken}
        onExpire={() => ref.current?.reset()}
        options={{
          theme:
            theme.theme !== 'system'
              ? theme.theme
              : window.matchMedia('(prefers-color-scheme: dark)').matches
                ? 'dark'
                : 'light',
        }}
      />
    </div>
  );
}
