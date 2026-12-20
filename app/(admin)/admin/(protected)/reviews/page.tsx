import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/session";
import { canPublishContent } from "@/lib/auth/roles";
import { listAdminReviews } from "@/lib/admin/phase3b-repositories";
import { listAdminProperties } from "@/lib/admin/repositories";
import { ReviewsClient } from "@/components/admin/reviews/ReviewsClient";

export const metadata: Metadata = { title: "Reviews" };

export default async function AdminReviewsPage() {
  const session = await requireAdminSession({ module: "reviews" });
  const [reviews, properties] = await Promise.all([
    listAdminReviews(session),
    listAdminProperties(session),
  ]);
  return (
    <ReviewsClient
      initialReviews={reviews}
      properties={properties}
      canPublish={canPublishContent(session.profile)}
    />
  );
}
