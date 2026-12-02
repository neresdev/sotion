import { redirect } from "next/navigation";
import { getOrCreateFirstPage } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default function Home() {
  const page = getOrCreateFirstPage();
  redirect(`/p/${page.id}`);
}
