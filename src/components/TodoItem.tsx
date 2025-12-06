// TodoItem.tsx — Perfect center alignment fix
import React, { memo, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import Animated, {
  useAnimatedStyle,
  interpolate,
  Extrapolate,
  useSharedValue,
  withTiming,
  withDelay,
  Layout,
  FadeInUp,
  FadeOutDown,
} from 'react-native-reanimated';
import { TodoItemModel } from '../types/todo';
import { formatDateTime } from '../utils/date';

interface Props {
  item: TodoItemModel;
  index: number;
  scrollY: Animated.SharedValue<number>;
  ITEM_HEIGHT: number;
  screenHeight: number;
  onToggle: () => void;
  onDelete: () => void;
  onEditPress: () => void;
}

const FONT_FAMILIES = {
  title: 'Raleway-Regular',
  titleBold: 'Raleway-Bold',
  meta: 'Raleway-Light',
  checkboxTick: 'Raleway-Bold',
};

const TodoItem: React.FC<Props> = ({
  item,
  index,
  scrollY,
  ITEM_HEIGHT,
  screenHeight,
  onToggle,
  onDelete,
  onEditPress,
}) => {
  const mounted = useSharedValue(0);

  useEffect(() => {
    mounted.value = withDelay(
      (index % 12) * 28,
      withTiming(1, { duration: 260 }),
    );
  }, [index, mounted]);

  const animatedStyle = useAnimatedStyle(() => {
    // FIXED: Real center of the item in scroll space
    const itemCenterY = index * ITEM_HEIGHT + ITEM_HEIGHT / 0.5;

    // FIXED: Use exact screen center (removed the -ITEM_HEIGHT offset)
    const virtualCenterY = scrollY.value + screenHeight / 4;

    // Distance from item center to screen center
    const distance = itemCenterY - virtualCenterY;
    
    // Normalized distance in "card units"
    const d = distance / ITEM_HEIGHT;

    // FIXED: Unified interpolation ranges for consistent behavior
    // Smooth vertical translation - minimal movement near center
    const translateY = interpolate(
      d,
      [-4, -2, -0.5, 0, 0.5, 2, 4],
      [-16, -8, -2, 0, 2, 8, 16],
      Extrapolate.CLAMP,
    );

    // FIXED: Scale with matching distance ranges
    const scale = interpolate(
      Math.abs(d),
      [0, 0.5, 1.5, 3.0],
      [1.06, 1.03, 0.98, 0.94],
      Extrapolate.CLAMP,
    );

    // Mount animation: slide in from below
    const mountOffset = interpolate(
      mounted.value,
      [0, 1],
      [12, 0],
      Extrapolate.CLAMP,
    );

    // Opacity based on distance
    const opacityBase = interpolate(
      Math.abs(d),
      [0, 1.8, 4],
      [1, 0.92, 0.82],
      Extrapolate.CLAMP,
    );

    const opacity = opacityBase * mounted.value;

    // Stack depth
    const zIndex = 2000 - Math.round(Math.abs(distance) * 10);
    const elevation =
      Platform.OS === 'android'
        ? Math.max(0, Math.round((2000 - Math.abs(distance)) / 120))
        : undefined;

    return {
      transform: [
        { translateY: translateY + mountOffset },
        { scale },
      ],
      opacity,
      zIndex,
      elevation,
    };
  }, [index, ITEM_HEIGHT, screenHeight, scrollY]);

  return (
    <Animated.View
      layout={Layout.springify()}
      entering={FadeInUp.duration(240)}
      exiting={FadeOutDown.duration(180)}
      style={[styles.container, animatedStyle]}
    >
      {/* Checkbox */}
      <TouchableOpacity onPress={onToggle} style={styles.checkboxContainer}>
        <View style={[styles.checkbox, item.completed && styles.checkboxDone]}>
          {item.completed && (
            <View style={styles.checkboxInner}>
              <Text style={styles.checkboxTick}>✓</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>

      {/* Content */}
      <View style={styles.content}>
        <Text
          style={[styles.title, item.completed && styles.titleDone]}
          numberOfLines={2}
        >
          {item.title}
        </Text>
        <View style={styles.metaContainer}>
          <Text style={styles.meta}>
            Created: {formatDateTime(item.createdAt)}
          </Text>
          <Text style={styles.meta}>
            Updated: {formatDateTime(item.updatedAt)}
          </Text>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          onPress={onEditPress}
          style={styles.actionBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.editText}>✎</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onDelete}
          style={styles.actionBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.deleteText}>✕</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: 14,
    marginVertical: -6,
    marginHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#0A0A0A',
    borderWidth: 0.5,
    borderColor: '#2A2A2A',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    alignItems: 'center',
    elevation: 3,
  },
  checkboxContainer: {
    paddingRight: 12,
    justifyContent: 'center',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#FFF',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxDone: {
    backgroundColor: '#FFF',
    borderColor: '#FFF',
  },
  checkboxInner: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxTick: {
    color: '#000',
    fontSize: 14,
    fontFamily: FONT_FAMILIES.checkboxTick,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    paddingRight: 12,
  },
  title: {
    color: '#FFF',
    fontSize: 15,
    fontFamily: FONT_FAMILIES.title,
    lineHeight: 20,
    letterSpacing: 0.2,
  },
  titleDone: {
    textDecorationLine: 'line-through',
    fontFamily: 'Raleway-Italic',
    color: '#888',
    fontSize: 15,
  },
  metaContainer: {
    marginTop: 6,
  },
  meta: {
    color: '#666',
    fontSize: 10.5,
    fontFamily: FONT_FAMILIES.meta,
    letterSpacing: 0.3,
  },
  actions: {
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    paddingLeft: 4,
  },
  actionBtn: {
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 6,
    marginBottom: 4,
  },
  editText: {
    color: '#AAA',
    fontSize: 15,
    fontFamily: FONT_FAMILIES.title,
  },
  deleteText: {
    color: '#888',
    fontSize: 16,
    fontFamily: FONT_FAMILIES.title,
  },
});

export default memo(TodoItem);