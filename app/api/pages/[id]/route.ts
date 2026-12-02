import { NextResponse } from "next/server";
import { deletePage, getPage, updatePage } from "@/lib/db";
import type { UpdatePageInput } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  const page = await getPage(id);

  if (!page) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 });
  }
  return NextResponse.json({ page });
}

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const body = await request.json();
    const input: UpdatePageInput = {};

    if (typeof body.title === "string") input.title = body.title;
    if (typeof body.icon === "string" || body.icon === null) {
      input.icon = body.icon;
    }
    if (typeof body.content === "string") input.content = body.content;
    if (typeof body.parentId === "string" || body.parentId === null) {
      input.parentId = body.parentId;
    }
    if (typeof body.sortOrder === "number") {
      input.sortOrder = body.sortOrder;
    }

    const page = await updatePage(id, input);
    if (!page) {
      return NextResponse.json({ error: "Page not found" }, { status: 404 });
    }

    return NextResponse.json({ page });
  } catch (error) {
    console.error("Failed to update page", error);
    return NextResponse.json(
      { error: "Could not update page" },
      { status: 400 }
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  const deleted = await deletePage(id);

  if (!deleted) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
