/** Largest photo file accepted before resizing. The resized result is far smaller. */
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

/**
 * Shrinks a photo to a square JPEG of `size` pixels, cropped from the centre, and returns it
 * as a data URL. Keeps uploads small (a few KB) so they fit the API's limits.
 */
export async function photoToAvatar(file: File, size = 192): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file, such as a JPG or PNG.');
  if (file.size > MAX_PHOTO_BYTES) throw new Error('That photo is over 10 MB. Choose a smaller one.');

  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Your browser could not read that photo.');
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}
