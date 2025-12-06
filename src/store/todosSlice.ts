  
import {createAsyncThunk, createSlice, PayloadAction} from '@reduxjs/toolkit';
import {TodoItemModel} from '../types/todo';

export interface TodosState {
  items: TodoItemModel[];
  loading: boolean;
  error?: string | null;
  nextId: number; // local id generator for new items
}

const initialState: TodosState = {
  items: [],
  loading: false,
  error: null,
  nextId: 10000, // large number to avoid collisions with API ids
};

// Async thunk to fetch todos on app load
export const fetchTodos = createAsyncThunk<TodoItemModel[]>(
  'todos/fetchTodos',
  async () => {
    const res = await fetch('https://jsonplaceholder.typicode.com/todos');
    const data: {id: number; title: string; completed: boolean}[] =
      await res.json();

    const now = new Date().toISOString();

    // Map API model to our internal model with timestamps
    return data.map(todo => ({
      id: todo.id,
      title: todo.title,
      completed: todo.completed,
      createdAt: now,
      updatedAt: now,
    }));
  },
);

interface AddTodoPayload {
  title: string;
}

interface UpdateTodoPayload {
  id: number;
  title: string;
}

interface ToggleTodoPayload {
  id: number;
}

interface DeleteTodoPayload {
  id: number;
}

const todosSlice = createSlice({
  name: 'todos',
  initialState,
  reducers: {
    addTodo(state, action: PayloadAction<AddTodoPayload>) {
      const now = new Date().toISOString();
      state.items.unshift({
        id: state.nextId++,
        title: action.payload.title,
        completed: false,
        createdAt: now,
        updatedAt: now,
      });
    },
    toggleTodo(state, action: PayloadAction<ToggleTodoPayload>) {
      const todo = state.items.find(t => t.id === action.payload.id);
      if (todo) {
        todo.completed = !todo.completed;
        todo.updatedAt = new Date().toISOString();
      }
    },
    deleteTodo(state, action: PayloadAction<DeleteTodoPayload>) {
      state.items = state.items.filter(t => t.id !== action.payload.id);
    },
    updateTodo(state, action: PayloadAction<UpdateTodoPayload>) {
      const todo = state.items.find(t => t.id === action.payload.id);
      if (todo) {
        todo.title = action.payload.title;
        todo.updatedAt = new Date().toISOString();
      }
    },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchTodos.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(
        fetchTodos.fulfilled,
        (state, action: PayloadAction<TodoItemModel[]>) => {
          state.loading = false;
          state.items = action.payload;
          // nextId should be greater than max fetched id
          const maxId =
            action.payload.reduce((max, t) => Math.max(max, t.id), 0) || 0;
          state.nextId = maxId + 1;
        },
      )
      .addCase(fetchTodos.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'Failed to load todos';
      });
  },
});

export const {addTodo, toggleTodo, deleteTodo, updateTodo} =
  todosSlice.actions;

export default todosSlice.reducer;
