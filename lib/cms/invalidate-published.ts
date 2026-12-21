import "server-only";
import { revalidatePath, updateTag } from "next/cache";

export function invalidatePublishedContent() {
  updateTag("public-cms");
  // Shared settings, template sections and navigation can appear on every page.
  revalidatePath("/(public)", "layout");
}
