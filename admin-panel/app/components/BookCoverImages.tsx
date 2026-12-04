"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import ImageUploadField from "./ImageUploadField";
import styles from "./ImageUploadField.module.css";
import { resolveManagedMediaUrl } from "../lib/imageUpload";

export type BookCoverImage = {
  url: string;
  key: string;
  cleanupToken?: string;
};

export function bookCoverImages(book: {
  coverImages?: BookCoverImage[];
  coverImageUrl?: string;
  coverImageKey?: string;
}): BookCoverImage[] {
  return book.coverImages ?? (book.coverImageUrl
    ? [{ url: book.coverImageUrl, key: book.coverImageKey || "" }]
    : []);
}

type Props = {
  ref?: Ref<BookCoverImagesHandle>;
  api: string;
  images: BookCoverImage[];
  removed: BookCoverImage[];
  uploading: boolean;
  disabled: boolean;
  canUpload: boolean;
  onSelect: (file: File, appendToForm?: boolean) => Promise<CoverUploadResult>;
  onRemove: (image: BookCoverImage) => void;
  onRestore: (image: BookCoverImage) => void;
};

export type CoverUploadResult = { image: BookCoverImage } | { error: string };
export type BookCoverImagesHandle = {
  uploadPending: () => Promise<{ images: BookCoverImage[]; error?: string }>;
};

type LocalCover = { file: File; url: string; error?: string; removed?: boolean };

export default function BookCoverImages({
  ref, api, images, removed, uploading, disabled, canUpload, onSelect, onRemove, onRestore,
}: Props) {
  const objectUrls = useRef(new Set<string>());
  const [localCovers, setLocalCovers] = useState<LocalCover[]>([]);
  const activeLocal = localCovers.filter((image) => !image.removed);
  const removedLocal = localCovers.filter((image) => image.removed);
  const hasRemovedImages = removed.length > 0 || removedLocal.length > 0;

  useEffect(() => {
    const urls = objectUrls.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  async function uploadLocal(image: LocalCover, appendToForm = true) {
    setLocalCovers((current) => current.map((entry) =>
      entry.url === image.url ? { ...entry, error: undefined } : entry,
    ));
    const result = await onSelect(image.file, appendToForm);
    if ("error" in result) {
      setLocalCovers((current) => current.map((entry) =>
        entry.url === image.url ? { ...entry, error: result.error } : entry,
      ));
      return result;
    }
    setLocalCovers((current) => current.filter((entry) => entry.url !== image.url));
    if (objectUrls.current.delete(image.url)) URL.revokeObjectURL(image.url);
    return result;
  }

  useImperativeHandle(ref, () => ({
    async uploadPending() {
      const images: BookCoverImage[] = [];
      for (const local of activeLocal) {
        const result = await uploadLocal(local, false);
        if ("error" in result) return { images, error: result.error };
        images.push(result.image);
      }
      return { images };
    },
  }));

  function selectFile(file: File) {
    const url = URL.createObjectURL(file);
    objectUrls.current.add(url);
    const image = { file, url };
    setLocalCovers((current) => [...current, image]);
    if (canUpload) void uploadLocal(image);
  }

  function setLocalRemoved(url: string, removed: boolean) {
    setLocalCovers((current) => current.map((entry) =>
      entry.url === url ? { ...entry, removed } : entry,
    ));
  }

  return (
    <div className={styles.field}>
      {images.length > 0 && (
        <div className={styles.previewPanel}>
          <span className={styles.heading}>Existing Images:</span>
          <div className={styles.imageRow}>
            {images.map((image, index) => (
              <div className={styles.galleryPreview} key={image.url}>
                <img src={resolveManagedMediaUrl(image.url, api)} alt={index === 0 ? "Primary cover" : `Cover image ${index + 1}`} />
                <button type="button" className={styles.remove} aria-label={`Remove cover image ${index + 1}`}
                  disabled={disabled || uploading} onClick={() => onRemove(image)}>×</button>
              </div>
            ))}
          </div>
        </div>
      )}
      {activeLocal.length > 0 && (
        <div className={styles.previewPanel}>
          <span className={styles.heading}>Selected Images:</span>
          {!uploading && activeLocal.some((image) => !image.error) && (
            <small>Selected covers upload when you save the book with a title.</small>
          )}
          <div className={styles.imageRow}>
            {activeLocal.map((image) => (
              <div key={image.url} className={styles.previewPanel}>
                <div className={styles.galleryPreview}>
                  <img src={image.url} alt={image.file.name} />
                  <button type="button" className={styles.remove} aria-label={`Remove ${image.file.name}`}
                    disabled={disabled || uploading} onClick={() => setLocalRemoved(image.url, true)}>×</button>
                </div>
                {image.error && (
                  <>
                    <small role="status">{image.error}</small>
                    <button type="button" className={styles.jumpToRemoved} disabled={disabled || uploading || !canUpload}
                      onClick={() => void uploadLocal(image)}>Retry upload</button>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      {hasRemovedImages && (
        <div className={styles.previewPanel} role="group" aria-label="Removed images">
          <span className={styles.removedHeading}>Removed Images (Click to undo):</span>
          <div className={`${styles.imageRow} ${styles.scrollableImages}`}>
            {removed.map((image, index) => (
              <button key={image.url} type="button" className={styles.undo}
                aria-label={`Restore cover image ${index + 1}`}
                disabled={disabled || uploading} onClick={() => onRestore(image)}>
                <img src={resolveManagedMediaUrl(image.url, api)} alt="" />
                <span aria-hidden="true">+</span>
              </button>
            ))}
            {removedLocal.map((image) => (
              <button key={image.url} type="button" className={styles.undo}
                aria-label={`Restore ${image.file.name}`}
                disabled={disabled || uploading} onClick={() => setLocalRemoved(image.url, false)}>
                <img src={image.url} alt="" />
                <span aria-hidden="true">+</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <ImageUploadField showLocalPreview={false} uploading={uploading} disabled={disabled} onSelect={selectFile} />
    </div>
  );
}
