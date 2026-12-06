import {
  todoListSchema,
  todoSchema,
  type CreateTodoDto,
  type Todo,
  type UpdateTodoDto,
} from '@strainer/shared';

import { apiRequest } from './client';

export const todosApi = {
  list: (): Promise<Todo[]> => apiRequest('/todos', { schema: todoListSchema }),

  create: (data: CreateTodoDto): Promise<Todo> =>
    apiRequest('/todos', { method: 'POST', body: data, schema: todoSchema }),

  update: (id: string, data: UpdateTodoDto): Promise<Todo> =>
    apiRequest(`/todos/${id}`, { method: 'PATCH', body: data, schema: todoSchema }),

  remove: (id: string): Promise<void> => apiRequest(`/todos/${id}`, { method: 'DELETE' }),
};
