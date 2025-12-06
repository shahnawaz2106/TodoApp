// MainScreen.tsx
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
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
  Platform,
  UIManager,
  Dimensions,
  FlatList,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  withTiming,
  withSpring,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {RootStackParamList} from '../navigation/RootNavigator';
import {
  fetchTodos,
  toggleTodo,
  deleteTodo,
  updateTodo,
} from '../store/todosSlice';
import {useAppDispatch, useAppSelector} from '../store';
import TodoItem from '../components/TodoItem';
import {FilterMode, SortMode, TodoItemModel} from '../types/todo';

if (Platform.OS === 'android') {
  UIManager.setLayoutAnimationEnabledExperimental &&
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

const PAGE_SIZE = 20;
export const ITEM_HEIGHT = 90;
const {height: SCREEN_HEIGHT} = Dimensions.get('window');
const HEADER_HEIGHT = 100;
const HIDE_THRESHOLD = 50;

const AnimatedFlatList = Animated.createAnimatedComponent(FlatList);

type Props = NativeStackScreenProps<RootStackParamList, 'Main'>;

const MainScreen: React.FC<Props> = ({navigation}) => {
  const dispatch = useAppDispatch();
  const {items, loading, error} = useAppSelector(state => state.todos);

  const [sortMode, setSortMode] = useState<SortMode>('ID');
  const [filterMode, setFilterMode] = useState<FilterMode>('ALL');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');

  // Animation values
  const scrollY = useSharedValue(0);
  const prevScrollY = useSharedValue(0);
  const headerTranslateY = useSharedValue(0);

  // Edit overlay animation values
  const editOpacity = useSharedValue(0);
  const editTranslateY = useSharedValue(20);
  const editScale = useSharedValue(0.96);

  useEffect(() => {
    dispatch(fetchTodos());
  }, [dispatch]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={() => navigation.navigate('AddTodo')}
          style={styles.addButton}>
          <Text style={styles.addButtonText}>＋</Text>
        </TouchableOpacity>
      ),
      headerStyle: {
        backgroundColor: '#000',
      },
      headerTintColor: '#FFF',
    });
  }, [navigation]);

  // Bring header back when editing + animate edit overlay in
  useEffect(() => {
    if (editingId !== null) {
      // Show header again
      headerTranslateY.value = withSpring(0, {
        damping: 20,
        stiffness: 120,
      });

      // Reset starting values for the edit card
      editOpacity.value = 0;
      editTranslateY.value = 20;
      editScale.value = 0.96;

      // Animate in
      editOpacity.value = withTiming(1, {duration: 250});
      editTranslateY.value = withSpring(0, {
        damping: 18,
        stiffness: 120,
      });
      editScale.value = withSpring(1, {
        damping: 18,
        stiffness: 120,
      });
    }
  }, [editingId, headerTranslateY, editOpacity, editTranslateY, editScale]);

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
    if (sortMode === 'ID') list.sort((a, b) => a.id - b.id);
    else {
      list.sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      );
    }

    return list.slice(0, visibleCount);
  }, [items, filterMode, sortMode, visibleCount]);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: event => {
      const currentY = event.contentOffset.y;
      const diff = currentY - prevScrollY.value;

      scrollY.value = currentY;

      if (currentY <= 0) {
        headerTranslateY.value = withSpring(0, {
          damping: 20,
          stiffness: 120,
        });
      } else if (diff > 5 && currentY > HIDE_THRESHOLD) {
        headerTranslateY.value = withTiming(-HEADER_HEIGHT, {
          duration: 280,
        });
      } else if (diff < -5) {
        headerTranslateY.value = withSpring(0, {
          damping: 22,
          stiffness: 130,
        });
      }

      prevScrollY.value = currentY;
    },
  });

  const headerAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{translateY: headerTranslateY.value}],
      opacity: interpolate(
        headerTranslateY.value,
        [-HEADER_HEIGHT, 0],
        [0, 1],
        Extrapolate.CLAMP,
      ),
      position: 'absolute' as const,
      top: 0,
      left: 0,
      right: 0,
      zIndex: 10,
      backgroundColor: '#000',
    };
  });

  // Animated styles for the edit overlay + card
  const editOverlayAnimatedStyle = useAnimatedStyle(() => ({
    opacity: editOpacity.value,
  }));

  const editCardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      {translateY: editTranslateY.value},
      {scale: editScale.value},
    ],
  }));

  const handleToggle = useCallback(
    (id: number) => dispatch(toggleTodo({id})),
    [dispatch],
  );

  const handleDelete = useCallback(
    (id: number) => dispatch(deleteTodo({id})),
    [dispatch],
  );

  const handleEditPress = useCallback((item: TodoItemModel) => {
    setEditingId(item.id);
    setEditingText(item.title);
  }, []);

  const closeEditWithAnimation = useCallback(() => {
    editOpacity.value = withTiming(0, {duration: 180});
    editTranslateY.value = withTiming(10, {duration: 180});
    editScale.value = withTiming(0.97, {duration: 180});

    setTimeout(() => {
      setEditingId(null);
      setEditingText('');
    }, 180);
  }, [editOpacity, editTranslateY, editScale]);

  const handleSaveEdit = useCallback(() => {
    if (editingId !== null && editingText.trim().length > 0) {
      dispatch(updateTodo({id: editingId, title: editingText.trim()}));
    }
    closeEditWithAnimation();
  }, [dispatch, editingId, editingText, closeEditWithAnimation]);

  const handleCancelEdit = useCallback(() => {
    closeEditWithAnimation();
  }, [closeEditWithAnimation]);

  const handleLoadMore = useCallback(
    () => setVisibleCount(prev => prev + PAGE_SIZE),
    [],
  );

  const renderItem = useCallback(
    ({item, index}: {item: TodoItemModel; index: number}) => (
      <TodoItem
        item={item}
        index={index}
        scrollY={scrollY}
        ITEM_HEIGHT={ITEM_HEIGHT}
        screenHeight={SCREEN_HEIGHT}
        onToggle={() => handleToggle(item.id)}
        onDelete={() => handleDelete(item.id)}
        onEditPress={() => handleEditPress(item)}
      />
    ),
    [handleToggle, handleDelete, handleEditPress, scrollY],
  );

  const keyExtractor = useCallback(
    (item: TodoItemModel) => item.id.toString(),
    [],
  );

  const ListHeaderComponent = useMemo(
    () => <View style={{height: HEADER_HEIGHT, opacity: 0}} />,
    [],
  );

  return (
    <View style={styles.container}>
      {/* Animated Header */}
      <Animated.View style={headerAnimatedStyle}>
        {/* Top Stats Row */}
        <View style={styles.headerTopRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{totalCount}</Text>
            <Text style={styles.statCaption}>Total</Text>
          </View>

          <View style={styles.statSeparator} />

          <View style={styles.statItem}>
            <Text style={[styles.statNumber, styles.statActive]}>
              {activeCount}
            </Text>
            <Text style={[styles.statCaption, styles.statActiveLabel]}>
              Active
            </Text>
          </View>

          <View style={styles.statSeparator} />

          <View style={styles.statItem}>
            <Text style={[styles.statNumber, styles.statDone]}>
              {completedCount}
            </Text>
            <Text style={[styles.statCaption, styles.statDoneLabel]}>
              Done
            </Text>
          </View>
        </View>

        {/* Divider */}
        <View style={styles.headerDivider} />

        {/* Controls Row */}
        <View style={styles.headerBottomRow}>
          {/* SORT */}
          <View style={styles.controlBlock}>
            <Text style={styles.controlTitle}>SORT</Text>
            <View style={styles.segmentGroup}>
              <TouchableOpacity
                style={[
                  styles.segmentBtn,
                  sortMode === 'ID' && styles.segmentActive,
                ]}
                onPress={() => setSortMode('ID')}>
                <Text
                  style={[
                    styles.segmentBtnText,
                    sortMode === 'ID' && styles.segmentBtnTextActive,
                  ]}>
                  ID
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.segmentBtn,
                  sortMode === 'RECENT' && styles.segmentActive,
                ]}
                onPress={() => setSortMode('RECENT')}>
                <Text
                  style={[
                    styles.segmentBtnText,
                    sortMode === 'RECENT' && styles.segmentBtnTextActive,
                  ]}>
                  RECENT
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* FILTER */}
          <View style={styles.controlBlock}>
            <Text style={styles.controlTitle}>FILTER</Text>
            <View style={styles.segmentGroup}>
              <TouchableOpacity
                style={[
                  styles.segmentBtn,
                  filterMode === 'ALL' && styles.segmentActive,
                ]}
                onPress={() => setFilterMode('ALL')}>
                <Text
                  style={[
                    styles.segmentBtnText,
                    filterMode === 'ALL' && styles.segmentBtnTextActive,
                  ]}>
                  ALL
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.segmentBtn,
                  filterMode === 'ACTIVE' && styles.segmentActive,
                ]}
                onPress={() => setFilterMode('ACTIVE')}>
                <Text
                  style={[
                    styles.segmentBtnText,
                    filterMode === 'ACTIVE' && styles.segmentBtnTextActive,
                  ]}>
                  ACTIVE
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.segmentBtn,
                  filterMode === 'DONE' && styles.segmentActive,
                ]}
                onPress={() => setFilterMode('DONE')}>
                <Text
                  style={[
                    styles.segmentBtnText,
                    filterMode === 'DONE' && styles.segmentBtnTextActive,
                  ]}>
                  DONE
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Animated.View>

      {/* Content */}
      {loading && (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#FFF" />
          <Text style={styles.loadingText}>Loading todos...</Text>
        </View>
      )}

      {error && !loading && (
        <View style={styles.center}>
          <Text style={styles.errorText}>Error: {error}</Text>
        </View>
      )}

      {!loading && !error && (
        <AnimatedFlatList
          data={displayedTodos}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.6}
          contentContainerStyle={styles.listContent}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews
          windowSize={7}
          initialNumToRender={10}
          ListHeaderComponent={ListHeaderComponent}
          scrollEnabled={editingId === null}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>No todos yet.</Text>
            </View>
          }
        />
      )}

      {/* Animated Edit Overlay */}
      {editingId !== null && (
        <Animated.View
          style={[styles.editOverlay, editOverlayAnimatedStyle]}>
          <Animated.View
            style={[styles.editContainer, editCardAnimatedStyle]}>
            <View style={styles.editHeader}>
              <Text style={styles.editTitle}>Edit Todo</Text>
              <TouchableOpacity
                onPress={handleCancelEdit}
                style={styles.closeButton}>
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.editInput}
              placeholder="Update todo title..."
              placeholderTextColor="#555"
              value={editingText}
              onChangeText={setEditingText}
              autoFocus
              selectionColor="#FFF"
              multiline
            />
            <View style={styles.editButtons}>
              <TouchableOpacity
                style={[
                  styles.editButton,
                  styles.editSave,
                  !editingText.trim() && styles.editDisabled,
                ]}
                onPress={handleSaveEdit}
                disabled={!editingText.trim()}>
                <Text
                  style={[
                    styles.editButtonText,
                    styles.saveButtonText,
                    !editingText.trim() && styles.saveButtonTextDisabled,
                  ]}>
                  Save Changes
                </Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </Animated.View>
      )}
    </View>
  );
};

export default MainScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  addButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#000',
  },
  addButtonText: {
    fontSize: 24,
    fontWeight: '300',
    marginTop: -2,
  },

  // ===== New, more aesthetic header =====
  headerTopRow: {
    height: 55,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: 10,
    backgroundColor: '#000',
  },
  statItem: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 70,
  },
  statNumber: {
    color: '#fff',
    fontSize: 22,
    fontFamily: 'Raleway-Bold',
    letterSpacing: 0.5,
  },
  statCaption: {
    color: '#888',
    fontSize: 10,
    letterSpacing: 1,
    marginTop: 2,
    fontFamily: 'Raleway-Medium',
    textTransform: 'uppercase',
  },
  statActive: {
    color: '#fff',
  },
  statActiveLabel: {
    color: '#ccc',
  },
  statDone: {
    color: '#bbb',
  },
  statDoneLabel: {
    color: '#666',
  },
  statSeparator: {
    width: 1,
    height: '60%',
    backgroundColor: '#222',
    opacity: 0.7,
  },
  headerDivider: {
    height: 1,
    backgroundColor: '#111',
    width: '94%',
    alignSelf: 'center',
    marginVertical: 2,
    opacity: 0.8,
  },
  headerBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 16,
    paddingTop: 8,
    backgroundColor: '#000',
    height: 45,
    marginBottom: 25
  },
  controlBlock: {
    flexDirection: 'column',
    justifyContent: 'center',
  },
  controlTitle: {
    color: '#777',
    fontSize: 9,
    fontFamily: 'Raleway-Bold',
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  segmentGroup: {
    flexDirection: 'row',
    backgroundColor: '#111',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#222',
    overflow: 'hidden',
  },
  segmentBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  segmentBtnText: {
    color: '#999',
    fontSize: 11,
    fontFamily: 'Raleway-Medium',
  },
  segmentActive: {
    backgroundColor: '#fff',
  },
  segmentBtnTextActive: {
    color: '#000',
    fontFamily: 'Raleway-Bold',
  },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: HEADER_HEIGHT,
  },
  loadingText: {
    color: '#AAA',
    marginTop: 12,
    fontFamily: 'Raleway-Regular',
    fontSize: 14,
  },
  errorText: {
    color: '#FF5555',
    fontSize: 14,
    fontFamily: 'Raleway-Regular',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  emptyText: {
    color: '#888',
    fontSize: 14,
    fontFamily: 'Raleway-Regular',
    fontStyle: 'italic',
  },
  listContent: {
    paddingBottom: 48,
    paddingTop: 40,
  },
  editOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
    marginBottom: 220,
  },
  editContainer: {
    width: '88%',
    maxWidth: 420,
    backgroundColor: '#070505ff',
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2A2A2A',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.5,
    shadowRadius: 24,
    elevation: 10,
  },
  editHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  editTitle: {
    color: '#FFF',
    fontSize: 20,
    fontFamily: 'Raleway-Bold',
    letterSpacing: 0.5,
  },
  closeButton: {
    width: 28,
    height: 28,
    borderRadius: 16,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  closeButtonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: '700',
  },
  editInput: {
    backgroundColor: '#1A1A1A',
    color: '#FFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2A2A2A',
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 20,
    fontFamily: 'Raleway-Regular',
    fontSize: 15,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  editButtons: {
    width: '70%',
    alignSelf: 'center',
  },
  editButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 10,
    minWidth: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editCancel: {
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  editSave: {
    backgroundColor: '#FFF',
  },
  editDisabled: {
    backgroundColor: '#2A2A2A',
    opacity: 0.5,
  },
  editButtonText: {
    color: '#AAA',
    fontSize: 14,
    fontFamily: 'Raleway-Bold',
    letterSpacing: 0.5,
  },
  saveButtonText: {
    color: '#000',
  },
  saveButtonTextDisabled: {
    color: '#555',
  },
});
