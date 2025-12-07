import React, { memo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  interpolate,
  Extrapolate,
  runOnJS,
  withSequence,
  cancelAnimation,
  Layout,
  FadeInUp,
  FadeOutDown,
  SharedValue,
} from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/Ionicons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { TodoItemModel } from '../types/todo';
import { formatReadableDateTime, useTimeAgo } from '../utils/date';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const ITEM_HEIGHT = 125;
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.35;
const OVERLAP_OFFSET = -16;
interface Props {
  item: TodoItemModel;
  onToggle: () => void;
  onDelete: () => void;
  onEditPress: () => void;
  index: number;
  scrollY: SharedValue<number>;
  isDeleting?: boolean;
}

const TodoItem: React.FC<Props> = ({
  item,
  onToggle,
  onDelete,
  onEditPress,
  index,
  scrollY,
  isDeleting = false,
}) => {
  const translateX = useSharedValue(0);
  const deleteScale = useSharedValue(1);
  const deleteOpacity = useSharedValue(1);
  const rotation = useSharedValue(0);
  const checkboxScale = useSharedValue(1);

  const deleteTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    checkboxScale.value = withSequence(
      withSpring(1.2, { damping: 12, stiffness: 180 }),
      withSpring(1, { damping: 14, stiffness: 140 }),
    );
  }, [item.completed]);

  useEffect(() => {
    if (isDeleting) {
      translateX.value = withTiming(-SCREEN_WIDTH * 1.2, { duration: 400 });
      deleteScale.value = withTiming(0.6, { duration: 400 });
      deleteOpacity.value = withTiming(0, { duration: 400 });
      rotation.value = withTiming(-15, { duration: 400 });
    }
  }, [isDeleting]);

  useEffect(() => {
    return () => {
      if (deleteTimeoutRef.current) {
        clearTimeout(deleteTimeoutRef.current);
      }
      cancelAnimation(translateX);
      cancelAnimation(rotation);
    };
  }, []);

  const panGesture = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .failOffsetY([-15, 15])
    .onUpdate(event => {
      translateX.value = event.translationX;

      if (event.translationX > SWIPE_THRESHOLD) {
        rotation.value = 3;
      } else if (event.translationX < -SWIPE_THRESHOLD) {
        rotation.value = -3;
      } else {
        rotation.value = 0;
      }
    })
    .onEnd(() => {
      const shouldDelete = translateX.value > SWIPE_THRESHOLD;
      const shouldEdit = translateX.value < -SWIPE_THRESHOLD;

      if (shouldDelete) {
        translateX.value = withTiming(SCREEN_WIDTH * 1.2, { duration: 300 });
        deleteOpacity.value = withTiming(0, { duration: 300 });
        rotation.value = withTiming(12, { duration: 300 });
        deleteScale.value = withTiming(0.7, { duration: 300 });

        deleteTimeoutRef.current = setTimeout(() => {
          runOnJS(onDelete)();
        }, 300);
      } else if (shouldEdit) {
        runOnJS(onEditPress)();
        translateX.value = withSpring(0, { damping: 22, stiffness: 170 });
        rotation.value = withSpring(0, { damping: 22, stiffness: 170 });
      } else {
        translateX.value = withSpring(0, { damping: 22, stiffness: 170 });
        rotation.value = withSpring(0, { damping: 22, stiffness: 170 });
      }
    });

  const animatedCardStyle = useAnimatedStyle(() => ({
    opacity: deleteOpacity.value,
    transform: [
      { translateX: translateX.value },
      { scale: deleteScale.value },
      { rotateZ: `${rotation.value}deg` },
    ],
  }));

  const deleteIndicatorStyle = useAnimatedStyle(() => {
    const isVisible = translateX.value > 20;
    const progress = interpolate(
      translateX.value,
      [20, SWIPE_THRESHOLD],
      [0, 1],
      Extrapolate.CLAMP,
    );

    return {
      opacity: isVisible ? progress : 0,
      transform: [{ scale: isVisible ? 1 : 0.9 }],
    };
  });

  const editIndicatorStyle = useAnimatedStyle(() => {
    const isVisible = translateX.value < -20;
    const progress = interpolate(
      translateX.value,
      [-SWIPE_THRESHOLD, -20],
      [1, 0],
      Extrapolate.CLAMP,
    );

    return {
      opacity: isVisible ? progress : 0,
      transform: [{ scale: isVisible ? 1 : 0.9 }],
    };
  });

  const checkboxAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkboxScale.value }],
  }));

  const updatedAgo = useTimeAgo(item.updatedAt);
  const createdLabel = formatReadableDateTime(item.createdAt);
  const shouldShowUpdated = item.updatedAt !== item.createdAt;

  return (
    <Animated.View
      layout={Layout.springify()}
      entering={FadeInUp.duration(240)}
      exiting={FadeOutDown.duration(180)}
    >
      <GestureDetector gesture={panGesture}>
        <View style={styles.rowContainer}>
          {/* Underlay */}
          <View style={styles.underlayContainer}>
            <Animated.View style={[styles.leftAction, deleteIndicatorStyle]}>
              <View style={styles.actionContent}>
                <Icon name="trash-outline" size={38} color="#FFFFFF" />
              </View>
            </Animated.View>

            <Animated.View style={[styles.rightAction, editIndicatorStyle]}>
              <View style={styles.actionContent}>
                <Icon name="create-outline" size={38} color="white" />
              </View>
            </Animated.View>
          </View>

          {/* Foreground card */}
          <Animated.View style={[styles.container, animatedCardStyle]}>
            <View style={styles.card}>
              <TouchableOpacity
                onPress={onToggle}
                style={styles.checkboxContainer}
                activeOpacity={0.7}
              >
                <Animated.View
                  style={[
                    styles.checkbox,
                    item.completed && styles.checkboxDone,
                    checkboxAnimStyle,
                  ]}
                >
                  {item.completed && (
                    <View style={styles.checkboxInner}>
                      <Text style={styles.checkboxTick}>✓</Text>
                    </View>
                  )}
                </Animated.View>
              </TouchableOpacity>

              <View style={styles.content}>
                <Text
                  style={[styles.title, item.completed && styles.titleDone]}
                  numberOfLines={2}
                >
                  {item.title}
                </Text>

                <View style={styles.metaContainer}>
                  <View style={styles.metaRow}>
                    <View style={styles.metaDot} />
                    <Text style={styles.metaLabel}>Created</Text>
                    <Text style={styles.metaValue}>{createdLabel}</Text>
                  </View>

                  {shouldShowUpdated && (
                    <View style={styles.metaRow}>
                      <View style={styles.metaDot} />
                      <Text style={styles.metaLabel}>Updated</Text>
                      <Text style={styles.metaValue}>{updatedAgo}</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
          </Animated.View>
        </View>
      </GestureDetector>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  rowContainer: {
    marginBottom: OVERLAP_OFFSET,
    paddingHorizontal: 16,
    height: ITEM_HEIGHT,
    justifyContent: 'center',
  },
  underlayContainer: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  leftAction: {
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  rightAction: {
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  actionContent: {
    alignItems: 'center',
    gap: 4,
  },
  container: {
    flex: 1,
  },
  card: {
    flexDirection: 'row',
    padding: 18,
    borderRadius: 20,
    backgroundColor: '#0A0A0A',
    borderWidth: 1,
    borderColor: '#1F1F1F',
    minHeight: ITEM_HEIGHT,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 20,
    shadowOpacity: 0.6,
    elevation: 8,
  },
  checkboxContainer: {
    paddingRight: 16,
    justifyContent: 'center',
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#3A3A3A',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  checkboxDone: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  checkboxInner: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxTick: {
    color: '#000000',
    fontWeight: '900',
    fontSize: 18,
    marginTop: -2,
  },
  content: {
    flex: 1,
    gap: 8,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'Raleway-Bold',
    lineHeight: 22,
    letterSpacing: 0.2,
  },
  titleDone: {
    color: '#4A4A4A',
    textDecorationLine: 'line-through',
    textDecorationColor: '#4A4A4A',
  },
  metaContainer: {
    gap: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#3A3A3A',
  },
  metaLabel: {
    color: '#5A5A5A',
    fontSize: 10,
    fontFamily: 'Raleway-SemiBold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    minWidth: 52,
  },
  metaValue: {
    color: '#7A7A7A',
    fontSize: 10,
    fontFamily: 'Raleway-Regular',
    letterSpacing: 0.3,
  },
});

const arePropsEqual = (prevProps: Props, nextProps: Props) => {
  return (
    prevProps.item.id === nextProps.item.id &&
    prevProps.item.completed === nextProps.item.completed &&
    prevProps.item.title === nextProps.item.title &&
    prevProps.item.updatedAt === nextProps.item.updatedAt &&
    prevProps.isDeleting === nextProps.isDeleting
  );
};

export default memo(TodoItem, arePropsEqual);