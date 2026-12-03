"use client";

import { type FormEvent, useState } from "react";
import type { Post, PostType } from "@/lib/supabase/database.types";

export type PostDraft = {
  title: string;
  price: number;
  location: string;
  description: string;
  image_url: string | null;
  type: PostType;
};

const typeLabels: Record<PostType, string> = {
  product: "Product",
  property: "Property",
  driver: "Driver service",
  service: "Other service",
};

const postTypes: PostType[] = ["product", "property", "driver", "service"];

export default function PostEditor({
  initialPost,
  defaultType,
  busy,
  onSave,
  onCancel,
}: {
  initialPost?: Post;
  defaultType: PostType;
  busy: boolean;
  onSave: (draft: PostDraft, image: File | null) => Promise<void>;
  onCancel?: () => void;
}) {
  const [title, setTitle] = useState(initialPost?.title ?? "");
  const [price, setPrice] = useState(initialPost?.price.toString() ?? "");
  const [location, setLocation] = useState(initialPost?.location ?? "");
  const [description, setDescription] = useState(initialPost?.description ?? "");
  const [imageUrl, setImageUrl] = useState(initialPost?.image_url ?? "");
  const [type, setType] = useState<PostType>(initialPost?.type ?? defaultType);
  const [image, setImage] = useState<File | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSave({
      title: title.trim(),
      price: Number(price),
      location: location.trim(),
      description: description.trim(),
      image_url: imageUrl.trim() || null,
      type,
    }, image);
  }

  return (
    <form className="listing-editor" onSubmit={submit}>
      <label>
        Title
        <input maxLength={160} onChange={(event) => setTitle(event.target.value)} required value={title} />
      </label>
      <div className="listing-editor-grid">
        <label>
          Price
          <input
            min="0"
            onChange={(event) => setPrice(event.target.value)}
            required
            step="0.01"
            type="number"
            value={price}
          />
        </label>
        <label>
          Type
          <select
            onChange={(event) => {
              const nextType = postTypes.find((postType) => postType === event.target.value);
              if (nextType) setType(nextType);
            }}
            value={type}
          >
            {Object.entries(typeLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Location
        <input maxLength={160} onChange={(event) => setLocation(event.target.value)} value={location} />
      </label>
      <label>
        Description
        <textarea maxLength={2000} onChange={(event) => setDescription(event.target.value)} rows={3} value={description} />
      </label>
      <label>
        Image URL (optional)
        <input onChange={(event) => setImageUrl(event.target.value)} type="url" value={imageUrl} />
      </label>
      <label>
        Or upload a photo (JPG, PNG, WebP; up to 8 MB)
        <input accept="image/jpeg,image/png,image/webp" onChange={(event) => setImage(event.target.files?.[0] ?? null)} type="file" />
      </label>
      <div className="listing-editor-actions">
        {onCancel && (
          <button className="admin-logout-button" onClick={onCancel} type="button">Cancel</button>
        )}
        <button className="admin-login-submit" disabled={busy} type="submit">
          {busy ? "Saving..." : initialPost ? "Save changes" : "Add post"}
        </button>
      </div>
    </form>
  );
}
