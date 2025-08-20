import React, { useState, useEffect } from 'react';
import {
  View,
  TextInput,
  Text,
  FlatList,
  StyleSheet,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
} from 'react-native';

import TodoItem from '../components/TodoItem';
import { Todo } from '../types/Todo';
import { saveTodos, loadTodos } from '../utils/storage';
import { spacing, radius, fontSizes } from '../constants/theme';
import { useTheme } from '../context/ThemeContext'; // ✅ подключаем твой ThemeContext

type TodosByDate = {
  [date: string]: Todo[];
};

const formatDate = (isoDate: string) => {
  const dateObj = new Date(isoDate);
  if (isNaN(dateObj.getTime())) return 'Неизвестная дата';

  return dateObj.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

export default function TodoScreen() {
  const { colors, theme } = useTheme(); // ✅ берём цвета и тему
  const [text, setText] = useState('');
  const [todos, setTodos] = useState<Todo[]>([]);
  const [editingTodoId, setEditingTodoId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const storedTodos = await loadTodos();

      const fixedTodos = storedTodos.map(todo => ({
        ...todo,
        createdAt: todo.createdAt ? todo.createdAt : new Date().toISOString(),
        completed: todo.completed ?? false,
      }));
      setTodos(fixedTodos);
    })();
  }, []);

  const addOrUpdateTodo = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;

    let updatedTodos: Todo[];

    if (editingTodoId) {
      updatedTodos = todos.map(todo =>
        todo.id === editingTodoId ? { ...todo, content: trimmed } : todo
      );
      setEditingTodoId(null);
    } else {
      const newTodo: Todo = {
        id: Date.now().toString(),
        content: trimmed,
        createdAt: new Date().toISOString(),
        completed: false,
      };
      updatedTodos = [newTodo, ...todos];
    }

    setTodos(updatedTodos);
    await saveTodos(updatedTodos);
    setText('');
    Keyboard.dismiss();
  };

  const deleteTodo = async (id: string) => {
    const updated = todos.filter(todo => todo.id !== id);
    setTodos(updated);
    await saveTodos(updated);
  };

  const startEditing = (todo: Todo) => {
    setEditingTodoId(todo.id);
    setText(todo.content);
  };

  const cancelEditing = () => {
    setEditingTodoId(null);
    setText('');
    Keyboard.dismiss();
  };

  const toggleComplete = async (id: string) => {
    const updated = todos.map(todo =>
      todo.id === id ? { ...todo, completed: !todo.completed } : todo
    );
    setTodos(updated);
    await saveTodos(updated);
  };

  const groupedTodos: TodosByDate = todos.reduce((groups, todo) => {
    const date = todo.createdAt ? todo.createdAt.split('T')[0] : 'unknown-date';
    if (!groups[date]) groups[date] = [];
    groups[date].push(todo);
    return groups;
  }, {} as TodosByDate);

  const sortedDates = Object.keys(groupedTodos).sort((a, b) => (a < b ? 1 : -1));

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar
        backgroundColor={colors.background}
        barStyle={theme === 'dark' ? 'light-content' : 'dark-content'}
      />
      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.container}>
            <View style={[styles.inputContainer, { backgroundColor: colors.white }]}>
              <TextInput
                placeholder="Введите дело"
                value={text}
                onChangeText={setText}
                style={[
                  styles.input,
                  {
                    borderColor: colors.border,
                    backgroundColor: theme === 'dark' ? '#1E1E1E' : '#fafafa',
                    color: colors.textPrimary,
                  },
                ]}
                multiline
                placeholderTextColor={colors.textSecondary}
                selectionColor={colors.primary}
              />
              <View style={styles.buttonsRow}>
                {editingTodoId && (
                  <TouchableOpacity
                    style={[styles.cancelButton, { backgroundColor: colors.danger }]}
                    onPress={cancelEditing}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.cancelButtonText}>Отмена</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={[styles.addButton, { backgroundColor: colors.primary }]}
                  onPress={addOrUpdateTodo}
                  activeOpacity={0.7}
                >
                  <Text style={styles.addButtonText}>
                    {editingTodoId ? 'Сохранить' : 'Добавить'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <FlatList
              data={sortedDates}
              keyExtractor={item => item}
              contentContainerStyle={styles.list}
              style={styles.flexOne}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item: date }) => (
                <View>
                  <Text style={[styles.dateHeader, { color: colors.textPrimary }]}>
                    {formatDate(date)}
                  </Text>
                  {groupedTodos[date].map((todo, index) => (
                    <TodoItem
                      key={todo.id}
                      todo={todo}
                      index={index + 1}
                      onDelete={deleteTodo}
                      onEdit={startEditing}
                      onToggleComplete={toggleComplete}
                    />
                  ))}
                </View>
              )}
            />
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? 30 : 0,
  },
  flexOne: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.l,
    paddingTop: spacing.l,
  },
  inputContainer: {
    paddingVertical: spacing.m,
    paddingHorizontal: spacing.l,
    borderRadius: radius.m,
    marginBottom: spacing.m,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  input: {
    minHeight: 60,
    fontSize: fontSizes.m,
    borderWidth: 1,
    borderRadius: radius.s,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
    textAlignVertical: 'top',
  },
  buttonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: spacing.m,
  },
  cancelButton: {
    marginRight: spacing.m,
    paddingHorizontal: spacing.l,
    paddingVertical: spacing.s,
    borderRadius: radius.m,
  },
  cancelButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: fontSizes.m,
  },
  addButton: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.s,
    borderRadius: radius.xl,
    justifyContent: 'center',
  },
  addButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: fontSizes.m,
  },
  list: {
    paddingBottom: spacing.xl,
  },
  dateHeader: {
    fontSize: fontSizes.l,
    fontWeight: '700',
    marginVertical: spacing.m,
    textShadowColor: 'rgba(0,0,0,0.05)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
});
