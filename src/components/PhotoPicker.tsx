"use client";

import Image from "next/image";
import { useState } from "react";

import { MAX_PHOTOS, shrinkPhoto } from "@/lib/photos";

export type Photo = { id: string; base64: string };

/** Optional job photos, shrunk in the browser as soon as they're picked. */
export function PhotoPicker({
  photos,
  onChange,
  busy,
  onBusyChange,
  disabled,
}: {
  photos: Photo[];
  onChange: (photos: Photo[]) => void;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  disabled: boolean;
}) {
  const [notice, setNotice] = useState("");
  const full = photos.length >= MAX_PHOTOS;
  const locked = full || busy || disabled;

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const picked = Array.from(input.files ?? []);
    if (picked.length === 0) return;

    onBusyChange(true);
    setNotice("");
    const room = MAX_PHOTOS - photos.length;
    const added: Photo[] = [];
    let unreadable = 0;
    // One at a time: decoding several 12 MP photos at once can crash a phone.
    for (const file of picked.slice(0, room)) {
      try {
        added.push({ id: crypto.randomUUID(), base64: await shrinkPhoto(file) });
      } catch {
        unreadable++;
      }
    }
    input.value = ""; // lets the same photo be picked again after removal

    const notices: string[] = [];
    if (unreadable > 0) notices.push("Couldn't read that photo. Try a JPG or PNG.");
    if (picked.length > room) notices.push(`Only the first ${MAX_PHOTOS} photos were added.`);
    setNotice(notices.join(" "));
    onChange([...photos, ...added]);
    onBusyChange(false);
  }

  return (
    <div role="group" aria-labelledby="lead-photos-label">
      <p id="lead-photos-label" className="mb-1 text-sm font-medium text-bedrock">
        Photos of the job{" "}
        <span className="font-normal text-loam">(optional, up to {MAX_PHOTOS})</span>
      </p>

      {photos.length > 0 && (
        <ul className="mb-3 grid grid-cols-4 gap-2">
          {photos.map((photo, i) => (
            <li key={photo.id} className="relative aspect-square">
              <Image
                src={`data:image/jpeg;base64,${photo.base64}`}
                alt={`Your photo ${i + 1}`}
                fill
                unoptimized
                className="rounded-md object-cover"
              />
              <button
                type="button"
                aria-label={`Remove photo ${i + 1}`}
                disabled={busy || disabled}
                onClick={() => {
                  setNotice("");
                  onChange(photos.filter((p) => p.id !== photo.id));
                }}
                className="absolute right-0 top-0 flex h-11 w-11 items-start justify-end p-1"
              >
                <span
                  aria-hidden="true"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-bedrock text-sm font-bold text-white"
                >
                  ×
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <input
        id="lead-photos"
        type="file"
        accept="image/*"
        multiple
        disabled={locked}
        onChange={onPick}
        className="peer sr-only"
      />
      {!full && (
        <label
          htmlFor="lead-photos"
          aria-disabled={locked}
          className="flex min-h-11 w-full items-center justify-center rounded-md border border-dashed border-bedrock/40 bg-white px-3 py-3 text-base font-medium text-spruce transition-colors hover:border-spruce peer-focus-visible:ring-2 peer-focus-visible:ring-spruce peer-disabled:opacity-60"
        >
          {busy ? "Adding photos…" : photos.length > 0 ? "Add more photos" : "Add photos"}
        </label>
      )}
      <p role="status" className="mt-1 text-sm text-loam empty:hidden">
        {notice}
      </p>
    </div>
  );
}
