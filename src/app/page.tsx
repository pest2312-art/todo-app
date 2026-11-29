"use client";

import { useEffect, useMemo, useState, FormEvent } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import type { Todo, TodoFilter } from "@/types/todo";
import {
  clearCompletedTodos,
  createTodo,
  deleteTodo,
  listTodos,
  toggleTodo,
  updateTodoTitle,
} from "@/lib/todoRepository";

const FILTER_LABELS: { key: TodoFilter; label: string }[] = [
  { key: "all", label: "전체" },
  { key: "active", label: "할 일" },
  { key: "completed", label: "완료" },
];

export default function HomePage() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [filter, setFilter] = useState<TodoFilter>("all");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function refreshTodos() {
    try {
      const items = await listTodos();
      setTodos(items);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "목록을 불러오지 못했습니다.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void refreshTodos();
  }, []);

  const filteredTodos = useMemo(() => {
    if (filter === "active") return todos.filter((todo) => !todo.completed);
    if (filter === "completed") return todos.filter((todo) => todo.completed);
    return todos;
  }, [todos, filter]);

  const activeCount = useMemo(
    () => todos.filter((todo) => !todo.completed).length,
    [todos]
  );

  const completedCount = todos.length - activeCount;

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;

    try {
      await createTodo(newTitle);
      setNewTitle("");
      await refreshTodos();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "할일을 추가하지 못했습니다.");
    }
  }

  async function handleToggle(todo: Todo) {
    try {
      await toggleTodo(todo.id, !todo.completed);
      await refreshTodos();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "상태를 바꾸지 못했습니다.");
    }
  }

  function startEditing(todo: Todo) {
    setEditingId(todo.id);
    setEditingTitle(todo.title);
  }

  function cancelEditing() {
    setEditingId(null);
    setEditingTitle("");
  }

  async function saveEditing(id: number) {
    if (!editingTitle.trim()) return;
    try {
      await updateTodoTitle(id, editingTitle);
      setEditingId(null);
      setEditingTitle("");
      await refreshTodos();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "내용을 수정하지 못했습니다.");
    }
  }

  async function handleDelete(id: number) {
    try {
      await deleteTodo(id);
      await refreshTodos();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "삭제하지 못했습니다.");
    }
  }

  async function handleClearCompleted() {
    try {
      await clearCompletedTodos();
      await refreshTodos();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "완료 항목을 비우지 못했습니다.");
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col px-4 py-10">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">오늘의 할일</h1>
        <p className="mt-1 text-sm text-slate-500">
          남은 할일 <span className="font-semibold text-blue-600">{activeCount}</span>개 · 완료{" "}
          <span className="font-semibold text-slate-700">{completedCount}</span>개
        </p>
      </header>

      <form onSubmit={handleAdd} className="mb-4 flex gap-2">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="새로운 할일을 입력하세요..."
          aria-label="새 할일 입력"
          className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
        <button
          type="submit"
          disabled={!newTitle.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          <Plus className="h-4 w-4" />
          추가
        </button>
      </form>

      {errorMessage && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
        >
          {errorMessage}
        </div>
      )}

      <div className="mb-4 flex items-center justify-between">
        <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
          {FILTER_LABELS.map(({ key, label }) => {
            const isSelected = filter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  isSelected
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {completedCount > 0 && (
          <button
            type="button"
            onClick={handleClearCompleted}
            className="text-xs font-medium text-slate-500 transition hover:text-red-600"
          >
            완료 항목 비우기
          </button>
        )}
      </div>

      <section className="flex-1 rounded-2xl border border-slate-200 bg-white shadow-sm">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-slate-400">할일을 불러오는 중...</div>
        ) : filteredTodos.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            {filter === "all"
              ? "아직 등록된 할일이 없습니다. 위에서 새 할일을 추가해 보세요!"
              : "해당 조건의 할일이 없습니다."}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filteredTodos.map((todo) => {
              const isEditing = editingId === todo.id;
              return (
                <li
                  key={todo.id}
                  className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-slate-50/70"
                >
                  <button
                    type="button"
                    onClick={() => handleToggle(todo)}
                    aria-label={todo.completed ? "완료 취소" : "완료 표시"}
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                      todo.completed
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-300 bg-white hover:border-blue-500"
                    }`}
                  >
                    {todo.completed && <Check className="h-3.5 w-3.5" />}
                  </button>

                  {isEditing ? (
                    <div className="flex flex-1 items-center gap-2">
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") void saveEditing(todo.id);
                          if (e.key === "Escape") cancelEditing();
                        }}
                        aria-label="할일 내용 수정"
                        autoFocus
                        className="flex-1 rounded-lg border border-blue-400 px-2.5 py-1 text-sm outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void saveEditing(todo.id)}
                        aria-label="수정 저장"
                        className="rounded-lg bg-blue-600 p-1.5 text-white hover:bg-blue-700"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={cancelEditing}
                        aria-label="수정 취소"
                        className="rounded-lg bg-slate-200 p-1.5 text-slate-600 hover:bg-slate-300"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span
                        className={`flex-1 text-sm ${
                          todo.completed ? "text-slate-400 line-through" : "text-slate-800"
                        }`}
                      >
                        {todo.title}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditing(todo)}
                          aria-label="수정"
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(todo.id)}
                          aria-label="삭제"
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
