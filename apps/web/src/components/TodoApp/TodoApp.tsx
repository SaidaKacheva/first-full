'use client';

import { LOAD_STATUS, useTodos } from './common/useTodos';
import { TodoForm } from './components/TodoForm/TodoForm';
import { TodoItem } from './components/TodoItem/TodoItem';
import styles from './TodoApp.module.scss';

export function TodoApp() {
  const { todos, status, error, reload, addTodo, toggleTodo, removeTodo } = useTodos();

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <h1 className={styles.title}>Todos</h1>

        <TodoForm onSubmit={addTodo} />

        {status === LOAD_STATUS.Loading && <p className={styles.muted}>Loading…</p>}

        {status === LOAD_STATUS.Error && (
          <div className={styles.errorState} role="alert">
            <p>{error}</p>
            <button type="button" className={styles.retryButton} onClick={reload}>
              Try again
            </button>
          </div>
        )}

        {status === LOAD_STATUS.Ready && (
          <>
            {error && (
              <p className={styles.inlineError} role="alert">
                {error}
              </p>
            )}
            {todos.length === 0 ? (
              <p className={styles.muted}>Nothing to do yet.</p>
            ) : (
              <ul className={styles.list} aria-label="Todo list">
                {todos.map((todo) => (
                  <TodoItem
                    key={todo.id}
                    todo={todo}
                    onToggle={(item) => void toggleTodo(item)}
                    onRemove={(id) => void removeTodo(id)}
                  />
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </main>
  );
}
