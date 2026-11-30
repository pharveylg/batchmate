export type Memory = {
  id: string;
  image: string; // data URL
  note: string; // required caption / story
  title?: string;
  year?: string;
  /** Set when uploaded inside a batch space gallery. */
  spaceName?: string;
  /** For space photos: shared to the public Memories tab. */
  isPublic: boolean;
  createdAt: number;
};

/** Memories visible in the main Gallery: direct uploads plus public space photos. */
export const publicMemories = (all: Memory[]) =>
  all
    .filter(m => !m.spaceName || m.isPublic)
    .sort((a, b) => b.createdAt - a.createdAt);

/** True when a profile image is an uploaded photo rather than a generated initials avatar. */
export const hasUploadedPhoto = (image: string) =>
  !!image && !image.startsWith("data:image/svg");
