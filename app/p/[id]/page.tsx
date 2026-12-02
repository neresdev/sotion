import { notFound } from "next/navigation";
import { getPage } from "@/lib/db";
import PageEditor from "@/components/PageEditor";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function PageRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const page = await getPage(id);

  if (!page) {
    notFound();
  }

  return <PageEditor key={page.id} initialPage={page} />;
}
