"use client";

import { useEffect, useMemo, useState } from "react";
import type { Note } from "@/components/notes/types";
import { NotesSidebar } from "@/components/notes/NotesSidebar";
import { NoteEditorPane } from "@/components/notes/NoteEditorPane";
import { useRouter, useSearchParams } from "next/navigation";


export default function NotesPage() {
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mode, setMode] = useState<"view" | "edit">("view");
  const router = useRouter();
  const searchParams = useSearchParams();
  const selected = useMemo(
    () => notes.find((n) => n.id === selectedId) ?? null,
    [notes, selectedId]
  );


  async function load() {
    const urlId = searchParams.get("id");
    const res = await fetch(
      `/api/notes?q=${encodeURIComponent(q)}&archived=${showArchived ? "true" : "false"}&tag=${encodeURIComponent(tag)}`,
      { cache: "no-store" }
    );
    const data = (await res.json()) as Note[];
    setNotes(data);
    if (!selectedId) {
      // URLにidがあって、実在するならそれを選ぶ（URLはそのまま）
      if (urlId && data.some((n) => n.id === urlId)) {
        setSelectedId(urlId);
        return;
      }

      // URLにidがない/不正なら、最初のノートを選ぶ（←ここでURLは触らない）
      if (data[0]) {
        setSelectedId(data[0].id);
        return;
      }
    }

    // 現在選択が一覧から消えた場合（フィルタ/削除など）は次へ（ここはURL更新してOK）
    if (selectedId && !data.some((n) => n.id === selectedId)) {
      selectNote(data[0]?.id ?? null);
    }
  }



  // 初回：URLに id があればそれを選択
  const sp = searchParams.toString(); // ← これが重要（依存用に安定化）

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, tag, showArchived, sp]);

  async function createNote() {
    const res = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Untitled", body: "", tags: [] }),
    });
    const created = (await res.json()) as Note;
    await load();
    //setSelectedId(created.id);
    selectNote(created.id);
    setMode("edit");
  }

  async function saveNote(payload: { title: string; body: string; tags: string[] }) {
    if (!selected) return;
    const res = await fetch(`/api/notes/${selected.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return;
    await load();
  }

  async function setArchivedValue(value: boolean) {
    if (!selected) return;

    const label = value ? "アーカイブ" : "復元";
    const ok = window.confirm(`「${selected.title || "Untitled"}」を${label}しますか？`);
    if (!ok) return;

    const res = await fetch(`/api/notes/${selected.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ archived: value }),
    });
    if (!res.ok) {
      alert("更新に失敗しました");
      return;
    }

    const currentIndex = notes.findIndex((n) => n.id === selected.id);
    const next = notes[currentIndex + 1] ?? notes[currentIndex - 1] ?? null;

    await load();
    //if (value && !showArchived) setSelectedId(next?.id ?? null);
    if (value && !showArchived) selectNote(next?.id ?? null);
    setMode("view");
  }

  async function setPinnedValue(value: boolean) {
    if (!selected) return;

    const res = await fetch(`/api/notes/${selected.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pinned: value }),
    });
    if (!res.ok) {
      alert("更新に失敗しました");
      return;
    }

      await load();
      setMode("view");
  }

  async function deleteNotePermanently() {
    if (!selected) return;

    const ok = window.confirm(
      `⚠️ 完全に削除します。\n\n「${selected.title || "Untitled"}」は元に戻せません。`
    );
    if (!ok) return;

    const res = await fetch(`/api/notes/${selected.id}`, {
      method: "DELETE",
    });

    if (!res.ok) {
      alert("削除に失敗しました");
      return;
    }

    const currentIndex = notes.findIndex((n) => n.id === selected.id);
    const next = notes[currentIndex + 1] ?? notes[currentIndex - 1] ?? null;

    await load();
    setSelectedId(next?.id ?? null);
    setMode("view");
  }
  function selectNote(id: string | null) {
    setSelectedId(id);

    const currentId = searchParams.get("id");
    const nextId = id ?? null;

    // URLがすでに同じなら、replaceしない（ここが重要）
    if ((currentId ?? null) === nextId) return;

    const params = new URLSearchParams(searchParams.toString());
    if (nextId) params.set("id", nextId);
    else params.delete("id");

    const qs = params.toString();
    router.replace(qs ? `/notes?${qs}` : "/notes", { scroll: false });
  }


  return (
    <div className="h-screen flex">
      <NotesSidebar
        q={q}
        setQ={setQ}
        tag={tag}
        setTag={setTag}
        showArchived={showArchived}
        setShowArchived={setShowArchived}
        notes={notes}
        selectedId={selectedId}
        //onSelect={setSelectedId}
        onSelect={selectNote}
        onCreate={createNote}
      />

      <NoteEditorPane
        selected={selected}
        tag={tag}
        setTag={setTag}
        mode={mode}
        setMode={setMode}
        onSave={saveNote}
        onSetArchived={setArchivedValue}
        onSetPinned={setPinnedValue}
        onDeletePermanently={deleteNotePermanently}         
      />
    </div>
  );
}
