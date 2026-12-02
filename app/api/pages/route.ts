import { NextResponse } from "next/server";
import { createPage, listPages } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const pages = await listPages();
  return NextResponse.json({ pages });
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));

    const page = await createPage({
      title: typeof body.title === "string" ? body.title : undefined,
      icon: typeof body.icon === "string" ? body.icon : null,
      parentId:
        typeof body.parentId === "string" ? body.parentId : null,
      content:
        typeof body.content === "string" ? body.content : undefined,
    });

    return NextResponse.json({ page }, { status: 201 });
  } catch (error) {
    console.error("Failed to create page", error);
    return NextResponse.json(
      { error: "Could not create page" },
      { status: 400 }
    );
  }
}
