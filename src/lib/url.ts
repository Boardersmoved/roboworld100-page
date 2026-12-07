const rawBase = import.meta.env.BASE_URL || "/";
export const base = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;
export const withBase = (path: string) => `${base}${path.replace(/^\/+/, "")}`;
