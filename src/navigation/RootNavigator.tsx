  
import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import MainScreen from '../screens/MainScreen';
import AddTodoScreen from '../screens/AddTodoScreen';

export type RootStackParamList = {
  Main: undefined;
  AddTodo: undefined; // could also accept params for editing later
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const RootNavigator = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Main"
        screenOptions={{
          headerStyle: {backgroundColor: '#000'},
          headerTintColor: '#fff',
          contentStyle: {backgroundColor: '#000'},
        }}>
        <Stack.Screen
          name="Main"
          component={MainScreen}
          options={{title: 'TODOs'}}
        />
        <Stack.Screen
          name="AddTodo"
          component={AddTodoScreen}
          options={{title: 'Add TODO'}}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default RootNavigator;
