"use client";

import { AvatarBadge } from "@/components/AvatarBadge";
import { useAuth } from "@/context/AuthContext";
import { LayoutGrid } from "lucide-react";
import Link from "next/link";
import { TaskList } from "./components/TaskList";

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <nav className="border-b border-border/40 backdrop-blur-sm sticky top-0 z-10 bg-background/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3 text-xl font-bold tracking-tight text-primary">
              <div className="p-2 bg-primary/10 rounded-lg">
                <LayoutGrid size={24} className="text-primary" />
              </div>
              Gestor de Tareas
            </div>

            {user && (
              <div className="flex items-center gap-4">
                <div className="hidden md:block text-right mr-2">
                  <p className="text-sm font-medium leading-none">
                    {user.name}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {user.email}
                  </p>
                </div>
                <Link
                  href="/profile"
                  className="transition-transform hover:scale-105"
                >
                  <AvatarBadge
                    name={user?.name}
                    avatar_url={user?.avatar_url}
                  />
                </Link>
              </div>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <TaskList />
      </main>
    </div>
  );
}
