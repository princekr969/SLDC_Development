import { cn } from '@/lib/utils';
import React from 'react';

interface CircularToggleInterface {
  text: string;
  value: boolean;
  setValue: React.Dispatch<React.SetStateAction<boolean>>;
  className?: string;
}

const style =
  'min-w-10 min-h-10 border-2 rounded-full border-primary flex justify-center items-center hover:bg-foreground hover:text-background cursor-pointer select-none';

export default function CircularToggle({
  text,
  value,
  setValue,
  className,
}: CircularToggleInterface) {
  return (
    <div
      className={cn(
        style,
        className,
        value ? 'bg-foreground text-background' : ''
      )}
      onClick={() => setValue(!value)}
    >
      {text}
    </div>
  );
}
