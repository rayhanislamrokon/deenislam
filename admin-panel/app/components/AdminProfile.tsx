"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { DeenIcon } from "../../../web/app/components/DeenIcon";
import { resolveManagedMediaUrl, uploadManagedImage } from "../lib/imageUpload";
import styles from "./AdminProfile.module.css";

export type AdminProfileDetails = {
  description?: string;
  name: string;
  email: string;
  role: string;
  title?: string;
  avatarUrl?: string;
  joinedAt?: string | null;
};

type PhotoCrop = { zoom: number; x: number; y: number; fullImage?: boolean };
const defaultCrop: PhotoCrop = { zoom: 1, x: 50, y: 50, fullImage: true };

async function cropProfilePhoto(file: File, { zoom, x, y, fullImage }: PhotoCrop) {
  const bitmap = await createImageBitmap(file);
  try {
    const side = Math.min(bitmap.width, bitmap.height) / zoom;
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.floor(fullImage ? bitmap.width * scale : Math.min(512, side)));
    canvas.height = Math.max(1, Math.floor(fullImage ? bitmap.height * scale : Math.min(512, side)));
    const context = canvas.getContext("2d");
    if (!context) throw Error("Unable to resize the profile photo.");
    if (fullImage) {
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    } else {
      context.drawImage(bitmap, (bitmap.width - side) * x / 100, (bitmap.height - side) * y / 100,
        side, side, 0, 0, canvas.width, canvas.height);
    }
    const image = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.9));
    if (!image || image.type !== "image/webp") throw Error("Unable to create the WebP profile photo.");
    return new File([image], "profile-photo.webp", { type: image.type });
  } finally {
    bitmap.close();
  }
}

export default function AdminProfile({
  profile, api, token, onSaved, onOverview,
}: {
  profile: AdminProfileDetails;
  api: string;
  token: string;
  onSaved: (profile: AdminProfileDetails) => void;
  onOverview: () => void;
}) {
  const { name, email, role } = profile;
  const [fullName, setFullName] = useState(name);
  const [title, setTitle] = useState(profile.title || "");
  const [description, setDescription] = useState(profile.description || "");
  const [file, setFile] = useState<File | null>(null);
  const [crop, setCrop] = useState(defaultCrop);
  const [previewUrl, setPreviewUrl] = useState("");
  const [removeImage, setRemoveImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [teamReviewQueued, setTeamReviewQueued] = useState(false);
  const [draggingPhoto, setDraggingPhoto] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const uploaded = useRef<{ file: File; crop: PhotoCrop; key: string; receipt: string } | null>(null);
  const roleLabel = role === "super_admin" ? "Super Admin"
    : role === "moderator" ? "Moderator" : "Administrator";
  const joined = profile.joinedAt ? new Date(profile.joinedAt) : null;
  const joinedLabel = joined && !Number.isNaN(joined.getTime())
    ? new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "Asia/Dhaka" }).format(joined)
    : "Unavailable";
  const avatarUrl = previewUrl || (!removeImage && profile.avatarUrl
    ? resolveManagedMediaUrl(profile.avatarUrl, api) : "");
  const cropPreviewStyle = crop.fullImage ? { objectFit: "contain" as const } : {
    objectPosition: `${crop.x}% ${crop.y}%`,
    transformOrigin: `${crop.x}% ${crop.y}%`,
    transform: `scale(${crop.zoom})`,
  };

  function changeCrop(key: "zoom" | "x" | "y", value: number) {
    setCrop((current) => ({ ...current, [key]: value, fullImage: false }));
    setSaved(false);
  }

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function resetForm() {
    setFullName(name);
    setTitle(profile.title || "");
    setDescription(profile.description || "");
    setFile(null);
    setCrop(defaultCrop);
    setRemoveImage(false);
    setError("");
    setSaved(false);
    uploaded.current = null;
  }

  function selectPhoto(next?: File) {
    if (!next || saving) return;
    setSaved(false);
    if (!["image/jpeg", "image/png", "image/webp"].includes(next.type)) {
      setError("Choose a JPG, PNG or WebP image.");
      return;
    }
    if (next.size > 5 * 1024 * 1024) {
      setError("Choose an image that is 5 MB or smaller.");
      return;
    }
    setError("");
    setFile(next);
    setCrop(defaultCrop);
    setRemoveImage(false);
    uploaded.current = null;
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      let imageKey = removeImage ? "" : undefined;
      let imageReceipt: string | undefined;
      if (file) {
        let pending = uploaded.current;
        if (!pending || pending.file !== file || pending.crop !== crop) {
          const cropped = await cropProfilePhoto(file, crop);
          const image = await uploadManagedImage(api, token, cropped, "/api/admin/profile/image-upload");
          if (!image.cleanupToken) throw Error("The server did not confirm the profile image upload.");
          pending = { file, crop, key: image.key, receipt: image.cleanupToken };
          uploaded.current = pending;
        }
        ({ key: imageKey, receipt: imageReceipt } = pending);
      }
      const response = await fetch(api.replace(/\/$/, "") + "/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ name: fullName, title, description, imageKey, imageReceipt }),
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.message || "Unable to save your profile.");
      onSaved(result.data);
      setFullName(result.data.name);
      setTitle(result.data.title || "");
      setDescription(result.data.description || "");
      uploaded.current = null;
      setFile(null);
      setRemoveImage(false);
      setTeamReviewQueued(result.teamReviewQueued === true);
      if (result.teamReviewQueued) window.postMessage("deen-content-requests-updated", window.location.origin);
      setSaved(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to save your profile.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <section className={styles.workspace} aria-labelledby="admin-profile-title">
      <header className={styles.hero}>
        <div className={styles.mosque} aria-hidden="true">
          <span className={styles.minaret} />
          <span className={styles.sideDome} />
          <span className={styles.mainDome} />
          <span className={styles.sideDome} />
          <span className={styles.minaret} />
        </div>
        <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
          <button type="button" onClick={onOverview}><DeenIcon name="Home" size={18} /> Overview</button>
          <DeenIcon name="Next" size={14} />
          <strong aria-current="page">My Profile</strong>
        </nav>
        <div className={styles.heroTitle}>
          <span className={styles.iconTile}><DeenIcon name="Profile" size={27} /></span>
          <div><h1 id="admin-profile-title">My Profile</h1><p>View and update your personal information</p></div>
        </div>
        <div className={styles.accountPill}><span /><div><strong>{email || "Admin account"}</strong><small>{roleLabel}</small></div></div>
      </header>
      <div className={styles.summary}>
        <div className={styles.identity}>
          <div className={styles.avatarWrap}>
            {avatarUrl ? <span className={styles.avatar}><img src={avatarUrl} alt="Profile photo"
              style={previewUrl ? cropPreviewStyle : undefined} /></span>
              : <span className={styles.avatar} aria-hidden="true">{(name || email || "AD").slice(0, 2).toUpperCase()}</span>}
            <button type="button" className={styles.camera} aria-label="Choose profile photo"
              disabled={saving} onClick={() => photoInput.current?.click()}><DeenIcon name="Camera" size={18} /></button>
          </div>
          <div className={styles.identityCopy}>
            <h2>{name || email || "Admin account"}</h2>
            {profile.title && <p>{profile.title}</p>}
            <span className={styles.roleBadge}><DeenIcon name="Crown" size={16} /> {roleLabel}</span>
          </div>
        </div>
        <dl className={styles.details}>
          <div><DeenIcon name="Contact" /><div><dt>Email</dt><dd>{email || "Unavailable"}</dd></div></div>
          <div><DeenIcon name="Islamic Calendar" /><div><dt>Joined</dt><dd>{joinedLabel}</dd></div></div>
          <div><DeenIcon name="Privacy" /><div><dt>Access role</dt><dd>{roleLabel}</dd></div></div>
        </dl>
      </div>
        <form className={styles.editor} onSubmit={saveProfile}>
          <header className={styles.editorTitle} id="profile-information">
            <span className={styles.iconTile}><DeenIcon name="Edit Profile" size={27} /></span>
            <div><h2>Edit Profile</h2><p>Update your personal details and profile photo</p></div>
          </header>
          <div className={styles.fields}>
            <label>Full name
              <span className={styles.inputWrap}><DeenIcon name="Profile" size={19} />
                <input value={fullName} placeholder="Enter your full name" onChange={(event) => { setFullName(event.target.value); setSaved(false); }} required maxLength={100} autoComplete="name" disabled={saving} />
              </span>
            </label>
            <label>Role title
              <span className={styles.inputWrap}><DeenIcon name="Role title" size={19} />
                <input value={title} placeholder="Enter your role title" onChange={(event) => { setTitle(event.target.value); setSaved(false); }} maxLength={100} autoComplete="organization-title" disabled={saving} />
              </span>
            </label>
          </div>
          <label className={styles.descriptionField}>
            <span>Short description <small>{description.length} / 500</small></span>
            <textarea value={description} onChange={(event) => { setDescription(event.target.value); setSaved(false); }} maxLength={500} rows={3} disabled={saving} placeholder="Write a short introduction for the team page" />
          </label>
          <div className={styles.photoField}>
            <span>Profile photo</span>
            <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={saving}
              onChange={(event) => {
                const next = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                selectPhoto(next);
              }} />
            <button type="button" className={styles.dropzone} data-dragging={draggingPhoto} data-selected={Boolean(file || avatarUrl)} disabled={saving} onClick={() => photoInput.current?.click()}
              onDragOver={(event) => { event.preventDefault(); if (!saving) setDraggingPhoto(true); }}
              onDragLeave={(event) => {
                if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDraggingPhoto(false);
              }}
              onDrop={(event) => {
                event.preventDefault();
                setDraggingPhoto(false);
                selectPhoto(event.dataTransfer.files?.[0]);
              }}>
              {avatarUrl && !file
                ? <img className={styles.currentPhoto} src={avatarUrl} alt="" />
                : <DeenIcon name="Upload photo" size={file ? 23 : 38} />}
              <span>
                <strong>{file || avatarUrl ? "Change photo" : "Upload a profile photo"}</strong>
                <small>{file?.name || "JPG, PNG or WebP · Max size 5 MB"}</small>
              </span>
            </button>
            {file && previewUrl && (
              <div className={styles.photoAdjustment} role="group" aria-label="Crop profile photo">
                <div className={styles.cropPreview}>
                  <span className={styles.avatar}>
                    <img src={previewUrl} alt="Profile photo preview" style={cropPreviewStyle} />
                  </span>
                </div>
                <div className={styles.cropControls}>
                  <div className={styles.cropHeading}>
                    <h3>Crop photo</h3>
                    <button type="button" disabled={saving} onClick={() => {
                      setCrop(defaultCrop);
                      setSaved(false);
                    }}>Use full image</button>
                  </div>
                  <label>
                    Zoom <output>{Math.round(crop.zoom * 100)}%</output>
                    <input type="range" min={1} max={3} step={0.05} value={crop.zoom} disabled={saving}
                      onChange={(event) => changeCrop("zoom", event.currentTarget.valueAsNumber)} />
                  </label>
                  <label>
                    Horizontal position
                    <input type="range" min={0} max={100} value={crop.x} disabled={saving}
                      onChange={(event) => changeCrop("x", event.currentTarget.valueAsNumber)} />
                  </label>
                  <label>
                    Vertical position
                    <input type="range" min={0} max={100} value={crop.y} disabled={saving}
                      onChange={(event) => changeCrop("y", event.currentTarget.valueAsNumber)} />
                  </label>
                </div>
              </div>
            )}
            {avatarUrl && <button type="button" className={styles.removePhoto} disabled={saving} onClick={() => {
              setFile(null); setRemoveImage(true); setSaved(false); uploaded.current = null;
            }}>Remove Photo</button>}
          </div>
          <p className={styles.teamVisibility}>Your name, role title, description and photo appear on the Deen Islam Team page after Super Admin approval.</p>
          {error && <p className={styles.error} role="alert">{error}</p>}
          {saved && <p className={styles.status} role="status">{teamReviewQueued
            ? "Profile saved and sent to Super Admin for public team review."
            : "Profile saved. The server did not confirm a team review request."}</p>}
          <div className={styles.actions}>
            <button type="submit" disabled={saving}><DeenIcon name="Save" size={19} /> {saving ? "Saving…" : "Save Profile"}</button>
            <button type="button" className={styles.cancel} disabled={saving} onClick={resetForm}><DeenIcon name="Close" size={19} /> Cancel</button>
          </div>
        </form>
    </section>
  );
}
