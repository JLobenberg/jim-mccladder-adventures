// A room can't start without its collision data and painted floor.
// Bound each attempt, including reading the response body.
export async function getJson(url, optional = false, request = fetch) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await request(url, {
        signal: controller.signal,
        cache: attempt ? "reload" : "default"
      });
      if (optional && response.status === 404) return null;
      if (!response.ok) throw new Error("HTTP " + response.status);
      return await response.json();
    } catch (error) {
      if (attempt) {
        if (optional) return null;
        throw new Error("Could not load " + url, {cause:error});
      }
    } finally {
      clearTimeout(timer);
    }
  }
}

export async function decodeImage(image, timeout = 12000) {
  let timer;
  try {
    await Promise.race([
      image.decode(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Image timed out: " + image.src)), timeout);
      })
    ]);
    return image;
  } finally {
    clearTimeout(timer);
  }
}

export async function decodeFloorImage(image) {
  try {
    return await decodeImage(image);
  } catch {
    const retry = new URL(image.src);
    retry.searchParams.set("retry", "1");
    image.src = retry.href;
    return decodeImage(image);
  }
}
