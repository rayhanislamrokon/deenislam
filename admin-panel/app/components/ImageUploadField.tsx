"use client";

import { useEffect, useRef, useState } from "react";
import { resolveManagedMediaUrl } from "../lib/imageUpload";
import styles from "./ImageUploadField.module.css";

type Props = {
  imageUrl?: string;
  imageKey?: string;
  onSelect: (file: File) => void;
  onImageChange?: (url: string, key: string) => void;
  uploading?: boolean;
  disabled?: boolean;
  showLocalPreview?: boolean;
  help?: string;
};

export default function ImageUploadField({
  imageUrl, imageKey, onSelect, onImageChange, uploading, disabled, showLocalPreview = true,
  help = "Images are stored as WebP in Backblaze B2 when you save.",
}: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [failedImageUrl, setFailedImageUrl] = useState("");
  const [failedLocalUrl, setFailedLocalUrl] = useState("");
  const [selection, setSelection] = useState<{ url: string; previousImageUrl?: string }>();
  const [removedImage, setRemovedImage] = useState<
    { kind: "local"; thumbnailUrl: string } |
    { kind: "stored"; thumbnailUrl: string; url: string; key: string }
  >();
  const unavailable = disabled || uploading;
  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002";
  const storedUrl = imageUrl ? resolveManagedMediaUrl(imageUrl, apiBase) : "";
  const localUrl = selection?.url;
  const selectionPending = Boolean(localUrl && selection?.previousImageUrl === imageUrl);
  const localRemoved = removedImage?.kind === "local";
  const showLocal = !removedImage && (selectionPending || Boolean(localUrl && failedImageUrl === storedUrl));
  const previewUrl = showLocal ? localUrl : storedUrl;

  useEffect(() => {
    if (localUrl) return () => URL.revokeObjectURL(localUrl);
  }, [localUrl]);

  function selectFile(file: File) {
    if (unavailable) return;
    setRemovedImage(undefined);
    if (showLocalPreview) {
      setSelection({ url: URL.createObjectURL(file), previousImageUrl: imageUrl });
    }
    setFailedImageUrl("");
    onSelect(file);
  }

  function removePreview() {
    if (showLocal && selectionPending && localUrl) {
      setRemovedImage({ kind: "local", thumbnailUrl: localUrl });
    } else if (imageUrl && previewUrl && onImageChange) {
      setRemovedImage({ kind: "stored", thumbnailUrl: previewUrl, url: imageUrl, key: imageKey || "" });
      onImageChange("", "");
    }
  }

  return (
    <div className={styles.field}>
      <input ref={input} type="file" accept="image/*" hidden disabled={unavailable}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) selectFile(file);
        }} />
      {removedImage && (localRemoved || !imageUrl) && (
        <div className={styles.previewPanel}>
          <span className={styles.removedHeading}>Removed Images (Click to undo):</span>
          <button type="button" className={styles.undo} aria-label="Restore removed image"
            disabled={unavailable} onClick={() => {
              if (removedImage.kind === "stored") {
                onImageChange?.(removedImage.url, removedImage.key);
              }
              setRemovedImage(undefined);
            }}>
            <img src={removedImage.thumbnailUrl} alt="" />
            <span aria-hidden="true">+</span>
          </button>
        </div>
      )}
      <div className={styles.controls}>
      <button type="button" className={styles.picker} disabled={unavailable}
        onClick={() => input.current?.click()}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          const file = event.dataTransfer.files[0];
          if (file) selectFile(file);
        }}>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M12 16V4m-5 5 5-5 5 5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {uploading ? "Uploading to Backblaze B2…" : "Upload New Image"}
      </button>
      {previewUrl && (
        <div className={styles.previewPanel}>
          <span className={styles.heading}>{showLocal ? "Selected image" : "Existing image"}</span>
          <div className={styles.preview}>
            {(showLocal ? failedLocalUrl : failedImageUrl) === previewUrl ? (
              <span className={styles.previewError} role="status">Preview unavailable</span>
            ) : (
              <img src={previewUrl} alt={showLocal ? "Selected image preview" : "Existing image"}
                onError={() => (showLocal ? setFailedLocalUrl : setFailedImageUrl)(previewUrl)} />
            )}
            {((showLocal && selectionPending) || (imageUrl && onImageChange)) && (
              <button type="button" className={styles.remove}
                aria-label="Remove image"
                disabled={unavailable} onClick={removePreview}>×</button>
            )}
          </div>
        </div>
      )}
      </div>
      <small>{help}</small>
    </div>
  );
}
