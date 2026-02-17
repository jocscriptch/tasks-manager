"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function deleteTask(taskId: string) {
  const supabase = await createClient();

  // 1. Obtener usuario actual (para seguridad extra aunque RLS maneja esto)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Usuario no autenticado" };
  }

  // 1.5 Obtener la tarea antes de eliminarla para saber si tiene imagen
  const { data: task } = await supabase
    .from("tasks")
    .select("image")
    .eq("id", taskId)
    .single();

  // 2. Eliminar tarea
  const { error } = await supabase
    .from("tasks")
    .delete()
    .eq("id", taskId)
    .eq("user_id", user.id);

  // 3. Si se eliminó correctamente y tenía imagen, borrarla del storage
  if (!error && task?.image) {
    const parts = task.image.split("/task-images/");
    const imagePath = parts.pop();

    console.log("DELETE: Intentando borrar imagen:", {
      fullUrl: task.image,
      extractedPath: imagePath,
    });

    if (imagePath && parts.length > 0) {
      const { error: storageError } = await supabase.storage
        .from("task-images")
        .remove([imagePath]);
      if (storageError) {
        console.error(
          "DELETE: Error borrando imagen del storage:",
          storageError,
        );
      } else {
        console.log("DELETE: Imagen borrada correctamente del storage");
      }
    }
  }

  if (error) {
    console.error("Error al eliminar tarea:", error);
    return { success: false, error: error.message };
  }

  revalidatePath("/dashboard");
  return { success: true };
}
