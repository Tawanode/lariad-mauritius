/**
 * One-time local CLI script to invite/create the first Super Admin account
 * in the NEW L'Escale Vanille Supabase project.
 *
 * Usage (never hardcode credentials):
 *   NEXT_PUBLIC_SUPABASE_URL=https://<NEW_REF>.supabase.co \
 *   SUPABASE_SECRET_KEY=sb_secret_... \
 *   INITIAL_SUPER_ADMIN_EMAIL=owner@yourdomain.com \
 *   node scripts/bootstrap-super-admin.mjs
 */
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();
const adminEmail = process.env.INITIAL_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
const fullName = process.env.INITIAL_SUPER_ADMIN_NAME?.trim() || "Super Admin";

if (!supabaseUrl || !secretKey || !adminEmail) {
  console.error(
    "Missing required environment variables: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, INITIAL_SUPER_ADMIN_EMAIL."
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  const { data: existingAdmin, error: lookupError } = await supabase
    .from("admin_users")
    .select("id, email, role, is_active")
    .eq("role", "super_admin")
    .limit(1)
    .maybeSingle();

  if (lookupError) {
    throw new Error(`Failed checking admin_users: ${lookupError.message}`);
  }

  if (existingAdmin) {
    console.log(
      `A super_admin account already exists (${existingAdmin.email}). Aborting bootstrap to prevent duplicates.`
    );
    return;
  }

  const siteUrlRaw =
    process.env.NEXT_PUBLIC_ADMIN_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim();
  let redirectTo;
  if (siteUrlRaw) {
    try {
      const origin = new URL(siteUrlRaw).origin;
      redirectTo = `${origin}/admin/auth/callback?next=/admin/reset-password`;
    } catch {
      throw new Error("NEXT_PUBLIC_ADMIN_URL / NEXT_PUBLIC_SITE_URL is not a valid URL.");
    }
  }

  const { data: inviteData, error: inviteError } =
    await supabase.auth.admin.inviteUserByEmail(adminEmail, {
      data: { display_name: fullName },
      ...(redirectTo ? { redirectTo } : {}),
    });

  if (inviteError || !inviteData.user) {
    throw new Error(
      `Failed to invite initial super_admin: ${inviteError?.message ?? "no user returned"}`
    );
  }

  const userId = inviteData.user.id;

  const { error: insertError } = await supabase.from("admin_users").insert({
    id: userId,
    email: adminEmail,
    full_name: fullName,
    role: "super_admin",
    is_active: true,
    can_publish: true,
  });

  if (insertError) {
    throw new Error(`Failed inserting admin_users profile: ${insertError.message}`);
  }

  await supabase.from("activity_logs").insert({
    actor_id: userId,
    action: "super_admin_bootstrapped",
    entity_type: "admin_user",
    entity_id: userId,
    metadata: { method: "bootstrap_cli" },
  });

  console.log(
    `Invited initial super_admin (${adminEmail}). Have them complete password setup via the Supabase invite email.`
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
