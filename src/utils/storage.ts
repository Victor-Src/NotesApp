import AsyncStorage from '@react-native-async-storage/async-storage';
import { Todo } from '../types/Todo';

const STORAGE_KEY = 'TODOS';

export const saveTodos = async (todos: Todo[]) => {
  try {
    const jsonValue = JSON.stringify(todos);
    await AsyncStorage.setItem(STORAGE_KEY, jsonValue);
  } catch (e) {
    console.error('Ошибка при сохранении дел:', e);
  }
};

export const loadTodos = async (): Promise<Todo[]> => {
  try {
    const jsonValue = await AsyncStorage.getItem(STORAGE_KEY);
    return jsonValue != null ? JSON.parse(jsonValue) : [];
  } catch (e) {
    console.error('Ошибка при загрузке дел:', e);
    return [];
  }
};
