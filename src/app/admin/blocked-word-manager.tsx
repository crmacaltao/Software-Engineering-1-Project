"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useToast } from "@/components/toast-provider";

type BlockedWord = {
  word_id: number;
  word: string;
  added_by: string;
  created_at: string;
};

export default function BlockedWordManager({
  words,
}: {
  words: BlockedWord[];
}) {
  const router = useRouter();
  const showToast = useToast();
  const [newWord, setNewWord] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editWord, setEditWord] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function saveWord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const word = newWord.trim();
    if (!word || saving) {
      return;
    }

    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/blocked-words", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word }),
      });
      const result = (await response.json()) as { message?: string };
      setMessage(result.message ?? "Could not add the blocked word.");

      if (response.ok) {
        setNewWord("");
        showToast("Blocked word added.");
        router.refresh();
      } else {
        showToast(result.message ?? "Could not add the blocked word.", "error");
      }
    } catch {
      setMessage("Could not add the blocked word. Please try again.");
      showToast("Could not add the blocked word. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function updateWord(event: FormEvent<HTMLFormElement>, wordId: number) {
    event.preventDefault();
    const word = editWord.trim();
    if (!word || saving) {
      return;
    }

    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/blocked-words/${wordId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word }),
      });
      const result = (await response.json()) as { message?: string };
      setMessage(result.message ?? "Could not update the blocked word.");

      if (response.ok) {
        setEditingId(null);
        showToast("Blocked word updated.");
        router.refresh();
      } else {
        showToast(result.message ?? "Could not update the blocked word.", "error");
      }
    } catch {
      setMessage("Could not update the blocked word. Please try again.");
      showToast("Could not update the blocked word. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function removeWord(item: BlockedWord) {
    if (
      saving ||
      !window.confirm(`Remove "${item.word}" from the blocked-word list?`)
    ) {
      return;
    }

    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/blocked-words/${item.word_id}`, {
        method: "DELETE",
      });
      const result = (await response.json()) as { message?: string };
      setMessage(result.message ?? "Could not remove the blocked word.");

      if (response.ok) {
        showToast("Blocked word removed.");
        router.refresh();
      } else {
        showToast(result.message ?? "Could not remove the blocked word.", "error");
      }
    } catch {
      setMessage("Could not remove the blocked word. Please try again.");
      showToast("Could not remove the blocked word. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-4 rounded-2xl border border-forest/10 bg-white p-5 shadow-sm">
      <form className="flex flex-col gap-3 sm:flex-row" onSubmit={saveWord}>
        <label className="sr-only" htmlFor="new-blocked-word">
          New blocked word
        </label>
        <input
          className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2.5 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
          id="new-blocked-word"
          maxLength={100}
          onChange={(event) => setNewWord(event.target.value)}
          placeholder="Add a word or phrase"
          required
          value={newWord}
        />
        <button
          className="rounded-lg bg-forest px-4 py-2.5 font-semibold text-white hover:bg-forest/90 disabled:opacity-60"
          disabled={saving || !newWord.trim()}
          type="submit"
        >
          {saving ? "Saving…" : "Add word"}
        </button>
      </form>

      <p className="mt-2 min-h-5 text-sm text-slate-600" aria-live="polite">
        {message}
      </p>

      {words.length === 0 ? (
        <p className="mt-3 rounded-lg bg-[#f7f8f5] p-4 text-sm text-slate-600">
          No blocked words have been added.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-100">
          {words.map((item) => (
            <li
              className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              key={item.word_id}
            >
              {editingId === item.word_id ? (
                <form
                  className="flex flex-1 flex-col gap-2 sm:flex-row"
                  onSubmit={(event) => updateWord(event, item.word_id)}
                >
                  <label className="sr-only" htmlFor={`edit-word-${item.word_id}`}>
                    Edit blocked word
                  </label>
                  <input
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 focus:border-forest focus:outline-none"
                    id={`edit-word-${item.word_id}`}
                    maxLength={100}
                    onChange={(event) => setEditWord(event.target.value)}
                    required
                    value={editWord}
                  />
                  <button
                    className="rounded-lg bg-forest px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
                    disabled={saving || !editWord.trim()}
                    type="submit"
                  >
                    Save
                  </button>
                  <button
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700"
                    onClick={() => setEditingId(null)}
                    type="button"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <>
                  <div className="min-w-0">
                    <p className="break-words font-semibold text-slate-900">
                      {item.word}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Added by {item.added_by} · {item.created_at}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      className="rounded-lg border border-forest/20 px-3 py-2 text-sm font-semibold text-forest hover:bg-forest/5"
                      onClick={() => {
                        setEditingId(item.word_id);
                        setEditWord(item.word);
                        setMessage("");
                      }}
                      type="button"
                    >
                      Edit
                    </button>
                    <button
                      className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                      disabled={saving}
                      onClick={() => void removeWord(item)}
                      type="button"
                    >
                      Remove
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
