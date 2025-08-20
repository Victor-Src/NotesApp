import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialIcons } from '@expo/vector-icons';

import TodoScreen from './src/screens/TodoScreen';
import NotesScreen from './src/screens/NotesScreen';
import ShoppingScreen from './src/screens/ShoppingScreen';
import ScheduleScreen from './src/screens/ScheduleScreen';
import SettingsScreen from './src/screens/SettingsScreen';

import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

const Tab = createBottomTabNavigator();

function MainTabs() {
  const { colors, theme } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          let iconName: keyof typeof MaterialIcons.glyphMap;

          switch (route.name) {
            case 'Дела':
              iconName = 'check-circle';
              break;
            case 'Заметки':
              iconName = 'notes';
              break;
            case 'Покупки':
              iconName = 'shopping-cart';
              break;
            case 'Расписание':
              iconName = 'event-note';
              break;
            case 'Настройки':
              iconName = 'settings';
              break;
            default:
              iconName = 'note';
          }

          return <MaterialIcons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          height: 64 + insets.bottom,
          paddingBottom: 8 + insets.bottom,
          paddingTop: 6,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Дела" component={TodoScreen} />
      <Tab.Screen name="Заметки" component={NotesScreen} />
      <Tab.Screen name="Покупки" component={ShoppingScreen} />
      <Tab.Screen name="Расписание" component={ScheduleScreen} />
      <Tab.Screen name="Настройки" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <NavigationContainer>
          <MainTabs />
        </NavigationContainer>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}