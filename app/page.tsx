import { redirect } from "next/navigation";
import { getOrCreateFirstPage } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function Home() {
  const page = await getOrCreateFirstPage();
  redirect(`/p/${page.id}`);
}
