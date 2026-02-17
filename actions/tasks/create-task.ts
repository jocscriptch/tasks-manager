"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createTask(formData: FormData) {
  const supabase = await createClient();
  const title = formData.get("title") as string;
  const description = formData.get("description") as string;
  const status = formData.get("status") as string;
  const priority = formData.get("priority") as string;
  const imageFile = formData.get("image") as File | null;

  let imageUrl = null;

  // 1. Obtener usuario actual
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Usuario no autenticado" };
  }

  // 2. Subir imagen si existe
  if (imageFile && imageFile.size > 0) {
    const fileExt = imageFile.name.split(".").pop();
    const fileName = `${user.id}/${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("task-images")
      .upload(fileName, imageFile);

    if (uploadError) {
      console.error("Error al subir imagen de tarea:", uploadError);
      return { success: false, error: "Error al subir la imagen" };
    }

    const { data: publicUrlData } = supabase.storage
      .from("task-images")
      .getPublicUrl(fileName);

    imageUrl = publicUrlData.publicUrl;
  }

  // 3. Insertar tarea
  const { error: insertError } = await supabase.from("tasks").insert({
    title,
    description,
    status,
    priority,
    image: imageUrl,
    user_id: user.id,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });

  if (insertError) {
    console.error("Error al crear tarea:", insertError);
    return {
      success: false,
      error: `Error DB: ${insertError.message} - Code: ${insertError.code}`,
    };
  }

  revalidatePath("/dashboard");
  return { success: true };
}
