// Prints one ride in words. node assets-src/transit/ride.mjs valparaiso 7
import { makeRide, print } from '../../game/js/transit/ride.js';
import { CITIES } from '../../game/js/transit/cities.js';
const [id = 'valparaiso', seed = '1'] = process.argv.slice(2);
console.log(CITIES[id] ? print(makeRide(id, seed)) : `No such city. Try ${Object.keys(CITIES).join(', ')}`);
