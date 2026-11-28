// Brand: the name, the slogan and Ценко, our mascot (a raccoon in a shopping
// basket, shocked by a receipt). Drawn by the team; files in public/brand/.

export const brand = {
  name: "Ценко",
  slogan: "Бележката не лъже.",
  /** e.g. "/brand/logo.svg" — until a logo exists, the name is shown as text. */
  logoSrc: null as string | null,
  /** The mascot's name, used in the copy ("Ценко иска…", "Ценко помага…"). */
  mascotName: "Ценко",
  /** Full mascot, transparent background, mint sticker outline. 1400×1400. */
  mascotSrc: "/brand/mascot.png" as string | null,
  /** Just the face, for small places (the scroll guide). 240×240. */
  mascotFaceSrc: "/brand/mascot-face.png",
  mascotAlt: "Ценко: миеща мечка в пазарска кошница, която гледа шокирано касова бележка",
  /** Full-body Ценко, standing, unimpressed (PARADOXX shirt). 740×1000, transparent. */
  mascotStandingSrc: "/brand/mascot-standing.png",
  mascotStandingAlt: "Ценко в цял ръст, с тениска PARADOXX, гледа недоволно",
};
