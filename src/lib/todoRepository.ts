import type { Todo } from "@/types/todo";

const DB_PATH = "sqlite:todos.db";
const LOCAL_STORAGE_KEY = "todo_app_items_v1";

interface TodoRow {
  id: number;
  title: string;
  completed: number;
  created_at: string;
}

function isTauriEnvironment(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

async function getDatabase() {
  const { default: Database } = await import("@tauri-apps/plugin-sql");
  return Database.load(DB_PATH);
}

function readLocalTodos(): Todo[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Todo[];
  } catch {
    return [];
  }
}

function writeLocalTodos(todos: Todo[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(todos));
}

function mapRowToTodo(row: TodoRow): Todo {
  return {
    id: row.id,
    title: row.title,
    completed: Boolean(row.completed),
    createdAt: row.created_at,
  };
}

export async function listTodos(): Promise<Todo[]> {
  if (!isTauriEnvironment()) {
    return readLocalTodos();
  }

  const db = await getDatabase();
  const rows = await db.select<TodoRow[]>(
    "SELECT id, title, completed, created_at FROM todos ORDER BY id DESC"
  );
  return rows.map(mapRowToTodo);
}

export async function createTodo(rawTitle: string): Promise<Todo> {
  const title = rawTitle.trim();
  if (!title) {
    throw new Error("할일 내용을 입력해 주세요.");
  }

  if (!isTauriEnvironment()) {
    const todos = readLocalTodos();
    const nextId = todos.length > 0 ? Math.max(...todos.map((t) => t.id)) + 1 : 1;
    const newTodo: Todo = {
      id: nextId,
      title,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    writeLocalTodos([newTodo, ...todos]);
    return newTodo;
  }

  const db = await getDatabase();
  const result = await db.execute("INSERT INTO todos (title, completed) VALUES ($1, 0)", [
    title,
  ]);
  const insertedId = Number(result.lastInsertId);
  const rows = await db.select<TodoRow[]>(
    "SELECT id, title, completed, created_at FROM todos WHERE id = $1",
    [insertedId]
  );
  return mapRowToTodo(rows[0]);
}

export async function toggleTodo(id: number, completed: boolean): Promise<void> {
  if (!isTauriEnvironment()) {
    const todos = readLocalTodos().map((todo) =>
      todo.id === id ? { ...todo, completed } : todo
    );
    writeLocalTodos(todos);
    return;
  }

  const db = await getDatabase();
  await db.execute("UPDATE todos SET completed = $1 WHERE id = $2", [
    completed ? 1 : 0,
    id,
  ]);
}

export async function updateTodoTitle(id: number, rawTitle: string): Promise<void> {
  const title = rawTitle.trim();
  if (!title) {
    throw new Error("할일 내용을 비워둘 수 없습니다.");
  }

  if (!isTauriEnvironment()) {
    const todos = readLocalTodos().map((todo) =>
      todo.id === id ? { ...todo, title } : todo
    );
    writeLocalTodos(todos);
    return;
  }

  const db = await getDatabase();
  await db.execute("UPDATE todos SET title = $1 WHERE id = $2", [title, id]);
}

export async function deleteTodo(id: number): Promise<void> {
  if (!isTauriEnvironment()) {
    const todos = readLocalTodos().filter((todo) => todo.id !== id);
    writeLocalTodos(todos);
    return;
  }

  const db = await getDatabase();
  await db.execute("DELETE FROM todos WHERE id = $1", [id]);
}

export async function clearCompletedTodos(): Promise<void> {
  if (!isTauriEnvironment()) {
    const todos = readLocalTodos().filter((todo) => !todo.completed);
    writeLocalTodos(todos);
    return;
  }

  const db = await getDatabase();
  await db.execute("DELETE FROM todos WHERE completed = 1");
}
