import {REGIONAL_CONFIG} from './regions.mjs';
// V4 play configuration. Earlier configurations stay unchanged for their regression tests.
export const STREET_CONFIG={...REGIONAL_CONFIG,street:true,populationSettings:{...REGIONAL_CONFIG.populationSettings,vehicles:28,pedestrians:60,traffic:[8,18,26],people:[16,38,58]},parked:[4,9,14]};
