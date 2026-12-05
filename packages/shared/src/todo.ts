import { z } from 'zod';

export const TODO_TITLE_MAX_LENGTH = 200;

const todoTitleSchema = z
  .string()
  .trim()
  .min(1, 'Title is required')
  .max(TODO_TITLE_MAX_LENGTH, `Title must be at most ${TODO_TITLE_MAX_LENGTH} characters`);

export const todoSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  completed: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const todoListSchema = z.array(todoSchema);

export const createTodoSchema = z.object({
  title: todoTitleSchema,
});

export const updateTodoSchema = z
  .object({
    title: todoTitleSchema.optional(),
    completed: z.boolean().optional(),
  })
  .refine((value) => value.title !== undefined || value.completed !== undefined, {
    error: 'At least one field must be provided',
  });

export const todoIdParamsSchema = z.object({
  id: z.uuid(),
});

export type Todo = z.infer<typeof todoSchema>;
export type CreateTodoDto = z.infer<typeof createTodoSchema>;
export type UpdateTodoDto = z.infer<typeof updateTodoSchema>;
