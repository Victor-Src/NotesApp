// ShoppingScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  Modal,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { ShoppingItem, loadShoppingData, saveShoppingData } from '../utils/shoppingStorage';

export default function ShoppingScreen() {
  const { colors } = useTheme();

  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('Все');
  const [text, setText] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      const data = await loadShoppingData();
      setItems(data.items);
      setCategories(['Все', ...data.categories]);
      setLoading(false);
    };
    loadData();
  }, []);

  useEffect(() => {
    if (!loading) {
      const categoriesToSave = categories.filter(c => c !== 'Все');
      saveShoppingData({ items, categories: categoriesToSave });
    }
  }, [items, categories]);

  const addItem = () => {
    const trimmed = text.trim();
    if (!trimmed) return Alert.alert('Введите название товара');
    if (selectedCategory === 'Все') return Alert.alert('Выберите категорию');

    setItems(prev => [
      ...prev,
      { id: Date.now().toString(), text: trimmed, category: selectedCategory, bought: false },
    ]);
    setText('');
  };

  const addCategory = () => {
    const trimmed = newCategory.trim();
    if (!trimmed) return Alert.alert('Введите название категории');
    if (categories.includes(trimmed)) return Alert.alert('Такая категория уже есть');

    setCategories(prev => [...prev, trimmed]);
    setSelectedCategory(trimmed);
    setNewCategory('');
    setModalVisible(false);
  };

  const toggleBought = (id: string) => {
    setItems(prev =>
      prev.map(item => (item.id === id ? { ...item, bought: !item.bought } : item))
    );
  };

  const deleteItem = (id: string) => {
    setItems(prev => prev.filter(item => item.id !== id));
  };

  const filteredItems =
    selectedCategory === 'Все'
      ? items
      : items.filter(item => item.category === selectedCategory);

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ color: colors.textPrimary, marginTop: 8 }}>Загрузка...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.wrapper, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
    >
      <View style={styles.container}>
        <Text style={[styles.title, { color: colors.primary }]}>Покупки</Text>

        {/* Горизонтальный список категорий с ограничением высоты */}
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={categories}
          keyExtractor={item => item}
          contentContainerStyle={styles.categoriesContainer}
          style={{ maxHeight: 80, marginBottom: 8 }} // <-- Добавлено ограничение высоты и margin
          renderItem={({ item: category }) => (
            <View style={styles.categoryWrapper}>
              <TouchableOpacity
                style={[
                  styles.categoryButton,
                  {
                    backgroundColor: category === selectedCategory ? colors.primary : colors.white,
                    borderColor: category === selectedCategory ? colors.primary : 'transparent',
                    shadowOpacity: category === selectedCategory ? 0.4 : 0.1,
                  },
                ]}
                onPress={() => setSelectedCategory(category)}
                activeOpacity={0.8}
              >
                <Text
                  style={{
                    color: category === selectedCategory ? colors.white : colors.textSecondary,
                    fontWeight: category === selectedCategory ? '700' : '500',
                    fontSize: 15,
                    letterSpacing: 0.4,
                  }}
                >
                  {category}
                </Text>
              </TouchableOpacity>

              {category !== 'Все' && (
                <TouchableOpacity
                  onPress={() => {
                    Alert.alert(
                      'Удалить категорию',
                      `Удалить категорию "${category}" и все товары в ней?`,
                      [
                        { text: 'Отмена', style: 'cancel' },
                        {
                          text: 'Удалить',
                          style: 'destructive',
                          onPress: () => {
                            setCategories(prev => prev.filter(c => c !== category));
                            setItems(prev => prev.filter(item => item.category !== category));
                            if (selectedCategory === category) {
                              setSelectedCategory('Все');
                            }
                          },
                        },
                      ]
                    );
                  }}
                  style={styles.categoryDeleteBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons name="trash" size={18} color={colors.danger} />
                </TouchableOpacity>
              )}
            </View>
          )}
          ListFooterComponent={
            <TouchableOpacity
              style={[
                styles.categoryButton,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.white,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginLeft: 12,
                },
              ]}
              onPress={() => setModalVisible(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="add" size={18} color={colors.textPrimary} />
              <Text style={{ color: colors.textPrimary, marginLeft: 6, fontSize: 15, fontWeight: '600' }}>
                Категория
              </Text>
            </TouchableOpacity>
          }
        />

        {/* Добавить товар */}
        <View style={styles.inputRow}>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.white,
                color: colors.textPrimary,
                borderColor: colors.border,
              },
            ]}
            placeholder={
              selectedCategory === 'Все' ? 'Выберите категорию' : 'Введите название товара'
            }
            placeholderTextColor={colors.textSecondary}
            value={text}
            onChangeText={setText}
            editable={selectedCategory !== 'Все'}
            onSubmitEditing={addItem}
            returnKeyType="done"
          />
          <TouchableOpacity
            style={[
              styles.addButton,
              selectedCategory === 'Все' && { backgroundColor: colors.textSecondary },
            ]}
            disabled={selectedCategory === 'Все'}
            onPress={addItem}
            activeOpacity={0.7}
          >
            <Ionicons name="add" size={24} color={colors.white} />
          </TouchableOpacity>
        </View>

        {/* Список товаров */}
        <FlatList
          data={filteredItems}
          keyExtractor={item => item.id}
          ListEmptyComponent={
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Нет товаров в этой категории
            </Text>
          }
          contentContainerStyle={{ paddingBottom: 48 }}
          renderItem={({ item, index }) => (
            <View style={[styles.itemRow, { borderBottomColor: colors.border }]}>
              <TouchableOpacity
                style={styles.itemContent}
                onPress={() => toggleBought(item.id)}
                activeOpacity={0.7}
              >
                <Text style={[styles.itemNumber, { color: colors.textSecondary }]}>
                  {index + 1}.
                </Text>
                <Text
                  style={[
                    styles.itemText,
                    { color: colors.textPrimary },
                    item.bought && {
                      textDecorationLine: 'line-through',
                      color: colors.textSecondary,
                    },
                  ]}
                >
                  {item.text}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => deleteItem(item.id)} activeOpacity={0.7}>
                <Ionicons name="trash" size={22} color={colors.danger} />
              </TouchableOpacity>
            </View>
          )}
        />

        {/* Модалка для добавления категории */}
        <Modal
          visible={modalVisible}
          animationType="slide"
          transparent
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: colors.white }]}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                Добавить категорию
              </Text>
              <TextInput
                style={[
                  styles.modalInput,
                  {
                    backgroundColor: colors.white,
                    color: colors.textPrimary,
                    borderColor: colors.border,
                  },
                ]}
                placeholder="Название категории"
                placeholderTextColor={colors.textSecondary}
                value={newCategory}
                onChangeText={setNewCategory}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={addCategory}
              />
              <View style={styles.modalButtonsRow}>
                <Pressable
                  style={[styles.modalButton, { backgroundColor: colors.border }]}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={{ color: colors.textPrimary }}>Отмена</Text>
                </Pressable>
                <Pressable
                  style={[styles.modalButton, { backgroundColor: colors.primary }]}
                  onPress={addCategory}
                >
                  <Text style={{ color: colors.white }}>Добавить</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 16 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 26, fontWeight: 'bold', marginBottom: 16 },
  categoriesContainer: {
    paddingHorizontal: 8,
    paddingVertical: 8,
    alignItems: 'center',
    marginBottom: 4,
  },
  categoryWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  categoryButton: {
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 25,
    borderWidth: 2,
    minWidth: 90,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 5,
    elevation: 3,
  },
  categoryDeleteBtn: {
    marginLeft: 6,
  },
  inputRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 25,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 12,
    fontSize: 16,
  },
  addButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#0a84ff',
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: { textAlign: 'center', fontSize: 16, marginTop: 40 },
  itemRow: { flexDirection: 'row', paddingVertical: 12, borderBottomWidth: 1, alignItems: 'center' },
  itemContent: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  itemNumber: { fontWeight: '700', marginRight: 12, width: 28, textAlign: 'center', fontSize: 16 },
  itemText: { fontSize: 18 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { padding: 20, borderRadius: 10, width: '85%' },
  modalTitle: { fontSize: 20, fontWeight: '700', marginBottom: 12, textAlign: 'center' },
  modalInput: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, marginBottom: 20 },
  modalButtonsRow: { flexDirection: 'row', justifyContent: 'flex-end' },
  modalButton: { marginLeft: 12, paddingVertical: 10, paddingHorizontal: 18, borderRadius: 8 },
});
