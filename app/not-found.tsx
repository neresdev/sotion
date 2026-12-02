import Link from "next/link";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <FileQuestion size={36} className="text-stone-400" />
      <h1 className="mt-4 text-xl font-semibold">Page not found</h1>
      <p className="mt-1 max-w-sm text-sm text-stone-500 dark:text-zinc-400">
        This page may have been deleted or the link is no longer valid.
      </p>
      <Link
        href="/"
        className="mt-5 rounded-md bg-stone-900 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-stone-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
      >
        Back to workspace
      </Link>
    </div>
  );
}
