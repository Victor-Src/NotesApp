// src/components/TodoItem.tsx
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Pressable } from 'react-native';
import { Todo } from '../types/Todo';
import { MaterialIcons } from '@expo/vector-icons';
import { spacing, radius, fontSizes } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

interface TodoItemProps {
  todo: Todo;
  index?: number;
  onDelete: (id: string) => void;
  onEdit: (todo: Todo) => void;
  onToggleComplete: (id: string) => void;
}

const TodoItem: React.FC<TodoItemProps> = ({
  todo,
  index,
  onDelete,
  onEdit,
  onToggleComplete,
}) => {
  const { colors } = useTheme();

  // Создаем стили с учётом темы
  const styles = StyleSheet.create({
    todoContainer: {
      backgroundColor: colors.white,
      paddingVertical: spacing.s,
      paddingHorizontal: spacing.m,
      marginBottom: spacing.s,
      borderRadius: radius.m,
      flexDirection: 'row',
      alignItems: 'center',
      elevation: 3,
      shadowColor: '#000',
      shadowOpacity: 0.08,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 3 },
    },
    pressed: {
      opacity: 0.8,
    },
    indexText: {
      fontSize: fontSizes.s,
      marginRight: spacing.xs,
      color: colors.textSecondary,
      width: 20,
      textAlign: 'right',
    },
    checkbox: {
      marginRight: spacing.s,
    },
    todoText: {
      flex: 1,
      fontSize: fontSizes.m,
      color: colors.textPrimary,
    },
    completedText: {
      textDecorationLine: 'line-through',
      color: colors.textSecondary,
    },
    buttons: {
      flexDirection: 'row',
    },
    button: {
      marginLeft: spacing.xs,
      padding: spacing.xs,
      borderRadius: radius.s,
    },
  });

  return (
    <Pressable
      style={({ pressed }) => [
        styles.todoContainer,
        pressed && styles.pressed,
      ]}
      onPress={() => onToggleComplete(todo.id)}
    >
      {typeof index === 'number' && (
        <Text style={styles.indexText}>{index}.</Text>
      )}

      <MaterialIcons
        name={todo.completed ? 'check-box' : 'check-box-outline-blank'}
        size={26}
        color={todo.completed ? colors.success : colors.border}
        style={styles.checkbox}
      />

      <Text style={[styles.todoText, todo.completed && styles.completedText]}>
        {todo.content}
      </Text>

      <View style={styles.buttons}>
        <TouchableOpacity
          style={styles.button}
          onPress={() => onEdit(todo)}
          activeOpacity={0.7}
        >
          <MaterialIcons name="edit" size={22} color={colors.primary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.button}
          onPress={() => onDelete(todo.id)}
          activeOpacity={0.7}
        >
          <MaterialIcons name="delete" size={22} color={colors.danger} />
        </TouchableOpacity>
      </View>
    </Pressable>
  );
};

export default TodoItem;
