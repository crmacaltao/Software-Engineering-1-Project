export const UI_ASSETS = {
  logo: "logo.svg",
  favicon: "favicon.ico",
  favicon512: "favicon-512.png",
  hero: "hero.jpg",
  emptyFeed: "empty-feed.svg",
  emptySearch: "empty-search.svg",
  emptyRequests: "empty-requests.svg",
  error404: "error-404.svg",
  defaultAvatar: "default-avatar.svg",
  ncfSeal: "ncf-seal.png",
  postPlaceholder: "post-placeholder.jpg",
  computerSociety: "org-computer-society.png",
  campusMinistry: "org-campus-ministry.png",
  studentCouncil: "org-student-council.png",
  artsGuild: "org-arts-guild.png",
  sportsClub: "org-sports-club.png",
  journalismClub: "org-journalism-club.png",
  environmentalClub: "org-environmental-club.png",
  danceTroupe: "org-dance-troupe.png",
} as const;

export type UiAsset = (typeof UI_ASSETS)[keyof typeof UI_ASSETS];

export function getOrganizationAsset(name: string): UiAsset | null {
  const normalizedName = name.toLowerCase();

  if (normalizedName.includes("comput")) return UI_ASSETS.computerSociety;
  if (normalizedName.includes("ministry")) return UI_ASSETS.campusMinistry;
  if (normalizedName.includes("council")) return UI_ASSETS.studentCouncil;
  if (
    normalizedName.includes("art") ||
    normalizedName.includes("cultural") ||
    normalizedName.includes("photography")
  ) {
    return UI_ASSETS.artsGuild;
  }
  if (
    normalizedName.includes("sport") ||
    normalizedName.includes("athletic")
  ) {
    return UI_ASSETS.sportsClub;
  }
  if (
    normalizedName.includes("journal") ||
    normalizedName.includes("press")
  ) {
    return UI_ASSETS.journalismClub;
  }
  if (
    normalizedName.includes("environment") ||
    normalizedName.includes("eco")
  ) {
    return UI_ASSETS.environmentalClub;
  }
  if (normalizedName.includes("dance")) return UI_ASSETS.danceTroupe;

  return null;
}
