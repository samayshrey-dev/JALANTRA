import chennaiCoastAerial from '../assets/photos/chennai-coast-aerial.jpg';
import chennaiShoreline from '../assets/photos/chennai-shoreline.jpg';
import chembarambakkamReservoir from '../assets/photos/chembarambakkam-reservoir.jpg';
import chennaiFlood2015 from '../assets/photos/chennai-flood-2015.jpg';
import tamilnaduWell from '../assets/photos/tamilnadu-well.jpg';
import waterLabTesting from '../assets/photos/water-lab-testing.jpg';

/**
 * Verified documentary photographs & video fallback manifest for JALNETRA.
 *
 * Every photograph here is an authentic documentary photograph from Wikimedia Commons
 * verified via MediaWiki API and inspected visually before bundling.
 *
 * SCIENTIFIC INTEGRITY:
 * Documentary photographs and video establish visual and geographic context only.
 * They do not depict live sensor streams or current storm events.
 */
export const VERIFIED_PHOTOS = {
  coastAerial: {
    src: chennaiCoastAerial,
    alt: 'Aerial twilight photograph of Marina Beach and Chennai coastline',
    caption: 'Marina Beach & Chennai coastline · Saiphani02 (CC BY-SA 4.0)',
  },
  shoreline: {
    src: chennaiShoreline,
    alt: 'Elevated view of Marina Beach shoreline and coastal Chennai cityscape from Lighthouse',
    caption: 'Chennai coastal belt · KARTY JazZ (CC BY-SA 4.0)',
  },
  groundwaterWell: {
    src: tamilnaduWell,
    alt: 'Traditional stone-lined groundwater well in Tamil Nadu with extraction frame',
    caption: 'Stone groundwater well, Tamil Nadu · Thamizhpparithi Maari (CC BY-SA 3.0)',
  },
  reservoir: {
    src: chembarambakkamReservoir,
    alt: 'Aerial photograph of Chembarambakkam Lake reservoir near Chennai',
    caption: 'Chembarambakkam Reservoir, Chennai · Timothy A. Gonsalves (CC BY-SA 4.0)',
  },
  flooding: {
    src: chennaiFlood2015,
    alt: 'Aerial documentary photograph of the December 2015 urban floods in Chennai',
    caption: 'Chennai urban flooding (2015) · Indian Air Force (GODL-India)',
  },
  waterLab: {
    src: waterLabTesting,
    alt: 'Laboratory water-quality coagulation jar testing apparatus',
    caption: 'Water quality laboratory bench · USEPA (Public domain)',
  },
};

export const DOCUMENTARY_MEDIA = {
  opening: {
    id: 'opening',
    title: "Chennai — bird's-eye coastal & urban view",
    src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/3/3b/Chennai_-_bird%27s-eye_view.ogv/Chennai_-_bird%27s-eye_view.ogv.480p.vp9.webm',
    mime: 'video/webm',
    poster: chennaiCoastAerial,
    license: 'CC BY-SA 4.0',
    attribution: 'SlowPhoton & Saiphani02 · Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Chennai_-_bird%27s-eye_view.ogv',
    contextNote: 'Chennai coastal aerial orientation — not live telemetry.',
  },
  groundwater: {
    id: 'groundwater',
    title: 'Tamil Nadu open groundwater well extraction',
    src: null,
    mime: 'image/jpeg',
    poster: tamilnaduWell,
    license: 'CC BY-SA 3.0',
    attribution: 'Thamizhpparithi Maari · Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:A_traditional_tool_to_drawn_water_from_a_well_1.JPG',
    contextNote: 'Regional groundwater well context — station depths originate from CGWB records.',
  },
  scarcity: {
    id: 'scarcity',
    title: 'Chembarambakkam Reservoir, Chennai',
    src: null,
    mime: 'image/jpeg',
    poster: chembarambakkamReservoir,
    license: 'CC BY-SA 4.0',
    attribution: 'Timothy A. Gonsalves · Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:East_Chembarambakkam_Lake_SE_Aerial_Jul25_A7CR_06036.jpg',
    contextNote: 'Chembarambakkam Lake, Chennai — supply volumes follow CMWSSB records.',
  },
  flooding: {
    id: 'flooding',
    title: 'Chennai monsoon floods (2015 aerial archive)',
    src: null,
    mime: 'image/jpeg',
    poster: chennaiFlood2015,
    license: 'GODL-India',
    attribution: 'Indian Air Force · Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:2015_South_Indian_flood_Chennai_by_Indian_Air_Force_helicopters.jpg',
    contextNote: 'Historical 2015 inundation photo — map highlights static terrain susceptibility, not live forecasts.',
  },
  contamination: {
    id: 'contamination',
    title: 'Water-quality testing laboratory bench',
    src: null,
    mime: 'image/jpeg',
    poster: waterLabTesting,
    license: 'Public domain',
    attribution: 'USEPA · Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Jar_testing_equipment_for_testing_water_quality._(15052115711).jpg',
    contextNote: 'Laboratory testing context — Chennai water readings come from TN SW GW and CPCB.',
  },
  overview: {
    id: 'overview',
    title: 'Marina Beach & Greater Chennai shoreline',
    src: null,
    mime: 'image/jpeg',
    poster: chennaiShoreline,
    license: 'CC BY-SA 4.0',
    attribution: 'KARTY JazZ · Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Marina_Beach_as_seen_from_Light_house..JPG',
    contextNote: 'Chennai urban shoreline context.',
  },
};
