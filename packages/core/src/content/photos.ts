// Photo library: client photos (paradise-wedding.co.il, curated by tools/curate-photos.mjs, later ones
// added by hand). Files and non-localized metadata only. Alt texts are content and live per locale in
// data/<locale>/photos.json (every key below needs an alt there, checked at build time).
import type { ImageMetadata } from 'astro';
import archCliffShortDress from '../photos/arch-cliff-short-dress.jpg';
import stoneArchesChampagneKiss from '../photos/stone-arches-champagne-kiss.jpg';
import chalkCliffsLiftLaugh from '../photos/chalk-cliffs-lift-laugh.jpg';
import walkToSeaHillside from '../photos/walk-to-sea-hillside.jpg';
import whiteColonnadeForeheadKiss from '../photos/white-colonnade-forehead-kiss.jpg';
import hallCeremonyOfficiant from '../photos/hall-ceremony-officiant.jpg';
import seaArchForeheadsCloseup from '../photos/sea-arch-foreheads-closeup.jpg';
import whiteCliffEmbraceVeil from '../photos/white-cliff-embrace-veil.jpg';
import stoneArchesCheekKiss from '../photos/stone-arches-cheek-kiss.jpg';
import registrationTableCouple from '../photos/registration-table-couple.jpg';
import peachArchSunglassesJoy from '../photos/peach-arch-sunglasses-joy.jpg';
import vespaAvenueJoy from '../photos/vespa-avenue-joy.jpg';
import handsBouquetDetail from '../photos/hands-bouquet-detail.jpg';
import chalkCliffDipKissPanorama from '../photos/chalk-cliff-dip-kiss-panorama.jpg';
import cliffArchColourFlowers from '../photos/cliff-arch-colour-flowers.jpg';
import roseArchCertificateKiss from '../photos/rose-arch-certificate-kiss.webp';
import signingRegisterChampagne from '../photos/signing-register-champagne.jpg';
import weddingBusGuests from '../photos/wedding-bus-guests.jpg';
import blueShuttersKiss from '../photos/blue-shutters-kiss.jpg';
import whiteChapelWalk from '../photos/white-chapel-walk.jpg';
import cakeCutting from '../photos/cake-cutting.jpg';
import whiteRocksArchKiss from '../photos/white-rocks-arch-kiss.jpg';
import stoneArchesCeremonySmile from '../photos/stone-arches-ceremony-smile.jpg';
import brideHydrangeaArchRocks from '../photos/bride-hydrangea-arch-rocks.jpg';
import signingRegisterCouple from '../photos/signing-register-couple.jpg';
import cliffArchHandKiss from '../photos/cliff-arch-hand-kiss.jpg';
import stoneArchesCeremonyHands from '../photos/stone-arches-ceremony-hands.jpg';
import municipalityPlazaWalk from '../photos/municipality-plaza-walk.jpg';
import seaForeheadsSmile from '../photos/sea-foreheads-smile.jpg';
import hexagonArchTurquoiseHug from '../photos/hexagon-arch-turquoise-hug.webp';
import coastlineRoseArchLaugh from '../photos/coastline-rose-arch-laugh.jpg';
import vowsReadingLaugh from '../photos/vows-reading-laugh.jpg';
import hallCeremonyGuests from '../photos/hall-ceremony-guests.jpg';
import hilltopCityEmbrace from '../photos/hilltop-city-embrace.jpg';
import ringsGlassBoxRoses from '../photos/rings-glass-box-roses.jpg';
import bouquetLisianthus from '../photos/bouquet-lisianthus.jpg';
import ringsHusbandCard from '../photos/rings-husband-card.jpg';
import ringsSeashellSand from '../photos/rings-seashell-sand.jpg';
// Client photos for the new site (Drive folder SAIT-NEW26, Dec 2026), added by hand.
import cliffArchPetalsWalk from '../photos/cliff-arch-petals-walk.jpg';
import brideVeilWhiteArchRocks from '../photos/bride-veil-white-arch-rocks.jpg';
import brideWhiteArchSeaCloseup from '../photos/bride-white-arch-sea-closeup.jpg';
import aislePetalsCoupleSmile from '../photos/aisle-petals-couple-smile.jpg';
import cliffWhiteArchCeremonyGuests from '../photos/cliff-white-arch-ceremony-guests.jpg';
import bohoArchCliffKissPortrait from '../photos/boho-arch-cliff-kiss-portrait.jpg';
import signingTableEmbrace from '../photos/signing-table-embrace.jpg';
import whiteColonnadeEmbrace from '../photos/white-colonnade-embrace.jpg';
import whiteColonnadeWalkPortrait from '../photos/white-colonnade-walk-portrait.jpg';
import whiteRocksCoastWalk from '../photos/white-rocks-coast-walk.jpg';
import rockyCoastEmbracePortrait from '../photos/rocky-coast-embrace-portrait.jpg';
import ringsOnSeashells from '../photos/rings-on-seashells.jpg';
import cliffArchKissPortrait from '../photos/cliff-arch-kiss-portrait.jpg';
import guestsPetalsStringLights from '../photos/guests-petals-string-lights.jpg';
import seasideDinnerTableArch from '../photos/seaside-dinner-table-arch.jpg';
import terraceCanopyKissPalms from '../photos/terrace-canopy-kiss-palms.jpg';
import bohoCanopyCliffSea from '../photos/boho-canopy-cliff-sea.jpg';

export interface PhotoFile {
  key: string;
  src: ImageMetadata;
  orientation: 'landscape' | 'portrait';
  setting: string;
  /** 1..5 editorial quality score */
  quality: number;
}

export const PHOTO_FILES = {
  'arch-cliff-short-dress': { key: 'arch-cliff-short-dress', src: archCliffShortDress, orientation: 'portrait', setting: "clifftop / sea / flower arch", quality: 4 },
  'stone-arches-champagne-kiss': { key: 'stone-arches-champagne-kiss', src: stoneArchesChampagneKiss, orientation: 'portrait', setting: "stone-arch courtyard venue", quality: 4 },
  'chalk-cliffs-lift-laugh': { key: 'chalk-cliffs-lift-laugh', src: chalkCliffsLiftLaugh, orientation: 'portrait', setting: "white chalk cliffs / flower arch", quality: 4 },
  'walk-to-sea-hillside': { key: 'walk-to-sea-hillside', src: walkToSeaHillside, orientation: 'portrait', setting: "hillside / sea view / sky", quality: 4 },
  'white-colonnade-forehead-kiss': { key: 'white-colonnade-forehead-kiss', src: whiteColonnadeForeheadKiss, orientation: 'portrait', setting: "white arched colonnade", quality: 4 },
  'hall-ceremony-officiant': { key: 'hall-ceremony-officiant', src: hallCeremonyOfficiant, orientation: 'portrait', setting: "indoor ceremony hall", quality: 4 },
  'sea-arch-foreheads-closeup': { key: 'sea-arch-foreheads-closeup', src: seaArchForeheadsCloseup, orientation: 'portrait', setting: "sea / flower arch close-up", quality: 5 },
  'white-cliff-embrace-veil': { key: 'white-cliff-embrace-veil', src: whiteCliffEmbraceVeil, orientation: 'portrait', setting: "white cliffs / sea", quality: 4 },
  'stone-arches-cheek-kiss': { key: 'stone-arches-cheek-kiss', src: stoneArchesCheekKiss, orientation: 'portrait', setting: "stone-arch courtyard venue", quality: 4 },
  'registration-table-couple': { key: 'registration-table-couple', src: registrationTableCouple, orientation: 'portrait', setting: "stone-arch courtyard / registration table", quality: 3 },
  'peach-arch-sunglasses-joy': { key: 'peach-arch-sunglasses-joy', src: peachArchSunglassesJoy, orientation: 'portrait', setting: "seaside white rock / flower arch", quality: 4 },
  'vespa-avenue-joy': { key: 'vespa-avenue-joy', src: vespaAvenueJoy, orientation: 'portrait', setting: "street / park, Vespa", quality: 4 },
  'hands-bouquet-detail': { key: 'hands-bouquet-detail', src: handsBouquetDetail, orientation: 'landscape', setting: "detail / hands & bouquet", quality: 4 },
  'chalk-cliff-dip-kiss-panorama': { key: 'chalk-cliff-dip-kiss-panorama', src: chalkCliffDipKissPanorama, orientation: 'landscape', setting: "white chalk cliffs / sea panorama", quality: 5 },
  'cliff-arch-colour-flowers': { key: 'cliff-arch-colour-flowers', src: cliffArchColourFlowers, orientation: 'landscape', setting: "clifftop / sea / flower arch", quality: 5 },
  'rose-arch-certificate-kiss': { key: 'rose-arch-certificate-kiss', src: roseArchCertificateKiss, orientation: 'landscape', setting: "seaside cliff / flower arch / certificate", quality: 4 },
  'signing-register-champagne': { key: 'signing-register-champagne', src: signingRegisterChampagne, orientation: 'landscape', setting: "stone-arch courtyard / signing", quality: 5 },
  'wedding-bus-guests': { key: 'wedding-bus-guests', src: weddingBusGuests, orientation: 'landscape', setting: "street / wedding bus with guests", quality: 4 },
  'blue-shutters-kiss': { key: 'blue-shutters-kiss', src: blueShuttersKiss, orientation: 'landscape', setting: "old-town street / blue shutters", quality: 4 },
  'white-chapel-walk': { key: 'white-chapel-walk', src: whiteChapelWalk, orientation: 'landscape', setting: "white chapel exterior", quality: 4 },
  'cake-cutting': { key: 'cake-cutting', src: cakeCutting, orientation: 'landscape', setting: "indoor restaurant / cake", quality: 4 },
  'white-rocks-arch-kiss': { key: 'white-rocks-arch-kiss', src: whiteRocksArchKiss, orientation: 'landscape', setting: "white rocks / sea / flower arch", quality: 4 },
  'stone-arches-ceremony-smile': { key: 'stone-arches-ceremony-smile', src: stoneArchesCeremonySmile, orientation: 'landscape', setting: "stone-arch courtyard venue", quality: 4 },
  'bride-hydrangea-arch-rocks': { key: 'bride-hydrangea-arch-rocks', src: brideHydrangeaArchRocks, orientation: 'landscape', setting: "clifftop / sea / white arch / landmark rocks", quality: 5 },
  'signing-register-couple': { key: 'signing-register-couple', src: signingRegisterCouple, orientation: 'landscape', setting: "stone-arch courtyard / signing", quality: 3 },
  'cliff-arch-hand-kiss': { key: 'cliff-arch-hand-kiss', src: cliffArchHandKiss, orientation: 'landscape', setting: "clifftop / bay / flower arch", quality: 4 },
  'stone-arches-ceremony-hands': { key: 'stone-arches-ceremony-hands', src: stoneArchesCeremonyHands, orientation: 'landscape', setting: "stone-arch courtyard ceremony", quality: 4 },
  'municipality-plaza-walk': { key: 'municipality-plaza-walk', src: municipalityPlazaWalk, orientation: 'landscape', setting: "municipality exterior", quality: 5 },
  'sea-foreheads-smile': { key: 'sea-foreheads-smile', src: seaForeheadsSmile, orientation: 'landscape', setting: "seaside close-up", quality: 4 },
  'hexagon-arch-turquoise-hug': { key: 'hexagon-arch-turquoise-hug', src: hexagonArchTurquoiseHug, orientation: 'landscape', setting: "white rocks / turquoise sea / boho arch", quality: 4 },
  'coastline-rose-arch-laugh': { key: 'coastline-rose-arch-laugh', src: coastlineRoseArchLaugh, orientation: 'landscape', setting: "clifftop / coastline / flower arch", quality: 4 },
  'vows-reading-laugh': { key: 'vows-reading-laugh', src: vowsReadingLaugh, orientation: 'landscape', setting: "stone-arch courtyard ceremony", quality: 4 },
  'hall-ceremony-guests': { key: 'hall-ceremony-guests', src: hallCeremonyGuests, orientation: 'landscape', setting: "indoor ceremony hall with guests", quality: 4 },
  'hilltop-city-embrace': { key: 'hilltop-city-embrace', src: hilltopCityEmbrace, orientation: 'landscape', setting: "hilltop / city view", quality: 4 },
  'rings-glass-box-roses': { key: 'rings-glass-box-roses', src: ringsGlassBoxRoses, orientation: 'landscape', setting: "detail / rings & bouquet", quality: 4 },
  'bouquet-lisianthus': { key: 'bouquet-lisianthus', src: bouquetLisianthus, orientation: 'landscape', setting: "detail / bouquet", quality: 3 },
  'rings-husband-card': { key: 'rings-husband-card', src: ringsHusbandCard, orientation: 'landscape', setting: "detail / rings & card", quality: 4 },
  'rings-seashell-sand': { key: 'rings-seashell-sand', src: ringsSeashellSand, orientation: 'landscape', setting: "detail / rings in seashell", quality: 4 },
  'cliff-arch-petals-walk': { key: 'cliff-arch-petals-walk', src: cliffArchPetalsWalk, orientation: 'landscape', setting: "cliff / sea / flower arch / petals", quality: 5 },
  'bride-veil-white-arch-rocks': { key: 'bride-veil-white-arch-rocks', src: brideVeilWhiteArchRocks, orientation: 'portrait', setting: "white rocks / sea / white arch", quality: 5 },
  'bride-white-arch-sea-closeup': { key: 'bride-white-arch-sea-closeup', src: brideWhiteArchSeaCloseup, orientation: 'portrait', setting: "white arch / sea", quality: 4 },
  'aisle-petals-couple-smile': { key: 'aisle-petals-couple-smile', src: aislePetalsCoupleSmile, orientation: 'landscape', setting: "garden ceremony / guests / petals", quality: 5 },
  'cliff-white-arch-ceremony-guests': { key: 'cliff-white-arch-ceremony-guests', src: cliffWhiteArchCeremonyGuests, orientation: 'landscape', setting: "cliff / sea / ceremony with guests", quality: 4 },
  'boho-arch-cliff-kiss-portrait': { key: 'boho-arch-cliff-kiss-portrait', src: bohoArchCliffKissPortrait, orientation: 'portrait', setting: "cliff / sea / boho drape arch", quality: 5 },
  'signing-table-embrace': { key: 'signing-table-embrace', src: signingTableEmbrace, orientation: 'landscape', setting: "stone arch courtyard / table with champagne", quality: 5 },
  'white-colonnade-embrace': { key: 'white-colonnade-embrace', src: whiteColonnadeEmbrace, orientation: 'portrait', setting: "white arched colonnade", quality: 5 },
  'white-colonnade-walk-portrait': { key: 'white-colonnade-walk-portrait', src: whiteColonnadeWalkPortrait, orientation: 'portrait', setting: "white arched colonnade", quality: 4 },
  'white-rocks-coast-walk': { key: 'white-rocks-coast-walk', src: whiteRocksCoastWalk, orientation: 'landscape', setting: "white rocks coast / sea / islet", quality: 5 },
  'rocky-coast-embrace-portrait': { key: 'rocky-coast-embrace-portrait', src: rockyCoastEmbracePortrait, orientation: 'portrait', setting: "rocky coast / sea / islet", quality: 4 },
  'rings-on-seashells': { key: 'rings-on-seashells', src: ringsOnSeashells, orientation: 'portrait', setting: "detail / rings on seashells", quality: 4 },
  'cliff-arch-kiss-portrait': { key: 'cliff-arch-kiss-portrait', src: cliffArchKissPortrait, orientation: 'portrait', setting: "cliff / sea / flower arch", quality: 5 },
  'guests-petals-string-lights': { key: 'guests-petals-string-lights', src: guestsPetalsStringLights, orientation: 'landscape', setting: "seaside arch / string lights / guests", quality: 4 },
  'seaside-dinner-table-arch': { key: 'seaside-dinner-table-arch', src: seasideDinnerTableArch, orientation: 'portrait', setting: "seaside deck / dinner table", quality: 4 },
  'terrace-canopy-kiss-palms': { key: 'terrace-canopy-kiss-palms', src: terraceCanopyKissPalms, orientation: 'portrait', setting: "stone terrace / drape canopy / palms", quality: 4 },
  'boho-canopy-cliff-sea': { key: 'boho-canopy-cliff-sea', src: bohoCanopyCliffSea, orientation: 'landscape', setting: "cliff / sea / empty drape canopy", quality: 5 },
} satisfies Record<string, PhotoFile>;

export type PhotoKey = keyof typeof PHOTO_FILES;
export const PHOTO_KEYS = Object.keys(PHOTO_FILES) as [PhotoKey, ...PhotoKey[]];
