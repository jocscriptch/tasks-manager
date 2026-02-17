"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { TaskFilters, Status } from "./TaskFilters";
import { TaskCard } from "./TaskCard";
import { TaskForm, Task } from "./TaskForm";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { getTasks } from "@/actions/tasks/get-task";
import { deleteTask } from "@/actions/tasks/delete-task";
import toast from "react-hot-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface TaskListProps {
  initialTasks?: Task[];
}

export function TaskList({ initialTasks = [] }: TaskListProps) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");

  // Modal states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Delete confirmation state
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);

  const observer = useRef<IntersectionObserver | null>(null);
  const lastTaskElementRef = useCallback(
    (node: HTMLDivElement) => {
      if (loading) return;
      if (observer.current) observer.current.disconnect();
      observer.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore) {
          setPage((prevPage) => prevPage + 1);
        }
      });
      if (node) observer.current.observe(node);
    },
    [loading, hasMore],
  );

  const fetchTasks = async (reset = false) => {
    setLoading(true);
    const currentPage = reset ? 1 : page;

    try {
      const { data, hasMore: more } = await getTasks({
        page: currentPage,
        limit: 10,
        search,
        status,
        priority,
      });

      if (reset) {
        setTasks(data as any as Task[]);
        setPage(1);
      } else {
        setTasks((prev) => {
          const merged = [...prev, ...(data as any as Task[])];
          // Deduplicar por id para evitar keys duplicados
          const unique = Array.from(
            new Map(merged.map((t) => [t.id, t])).values(),
          );
          return unique;
        });
      }
      setHasMore(more);
    } catch (error) {
      console.error("Error fetching tasks:", error);
      toast.error("Error al cargar tareas");
    } finally {
      setLoading(false);
    }
  };

  // Effect for filter changes
  useEffect(() => {
    fetchTasks(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status, priority]);

  // Effect for pagination (only if not resetting/filtering)
  useEffect(() => {
    if (page > 1) {
      fetchTasks(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleCreate = () => {
    setEditingTask(null);
    setIsFormOpen(true);
  };

  const handleEdit = (task: Task) => {
    setEditingTask(task);
    setIsFormOpen(true);
  };

  const handleDelete = (task: Task) => {
    setTaskToDelete(task);
    setIsDeleteOpen(true);
  };

  const confirmDelete = async () => {
    if (!taskToDelete) return;

    const result = await deleteTask(taskToDelete.id);
    if (result.success) {
      toast.success("Tarea eliminada correctamente");
      setTasks((prev) => prev.filter((t) => t.id !== taskToDelete.id));
    } else {
      toast.error(result.error || "Error al eliminar la tarea");
    }

    setIsDeleteOpen(false);
    setTaskToDelete(null);
  };

  const handleSuccess = () => {
    fetchTasks(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <h2 className="text-2xl font-bold">Mis Tareas</h2>
        <Button onClick={handleCreate} className="w-full md:w-auto">
          <Plus className="mr-2 h-4 w-4" /> Nueva Tarea
        </Button>
      </div>

      <TaskFilters
        currentFilters={{ search, status, priority }}
        onSearchChange={setSearch}
        onStatusChange={setStatus}
        onPriorityChange={setPriority}
      />

      {tasks.length === 0 && !loading ? (
        <div className="text-center py-12 text-muted-foreground border border-dashed rounded-lg">
          No se encontraron tareas.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {tasks.map((task, index) => {
            if (tasks.length === index + 1) {
              return (
                <div ref={lastTaskElementRef} key={task.id}>
                  <TaskCard
                    task={task}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                </div>
              );
            } else {
              return (
                <div key={task.id}>
                  <TaskCard
                    task={task}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                </div>
              );
            }
          })}
        </div>
      )}

      {loading && (
        <div className="flex justify-center py-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      )}

      <TaskForm
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        task={editingTask}
        onSuccess={handleSuccess}
      />

      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás completamente seguro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Esto eliminará permanentemente
              la tarea "{taskToDelete?.title}" y su imagen asociada.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
