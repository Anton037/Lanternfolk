import { hexColor } from "./materials.js";
import { FINISH } from "./palette.js";

export const whiteColor = hexColor(FINISH.ivory);

export const goldColor = hexColor(FINISH.brass);

export const warnColor = hexColor(FINISH.vermilion);

export const healColor = hexColor(0x5effa8);

export const BIOME_WAKE_VFX = {
  stormCourt: { color: hexColor(0x6ae4ff), up: 1.25, life: 0.32, size: 0.14, grav: 2.2, spark: true, ring: false },
  snowRidge: { color: hexColor(0xe6f9ff), up: 1.45, life: 0.38, size: 0.16, grav: 2.4, spark: true, ring: false },
  mossBog: { color: hexColor(0x7effbe), up: 1.15, life: 0.48, size: 0.17, grav: -0.6, spark: false, ring: true },
  starHall: { color: hexColor(0xffe094), up: 1.5, life: 0.36, size: 0.15, grav: -0.4, spark: true, ring: false },
  emberHill: { color: hexColor(0xff9c42), up: 1.75, life: 0.4, size: 0.16, grav: -1.2, spark: true, ring: false },
  sunDunes: { color: hexColor(0xf0d696), up: 1.3, life: 0.34, size: 0.15, grav: 2.6, spark: true, ring: false },
};

export const BIOME_PORTAL_ACCENT = {
  stormCourt: hexColor(0x7ae8ff),
  snowRidge: hexColor(0x9ceeff),
  mossBog: hexColor(0x7cf8b2),
  starHall: hexColor(0xd29cff),
  emberHill: hexColor(0xffa248),
  sunDunes: hexColor(0x68f0de),
};
