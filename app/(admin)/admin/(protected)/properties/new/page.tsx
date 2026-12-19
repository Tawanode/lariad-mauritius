import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import { canCreateProperty, canPublishContent } from "@/lib/auth/roles";
import { listCatalogAmenities } from "@/lib/admin/repositories";
import { NewPropertyWizard } from "@/components/admin/properties/NewPropertyWizard";
import { PermissionDenied } from "@/components/admin/ui/FormPrimitives";

export const metadata: Metadata = {
  title: "Add Property",
};

export default async function NewPropertyPage() {
  const session = await requireAdminSession({ module: "properties" });

  if (!canCreateProperty(session.profile.role)) {
    return (
      <PermissionDenied
        title="Only Super Admins can create properties"
        description="Contact your portfolio administrator to add a new property and assign access."
      />
    );
  }

  const amenities = await listCatalogAmenities();

  return (
    <NewPropertyWizard
      amenities={amenities}
      canPublish={canPublishContent(session.profile)}
    />
  );
}
