'use client';

import { useEffect } from 'react';
import { useTheme } from 'next-themes';

export function ThemeShortcut() {
  const { theme, setTheme, resolvedTheme } = useTheme();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Toggle theme if 'd' or 'D' is pressed
      if (event.key === 'd' || event.key === 'D') {
        const activeElement = document.activeElement;

        // Check if current focused element is an input fields
        const isInput =
          activeElement &&
          (activeElement.tagName === 'INPUT' ||
            activeElement.tagName === 'TEXTAREA' ||
            activeElement.tagName === 'SELECT' ||
            activeElement.getAttribute('contenteditable') === 'true');

        if (!isInput) {
          event.preventDefault();
          const currentTheme = theme === 'system' ? resolvedTheme : theme;
          setTheme(currentTheme === 'dark' ? 'light' : 'dark');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [theme, resolvedTheme, setTheme]);

  return null;
}
