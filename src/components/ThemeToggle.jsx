import React from 'react';
import { useTheme } from 'next-themes';
import { Moon, Sun } from 'lucide-react';

export function ThemeToggle() {
    const { theme, setTheme } = useTheme();

    return (
        <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="flex items-center justify-between w-full px-2.5 py-1.5 text-xs font-semibold text-white/90 hover:bg-white/15 hover:text-white rounded-lg transition-colors cursor-pointer"
        >
            <div className="flex items-center gap-2.5">
                {theme === 'dark' ? <Moon className="h-4 w-4 text-sky-300" /> : <Sun className="h-4 w-4 text-amber-300" />}
                <span>{theme === 'dark' ? 'Mode Sombre' : 'Mode Clair'}</span>
            </div>
        </button>
    );
}
