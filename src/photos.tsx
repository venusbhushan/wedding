import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createRoot } from "react-dom/client";
import "./photos.css";

const albums = {
  engagement: "Engagement",
  haldi: "Haldi",
  mehdi: "Mehdi",
  marriage: "Marriage",
};
type Album = keyof typeof albums;
type Page = { photos: string[]; cursor: string | null };
const endpoint = (album: Album) => "/api/wedding-photos?album=" + album;

async function checkedJson(response: Response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "The request failed.");
  return data;
}

async function resizePhoto(file: File) {
  const photo = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 2000 / Math.max(photo.width, photo.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(photo.width * scale));
    canvas.height = Math.max(1, Math.round(photo.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser could not resize the photo.");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(photo, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.84).split(",")[1];
  } finally {
    photo.close();
  }
}

function AlbumOptions() {
  return (Object.keys(albums) as Album[]).map(album => <option key={album} value={album}>{albums[album]}</option>);
}

function Upload() {
  const [album, setAlbum] = useState<Album>("engagement");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const input = form.elements.namedItem("photos") as HTMLInputElement;
    const files = [...(input.files ?? [])];
    const password = String(new FormData(form).get("password"));
    let count = 0;
    setBusy(true);
    try {
      for (const file of files) {
        setStatus(`Uploading ${count + 1} of ${files.length}…`);
        await checkedJson(await fetch(endpoint(album), {
          method: "POST",
          headers: { Authorization: "Bearer " + password, "Content-Type": "application/json" },
          body: JSON.stringify({ image: await resizePhoto(file) }),
        }));
        count++;
      }
      input.value = "";
      setStatus(`Uploaded ${count} ${count === 1 ? "photo" : "photos"}.`);
    } catch (error) {
      const remaining = new DataTransfer();
      files.slice(count).forEach(file => remaining.items.add(file));
      input.files = remaining.files;
      setStatus(`${count} uploaded. ${error instanceof Error ? error.message : "Upload failed."}`);
    } finally {
      setBusy(false);
    }
  }
  return <main><a href="/photos/">← Wedding photos</a><h1>Upload photos</h1>
    <form onSubmit={submit}><fieldset disabled={busy}>
      <label>Album<select value={album} onChange={event => setAlbum(event.target.value as Album)}><AlbumOptions/></select></label>
      <label>Upload password<input name="password" type="password" required autoComplete="current-password"/></label>
      <label>Photos<input name="photos" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required multiple/></label>
      <p>Photos are resized for the gallery and become public when uploaded.</p>
      <button type="submit">{busy ? "Uploading…" : "Upload photos"}</button>
    </fieldset></form><p role="status">{status}</p>
  </main>;
}

function Gallery() {
  const [album, setAlbum] = useState<Album>("engagement");
  return <main><a href="/">← Wedding invitation</a><h1>Wedding photos</h1>
    <nav aria-label="Albums">{(Object.keys(albums) as Album[]).map(key =>
      <button key={key} aria-pressed={key === album} onClick={() => setAlbum(key)}>{albums[key]}</button>)}
    </nav>
    <AlbumGrid key={album} album={album}/>
  </main>;
}

function AlbumGrid({ album }: { album: Album }) {
  const [page, setPage] = useState<Page>({ photos: [], cursor: null });
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  async function load(cursor: string | null, signal?: AbortSignal) {
    setBusy(true);
    setError("");
    try {
      const result: Page = await checkedJson(await fetch(endpoint(album) + (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""), { signal }));
      setPage(previous => ({ photos: cursor ? [...previous.photos, ...result.photos] : result.photos, cursor: result.cursor }));
    } catch (failure) {
      if (!signal?.aborted) setError(failure instanceof Error ? failure.message : "Could not load photos.");
    } finally {
      if (!signal?.aborted) {
        setBusy(false);
      }
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    void load(null, controller.signal);
    return () => controller.abort();
  }, [album]);

  return <section aria-label={albums[album]}>
    <div className="photo-grid">{page.photos.map((photo, index) => {
      const url = endpoint(album) + "&photo=" + photo;
      return <a key={photo} href={url}><img src={url} alt={albums[album] + " photo " + (index + 1)} loading="lazy"/></a>;
    })}</div>
    {!busy && !error && !page.photos.length && <p>No photos in this album yet.</p>}
    {busy && <p role="status">Loading photos…</p>}
    {error && <p role="alert">{error}</p>}
    {(page.cursor || error) && <button disabled={busy} onClick={() => void load(page.cursor)}>{error ? "Try again" : "More photos"}</button>}
  </section>;
}

const uploading = /^\/photos\/upload\/?$/.test(window.location.pathname);
if (uploading) {
  const robots = document.createElement("meta");
  robots.name = "robots";
  robots.content = "noindex, nofollow";
  document.head.append(robots);
}
createRoot(document.getElementById("root")!).render(uploading ? <Upload/> : <Gallery/>);
