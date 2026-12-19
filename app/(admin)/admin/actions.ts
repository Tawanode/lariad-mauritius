"use server";

import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminSession } from "@/lib/auth/session";
import { writeActivityLog } from "@/lib/auth/audit";

export async function signOutAdmin() {
  if (isSupabaseConfigured()) {
    const sessionResult = await getAdminSession();
    const supabase = await createSupabaseServerClient();

    if (sessionResult.status === "authenticated") {
      try {
        await writeActivityLog({
          actorId: sessionResult.session.userId,
          action: "admin_logout",
          entityType: "admin_user",
          entityId: sessionResult.session.userId,
        });
      } catch {
        // Logout must still succeed even if audit insert fails
      }
    }

    await supabase.auth.signOut();
  }

  redirect("/admin/login");
}
