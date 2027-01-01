/** Lädt ein Bild vollständig, bevor die Zeit läuft. Liefert null, wenn es auch beim zweiten Versuch fehlt. */
export function loadImage(src, tries = 2) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => img.decode().then(() => resolve(img), () => resolve(img));
    img.onerror = () => (tries > 1 ? setTimeout(() => loadImage(src + '?neu', tries - 1).then(resolve), 700) : resolve(null));
    img.src = src; setTimeout(() => resolve(null), 12000);
  });
}
