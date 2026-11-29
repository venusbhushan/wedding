import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./photos.css";

const albums = ["Engagement", "Marriage"] as const;
type Album = typeof albums[number];

type Photo = { id: string; preview: string; full: string };

async function loadJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error("Couldn’t load photos. Please try again.");
  return response.json();
}

function Upload() {
  return <main><a href="/photos/">← Wedding photos</a><h1>Add wedding photos</h1>
    <p>Add photos to the Engagement or Marriage folder inside SelfWedding in Google Drive.</p>
    <a href="https://drive.google.com/drive/folders/1FLwXDy7pZF3isU3BT-ihHo0_4f5Wrz_r">Open SelfWedding in Google Drive ↗</a>
  </main>;
}

function Gallery() {
  const [album, setAlbum] = useState<Album>("Engagement");
  return <main>
    <header className="gallery-header">
      <a className="gallery-invitation" href="/"><span aria-hidden="true">←</span> Invitation</a>
      <h1 id="photos-title">Photos</h1>
    </header>
    <nav className="photo-albums" aria-label="Photo albums">
      {albums.map(name => <button type="button" key={name} aria-pressed={name === album}
        onClick={() => setAlbum(name)}>{name}</button>)}
    </nav>
    <PhotoGrid key={album} album={album}/>
  </main>;
}

function PhotoGrid({ album }: { album: Album }) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setBusy(true);
    setError(false);
    void loadJson<{ photos: Photo[] }>("/api/drive-photos?album=" + album.toLowerCase(), signal)
      .then(result => { if (!signal.aborted) setPhotos(result.photos); })
      .catch(() => { if (!signal.aborted) setError(true); })
      .finally(() => { if (!signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [album, attempt]);

  return <section className="photo-collection" aria-label={album + " photos"}>
    <div className="photo-grid">{photos.map((photo, index) =>
      <button type="button" className="photo-tile" key={photo.id} aria-label={`Open photo ${index + 1}`}
        onClick={event => { event.currentTarget.focus(); setSelected(index); }}>
        <img src={photo.preview} alt="" loading={index < 3 ? "eager" : "lazy"} decoding="async"/>
      </button>)}
    </div>
    {busy && <p role="status">Loading photos…</p>}
    {!busy && !error && !photos.length && <p>No photos yet.</p>}
    {error && <p role="alert">Photos couldn’t load.</p>}
    {error && <button className="gallery-retry" type="button" disabled={busy}
      onClick={() => setAttempt(current => current + 1)}>Try again</button>}
    {selected !== null && photos[selected] && <PhotoViewer photos={photos} selected={selected}
      onSelect={setSelected} onClose={() => setSelected(null)}/>}
  </section>;
}

const photoExtensions: Record<string, string> = {
  "image/avif": "avif",
  "image/gif": "gif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

async function loadSaveFile(photo: Photo, filename: string, signal: AbortSignal) {
  const source = new URL(photo.full, window.location.origin);
  if (source.origin === "https://drive.google.com" && source.pathname === "/thumbnail") {
    // The Google image host supports browser CORS directly. The Drive redirect does not.
    const image = new URL("https://lh3.googleusercontent.com/d/" + encodeURIComponent(photo.id) + "=w2000");
    const resourceKey = source.searchParams.get("resourcekey");
    if (resourceKey) image.searchParams.set("resourcekey", resourceKey);
    source.href = image.href;
  }
  const response = await fetch(source, { signal, credentials: "same-origin" });
  if (!response.ok) throw new Error("Couldn’t load this photo.");
  const blob = await response.blob();
  const extension = photoExtensions[blob.type];
  if (!extension || !blob.size) throw new Error("This photo format can’t be saved.");
  return new File([blob], filename + "." + extension, { type: blob.type });
}

function downloadPhoto(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function SavePhoto({ photo, filename }: { photo: Photo; filename: string }) {
  const request = useRef<AbortController | null>(null);
  const [ready, setReady] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => () => request.current?.abort(), []);

  async function save() {
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setMessage("");
    try {
      const file = ready ?? await loadSaveFile(photo, filename, controller.signal);
      if (controller.signal.aborted) return;
      const data = { files: [file] };
      if (navigator.share && navigator.canShare?.(data)) {
        setReady(file);
        if (!ready && navigator.userActivation?.isActive === false) {
          setMessage("Photo ready. Tap Save photo again to open sharing options.");
          return;
        }
        try {
          await navigator.share(data);
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") return;
        }
      }
      if (!controller.signal.aborted) {
        downloadPhoto(file);
        setMessage("Download started.");
      }
    } catch {
      if (!controller.signal.aborted) setMessage("Couldn’t save the photo. Try again.");
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return <div className="viewer-save">
    <button type="button" disabled={busy} onClick={() => void save()}>{busy ? "Preparing…" : "Save photo"}</button>
    <span className="viewer-save-status" role="status">{message}</span>
  </div>;
}

function PhotoViewer({ photos, selected, onSelect, onClose }: {
  photos: Photo[];
  selected: number;
  onSelect: (index: number) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touchStart = useRef<number | null>(null);
  const photo = photos[selected];
  const position = selected + 1;

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => { if (element?.open) element.close(); };
  }, []);

  function move(offset: number) {
    onSelect((selected + offset + photos.length) % photos.length);
  }

  return <dialog className="photo-viewer" ref={dialog} aria-labelledby="viewer-title" onClose={onClose}
    onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
    onKeyDown={event => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }
    }}>
    <header className="viewer-header">
      <h2 id="viewer-title">Photo viewer</h2>
      <div className="viewer-actions">
        <SavePhoto key={photo.id} photo={photo} filename={`Payal-and-Venus-${position}`}/>
        <button type="button" autoFocus aria-label="Close photo viewer" onClick={() => dialog.current?.close()}>Close <span aria-hidden="true">×</span></button>
      </div>
    </header>
    <div className="viewer-image"
      onTouchStart={event => { touchStart.current = event.touches.length === 1 ? event.touches[0].clientX : null; }}
      onTouchCancel={() => { touchStart.current = null; }}
      onTouchEnd={event => {
        const start = touchStart.current;
        touchStart.current = null;
        if (start === null || event.touches.length || !event.changedTouches.length) return;
        const delta = event.changedTouches[0].clientX - start;
        if (Math.abs(delta) > 55) move(delta < 0 ? 1 : -1);
      }}>
      <img key={photo.id} src={photo.full} alt={`Wedding photo ${position}`}
        onError={event => {
          if (event.currentTarget.src !== new URL(photo.preview, location.href).href) event.currentTarget.src = photo.preview;
        }}/>
    </div>
    <footer className="viewer-controls">
      <button type="button" aria-label="Previous photo" disabled={photos.length < 2} onClick={() => move(-1)}>←</button>
      <p aria-live="polite">{position} / {photos.length}</p>
      <button type="button" aria-label="Next photo" disabled={photos.length < 2} onClick={() => move(1)}>→</button>
    </footer>
  </dialog>;
}

const uploading = /^\/photos\/upload\/?$/.test(window.location.pathname);
if (uploading) {
  const robots = document.createElement("meta");
  robots.name = "robots";
  robots.content = "noindex, nofollow";
  document.head.append(robots);
}
createRoot(document.getElementById("root")!).render(uploading ? <Upload/> : <Gallery/>);
