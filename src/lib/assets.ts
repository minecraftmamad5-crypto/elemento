import travelCover from '../assets/images/event_cover_travel_1798298809253.jpg';
import buildingCover from '../assets/images/event_cover_building_1798298809565.jpg';
import dormCover from '../assets/images/event_cover_dorm_1798298809513.jpg';
import abstractBanner from '../assets/images/welcome_banner_abstract_1798298812279.jpg';
import type { CoverVariant } from '../types/app';

export const COVER_ASSETS: Record<CoverVariant, string> = {
  travel: travelCover,
  building: buildingCover,
  dorm: dormCover,
  abstract: abstractBanner,
};

export const COVER_LABELS: Record<CoverVariant, string> = {
  travel: 'طبیعت و سفر',
  building: 'ساختمان و مسکن',
  dorm: 'مطالعه و خوابگاه',
  abstract: 'هندسی مینیمال',
};
