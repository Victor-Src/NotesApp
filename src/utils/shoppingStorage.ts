// shoppingStorage.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ShoppingItem = {
  id: string;
  text: string;
  category: string;
  bought: boolean;
};

export type ShoppingData = {
  items: ShoppingItem[];
  categories: string[]; // без "Все"
};

const STORAGE_KEY = 'SHOPPING_DATA';

// Сохранение всех данных
export const saveShoppingData = async (data: ShoppingData) => {
  try {
    const jsonValue = JSON.stringify(data);
    await AsyncStorage.setItem(STORAGE_KEY, jsonValue);
  } catch (e) {
    console.error('Ошибка при сохранении покупок:', e);
  }
};

// Загрузка данных
export const loadShoppingData = async (): Promise<ShoppingData> => {
  try {
    const jsonValue = await AsyncStorage.getItem(STORAGE_KEY);
    if (jsonValue != null) {
      return JSON.parse(jsonValue);
    } else {
      return { items: [], categories: [] };
    }
  } catch (e) {
    console.error('Ошибка при загрузке покупок:', e);
    return { items: [], categories: [] };
  }
};
