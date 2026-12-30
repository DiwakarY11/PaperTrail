export const publicDemo = Boolean(
  process.env.RAILWAY_PROJECT_ID || process.env.PAPERTRAIL_PUBLIC_DEMO === "1",
);
export const sampleWorkspace = "samples";
export const demoCookie = "papertrail-demo";
export const validSession = (id?: string) => !!id && /^[a-f0-9]{32}$/.test(id);
