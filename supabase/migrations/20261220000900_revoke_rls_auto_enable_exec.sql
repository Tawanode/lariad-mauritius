-- =============================================================================
-- Migration 0009: Revoke Public RPC Execute on Supabase's rls_auto_enable()
-- Resolves Supabase security advisor lints 0028 and 0029 without disabling
-- the ensure_rls DDL event trigger.
-- =============================================================================

revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
