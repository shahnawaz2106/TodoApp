import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useLayoutEffect,
} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Platform,
  UIManager,
  FlatList,
  StatusBar,
  KeyboardAvoidingView,
  ScrollView,
} from 'react-native';
import { BlurView } from '@react-native-community/blur';
import Animated, {
  useSharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  withTiming,
  interpolate,
  Extrapolate,
  withSpring,
  withDelay,
} from 'react-native-reanimated';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import {
  fetchTodos,
  toggleTodo,
  deleteTodo,
  updateTodo,
} from '../store/todosSlice';
import { useAppDispatch, useAppSelector } from '../store';
import TodoItem from '../components/TodoItem';
import { FilterMode, SortMode, TodoItemModel } from '../types/todo';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { theme } from './theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Main'>;

if (Platform.OS === 'android') {
  UIManager.setLayoutAnimationEnabledExperimental &&
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

const PAGE_SIZE = 20;
const ITEM_HEIGHT = 126;
const HEADER_HEIGHT = 120;
const HIDE_THRESHOLD = 50;

const AnimatedFlatList = Animated.createAnimatedComponent(
  FlatList<TodoItemModel>,
);

const MainScreen: React.FC<Props> = ({ navigation }) => {
  const dispatch = useAppDispatch();
  const { items, loading, error } = useAppSelector(state => state.todos);

  const [sortMode, setSortMode] = useState<SortMode>('ID');
  const [filterMode, setFilterMode] = useState<FilterMode>('ALL');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');
  const [isModalVisible, setIsModalVisible] = useState(false);

  const scrollY = useSharedValue(0);
  const lastScrollY = useSharedValue(0);
  const headerTranslateY = useSharedValue(0);

  // Modal animations
  const modalOpacity = useSharedValue(0);
  const modalScale = useSharedValue(0.8);
  const modalTranslateY = useSharedValue(30);
  const inputScale = useSharedValue(0.95);
  const buttonOpacity = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: event => {
      const currentY = event.contentOffset.y;
      const diff = currentY - lastScrollY.value;

      scrollY.value = currentY;

      if (currentY <= 0) {
        headerTranslateY.value = withSpring(0, {
          damping: 18,
          stiffness: 100,
        });
      } else if (diff > 5 && currentY > HIDE_THRESHOLD) {
        headerTranslateY.value = withTiming(-HEADER_HEIGHT, {
          duration: 300,
        });
      } else if (diff < -5) {
        headerTranslateY.value = withSpring(0, {
          damping: 20,
          stiffness: 110,
        });
      }

      lastScrollY.value = currentY;
    },
  });

  useEffect(() => {
    dispatch(fetchTodos());
  }, [dispatch]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={() => navigation.navigate('AddTodo')}
          style={styles.headerButton}
        >
          <Text style={styles.headerButtonText}>+</Text>
        </TouchableOpacity>
      ),
      headerStyle: {
        backgroundColor: theme.colors.background,
      },
      headerTintColor: theme.colors.text.primary,
      headerShadowVisible: false,
    });
  }, [navigation]);

  // modal opening / closing
  useEffect(() => {
    if (isModalVisible) {
      modalOpacity.value = withTiming(1, { duration: 300 });
      modalScale.value = withSpring(1, {
        damping: 15,
        stiffness: 150,
      });
      modalTranslateY.value = withSpring(0, {
        damping: 20,
        stiffness: 120,
      });
      inputScale.value = withDelay(
        100,
        withSpring(1, {
          damping: 12,
          stiffness: 100,
        }),
      );
      buttonOpacity.value = withDelay(200, withTiming(1, { duration: 400 }));
    } else {
      modalOpacity.value = withTiming(0, { duration: 200 });
      modalScale.value = withTiming(0.8, { duration: 200 });
      modalTranslateY.value = withTiming(30, { duration: 200 });
      inputScale.value = withTiming(0.95, { duration: 200 });
      buttonOpacity.value = withTiming(0, { duration: 150 });
    }
  }, [
    isModalVisible,
    modalOpacity,
    modalScale,
    modalTranslateY,
    inputScale,
    buttonOpacity,
  ]);

  const totalCount = items.length;
  const completedCount = useMemo(
    () => items.filter(t => t.completed).length,
    [items],
  );
  const activeCount = totalCount - completedCount;

  const displayedTodos = useMemo(() => {
    let list: TodoItemModel[] = items;

    if (filterMode === 'ACTIVE') list = list.filter(t => !t.completed);
    else if (filterMode === 'DONE') list = list.filter(t => t.completed);

    list = [...list];

    if (sortMode === 'ID') {
      list.sort((a, b) => a.id - b.id);
    } else {
      list.sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      );
    }

    return list.slice(0, visibleCount);
  }, [items, filterMode, sortMode, visibleCount]);

  const handleToggle = useCallback(
    (id: number) => dispatch(toggleTodo({ id })),
    [dispatch],
  );

  const handleDelete = useCallback(
    (id: number) => dispatch(deleteTodo({ id })),
    [dispatch],
  );

  const handleEditPress = useCallback((item: TodoItemModel) => {
    setEditingId(item.id);
    setEditingText(item.title);
    setIsModalVisible(true);
  }, []);

  const handleSaveEdit = useCallback(() => {
    if (editingId && editingText.trim()) {
      dispatch(updateTodo({ id: editingId, title: editingText.trim() }));
    }
    setIsModalVisible(false);
    setTimeout(() => {
      setEditingId(null);
      setEditingText('');
    }, 300);
  }, [dispatch, editingId, editingText]);

  const handleCancelEdit = useCallback(() => {
    setIsModalVisible(false);
    setTimeout(() => {
      setEditingId(null);
      setEditingText('');
    }, 300);
  }, []);

  const handleLoadMore = useCallback(() => {
    setVisibleCount(prev => prev + PAGE_SIZE);
  }, []);

  const renderItem = useCallback(
    ({ item, index }: { item: TodoItemModel; index: number }) => (
      <TodoItem
        item={item}
        index={index}
        onToggle={() => handleToggle(item.id)}
        onDelete={() => handleDelete(item.id)}
        onEditPress={() => handleEditPress(item)}
        scrollY={scrollY}
      />
    ),
    [handleToggle, handleDelete, handleEditPress, scrollY],
  );

  const headerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: headerTranslateY.value }],
    opacity: interpolate(
      headerTranslateY.value,
      [-HEADER_HEIGHT, 0],
      [0, 1],
      Extrapolate.CLAMP,
    ),
  }));

  const modalOverlayStyle = useAnimatedStyle(() => ({
    opacity: modalOpacity.value,
  }));

  const modalContentStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: modalScale.value },
      { translateY: modalTranslateY.value },
    ],
    opacity: modalOpacity.value,
  }));

  const inputAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: inputScale.value }],
  }));

  const buttonAnimatedStyle = useAnimatedStyle(() => ({
    opacity: buttonOpacity.value,
  }));

  return (
    <GestureHandlerRootView style={styles.root}>
      <StatusBar
        barStyle="light-content"
        backgroundColor={theme.colors.background}
      />
      <View style={styles.container}>
        {/* Header */}
        <Animated.View style={[styles.header, headerAnimatedStyle]}>
          {/* Stats */}
          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{totalCount}</Text>
              <Text style={styles.statLabel}>TOTAL</Text>
              <View style={styles.statUnderline} />
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statCard}>
              <Text style={[styles.statValue, styles.statActive]}>
                {activeCount}
              </Text>
              <Text style={styles.statLabel}>ACTIVE</Text>
              <View
                style={[styles.statUnderline, styles.statUnderlineActive]}
              />
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statCard}>
              <Text style={[styles.statValue, styles.statDone]}>
                {completedCount}
              </Text>
              <Text style={styles.statLabel}>DONE</Text>
              <View style={[styles.statUnderline, styles.statUnderlineDone]} />
            </View>
          </View>

          {/* Controls Container */}
          <View style={styles.controlsContainer}>
            {/* Sort */}
            <View style={styles.controlSection}>
              <Text style={styles.controlTitle}>SORT BY</Text>
              <View style={styles.segmentControl}>
                <TouchableOpacity
                  style={[
                    styles.segment,
                    sortMode === 'ID' && styles.segmentActive,
                  ]}
                  onPress={() => setSortMode('ID')}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      sortMode === 'ID' && styles.segmentTextActive,
                    ]}
                  >
                    ID
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.segment,
                    sortMode === 'RECENT' && styles.segmentActive,
                  ]}
                  onPress={() => setSortMode('RECENT')}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      sortMode === 'RECENT' && styles.segmentTextActive,
                    ]}
                  >
                    RECENT
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Filter */}
            <View style={styles.controlSection}>
              <Text style={styles.controlTitle}>FILTER</Text>
              <View style={styles.segmentControl}>
                <TouchableOpacity
                  style={[
                    styles.segment,
                    filterMode === 'ALL' && styles.segmentActive,
                  ]}
                  onPress={() => setFilterMode('ALL')}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      filterMode === 'ALL' && styles.segmentTextActive,
                    ]}
                  >
                    ALL
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.segment,
                    filterMode === 'ACTIVE' && styles.segmentActive,
                  ]}
                  onPress={() => setFilterMode('ACTIVE')}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      filterMode === 'ACTIVE' && styles.segmentTextActive,
                    ]}
                  >
                    ACTIVE
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.segment,
                    filterMode === 'DONE' && styles.segmentActive,
                  ]}
                  onPress={() => setFilterMode('DONE')}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      filterMode === 'DONE' && styles.segmentTextActive,
                    ]}
                  >
                    DONE
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Animated.View>

        {/* List */}
        <AnimatedFlatList
          data={displayedTodos}
          keyExtractor={item => item.id.toString()}
          renderItem={renderItem}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.6}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.listContent,
            { paddingTop: HEADER_HEIGHT + 4 },
          ]}
          removeClippedSubviews
          maxToRenderPerBatch={15}
          initialNumToRender={20}
          windowSize={10}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
        />

        {/* Edit Modal */}
        {editingId !== null && (
          <View style={styles.modalWrapper}>
            <Animated.View style={[styles.modalOverlay, modalOverlayStyle]}>
              <BlurView
                style={StyleSheet.absoluteFill}
                blurType="dark"
                blurAmount={20}
                reducedTransparencyFallbackColor="rgba(0,0,0,0.7)"
              />
              {/* Tap outside to close */}
              <TouchableOpacity
                style={StyleSheet.absoluteFill}
                onPress={handleCancelEdit}
                activeOpacity={1}
              />
            </Animated.View>

            <KeyboardAvoidingView
              style={styles.keyboardAvoid}
              behavior={Platform.select({
                ios: 'padding',
                android: 'position',
              })}
              keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : -55}
            >
              <ScrollView
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                <Animated.View style={[styles.modalContent, modalContentStyle]}>
                  <View style={styles.modalAccent} />

                  <View style={styles.modalHeader}>
                    <View>
                      <Text style={styles.modalTitle}>EDIT TASK</Text>
                      <View style={styles.modalTitleUnderline} />
                    </View>
                    <TouchableOpacity
                      onPress={handleCancelEdit}
                      style={styles.modalClose}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.modalCloseText}>×</Text>
                    </TouchableOpacity>
                  </View>

                  <Animated.View style={inputAnimatedStyle}>
                    <View style={styles.inputContainer}>
                      <TextInput
                        style={styles.modalInput}
                        value={editingText}
                        onChangeText={setEditingText}
                        autoFocus
                        multiline
                        maxLength={200}
                        placeholderTextColor="#4A4A4A"
                        placeholder="Enter task description..."
                      />
                      <View style={styles.inputDecorator} />
                    </View>
                    <Text style={styles.characterCount}>
                      {editingText.length} / 200
                    </Text>
                  </Animated.View>

                  <Animated.View
                    style={[styles.modalActions, buttonAnimatedStyle]}
                  >
                    <TouchableOpacity
                      style={[styles.modalButton, styles.modalButtonSecondary]}
                      onPress={handleCancelEdit}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.modalButtonTextSecondary}>
                        CANCEL
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.modalButton, styles.modalButtonPrimary]}
                      onPress={handleSaveEdit}
                      activeOpacity={0.8}
                    >
                      <View style={styles.buttonGlow} />
                      <Text style={styles.modalButtonText}>SAVE</Text>
                    </TouchableOpacity>
                  </Animated.View>
                </Animated.View>
              </ScrollView>
            </KeyboardAvoidingView>
          </View>
        )}
      </View>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },

  header: {
    position: 'absolute',
    top: -20,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.background,
    paddingHorizontal: 14,
    paddingTop: 4,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    zIndex: 100,
  },

  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    paddingVertical: 2,
  },

  statCard: {
    alignItems: 'center',
    flex: 1,
    gap: 2,
  },

  statValue: {
    color: theme.colors.text.primary,
    fontSize: 40,
    fontFamily: theme.typography.families.bold,
    letterSpacing: 0.3,
  },

  statActive: {
    color: '#FFFFFF',
  },

  statDone: {
    color: '#5A5A5A',
  },

  statLabel: {
    color: theme.colors.text.tertiary,
    fontSize: 8,
    fontFamily: theme.typography.families.semibold,
    letterSpacing: 0.8,
  },

  statUnderline: {
    width: 18,
    height: 1.6,
    backgroundColor: theme.colors.border,
    marginTop: 2,
  },

  statUnderlineActive: {
    backgroundColor: '#FFFFFF',
  },

  statUnderlineDone: {
    backgroundColor: '#3A3A3A',
  },

  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: theme.colors.border,
    marginHorizontal: 6,
  },

  controlsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4,
  },

  controlSection: {
    flex: 1,
    gap: 3,
  },

  controlTitle: {
    color: '#c4bcbcff',
    fontSize: 9,
    fontFamily: theme.typography.families.bold,
    letterSpacing: 1.2,
  },

  segmentControl: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: 8,
    padding: 1.5,
    gap: 2,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },

  segment: {
    flex: 1,
    paddingVertical: 4,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },

  segmentActive: {
    backgroundColor: theme.colors.pure.white,
  },

  segmentText: {
    color: theme.colors.text.secondary,
    fontSize: 11,
    fontFamily: theme.typography.families.semibold,
    letterSpacing: 0.8,
  },

  segmentTextActive: {
    color: theme.colors.pure.black,
    fontFamily: theme.typography.families.bold,
  },

  headerButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.pure.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: theme.colors.pure.black,
  },

  headerButtonText: {
    color: theme.colors.pure.black,
    fontSize: 25,
    fontWeight: '700',
    marginTop: -4,
  },

  listContent: {
    paddingBottom: 40,
  },

  // Modal wrapper 
  modalWrapper: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 200,
  },

  // FULL-SCREEN blur overlay
  modalOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },

  keyboardAvoid: {
    flex: 1,
    justifyContent: 'center',
    width: '100%',
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 24,
    alignItems: 'center',
  },

  modalContent: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#0D0D0D',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#252525',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 10,
  },

  modalAccent: {
    position: 'absolute',
    top: 0,
    left: '50%',
    marginLeft: -40,
    width: 80,
    height: 2.5,
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 2.5,
    borderBottomRightRadius: 2.5,
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 4,
  },

  modalTitle: {
    color: theme.colors.text.primary,
    fontSize: 18,
    fontFamily: theme.typography.families.bold,
    letterSpacing: 2,
  },

  modalTitleUnderline: {
    width: 40,
    height: 2,
    backgroundColor: '#FFFFFF',
    marginTop: 6,
    borderRadius: 2,
  },

  modalSubtitle: {
    color: theme.colors.text.tertiary,
    fontSize: 12,
    fontFamily: theme.typography.families.regular,
    marginTop: 8,
    letterSpacing: 0.5,
  },

  modalClose: {
    padding: 2,
    marginTop: -2,
  },

  modalCloseText: {
    color: theme.colors.text.secondary,
    fontSize: 32,
    fontWeight: '300',
    lineHeight: 32,
  },

  inputContainer: {
    position: 'relative',
  },

  modalInput: {
    backgroundColor: '#151515',
    borderRadius: 16,
    padding: 18,
    color: theme.colors.text.primary,
    fontSize: 15,
    fontFamily: theme.typography.families.regular,
    minHeight: 110,
    borderWidth: 2,
    borderColor: '#252525',
    textAlignVertical: 'top',
    lineHeight: 22,
  },

  inputDecorator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    opacity: 0.3,
  },

  characterCount: {
    color: theme.colors.text.tertiary,
    fontSize: 11,
    fontFamily: theme.typography.families.regular,
    textAlign: 'right',
    marginTop: 8,
    letterSpacing: 0.5,
  },

  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },

  modalButton: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },

  modalButtonPrimary: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },

  buttonGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '100%',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },

  modalButtonSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#252525',
  },

  modalButtonText: {
    color: '#000000',
    fontSize: 14,
    fontFamily: theme.typography.families.bold,
    letterSpacing: 1.8,
  },

  modalButtonTextSecondary: {
    color: theme.colors.text.primary,
    fontSize: 14,
    fontFamily: theme.typography.families.semibold,
    letterSpacing: 1.8,
  },
});

export default MainScreen;