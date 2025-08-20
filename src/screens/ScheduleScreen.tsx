import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Alert,
} from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../context/ThemeContext';  // твой контекст темы

type ScheduleItem = {
  id: string;
  date: string;
  text: string;
};

const STORAGE_KEY = 'SCHEDULE_EVENTS';

export default function ScheduleScreen() {
  const { colors } = useTheme();

  const [date, setDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [events, setEvents] = useState<ScheduleItem[]>([]);
  const [newEventText, setNewEventText] = useState('');

  useEffect(() => {
    const loadEvents = async () => {
      try {
        const json = await AsyncStorage.getItem(STORAGE_KEY);
        if (json) setEvents(JSON.parse(json));
      } catch (e) {
        console.error('Ошибка при загрузке событий:', e);
      }
    };
    loadEvents();
  }, []);

  useEffect(() => {
    const saveEvents = async () => {
      try {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(events));
      } catch (e) {
        console.error('Ошибка при сохранении событий:', e);
      }
    };
    saveEvents();
  }, [events]);

  const handleDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    setShowPicker(false);
    if (selectedDate) setDate(selectedDate);
  };

  const addEvent = () => {
    const text = newEventText.trim();
    if (!text) {
      Alert.alert('Ошибка', 'Введите текст события');
      return;
    }

    const newEvent: ScheduleItem = {
      id: Date.now().toString(),
      date: date.toISOString().slice(0, 10),
      text,
    };

    setEvents([...events, newEvent]);
    setNewEventText('');
  };

  const deleteEvent = (id: string) => {
    setEvents(events.filter(event => event.id !== id));
  };

  const eventsForSelectedDate = events.filter(
    e => e.date === date.toISOString().slice(0, 10)
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>Мои события</Text>

      <TouchableOpacity
        style={[styles.dateButton, { backgroundColor: colors.primary }]}
        onPress={() => setShowPicker(true)}
      >
        <Text style={[styles.dateText, { color: colors.white }]}>{date.toLocaleDateString()}</Text>
      </TouchableOpacity>

      {showPicker && (
        <DateTimePicker
          value={date}
          mode="date"
          display="default"
          onChange={handleDateChange}
          textColor={colors.textPrimary} // если поддерживается
        />
      )}

      <View style={styles.inputContainer}>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: colors.white,
              color: colors.textPrimary,
              borderColor: colors.border,
            },
          ]}
          placeholder="Введите событие"
          placeholderTextColor={colors.textSecondary}
          value={newEventText}
          onChangeText={setNewEventText}
        />
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: colors.success }]}
          onPress={addEvent}
        >
          <Text style={styles.addButtonText}>+</Text>
        </TouchableOpacity>
      </View>

      {eventsForSelectedDate.length === 0 ? (
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Нет событий на эту дату</Text>
      ) : (
        <FlatList
          data={eventsForSelectedDate}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <View
              style={[
                styles.eventItem,
                { borderBottomColor: colors.border },
              ]}
            >
              <Text style={[styles.eventText, { color: colors.textPrimary }]}>{item.text}</Text>
              <TouchableOpacity
                style={[styles.deleteButton, { backgroundColor: colors.danger }]}
                onPress={() => deleteEvent(item.id)}
              >
                <Text style={styles.deleteButtonText}>Удалить</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 30,
    paddingHorizontal: 15,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  dateButton: {
    borderRadius: 6,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 15,
  },
  dateText: {
    fontSize: 18,
  },
  inputContainer: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 10,
    height: 40,
  },
  addButton: {
    marginLeft: 10,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    width: 40,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 16,
  },
  eventItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  eventText: {
    fontSize: 16,
    flex: 1,
    marginRight: 10,
  },
  deleteButton: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  deleteButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
});
