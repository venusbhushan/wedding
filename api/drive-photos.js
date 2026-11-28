const folderId = "1FLwXDy7pZF3isU3BT-ihHo0_4f5Wrz_r";
const previousEventFolders = [
  "1pn3KBQT1EGIyxExjsWqaQVNbyJLvOBX6",
  "1JkjRklsRoPf2EtSMJhV0t0BUXTdK2BCS",
  "1o3ZoE9F4U65o6UyZAtagvkLxHSbIgyx3",
  "1xx7HYu38Qv0YcNbRybsRGbIulWu43nTC",
];

export function readDrivePhotos(html) {
  if (!/<div\b[^>]*class="flip-entries"/i.test(html)) {
    throw new Error("Drive did not return an album.");
  }

  const photos = new Map();
  const entries = html.matchAll(/<a\b[^>]*href="(https:\/\/drive\.google\.com\/file\/d\/([\w-]+)\/view(?:\?[^"]*)?)"[^>]*>([\s\S]*?)<\/a>/gi);
  for (const [, href, id, markup] of entries) {
    if (!/drive-thirdparty\.googleusercontent\.com\/16\/type\/image\/(?:jpeg|png|gif|webp|avif|heic|heif|bmp|tiff)(?=["?])/i.test(markup)) continue;
    const link = new URL(href.replaceAll("&amp;", "&"));
    const resourceKey = link.searchParams.get("resourcekey");
    const image = new URL("https://drive.google.com/thumbnail");
    image.searchParams.set("id", id);
    if (resourceKey && /^[\w-]+$/.test(resourceKey)) image.searchParams.set("resourcekey", resourceKey);
    image.searchParams.set("sz", "w720");
    const preview = image.href;
    image.searchParams.set("sz", "w2000");
    photos.set(id, { id, preview, full: image.href });
  }
  return [...photos.values()];
}

async function loadFolderPhotos(id) {
  const url = new URL("https://drive.google.com/embeddedfolderview");
  url.searchParams.set("id", id);
  const folder = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!folder.ok || new URL(folder.url).origin !== url.origin) throw new Error("Drive is unavailable.");
  return readDrivePhotos(await folder.text());
}

export default async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return response.status(405).end();
  }
  try {
    const [root, ...previous] = await Promise.allSettled([folderId, ...previousEventFolders].map(loadFolderPhotos));
    if (root.status === "rejected") throw root.reason;

    const photos = new Map(root.value.map(photo => [photo.id, photo]));
    for (const folder of previous) {
      if (folder.status !== "fulfilled") continue;
      for (const photo of folder.value) {
        if (!photos.has(photo.id)) photos.set(photo.id, photo);
      }
    }
    response.setHeader("Vercel-CDN-Cache-Control", "public, s-maxage=60");
    return response.status(200).json({ photos: [...photos.values()] });
  } catch {
    return response.status(502).json({ error: "Photos couldn’t load. Try again in a moment." });
  }
}
