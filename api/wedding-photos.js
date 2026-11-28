import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { get, list, put } from '@vercel/blob';
import { sameSecret, secureResponse } from '../lib/metrics.mjs';

const albums = ['engagement', 'haldi', 'mehdi', 'marriage'];
const prefix = 'public-wedding-photos/';
const maxBytes = 3_000_000;
const validPhoto = /^[a-f0-9-]{36}\.jpg$/;

export default async function handler(req, res) {
  secureResponse(res);
  const params = new URL(req.url, 'https://local').searchParams;
  const album = params.get('album');
  if (!albums.includes(album)) return res.status(400).json({ error: 'Choose an album.' });
  const albumPath = prefix + album + '/';

  try {
    if (req.method === 'GET') {
      const photo = params.get('photo');
      if (photo !== null) {
        if (!validPhoto.test(photo)) return res.status(404).end();
        const file = await get(albumPath + photo, { access: 'private' });
        if (!file || file.statusCode !== 200) return res.status(404).end();
        res.setHeader('Content-Type', 'image/jpeg');
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=86400');
        return await pipeline(Readable.fromWeb(file.stream), res);
      }
      const page = await list({ prefix: albumPath, limit: 30, cursor: params.get('cursor') || undefined });
      res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=30');
      return res.status(200).json({
        photos: page.blobs.map(blob => blob.pathname.slice(albumPath.length)).filter(name => validPhoto.test(name)),
        cursor: page.hasMore ? page.cursor : null,
      });
    }
    if (req.method !== 'POST') return res.status(405).end();
    if (!process.env.WEDDING_PHOTO_PASSWORD) return res.status(503).json({ error: 'Uploads are unavailable.' });
    const credential = req.headers.authorization ?? '';
    if (!sameSecret(credential, 'Bearer ' + process.env.WEDDING_PHOTO_PASSWORD)) {
      return res.status(401).json({ error: 'Incorrect upload password.' });
    }
    const image = req.body?.image;
    if (typeof image !== 'string' || image.length > maxBytes * 4 / 3) {
      return res.status(400).json({ error: 'Use a photo under 3 MB after resizing.' });
    }
    const bytes = Buffer.from(image, 'base64');
    if (bytes.length < 5 || bytes.length > maxBytes || bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255 ||
        bytes[bytes.length - 2] !== 255 || bytes[bytes.length - 1] !== 217) {
      return res.status(400).json({ error: 'Invalid JPEG photo.' });
    }
    await put(albumPath + randomUUID() + '.jpg', bytes, { access: 'private', contentType: 'image/jpeg', addRandomSuffix: false });
    return res.status(201).json({ ok: true });
  } catch (error) {
    console.error('Wedding photo storage request failed', error?.name);
    if (res.headersSent) return;
    return res.status(503).json({ error: 'Photo storage is temporarily unavailable.' });
  }
}
