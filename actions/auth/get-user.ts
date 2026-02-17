"use server";

import { createClient } from "@/lib/supabase/server";
import { User } from "@/interfaces/user";

export const getUser = async (): Promise<User | null> => {
  try {
    const supabase = await createClient();
    const {
      data: { user: session },
    } = await supabase.auth.getUser();

    if (!session) {
      return null;
    }

    const userId = session.id;

    const { data: userData, error: userError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    if (userError) {
      console.error("Error al obtener el usuario:", userError);
      return null;
    }

    return userData;
  } catch (error) {
    console.error("Error al obtener el usuario:", error);
    return null;
  }
};
