import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  Modal,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  LayoutAnimation,
  Keyboard,
  UIManager,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing, fontSizes, radius } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { NoteFolder, saveNotes, loadNotes } from '../utils/notesStorage';

const TOP_OFFSET = 15;
const AUTO_SAVE_DELAY = 800; // ms

const sortByUpdatedAt = (arr: NoteFolder[]) =>
  arr.slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

export default function NotesScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const [folders, setFolders] = useState<NoteFolder[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<NoteFolder | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [renameModalVisible, setRenameModalVisible] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [folderToRename, setFolderToRename] = useState<NoteFolder | null>(null);
  const renameInputRef = useRef<TextInput | null>(null);

  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [folderToDelete, setFolderToDelete] = useState<NoteFolder | null>(null);

  const [unsavedModalVisible, setUnsavedModalVisible] = useState(false);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Разрешаем LayoutAnimation только для старой архитектуры Android (иначе это no-op)
  useEffect(() => {
    if (
      Platform.OS === 'android' &&
      !global.nativeFabricUIManager &&
      UIManager.setLayoutAnimationEnabledExperimental
    ) {
      // @ts-ignore
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);

  // Загрузка заметок при монтировании
  useEffect(() => {
    const loadData = async () => {
      try {
        const stored = await loadNotes();
        setFolders(sortByUpdatedAt(stored));
      } catch (error) {
        console.error('Failed to load notes:', error);
      }
    };
    loadData();
  }, []);

  // Сохраняем и обновляем список (с анимацией по умолчанию)
  const persistAndSetFolders = useCallback(async (next: NoteFolder[], withAnimation = true) => {
    if (withAnimation) LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setFolders(next);
    try {
      await saveNotes(next);
    } catch (e) {
      console.error('Ошибка при сохранении заметок:', e);
    }
  }, []);

  // Создание новой папки
  const createFolder = useCallback(async () => {
    const name = newFolderName.trim();
    if (!name) return;

    const newFolder: NoteFolder = {
      id: Date.now().toString(),
      name,
      note: '',
      updatedAt: new Date().toISOString(),
    };

    const sorted = sortByUpdatedAt([newFolder, ...folders]);
    await persistAndSetFolders(sorted, true);
    setNewFolderName('');
    setSelectedFolder(newFolder);
    setNoteDraft('');
    Keyboard.dismiss();
  }, [newFolderName, folders, persistAndSetFolders]);

  // Удаление папки (подтверждение)
  const confirmDeleteFolder = (folder: NoteFolder) => {
    setFolderToDelete(folder);
    setDeleteModalVisible(true);
  };

  const deleteFolder = useCallback(async () => {
    if (!folderToDelete) return;
    const sorted = sortByUpdatedAt(folders.filter(f => f.id !== folderToDelete.id));
    await persistAndSetFolders(sorted, true);
    if (selectedFolder?.id === folderToDelete.id) {
      setSelectedFolder(null);
      setNoteDraft('');
    }
    setDeleteModalVisible(false);
    setFolderToDelete(null);
  }, [folderToDelete, folders, selectedFolder, persistAndSetFolders]);

  // Открытие модалки переименования
  const openRenameModal = useCallback((folder: NoteFolder) => {
    setFolderToRename(folder);
    setRenameValue(folder.name);
    setRenameModalVisible(true);
    setTimeout(() => {
      renameInputRef.current?.focus();
      renameInputRef.current?.setNativeProps({ selection: { start: 0, end: folder.name.length } });
    }, 100);
  }, []);

  const renameFolder = useCallback(async () => {
    if (!folderToRename) return;
    const value = renameValue.trim();
    if (!value) return;

    const updated = folders.map(f =>
      f.id === folderToRename.id ? { ...f, name: value, updatedAt: new Date().toISOString() } : f
    );
    const sorted = sortByUpdatedAt(updated);
    await persistAndSetFolders(sorted, true);

    if (selectedFolder?.id === folderToRename.id) {
      setSelectedFolder(prev => (prev ? { ...prev, name: value, updatedAt: new Date().toISOString() } : prev));
    }

    setRenameModalVisible(false);
    setFolderToRename(null);
    Keyboard.dismiss();
  }, [folderToRename, renameValue, folders, persistAndSetFolders, selectedFolder]);

  // Сохранение заметки (без LayoutAnimation для большей отзывчивости)
  const saveCurrentNote = useCallback(
    async (noteText?: string, options?: { exitAfterSave?: boolean }) => {
      if (!selectedFolder) return;
      const content = typeof noteText === 'string' ? noteText : noteDraft;
      if (selectedFolder.note === content && !options?.exitAfterSave) {
        if (options?.exitAfterSave) {
          setSelectedFolder(null);
          setNoteDraft('');
        }
        return;
      }
      try {
        const updatedFolder: NoteFolder = {
          ...selectedFolder,
          note: content,
          updatedAt: new Date().toISOString(),
        };
        const sorted = sortByUpdatedAt(folders.map(f => (f.id === updatedFolder.id ? updatedFolder : f)));
        // записываем без визуальной анимации (быстрее при наборе)
        await persistAndSetFolders(sorted, false);
        setSelectedFolder(updatedFolder);
        if (options?.exitAfterSave) {
          setSelectedFolder(null);
          setNoteDraft('');
        }
      } catch (error) {
        console.error('Failed to save note:', error);
      }
    },
    [noteDraft, folders, selectedFolder, persistAndSetFolders]
  );

  // Автосохранение с дебаунсом
  useEffect(() => {
    if (!selectedFolder) return;
    if (noteDraft === selectedFolder.note) return;

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      saveCurrentNote(noteDraft);
    }, AUTO_SAVE_DELAY);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [noteDraft, selectedFolder?.id, saveCurrentNote]);

  // Кнопка "назад" в режиме редактирования заметки
  const handleBackPress = () => {
    if (selectedFolder && noteDraft !== selectedFolder.note) {
      setUnsavedModalVisible(true);
    } else {
      setSelectedFolder(null);
    }
  };

  const openFolder = (folder: NoteFolder) => {
    setSelectedFolder(folder);
    setNoteDraft(folder.note);
  };

  const filteredFolders = sortByUpdatedAt(
    folders.filter(folder =>
      folder.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
    )
  );

  const renderEmptyList = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="folder-open-outline" size={64} color={colors.textSecondary} />
      <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Создайте первую папку для заметок</Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + TOP_OFFSET }]}>
      {!selectedFolder ? (
        <>
          <View style={{ marginBottom: spacing.s }}>
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Поиск по папкам"
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { backgroundColor: colors.white, color: colors.textPrimary, borderColor: colors.border }]}
              accessibilityLabel="Поиск по папкам"
            />
          </View>

          <View style={styles.addRow}>
            <TextInput
              value={newFolderName}
              onChangeText={setNewFolderName}
              placeholder="Название папки"
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { backgroundColor: colors.white, color: colors.textPrimary, borderColor: colors.border }]}
              returnKeyType="done"
              onSubmitEditing={createFolder}
              accessibilityLabel="Поле ввода названия новой папки"
            />
            <TouchableOpacity
              style={[styles.addBtn, { backgroundColor: colors.primary }]}
              onPress={createFolder}
              accessibilityRole="button"
              accessibilityLabel="Создать новую папку"
            >
              <Ionicons name="add" size={24} color={colors.white} />
            </TouchableOpacity>
          </View>

          <FlatList
            data={filteredFolders}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.folderCard, { backgroundColor: colors.white, shadowColor: colors.black }]}
                onPress={() => openFolder(item)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={`Папка ${item.name}. Последнее изменение: ${new Date(item.updatedAt).toLocaleString()}`}
              >
                <View style={styles.folderCardRow}>
                  <Text style={[styles.folderTitle, { color: colors.textPrimary }]} numberOfLines={1}>{item.name}</Text>
                  <View style={styles.folderButtons}>
                    <TouchableOpacity
                      onPress={() => openRenameModal(item)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      accessibilityRole="button"
                      accessibilityLabel={`Переименовать папку ${item.name}`}
                    >
                      <Ionicons name="create-outline" size={22} color={colors.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => confirmDeleteFolder(item)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      style={{ marginLeft: spacing.s }}
                      accessibilityRole="button"
                      accessibilityLabel={`Удалить папку ${item.name}`}
                    >
                      <Ionicons name="trash" size={22} color={colors.danger} />
                    </TouchableOpacity>
                  </View>
                </View>
                <Text style={[styles.folderDate, { color: colors.textSecondary }]}>
                  {new Date(item.updatedAt).toLocaleString()}
                </Text>
              </TouchableOpacity>
            )}
            contentContainerStyle={{ paddingBottom: spacing.l }}
            ListEmptyComponent={renderEmptyList}
            initialNumToRender={10}
            windowSize={5}
          />
        </>
      ) : (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.select({ ios: insets.top + TOP_OFFSET, android: 0 })}
        >
          <View style={styles.noteHeader}>
            <TouchableOpacity onPress={handleBackPress} accessibilityRole="button" accessibilityLabel="Назад к списку папок">
              <Ionicons name="arrow-back" size={28} color={colors.textPrimary} />
            </TouchableOpacity>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <TouchableOpacity onPress={() => saveCurrentNote(noteDraft)} style={{ marginRight: spacing.s }} accessibilityRole="button" accessibilityLabel="Сохранить заметку">
                <Ionicons name="save-outline" size={28} color={colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => selectedFolder && openRenameModal(selectedFolder)} accessibilityRole="button" accessibilityLabel={`Переименовать папку ${selectedFolder?.name}`}>
                <Ionicons name="create-outline" size={28} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
          </View>

          <Text style={[styles.noteTitle, { color: colors.textPrimary }]} numberOfLines={1}>{selectedFolder.name}</Text>

          <TextInput
            value={noteDraft}
            onChangeText={setNoteDraft}
            placeholder="Начните писать заметку..."
            placeholderTextColor={colors.textSecondary}
            multiline
            style={[styles.noteInput, { backgroundColor: colors.white, color: colors.textPrimary, borderColor: colors.border }]}
            accessibilityLabel="Текст заметки"
            textAlignVertical="top"
          />
        </KeyboardAvoidingView>
      )}

      {/* Unsaved modal */}
      <Modal
        visible={unsavedModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setUnsavedModalVisible(false)}
        accessibilityViewIsModal
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalBox, { backgroundColor: colors.background }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Несохранённые изменения</Text>
            <Text style={[styles.modalMessage, { color: colors.textSecondary }]}>Вы хотите сохранить изменения перед выходом?</Text>
            <View style={styles.modalActions}>
              <Pressable
                onPress={async () => {
                  await saveCurrentNote(noteDraft, { exitAfterSave: true });
                  setUnsavedModalVisible(false);
                }}
                style={styles.modalButton}
                accessibilityRole="button"
              >
                <Text style={{ color: colors.primary, fontWeight: 'bold' }}>Сохранить</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setUnsavedModalVisible(false);
                  setSelectedFolder(null);
                  setNoteDraft('');
                }}
                style={[styles.modalButton, { marginLeft: spacing.m }]}
                accessibilityRole="button"
              >
                <Text style={{ color: colors.danger }}>Выйти без сохранения</Text>
              </Pressable>
              <Pressable onPress={() => setUnsavedModalVisible(false)} style={[styles.modalButton, { marginLeft: spacing.m }]} accessibilityRole="button">
                <Text style={{ color: colors.textSecondary }}>Отмена</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Rename modal */}
      <Modal
        visible={renameModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setRenameModalVisible(false)}
        accessibilityViewIsModal
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setRenameModalVisible(false)}>
          <View style={[styles.modalBox, { backgroundColor: colors.background }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Переименовать папку</Text>
            <TextInput
              ref={renameInputRef}
              value={renameValue}
              onChangeText={setRenameValue}
              placeholder="Новое название"
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { backgroundColor: colors.white, color: colors.textPrimary, borderColor: colors.border, marginBottom: spacing.m }]}
              returnKeyType="done"
              onSubmitEditing={renameFolder}
              accessibilityLabel="Поле ввода нового имени папки"
            />
            <View style={styles.modalActions}>
              <Pressable onPress={renameFolder} style={styles.modalButton} accessibilityRole="button">
                <Text style={{ color: colors.primary, fontWeight: 'bold' }}>Сохранить</Text>
              </Pressable>
              <Pressable onPress={() => setRenameModalVisible(false)} style={[styles.modalButton, { marginLeft: spacing.m }]} accessibilityRole="button">
                <Text style={{ color: colors.textSecondary }}>Отмена</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Modal>

      {/* Delete modal */}
      <Modal
        visible={deleteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteModalVisible(false)}
        accessibilityViewIsModal
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalBox, { backgroundColor: colors.background }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Удалить папку?</Text>
            <Text style={[styles.modalMessage, { color: colors.textSecondary }]}>Это действие нельзя отменить</Text>
            <View style={styles.modalActions}>
              <Pressable onPress={deleteFolder} style={styles.modalButton} accessibilityRole="button">
                <Text style={{ color: colors.danger, fontWeight: 'bold' }}>Удалить</Text>
              </Pressable>
              <Pressable onPress={() => setDeleteModalVisible(false)} style={[styles.modalButton, { marginLeft: spacing.m }]} accessibilityRole="button">
                <Text style={{ color: colors.textSecondary }}>Отмена</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.m,
    paddingBottom: spacing.m,
  },
  addRow: {
    flexDirection: 'row',
    marginBottom: spacing.m,
  },
  input: {
    flex: 1,
    borderRadius: radius.m,
    padding: spacing.s,
    fontSize: fontSizes.m,
    borderWidth: 1.5,
    borderColor: '#888',
    color: '#000',
    backgroundColor: '#fff',
  },
  addBtn: {
    marginLeft: spacing.s,
    padding: spacing.s,
    borderRadius: radius.m,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 50,
  },
  folderCard: {
    padding: spacing.m,
    borderRadius: radius.m,
    marginBottom: spacing.s,
    elevation: 3,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
  },
  folderCardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  folderButtons: {
    flexDirection: 'row',
  },
  folderTitle: {
    fontSize: fontSizes.l,
    fontWeight: 'bold',
    flexShrink: 1,
  },
  folderDate: {
    fontSize: fontSizes.s,
    marginTop: 4,
  },
  noteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: spacing.s,
    paddingHorizontal: spacing.s,
    alignItems: 'center',
  },
  noteTitle: {
    fontSize: fontSizes.l,
    fontWeight: 'bold',
    marginBottom: spacing.s,
    paddingHorizontal: spacing.s,
  },
  noteInput: {
    flex: 1,
    fontSize: fontSizes.m,
    textAlignVertical: 'top',
    borderRadius: radius.m,
    padding: spacing.m,
    borderWidth: 1,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalBox: {
    width: '80%',
    padding: spacing.m,
    borderRadius: radius.m,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: spacing.s,
    alignItems: 'center',
  },
  modalButton: {
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
  },
  modalTitle: {
    fontSize: fontSizes.l,
    fontWeight: 'bold',
    marginBottom: spacing.s,
  },
  modalMessage: {
    fontSize: fontSizes.m,
    marginBottom: spacing.s,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 100,
  },
  emptyText: {
    fontSize: fontSizes.m,
    marginTop: spacing.s,
    textAlign: 'center',
  },
});
