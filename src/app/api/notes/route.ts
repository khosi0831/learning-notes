import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";


function parseTags(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((x) => typeof x === "string")
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * GET /api/notes
 * 自分のノート一覧を取得
 */
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim();
  const tag = (searchParams.get("tag") ?? "").trim();
  const archived = searchParams.get("archived") === "true";

  const notes = await prisma.note.findMany({
    where: {
      userId,
      archived,
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { body: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(tag
        ? { tags: { some: { tag: { name: tag } } } }
        : {}),
    },
    orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
    include: { tags: { include: { tag: true } } },
  });

  return NextResponse.json(
    notes.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      pinned: n.pinned,
      archived: n.archived,
      createdAt: n.createdAt,
      updatedAt: n.updatedAt,
      tags: n.tags.map((x) => x.tag.name),
    }))
  );
}

/**
 * POST /api/notes
 * 新規ノート作成
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const json = await req.json();
  const title = json.title ?? "Untitled";
  const body = json.body ?? "";
  const tags: string[] = Array.isArray(json.tags) ? json.tags : [];

  const note = await prisma.note.create({
    data: {
      title,
      body,
      userId,
      tags: {
        create: tags.map((t) => ({
          tag: {
            connectOrCreate: {
              where: { name: t },
              create: { name: t },
            },
          },
        })),
      },
    },
    include: { tags: { include: { tag: true } } },
  });

  return NextResponse.json({
    id: note.id,
    title: note.title,
    body: note.body,
    pinned: note.pinned,
    archived: note.archived,
    createdAt: note.createdAt,
    updatedAt: note.updatedAt,
    tags: note.tags.map((x) => x.tag.name),
  });
}
