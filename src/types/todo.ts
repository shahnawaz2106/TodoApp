  
export type SortMode = 'ID' | 'RECENT';
export type FilterMode = 'ALL' | 'ACTIVE' | 'DONE';

export interface TodoItemModel {
  id: number;
  title: string;
  completed: boolean;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}
