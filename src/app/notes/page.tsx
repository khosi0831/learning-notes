import { Suspense } from "react";
import NotesPageClient from "./NotesPageClient";

export default function NotesPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-500">Loading...</div>}>
      <NotesPageClient />
    </Suspense>
  );
}

