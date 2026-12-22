import type { ReadingStatus } from "@/generated/prisma/client";

// Kept apart from the database code, so forms in the browser can use them too.
export const LANGUAGES: Record<string, string> = { te: "Telugu", en: "English", hi: "Hindi", other: "Other" };
export const STATUSES: Record<ReadingStatus, string> = { TO_READ: "To read", READING: "Reading", FINISHED: "Finished" };
