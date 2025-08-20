import AsyncStorage from '@react-native-async-storage/async-storage';

export type NoteFolder = {
  id: string;
  name: string;
  note: string;
  updatedAt: string; // ISO string
};

const STORAGE_KEY = 'NOTE_FOLDERS';

export const saveNotes = async (folders: NoteFolder[]) => {
  try {
    const jsonValue = JSON.stringify(folders);
    await AsyncStorage.setItem(STORAGE_KEY, jsonValue);
  } catch (e) {
    console.error('Ошибка при сохранении заметок:', e);
  }
};

export const loadNotes = async (): Promise<NoteFolder[]> => {
  try {
    const jsonValue = await AsyncStorage.getItem(STORAGE_KEY);
    return jsonValue != null ? JSON.parse(jsonValue) : [];
  } catch (e) {
    console.error('Ошибка при загрузке заметок:', e);
    return [];
  }
};
