"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import type { Note } from "./types";
import remarkBreaks from "remark-breaks";
import rehypeHighlight from "rehype-highlight";
type Props = {
    selected: Note | null;
    tag: string;
    setTag: (v: string) => void;

    mode: "view" | "edit";
    setMode: (v: "view" | "edit") => void;

    onSave: (payload: { title: string; body: string; tags: string[] }) => Promise<void>;
    onSetArchived: (value: boolean) => Promise<void>;
    onSetPinned: (value: boolean) => Promise<void>;
    onDeletePermanently: () => Promise<void>; // ← 追加    
};

export function NoteEditorPane({
    selected,
    tag,
    setTag,
    mode,
    setMode,
    onSave,
    onSetArchived,
    onSetPinned,
    onDeletePermanently,
}: Props) {
    const [draftTitle, setDraftTitle] = useState("");
    const [draftBody, setDraftBody] = useState("");
    const [draftTags, setDraftTags] = useState("");
    const bodyRef = useRef<HTMLTextAreaElement | null>(null);
    useEffect(() => {
        if (!selected) return;
        setDraftTitle(selected.title);
        setDraftBody(selected.body);
        setDraftTags(selected.tags.join(", "));
        setMode("view");
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selected?.id]);

    if (!selected) {
        return <div className="p-8 text-gray-500">No notes</div>;
    }

    async function save() {
        const tags = draftTags
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);

        await onSave({ title: draftTitle, body: draftBody, tags });
        setMode("view");
    }
    function applyWrap(prefix: string, suffix = prefix) {
        const el = bodyRef.current;
        if (!el) return;

        const start = el.selectionStart ?? 0;
        const end = el.selectionEnd ?? 0;
        const selected = draftBody.slice(start, end);

        const insert = selected
            ? `${prefix}${selected}${suffix}`
            : `${prefix}${suffix}`;

        const next =
            draftBody.slice(0, start) + insert + draftBody.slice(end);

        setDraftBody(next);

        // カーソル位置を良い感じに戻す
        requestAnimationFrame(() => {
            el.focus();
            if (selected) {
                el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
            } else {
                // 何も選んでない場合は prefix と suffix の間にカーソル
                const pos = start + prefix.length;
                el.setSelectionRange(pos, pos);
            }
        });
    }

    function insertBlock(text: string) {
        const el = bodyRef.current;
        if (!el) return;

        const start = el.selectionStart ?? 0;
        const end = el.selectionEnd ?? 0;

        // 行頭に入れたいので、start までの直近改行を探す
        const before = draftBody.slice(0, start);
        const after = draftBody.slice(end);

        const needsNewline = before.length > 0 && !before.endsWith("\n");
        const prefix = needsNewline ? "\n" : "";

        const next = before + prefix + text + "\n" + after;

        setDraftBody(next);

        requestAnimationFrame(() => {
            el.focus();
            const pos = (before + prefix + text + "\n").length;
            el.setSelectionRange(pos, pos);
        });
    }

    return (
        <main className="flex-1 overflow-y-auto">
            <div className="max-w-3xl p-8">
                <div className="flex items-center justify-between gap-3">
                    {mode === "view" ? (
                        <h1 className="text-2xl font-bold">{selected.title || "Untitled"}</h1>
                    ) : (
                        <input
                            value={draftTitle}
                            onChange={(e) => setDraftTitle(e.target.value)}
                            className="w-full text-2xl font-bold border-b outline-none py-1"
                        />
                    )}

                    <div className="flex gap-2 shrink-0">
                        {mode === "view" ? (
                            <>
                                <button onClick={() => setMode("edit")} className="rounded-md border px-3 py-2">
                                    Edit
                                </button>

                                {!selected.archived && (
                                    selected.pinned ? (
                                        <button onClick={() => onSetPinned(false)} className="rounded-md border px-3 py-2">
                                            Unpin
                                        </button>
                                    ) : (
                                        <button onClick={() => onSetPinned(true)} className="rounded-md border px-3 py-2">
                                            Pin
                                        </button>
                                    )
                                )}

                                {!selected.archived ? (
                                    <button onClick={() => onSetArchived(true)} className="rounded-md border px-3 py-2">
                                        Archive
                                    </button>
                                ) : (
                                    <button onClick={() => onSetArchived(false)} className="rounded-md border px-3 py-2">
                                        Unarchive
                                    </button>
                                )}
                            </>
                        ) : (
                            <>
                                <button onClick={save} className="rounded-md border px-3 py-2">
                                    Save
                                </button>
                                <button onClick={() => setMode("view")} className="rounded-md border px-3 py-2">
                                    Cancel
                                </button>
                            </>
                        )}
                    </div>
                </div>

                <div className="mt-3 text-sm text-gray-500">
                    Updated: {new Date(selected.updatedAt).toLocaleString()}
                </div>

                <div className="mt-4">
                    <div className="text-sm font-medium mb-1">Tags</div>
                    {mode === "view" ? (
                        <div className="flex flex-wrap gap-2">
                            {selected.tags.length ? (
                                selected.tags.map((t) => {
                                    const activeTag = tag === t;
                                    return (
                                        <button
                                            key={t}
                                            type="button"
                                            onClick={() => setTag(activeTag ? "" : t)}
                                            className={`text-xs border rounded-full px-2 py-1 ${activeTag ? "bg-gray-100" : ""
                                                }`}
                                            title={`Filter by ${t}`}
                                        >
                                            {t}
                                        </button>
                                    );
                                })
                            ) : (
                                <span className="text-sm text-gray-400">No tags</span>
                            )}
                        </div>
                    ) : (
                        <input
                            value={draftTags}
                            onChange={(e) => setDraftTags(e.target.value)}
                            placeholder="tag1, tag2, ..."
                            className="w-full rounded-md border px-3 py-2"
                        />
                    )}
                </div>

                <div className="mt-6">
                    {mode === "view" ? (
                        <article className="prose max-w-none">
                            <ReactMarkdown 
                                remarkPlugins={[remarkBreaks]}
                                rehypePlugins={[rehypeHighlight]}                                
                            >
                                {selected.body || ""}
                            </ReactMarkdown>
                        </article>
                    ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {/* Editor */}
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <div className="text-xs text-gray-500">Markdown</div>

                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={() => insertBlock("# ")}
                                            className="text-xs border rounded-md px-2 py-1"
                                            title="Heading"
                                        >
                                            H1
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => applyWrap("**")}
                                            className="text-xs border rounded-md px-2 py-1"
                                            title="Bold"
                                        >
                                            Bold
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => applyWrap("`")}
                                            className="text-xs border rounded-md px-2 py-1"
                                            title="Inline code"
                                        >
                                            Code
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                insertBlock("```ts\n// code...\n```")
                                            }
                                            className="text-xs border rounded-md px-2 py-1"
                                            title="Code block"
                                        >
                                            ``` ```
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => insertBlock("- ")}
                                            className="text-xs border rounded-md px-2 py-1"
                                            title="Bullet list"
                                        >
                                            • List
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => insertBlock("> ")}
                                            className="text-xs border rounded-md px-2 py-1"
                                            title="Quote"
                                        >
                                            Quote
                                        </button>
                                    </div>
                                </div>

                                <textarea
                                    ref={bodyRef}
                                    value={draftBody}
                                    onChange={(e) => setDraftBody(e.target.value)}
                                    className="w-full min-h-[420px] rounded-md border px-3 py-2 font-mono"
                                    placeholder={"# 見出し\n- 箇条書き\n\n```js\nconsole.log('hi')\n```"}
                                />
                            </div>

                            {/* Preview */}
                            <div>
                                <div className="text-xs text-gray-500 mb-2">Preview</div>
                                <div className="min-h-[420px] rounded-md border px-3 py-2 overflow-auto">
                                    <article className="prose max-w-none">
                                    <ReactMarkdown
                                        remarkPlugins={[remarkBreaks]}
                                        rehypePlugins={[rehypeHighlight]}
                                    >                                            
                                    {draftBody || ""}
                                        </ReactMarkdown>
                                    </article>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
                {/* Danger Zone */}
                {selected.archived && mode === "view" && (
                    <div className="mt-12 border-t pt-6">
                        <div className="text-sm font-semibold text-red-600 mb-2">
                            Danger zone
                        </div>

                        <button
                            onClick={onDeletePermanently}
                            className="rounded-md border border-red-600 text-red-600 px-4 py-2 hover:bg-red-50"
                        >
                            Delete permanently
                        </button>

                        <div className="mt-2 text-xs text-gray-500">
                            この操作は取り消せません
                        </div>
                    </div>
                )}

            </div>
        </main>
    );
}
