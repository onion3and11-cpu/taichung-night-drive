// The four places the pictures are judged at. Everything that decides what is on the screen is written down here.
// place: where the player's vehicle ends up. run: how it gets there (metres a second, frames rolling, frames on the brake).
// camera: what the player would do with the mouse. Nothing in the game itself knows about these places.
const W=-Math.PI/2;
export const SEED=8406,SIZE=[1280,720];
export const SCENES={
 'caowu-rain':{name:'草悟道雨夜',time:22,weather:'rain',ride:{id:'car0',type:'car',model:'coupe',color:'#8f2f36'},place:{x:-943,z:104,yaw:W},run:{speed:13,roll:50,brake:34},camera:{yaw:W,pitch:.16,distance:5.8}},
 'station-rain':{name:'臺中車站雨夜',time:22,weather:'rain',ride:{id:'bike0',type:'bike',model:'scooter',color:'#c2a25e'},place:{x:23,z:144,yaw:0},run:{speed:0,roll:60,brake:0},camera:{yaw:0,pitch:.10,distance:4.1}},
 'street-rain':{name:'騎樓商店街雨夜',time:21,weather:'rain',ride:{id:'bike0',type:'bike',model:'scooter',color:'#c2a25e'},place:{x:-52,z:109,yaw:W},run:{speed:0,roll:60,brake:0},camera:{yaw:-.70,pitch:.05,distance:4.1}},
 'overpass-day':{name:'臺灣大道高架下',time:14,weather:'clear',ride:{id:'car0',type:'car',model:'sedan',color:'#5e8790'},place:{x:-700,z:102.6,yaw:W},run:{speed:0,roll:60,brake:0},camera:{yaw:W,pitch:-.06,distance:4.8}}
};
