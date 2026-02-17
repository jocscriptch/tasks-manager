"use server";

import { createClient } from "@/lib/supabase/server";

export async function updateAvatar(formData: FormData) {
  const supabase = await createClient();

  const file = formData.get("avatar") as File;
  const userId = formData.get("userId") as string;

  //1. Subir la imagen al bucket de avatars
  const fileExt = file.name.split(".").pop();
  const filePath = `${userId}.${fileExt}`;

  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(filePath, file, {
      upsert: true,
      contentType: file.type,
    });

  if (uploadError) {
    console.log("Error al subir la imagen", uploadError);
    throw new Error(`Error al subir la imagen: ${uploadError.message}`);
  }

  //2.Obtener la URL de la imagen
  const { data: publicUrlData } = await supabase.storage
    .from("avatars")
    .getPublicUrl(filePath);

  if (!publicUrlData) {
    throw new Error("Error al obtener la URL de la imagen");
  }

  //3. Actualizar el campo avatar en la tabla profiles
  const { error: updateError } = await supabase
    .from("profiles")
    .update({
      avatar_url: publicUrlData.publicUrl,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);

  if (updateError) {
    console.log("Error al actualizar el avatar", updateError);
    throw new Error(`Error al actualizar el avatar: ${updateError}`);
  }

  return { publicUrl: publicUrlData.publicUrl };
}
