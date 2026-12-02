import { notFound } from "next/navigation";
import { getPage } from "@/lib/db";
import PageEditor from "@/components/PageEditor";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default function PageRoute({
  params,
}: {
  params: { id: string };
}) {
  const page = getPage(params.id);

  if (!page) {
    notFound();
  }

  return <PageEditor key={page.id} initialPage={page} />;
}
