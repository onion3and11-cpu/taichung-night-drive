// Where the solid parts of things that fly are, seen from the middle on the ground: left, right, bottom, top, back, front. Measured off
// the models (art/taiwanData.mjs, art/WarKit.mjs), so that a round that is seen to pass a tail or a wing passes it, and one that is
// seen to touch it counts. Rotor blades and propellers are air.
const pair=(a,b,...r)=>[[a,b,...r],[-b,-a,...r]];
const jet=[[-.95,.95,.9,2.65,-7,4.8],[-.62,.62,1,2.35,4.8,6.8],...pair(.95,1.8,1.1,2.45,-5.6,-2.4),[-3,3,1,1.5,-1.9,1],[-6.5,6.5,1.1,2,-2.4,-.4],[-.22,.22,2.6,4.4,-7.6,-5],[-2.6,2.6,4.1,4.45,-7.8,-6.8]];
export const SOLID={
 heli:[[-1.1,1.1,.45,2.8,-2.45,2.65],[-.36,.36,1.38,2.38,-6.4,-2.4],[-1.02,1.02,1.65,2.38,-6.45,-5.25],[-.22,.36,1.3,3.2,-7.1,-5.9],[-.28,.28,2.75,3.35,-.6,.35],...pair(.84,1.16,0,.4,-2.3,2.3)],
 plane:[[-.64,.64,.55,2.25,-4.7,3],[-5.55,5.55,2,2.82,-.6,1.15],[-1.8,1.8,1.05,1.65,-4.75,-3.6],[-.16,.16,1.6,2.8,-4.8,-3.7]],
 jet,liner:jet.map(b=>b.map(v=>v*2.1)),
 kite:[[-1.4,1.4,1.2,2.85,-6.2,4],[-.68,.68,1.35,2.6,4,8],[-4.95,4.95,1.5,2,-2.9,-.2],[-3.2,3.2,1.5,2,-.2,1.5],[-3,3,1.55,2.1,-6.4,-4.8],...pair(1.3,2.15,2,4,-6.2,-4.2)]
};
// The middle of the body: what a weapon that helps with aiming points at.
export const CENTRE={heli:1.62,plane:1.4,jet:1.75,liner:3.6,kite:2,balloon:1.2};
export const centre=v=>CENTRE[v?.model]??.95;
