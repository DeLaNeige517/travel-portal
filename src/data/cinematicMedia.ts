import {
  acceptedPortalClips,
  allCinematicClips,
  getAcceptedClipsBySite,
  portalCinematicChapters,
  portalCinematicSeries,
  portalClipGroups,
  type PortalCinematicChapter,
  type PortalCinematicClip,
  type PortalCinematicGroup,
  type PortalCinematicSeries
} from './registry';
import type { CinematicChapterStatus, CinematicClipStatus } from './tripSchema';

export type { CinematicChapterStatus, CinematicClipStatus };
export type CinematicClipSite = string;
export type CinematicClip = PortalCinematicClip;
export type CinematicSeries = PortalCinematicSeries;
export type CinematicClipGroup = PortalCinematicGroup;
export type CinematicChapter = PortalCinematicChapter;

export const cinematicClips: CinematicClip[] = allCinematicClips;
export const cinematicClipGroups: CinematicClipGroup[] = portalClipGroups;
export const cinematicSeries: CinematicSeries[] = portalCinematicSeries;
export const cinematicChapters: CinematicChapter[] = portalCinematicChapters;
export const acceptedCinematicClips: CinematicClip[] = acceptedPortalClips;

export function getAcceptedCinematicClipsBySite(site: CinematicClipSite): CinematicClip[] {
  return getAcceptedClipsBySite(site);
}
