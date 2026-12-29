import sharp from "sharp";
import { Input, BufferSource, MP4, WEBM } from "mediabunny";
export class InvalidMedia extends Error {}
export async function prepareAttachment(f: File) {
  let blob: Blob;
  const bytes = await f.arrayBuffer();
  if (["image/jpeg", "image/webp", "image/png"].includes(f.type)) {
    const { format } = await sharp(Buffer.from(bytes), { limitInputPixels: 30000000 }).metadata();
    if (!format || !["jpeg", "png", "webp"].includes(format)) throw new InvalidMedia("Choose a JPEG, PNG or WebP picture.");
    let jpg = await sharp(Buffer.from(bytes), { limitInputPixels: 30000000 })
      .rotate()
      .resize(1280, 1280, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 72 })
      .toBuffer();
    if (jpg.length > 300000)
      jpg = await sharp(jpg).resize({ width: 850, height: 850, fit: "inside" }).jpeg({ quality: 58 }).toBuffer();
    if (jpg.length > 300000) throw new InvalidMedia("Crop the photo and try again.");
    blob = new Blob([new Uint8Array(jpg)], { type: "image/jpeg" });
  } else {
    const input = new Input({ source: new BufferSource(bytes), formats: [MP4, WEBM] });
    try {
      const video = await input.getPrimaryVideoTrack(),
        audio = await input.getPrimaryAudioTrack(),
        duration = await input.computeDuration();
      if ((!video && !audio) || !Number.isFinite(duration) || duration <= 0 || duration > (video ? 30 : 60))
        throw new InvalidMedia("Use a video up to 30 seconds or audio up to 60 seconds.");
      blob = new Blob([bytes], { type: (video ? "video/" : "audio/") + ((await input.getFormat()) === MP4 ? "mp4" : "webm") });
    } finally {
      input.dispose();
    }
  }
  return blob;
}
