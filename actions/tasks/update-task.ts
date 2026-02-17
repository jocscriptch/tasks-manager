"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function updateTask(taskId: string, formData: FormData) {
  const supabase = await createClient();
  const title = formData.get("title") as string;
  const description = formData.get("description") as string;
  const status = formData.get("status") as string;
  const priority = formData.get("priority") as string;
  const imageFile = formData.get("image") as File | null;
  const removeImage = formData.get("removeImage") === "true";
  const existingImage = formData.get("existingImage") as string;

  // 1. Obtener usuario actual
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Usuario no autenticado" };
  }

  let imageUrl = existingImage;

  // 2. Manejar Imagen
  if (removeImage) {
    // Si se pide eliminar la imagen, la seteamos a null
    // Eliminar del bucket si existe imagen previa
    if (existingImage) {
      const parts = existingImage.split("/task-images/");
      const oldPath = parts.pop();
      console.log("UPDATE (REMOVE): Intentando borrar imagen previa:", {
        existingImage,
        oldPath,
      });

      if (oldPath && parts.length > 0) {
        const { error: storageError } = await supabase.storage
          .from("task-images")
          .remove([oldPath]);
        if (storageError)
          console.error("UPDATE (REMOVE): Error storage:", storageError);
      }
    }
    imageUrl = "";
  } else if (imageFile && imageFile.size > 0) {
    // Si hay nueva imagen, subirla
    const fileExt = imageFile.name.split(".").pop();
    const fileName = `${user.id}/${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("task-images")
      .upload(fileName, imageFile);

    if (uploadError) {
      console.error("Error al subir nueva imagen:", uploadError);
      return { success: false, error: "Error al subir la imagen" };
    }

    const { data: publicUrlData } = supabase.storage
      .from("task-images")
      .getPublicUrl(fileName);

    // Si había una imagen anterior, eliminarla para no acumular basura
    if (existingImage) {
      const parts = existingImage.split("/task-images/");
      const oldPath = parts.pop();
      console.log("UPDATE (REPLACE): Intentando borrar imagen previa:", {
        existingImage,
        oldPath,
      });

      if (oldPath && parts.length > 0) {
        const { error: storageError } = await supabase.storage
          .from("task-images")
          .remove([oldPath]);
        if (storageError)
          console.error("UPDATE (REPLACE): Error storage:", storageError);
      }
    }

    imageUrl = publicUrlData.publicUrl;
  }

  // 3. Actualizar tarea
  const { error: updateError } = await supabase
    .from("tasks")
    .update({
      title,
      description,
      status,
      priority,
      image: imageUrl === "" ? null : imageUrl,
      updated_at: new Date().toISOString(),
    })
    .eq("id", taskId)
    .eq("user_id", user.id); // Asegurar que sea el dueño

  if (updateError) {
    console.error("Error al actualizar tarea:", updateError);
    return { success: false, error: updateError.message };
  }

  revalidatePath("/dashboard");
  return { success: true };
}
