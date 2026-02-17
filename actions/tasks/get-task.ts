"use server";

import { createClient } from "@/lib/supabase/server";

interface GetTasksParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  priority?: string;
}

export async function getTasks({
  page = 1,
  limit = 10,
  search = "",
  status = "all",
  priority = "all",
}: GetTasksParams) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { data: [], error: "Usuario no autenticado", hasMore: false };
  }

  // Calcular rango
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabase
    .from("tasks")
    .select("*", { count: "exact" })
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .range(from, to);

  // Filtros
  if (status && status !== "all") {
    query = query.eq("status", status);
  }

  if (priority && priority !== "all") {
    query = query.eq("priority", priority);
  }

  if (search) {
    query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);
  }

  const { data, error, count } = await query;

  if (error) {
    console.error("Error al obtener tareas:", error);
    return { data: [], error: error.message, hasMore: false };
  }

  const hasMore = count ? from + limit < count : false;

  return { data, count, hasMore };
}
