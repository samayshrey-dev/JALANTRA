import heroChennaiPoster from '../assets/images/hero-chennai-water.jpg';
import groundwaterPoster from '../assets/images/module-groundwater.jpg';
import scarcityFloodPoster from '../assets/images/module-scarcity-flood.jpg';
import contaminationPoster from '../assets/images/module-water-quality.jpg';

/**
 * Verified documentary video and fallback poster manifest for the JALNETRA M3 landing chapters.
 *
 * Every external video URL below was verified directly via Wikimedia Commons API + HTTP HEAD 200
 * checks (video/webm, compact 480p VP9 transcodes or native WebM).
 *
 * SCIENTIFIC INTEGRITY:
 * Documentary footage provides editorial visual context only. It does NOT represent live Chennai
 * sensor streams, current storm events, or real-time contamination alerts.
 */
export const DOCUMENTARY_MEDIA = {
  opening: {
    id: 'opening',
    title: "Chennai — bird's-eye coastal & urban view",
    src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/3/3b/Chennai_-_bird%27s-eye_view.ogv/Chennai_-_bird%27s-eye_view.ogv.480p.vp9.webm',
    mime: 'video/webm',
    poster: heroChennaiPoster,
    license: 'CC BY-SA 4.0',
    attribution: 'SlowPhoton · Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Chennai_-_bird%27s-eye_view.ogv',
    durationSec: 14,
    approxSizeMb: 1.7,
    contextNote:
      'Aerial footage of Chennai for geographic orientation only — not live telemetry.',
  },
  groundwater: {
    id: 'groundwater',
    title: 'Indian agricultural tube-well extraction (2023)',
    src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/c/ca/Video_of_a_tube-well_in_Chugawan_village%2C_Moga_tehsil%2C_Moga_district%2C_Punjab%2C_India%2C_19_April_2023.webm/Video_of_a_tube-well_in_Chugawan_village%2C_Moga_tehsil%2C_Moga_district%2C_Punjab%2C_India%2C_19_April_2023.webm.480p.vp9.webm',
    mime: 'video/webm',
    poster: groundwaterPoster,
    license: 'CC BY-SA 4.0',
    attribution: 'MaplesyrupSushi · Wikimedia Commons',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Video_of_a_tube-well_in_Chugawan_village,_Moga_tehsil,_Moga_district,_Punjab,_India,_19_April_2023.webm',
    durationSec: 21,
    approxSizeMb: 2.7,
    contextNote:
      'Documentary visual context (tube-well extraction in India) — depth figures below come from verified Chennai CGWB monitoring stations.',
  },
  scarcity: {
    id: 'scarcity',
    title: 'Reservoir water drawdown scene',
    src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/6/62/Magic_Reservoir_ID.webm/Magic_Reservoir_ID.webm.480p.vp9.webm',
    mime: 'video/webm',
    poster: scarcityFloodPoster,
    license: 'CC BY-SA 3.0',
    attribution: 'Fredlyfish4 · Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Magic_Reservoir_ID.webm',
    durationSec: 30,
    approxSizeMb: 3.8,
    contextNote:
      'Documentary reservoir visual context — storage, capacity, and outflow metrics are verified Chennai six-reservoir CMWSSB records.',
  },
  flooding: {
    id: 'flooding',
    title: 'South Indian urban monsoon downpour (2013)',
    src: 'https://upload.wikimedia.org/wikipedia/commons/4/43/Heavy_rainfall_in_Bengaluru%2C_30May2013.webm',
    mime: 'video/webm',
    poster: scarcityFloodPoster,
    license: 'CC BY-SA 3.0',
    attribution: 'Subhashish Panigrahi · Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Heavy_rainfall_in_Bengaluru,_30May2013.webm',
    durationSec: 31,
    approxSizeMb: 7.5,
    contextNote:
      'Documentary monsoon rainfall context (South India) — Chennai flood mapping depicts static terrain & drainage susceptibility, not real-time storm alerts.',
  },
  contamination: {
    id: 'contamination',
    title: 'Water-quality laboratory coagulation jar test',
    src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c1/Jar_test_for_coagulation.webm/Jar_test_for_coagulation.webm.480p.vp9.webm',
    mime: 'video/webm',
    poster: contaminationPoster,
    license: 'CC BY-SA 4.0',
    attribution: 'Jigchen L. Norbu · Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Jar_test_for_coagulation.webm',
    durationSec: 6,
    approxSizeMb: 0.6,
    contextNote:
      'Documentary water-testing laboratory visual context — readings below reflect actual Chennai TN SW GW and CPCB station records.',
  },
  overview: {
    id: 'overview',
    title: 'Greater Chennai unified water basin',
    src: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/3/3b/Chennai_-_bird%27s-eye_view.ogv/Chennai_-_bird%27s-eye_view.ogv.480p.vp9.webm',
    mime: 'video/webm',
    poster: heroChennaiPoster,
    license: 'CC BY-SA 4.0',
    attribution: 'SlowPhoton · Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Chennai_-_bird%27s-eye_view.ogv',
    durationSec: 14,
    approxSizeMb: 1.7,
    contextNote:
      'Aerial Chennai context transitioning directly to the unified four-domain verified PostGIS map.',
  },
};
