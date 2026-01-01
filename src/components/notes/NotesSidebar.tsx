"use client";

import type { Note } from "./types";

type Props = {
  q: string;
  setQ: (v: string) => void;

  tag: string;
  setTag: (v: string) => void;

  showArchived: boolean;
  setShowArchived: (v: boolean) => void;

  notes: Note[];
  selectedId: string | null;
  onSelect: (id: string) => void;

  onCreate: () => void;
};

function previewText(md: string, max = 120) {
  const plain = md.replace(/[#>*`_\-\[\]\(\)]/g, "").replace(/\s+/g, " ").trim();
  return plain.length > max ? plain.slice(0, max) + "…" : plain;
}

export function NotesSidebar({
  q, setQ,
  tag, setTag,
  showArchived, setShowArchived,
  notes, selectedId,
  onSelect,
  onCreate,
}: Props) {
  return (
    <aside className="w-[380px] border-r overflow-y-auto">
      <div className="sticky top-0 bg-white border-b p-3 space-y-2">
        <div className="flex gap-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search…"
            className="w-full rounded-md border px-3 py-2"
          />
          <button
            onClick={onCreate}
            className="rounded-md border px-3 py-2"
            title="New"
          >
            ＋
          </button>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
          />
          Show archived
        </label>

        {tag && (
          <div className="flex items-center justify-between text-sm">
            <div className="truncate">
              Filter: <span className="border rounded-full px-2 py-0.5">{tag}</span>
            </div>
            <button
              onClick={() => setTag("")}
              className="text-xs border rounded-md px-2 py-1"
              title="Clear tag filter"
            >
              Clear
            </button>
          </div>
        )}

        <div className="text-xs text-gray-500">{notes.length} notes</div>
      </div>

      <div className="p-2">
        {notes.map((n) => {
          const active = n.id === selectedId;
          return (
            <div
              role="button"
              tabIndex={0}            
              key={n.id}
              onClick={() => onSelect(n.id)}
              className={`w-full text-left rounded-lg p-3 mb-2 border ${
                active ? "bg-gray-100" : "bg-white"
              } ${n.archived ? "opacity-60" : ""}`}
            >
              <div className="flex items-center gap-2">
                {n.pinned && <span className="text-xs">📌</span>}
                {n.archived && <span className="text-xs">🗄️</span>}
                <div className="font-medium truncate">{n.title || "Untitled"}</div>
              </div>

              <div className="text-xs text-gray-500 mt-1">
                {new Date(n.updatedAt).toLocaleString()}
              </div>

              <div className="text-sm text-gray-700 mt-2">
                {previewText(n.body)}
              </div>

              {n.tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {n.tags.slice(0, 6).map((t) => {
                    const activeTag = tag === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setTag(activeTag ? "" : t);
                        }}
                        className={`text-xs border rounded-full px-2 py-0.5 ${
                          activeTag ? "bg-gray-100" : ""
                        }`}
                        title={`Filter by ${t}`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
