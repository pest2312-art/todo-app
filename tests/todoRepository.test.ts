import { beforeEach, describe, expect, it } from "vitest";
import {
  clearCompletedTodos,
  createTodo,
  deleteTodo,
  listTodos,
  toggleTodo,
  updateTodoTitle,
} from "@/lib/todoRepository";

describe("todoRepository (localStorage fallback)", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    const mockStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => {
        store.clear();
      },
      key: (index: number) => Array.from(store.keys())[index] ?? null,
      get length() {
        return store.size;
      },
    };
    Object.defineProperty(window, "localStorage", {
      value: mockStorage,
      configurable: true,
    });
  });

  it("creates and lists todos in newest-first order", async () => {
    await createTodo("우유 사기");
    await createTodo("책 읽기");

    const todos = await listTodos();
    expect(todos).toHaveLength(2);
    expect(todos[0].title).toBe("책 읽기");
    expect(todos[1].title).toBe("우유 사기");
    expect(todos[0].completed).toBe(false);
  });

  it("rejects blank todo titles", async () => {
    await expect(createTodo("   ")).rejects.toThrow("할일 내용을 입력해 주세요.");
  });

  it("toggles, updates, and deletes a todo", async () => {
    const item = await createTodo("운동하기");
    await toggleTodo(item.id, true);

    let todos = await listTodos();
    expect(todos[0].completed).toBe(true);

    await updateTodoTitle(item.id, "저녁 운동하기");
    todos = await listTodos();
    expect(todos[0].title).toBe("저녁 운동하기");

    await deleteTodo(item.id);
    todos = await listTodos();
    expect(todos).toHaveLength(0);
  });

  it("clears only completed todos", async () => {
    const first = await createTodo("첫 번째");
    const second = await createTodo("두 번째");
    await toggleTodo(first.id, true);

    await clearCompletedTodos();
    const todos = await listTodos();
    expect(todos).toHaveLength(1);
    expect(todos[0].id).toBe(second.id);
  });
});
