import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const THEME_KEY = 'APP_THEME';

export type ThemeType = 'light' | 'dark';

const lightColors = {
  primary: '#4A90E2',
  secondary: '#50E3C2',
  background: '#F5F7FA',
  white: '#FFFFFF',
  black: '#000000',

  textPrimary: '#222222',
  textSecondary: '#888888',

  border: '#E0E0E0',
  danger: '#e74c3c',
  success: '#27ae60',

  card: '#FFFFFF', // добавлено
};

const darkColors = {
  primary: '#4A90E2',
  secondary: '#50E3C2',
  background: '#121212',
  white: '#000000',
  black: '#FFFFFF',

  textPrimary: '#FFFFFF',
  textSecondary: '#BBBBBB',

  border: '#333333',
  danger: '#e74c3c',
  success: '#27ae60',

  card: '#1E1E1E', // добавлено
};

type ThemeContextType = {
  theme: ThemeType;
  colors: typeof lightColors;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextType>({
  theme: 'light',
  colors: lightColors,
  toggleTheme: () => {},
});

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setTheme] = useState<ThemeType>('light');
  const colors = theme === 'light' ? lightColors : darkColors;

  useEffect(() => {
    (async () => {
      const savedTheme = await AsyncStorage.getItem(THEME_KEY);
      if (savedTheme === 'light' || savedTheme === 'dark') {
        setTheme(savedTheme);
      }
    })();
  }, []);

  const toggleTheme = async () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    await AsyncStorage.setItem(THEME_KEY, newTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, colors, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
