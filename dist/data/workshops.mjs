import {GARAGE} from '../street/story.mjs';
// Where a vehicle can be repaired, fitted and painted: the first one belongs to the story, the others save a drive back to Taichung.
// Kerbside places found by trial: room for a car, clear of junctions, parked cars, story spots and the doors of refuges (tests/workshops.mjs).
const w=(id,name,town,x,z,yaw)=>({id,name,town,x,z,yaw});
export const WORKSHOPS=[{...GARAGE,id:'xia',town:'臺中',yaw:Math.PI/2,main:true},
 w('qiqi','惠來車體','臺中七期',-1325.8,60,0),w('shalu','沙田車體','沙鹿',-4052.8,-60,0),w('taipei','復興車體','臺北',6848.8,-7148,Math.PI),w('keelung','雨港車體','基隆',8467,-7520.8,Math.PI/2),w('taoyuan','航城車體','桃園',4975,-6744.3,-Math.PI/2),w('hsinchu','風城車體','新竹',2383,-5490.8,Math.PI/2),
 w('changhua','扇形車體','彰化',-3157,1965.3,Math.PI/2),w('chiayi','阿里車體','嘉義',-2029,5727.3,Math.PI/2),w('tainan','府城車體','臺南',-3712,9129.3,Math.PI/2),w('kaohsiung','港都車體','高雄',-2912,11686.3,Math.PI/2),w('pingtung','椰林車體','屏東',-1301,11391.3,Math.PI/2),
 w('hualien','縱谷車體','花蓮',7263,2234.3,Math.PI/2),w('taitung','鯉魚車體','臺東',3536.3,10849,0),w('yilan','蘭陽車體','宜蘭',8483,-5108.8,Math.PI/2),w('magong','菊島車體','馬公',-9034.8,5047,0)];
// One distance for the prompt, the key and the work itself.
export const BAY=9;
const far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const workshopAt=p=>WORKSHOPS.find(q=>far(q,p)<BAY)||null;
export const nearestWorkshop=p=>WORKSHOPS.reduce((a,b)=>far(b,p)<far(a,p)?b:a);
