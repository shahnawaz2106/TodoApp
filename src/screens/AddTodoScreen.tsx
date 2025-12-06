import React, {useCallback, useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Keyboard,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
} from 'react-native-reanimated';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {RootStackParamList} from '../navigation/RootNavigator';
import {addTodo} from '../store/todosSlice';
import {useAppDispatch} from '../store';

type Props = NativeStackScreenProps<RootStackParamList, 'AddTodo'>;

const AddTodoScreen: React.FC<Props> = ({navigation}) => {
  const dispatch = useAppDispatch();
  const [title, setTitle] = useState('');

  // Animation values
  const containerOpacity = useSharedValue(0);
  const containerTranslateY = useSharedValue(30);
  const buttonScale = useSharedValue(1);
  const inputScale = useSharedValue(1);

  // Entrance animation
  useEffect(() => {
    containerOpacity.value = withTiming(1, {duration: 300});
    containerTranslateY.value = withSpring(0, {
      damping: 15,
      stiffness: 90,
    });
  }, []);

  const handleAdd = useCallback(() => {
    const trimmed = title.trim();
    if (!trimmed) {
      // Shake animation for empty input
      inputScale.value = withSequence(
        withTiming(1.05, {duration: 50}),
        withTiming(0.95, {duration: 50}),
        withTiming(1.05, {duration: 50}),
        withTiming(1, {duration: 50})
      );
      return;
    }

    // Success animation
    buttonScale.value = withSequence(
      withSpring(0.9, {damping: 10}),
      withSpring(1, {damping: 10})
    );

    // Dispatch and navigate back with animation
    dispatch(addTodo({title: trimmed}));
    
    // Animate out
    containerOpacity.value = withTiming(0, {duration: 200});
    containerTranslateY.value = withTiming(-30, {duration: 200});
    
    setTimeout(() => {
      setTitle('');
      navigation.goBack();
    }, 200);
  }, [dispatch, navigation, title]);

  // Animated styles
  const containerStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
    transform: [{translateY: containerTranslateY.value}],
  }));

  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{scale: buttonScale.value}],
  }));

  const inputStyle = useAnimatedStyle(() => ({
    transform: [{scale: inputScale.value}],
  }));

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.content, containerStyle]}>
        <View style={styles.header}>
          <Text style={styles.label}>New TODO</Text>
          <Text style={styles.subtitle}>What do you need to accomplish?</Text>
        </View>

        <Animated.View style={inputStyle}>
          <TextInput
            style={styles.input}
            placeholder="Enter your task..."
            placeholderTextColor="#555"
            value={title}
            onChangeText={setTitle}
            autoFocus
            multiline
            maxLength={200}
          />
        </Animated.View>

        <View style={styles.characterCount}>
          <Text style={styles.characterCountText}>
            {title.length}/200
          </Text>
        </View>

        <Animated.View style={buttonStyle}>
          <TouchableOpacity
            style={[styles.addBtn, !title.trim() && styles.addBtnDisabled]}
            onPress={handleAdd}
            disabled={!title.trim()}
            activeOpacity={0.8}>
            <Text
              style={[
                styles.addBtnText,
                !title.trim() && styles.addBtnTextDisabled,
              ]}>
              Add Todo
            </Text>
          </TouchableOpacity>
        </Animated.View>

        <TouchableOpacity
          style={styles.cancelBtn}
          onPress={() => {
            Keyboard.dismiss();
            containerOpacity.value = withTiming(0, {duration: 150});
            setTimeout(() => navigation.goBack(), 150);
          }}>
          <Text style={styles.cancelBtnText}>Cancel</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

export default AddTodoScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 32,
  },
  header: {
    marginBottom: 24,
  },
  label: {
    color: '#fff',
    fontSize: 28,
    marginBottom: 4,
    fontFamily: 'Raleway-Bold',
  },
  subtitle: {
    color: '#888',
    fontSize: 14,
    fontFamily: 'Raleway-Regular',
  },
  input: {
    backgroundColor: '#111',
    color: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#444',
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: 'Raleway-Regular',
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  characterCount: {
    alignItems: 'flex-end',
    marginTop: 8,
    marginBottom: 20,
  },
  characterCountText: {
    color: '#666',
    fontSize: 12,
    fontFamily: 'Raleway-Regular',
  },
  addBtn: {
    backgroundColor: '#fff',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#fff',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  addBtnDisabled: {
    backgroundColor: '#222',
    shadowOpacity: 0,
  },
  addBtnText: {
    color: '#000',
    fontSize: 17,
    fontWeight: '600',
    fontFamily: 'Raleway-Bold',
  },
  addBtnTextDisabled: {
    color: '#555',
  },
  cancelBtn: {
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  cancelBtnText: {
    color: '#888',
    fontSize: 15,
    fontFamily: 'Raleway-Regular',
  },
});