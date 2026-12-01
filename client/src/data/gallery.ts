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
  status?: "pending" | "approved" | "rejected";
  createdBy?: string;
  spaceId?: string;
  communityId?: string;
};

/** Memories shown in the main Gallery: public ones that are approved (or your own). */
export const publicMemories = (all: Memory[], me?: string) =>
  all
    .filter(
      m =>
        (!m.spaceName || m.isPublic) &&
        (m.status === "approved" || m.createdBy === me)
    )
    .sort((a, b) => b.createdAt - a.createdAt);

/** True when a profile image is an uploaded photo rather than a generated initials avatar. */
export const hasUploadedPhoto = (image: string) =>
  !!image && !image.startsWith("data:image/svg");
