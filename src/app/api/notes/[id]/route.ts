import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

function parseTags(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((x) => typeof x === "string")
    .map((s) => s.trim())
    .filter(Boolean);
}


async function getId(ctx: Ctx): Promise<string> {
  const p = await ctx.params;
  const id = (p as any)?.id;
  if (!id || typeof id !== "string") {
    throw new Error("Invalid params.id");
  }
  return id;
}

export async function GET(_req: Request, ctx: Ctx) {
  const id = await getId(ctx);

  const note = await prisma.note.findUnique({
    where: { id },
    include: { tags: { include: { tag: true } } },
  });
  if (!note) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({
    id: note.id,
    title: note.title,
    body: note.body,
    pinned: note.pinned,
    archived: note.archived,
    createdAt: note.createdAt,
    updatedAt: note.updatedAt,
    tags: note.tags.map((t) => t.tag.name),
  });
}



type Ctx = {
  params: { id: string };
};

/**
 * PATCH /api/notes/:id
 * ノート更新（title / body / pinned / archived / tags）
 */
export async function PATCH(req: Request, ctx: Ctx) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = ctx.params.id;
  const json = await req.json();

  const data: any = {};
  if (typeof json.title === "string") data.title = json.title;
  if (typeof json.body === "string") data.body = json.body;
  if (typeof json.pinned === "boolean") data.pinned = json.pinned;
  if (typeof json.archived === "boolean") data.archived = json.archived;

  const tags: string[] | null =
    json.tags !== undefined && Array.isArray(json.tags)
      ? json.tags
      : null;

  const updated = await prisma.note.update({
    where: { id, userId }, // ← 他人のノートを更新できない
    data: {
      ...data,
      ...(tags
        ? {
            tags: {
              deleteMany: {},
              create: tags.map((t) => ({
                tag: {
                  connectOrCreate: {
                    where: { name: t },
                    create: { name: t },
                  },
                },
              })),
            },
          }
        : {}),
    },
    include: { tags: { include: { tag: true } } },
  });

  return NextResponse.json({
    id: updated.id,
    title: updated.title,
    body: updated.body,
    pinned: updated.pinned,
    archived: updated.archived,
    createdAt: updated.createdAt,
    updatedAt: updated.updatedAt,
    tags: updated.tags.map((x) => x.tag.name),
  });
}

/**
 * DELETE /api/notes/:id
 * ノート完全削除（Danger zone）
 */
export async function DELETE(_req: Request, ctx: Ctx) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = ctx.params.id;

  await prisma.note.delete({
    where: { id, userId }, // ← 自分のノートだけ削除可能
  });

  return NextResponse.json({ ok: true });
}
