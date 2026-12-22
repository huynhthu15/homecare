const MAX_SIDE = 1280
const QUALITY = 0.72

/** Phone photos are several megabytes; the server accepts at most 5 MB for both together. */
export async function compressPhoto(file: File): Promise<string> {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  return canvas.toDataURL('image/jpeg', QUALITY)
}
