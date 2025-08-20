import React from 'react';
import { View, Text, StyleSheet, Switch, TouchableOpacity, ScrollView } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { spacing, fontSizes, radius } from '../constants/theme';

export default function SettingsScreen() {
  const { theme, toggleTheme, colors } = useTheme();

  return (
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { backgroundColor: colors.background }
      ]}
    >
      <Text style={[styles.title, { color: colors.textPrimary }]}>
        Настройки
      </Text>

      {/* Блок темы */}
      <View style={[styles.card, { backgroundColor: colors.white }]}>
        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textPrimary }]}>
            Тёмная тема
          </Text>
          <Switch
            value={theme === 'dark'}
            onValueChange={toggleTheme}
            thumbColor={theme === 'dark' ? colors.primary : undefined}
            trackColor={{ false: '#767577', true: colors.secondary }}
          />
        </View>
        <Text style={[styles.description, { color: colors.textSecondary }]}>
          Переключите, чтобы включить или выключить тёмный режим приложения.
        </Text>
      </View>

      {/* Пример кнопки для будущих настроек */}
      <TouchableOpacity
        activeOpacity={0.7}
        style={[styles.card, { backgroundColor: colors.white }]}
        onPress={() => console.log('Открыть уведомления')}
      >
        <Text style={[styles.label, { color: colors.textPrimary }]}>
          Уведомления
        </Text>
        <Text style={[styles.description, { color: colors.textSecondary }]}>
          Настройка уведомлений и напоминаний.
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        activeOpacity={0.7}
        style={[styles.card, { backgroundColor: colors.white }]}
        onPress={() => console.log('Открыть безопасность')}
      >
        <Text style={[styles.label, { color: colors.textPrimary }]}>
          Безопасность
        </Text>
        <Text style={[styles.description, { color: colors.textSecondary }]}>
          Управление паролем и входом в приложение.
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: spacing.m,
  },
  title: {
    fontSize: fontSizes.xl,
    fontWeight: 'bold',
    marginBottom: spacing.l,
  },
  card: {
    borderRadius: radius.m,
    padding: spacing.m,
    marginBottom: spacing.m,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: fontSizes.m,
    fontWeight: '500',
  },
  description: {
    fontSize: fontSizes.s,
    marginTop: spacing.s,
  },
});
