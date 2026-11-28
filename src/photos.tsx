import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./photos.css";

const albums = {
  engagement: "Engagement",
  haldi: "Haldi",
  mehdi: "Mehdi",
  marriage: "Marriage",
};
const driveFolders = {
  engagement: "1pn3KBQT1EGIyxExjsWqaQVNbyJLvOBX6",
  haldi: "1JkjRklsRoPf2EtSMJhV0t0BUXTdK2BCS",
  mehdi: "1o3ZoE9F4U65o6UyZAtagvkLxHSbIgyx3",
  marriage: "1xx7HYu38Qv0YcNbRybsRGbIulWu43nTC",
};
type Album = keyof typeof albums;
type Page = { photos: string[]; cursor: string | null };
const endpoint = (album: Album) => "/api/wedding-photos?album=" + album;

async function checkedJson(response: Response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "The request failed.");
  return data;
}

function Upload() {
  return <main><a href="/photos/">← Wedding photos</a><h1>Add wedding photos</h1>
    <p>Upload your photos to the matching event folder in Google Drive.</p>
    <a href="https://drive.google.com/drive/folders/1FLwXDy7pZF3isU3BT-ihHo0_4f5Wrz_r">Open SelfWedding in Google Drive ↗</a>
  </main>;
}

function Gallery() {
  const [album, setAlbum] = useState<Album>("engagement");
  return <main><a href="/">← Wedding invitation</a><h1>Wedding photos</h1>
    <nav aria-label="Albums">{(Object.keys(albums) as Album[]).map(key =>
      <button key={key} aria-pressed={key === album} onClick={() => setAlbum(key)}>{albums[key]}</button>)}
    </nav>
    <section aria-label={albums[album]}>
      <p><a href={"https://drive.google.com/drive/folders/" + driveFolders[album]}
        target="_blank" rel="noreferrer">Open {albums[album]} in Google Drive ↗</a></p>
      <iframe className="drive-album" key={album} title={albums[album] + " photo album"}
        src={"https://drive.google.com/embeddedfolderview?id=" + driveFolders[album] + "#grid"}/>
    </section>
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

  if (!page.photos.length) return null;

  return <section aria-label="Previously uploaded photos">
    <h2>Previously uploaded photos</h2>
    <div className="photo-grid">{page.photos.map((photo, index) => {
      const url = endpoint(album) + "&photo=" + photo;
      return <a key={photo} href={url}><img src={url} alt={albums[album] + " photo " + (index + 1)} loading="lazy"/></a>;
    })}</div>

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
