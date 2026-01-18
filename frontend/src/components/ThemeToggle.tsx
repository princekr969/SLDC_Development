import { Moon, Sun } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTheme } from '@/context/themeContext.tsx';
import { Switch } from '@/components/ui/switch.tsx';

export function ThemeToggle() {
  const { setTheme } = useTheme();
  const theme = useTheme();
  // const [checked, setChecked] = useState(theme.theme === 'dark');

  return (
    // <div className='relative w-[40px]'>
    //   <div className='flex pointer-events-none justify-between items-center gap-[2px]'>
    //     <Sun className='rotate-0 transition-all dark:-rotate-90 z-10 w-[15px] dark:text-black ml-[4px]' />
    //     <Moon className='-rotate-90 transition-all dark:rotate-0 dark:scale-100 z-10 w-[15px]' />
    //   </div>
    //   <Switch
    //     className='absolute top-0'
    //     checked={theme.theme === 'dark'} onCheckedChange={() => {
    //     if (theme.theme === 'dark') {
    //       setTheme('light');
    //     } else {
    //       setTheme('dark');
    //     }
    //   }} />
    // </div>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon">
          <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon
            className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          <span className="sr-only">Toggle theme</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setTheme('light')}>
          Light
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('dark')}>
          Dark
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('system')}>
          System
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
