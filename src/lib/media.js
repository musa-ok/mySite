const BASE = import.meta.env.BASE_URL;

/** URL of a file under public/media/<slug>/ */
export const media = (slug, file) => `${BASE}media/${slug}/${file}`;

/** URL of any file under public/ */
export const asset = (path) => `${BASE}${path}`;
