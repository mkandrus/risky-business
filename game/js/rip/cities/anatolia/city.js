// The cave hotels of Cappadocia. (R, app) => place, see WORLD.md and docs/notes/cities.md.
import { city } from '../kit/place.js';
import { CITY } from './map.js';
import { SIGNS } from './signs.js';
import { life } from './life.js';
export default city(CITY, { signs: SIGNS, life });
