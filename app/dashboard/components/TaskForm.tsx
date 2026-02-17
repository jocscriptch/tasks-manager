"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

import { Loader2 } from "lucide-react";
import * as z from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FileInput } from "@/components/FileInput";
import { toast } from "react-hot-toast";
import { Progress } from "@/components/ui/progress";
import imageCompression from "browser-image-compression";

export type Status = "todo" | "in-progress" | "review" | "done";

export interface Task {
  id: string;
  title: string;
  description: string;
  status: Status;
  priority: "low" | "medium" | "high";
  created_at: number;
  image: string | null;
}

interface TaskFormProps {
  isOpen: boolean;
  onClose: () => void;
  task: Task | null;
  onSuccess: () => void;
}

const taskSchema = z.object({
  title: z.string().min(1, "El título es requerido"),
  description: z.string().optional(),
  status: z.enum(["todo", "in-progress", "review", "done"] as const),
  priority: z.enum(["low", "medium", "high"] as const),
});

type TaskFormValues = z.infer<typeof taskSchema>;

export function TaskForm({ isOpen, onClose, task, onSuccess }: TaskFormProps) {
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: "",
      description: "",
      status: "todo",
      priority: "medium",
    },
  });

  useEffect(() => {
    if (task) {
      form.reset({
        title: task.title,
        description: task.description || "",
        status: task.status,
        priority: task.priority,
      });
      setSelectedFile(null);
      setRemoveImage(false);
    } else {
      form.reset({
        title: "",
        description: "",
        status: "todo",
        priority: "medium",
      });
      setSelectedFile(null);
      setRemoveImage(false);
    }
  }, [task, form, isOpen]);

  const onSubmit = async (data: TaskFormValues) => {
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("title", data.title);
      formData.append("description", data.description || "");
      formData.append("status", data.status);
      formData.append("priority", data.priority);

      if (selectedFile) {
        formData.append("image", selectedFile);
      }

      if (task) {
        formData.append("existingImage", task.image || "");
        if (removeImage) formData.append("removeImage", "true");
      }

      let result;
      if (task) {
        // Importación dinámica para evitar problemas de dependencias circulares si las hubiera, y consistencia
        const { updateTask } = await import("@/actions/tasks/update-task");
        result = await updateTask(task.id, formData);
      } else {
        const { createTask } = await import("@/actions/tasks/create-task");
        result = await createTask(formData);
      }

      if (result?.success) {
        onSuccess();
        onClose();
        toast.success(task ? "Tarea actualizada" : "Tarea creada");
      } else {
        toast.error(result?.error || "Error al guardar la tarea");
        console.error(result?.error);
      }
    } catch (error) {
      console.error("Error saving task:", error);
      toast.error("Error inesperado al guardar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="lg:w-xl md:w-full w-full max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{task ? "Editar Tarea" : "Nueva Tarea"}</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4 py-4"
          >
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Título</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="Título de la tarea"
                      disabled={loading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descripción</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Describe lo que hay que hacer..."
                      rows={3}
                      disabled={loading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Estado</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger disabled={loading}>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="todo">Pendiente</SelectItem>
                        <SelectItem value="in-progress">En curso</SelectItem>
                        <SelectItem value="review">En revisión</SelectItem>
                        <SelectItem value="done">Completado</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prioridad</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger disabled={loading}>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="low">Baja</SelectItem>
                        <SelectItem value="medium">Media</SelectItem>
                        <SelectItem value="high">Alta</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="space-y-4">
              <FileInput
                accept="image/*"
                multiple={false}
                onFilesSelected={async (files) => {
                  if (files.length > 0) {
                    const file = files[0];
                    setRemoveImage(false);

                    // Comprimir imagen
                    setCompressing(true);
                    setUploadProgress(0);

                    try {
                      const options = {
                        maxSizeMB: 0.5, // Max 500KB
                        maxWidthOrHeight: 1280, // Max width/height
                        useWebWorker: true,
                        onProgress: (progress: number) => {
                          setUploadProgress(progress);
                        },
                      };

                      const compressedFile = await imageCompression(
                        file,
                        options,
                      );

                      // Renombrar a webp y corregir tipo
                      const finalFile = new File(
                        [compressedFile],
                        file.name.replace(/\.[^/.]+$/, "") + ".webp",
                        {
                          type: "image/webp",
                          lastModified: Date.now(),
                        },
                      );

                      setSelectedFile(finalFile);
                      toast.success("Imagen cargada con éxito");
                    } catch (error) {
                      console.error("Error comprimiendo imagen:", error);
                      toast.error("Error al procesar la imagen");
                      // Fallback a imagen original si falla
                      setSelectedFile(file);
                    } finally {
                      setCompressing(false);
                      setUploadProgress(0);
                    }
                  } else {
                    setSelectedFile(null);
                    if (task?.image) setRemoveImage(true);
                  }
                }}
                initialImageUrl={task?.image || undefined}
              />

              {compressing && (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Cargando imagen...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <Progress value={uploadProgress} className="h-2" />
                </div>
              )}
            </div>

            <DialogFooter className="pt-4">
              <div className="flex justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                  disabled={loading}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {task ? "Actualizar" : "Crear"}
                </Button>
              </div>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
