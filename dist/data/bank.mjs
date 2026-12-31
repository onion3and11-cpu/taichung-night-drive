// 夜行銀號. Two branches one can walk into, in buildings that were there before (world/RegionalWorld.mjs hangs up the sign), and machines on the pavement.
// `building` is the number of the house in the central layout; the machines stand against a wall, `yaw` is the way their screen looks.
export const BANK_SIGN='夜行銀號';
export const BRANCHES=[{id:'green',name:'綠川分行',building:61},{id:'seventh',name:'七期分行',building:269}];
// Against the closed shutter of a shop, under its arcade: nothing else is asked for in those places.
const atm=(id,name,x,z,yaw)=>Object.freeze({id,name,x,z,yaw,stand:Object.freeze({x:x+Math.sin(yaw),z:z+Math.cos(yaw)})}),Q=Math.PI/2;
export const ATMS=Object.freeze([
 atm('station','臺中車站前',-14.33,173.58,Q),atm('seventh','七期',-1241.21,119.13,Math.PI),atm('fengchia','逢甲',-1433.02,-413.53,0),atm('shalu','沙鹿',-4045.47,-75.55,-Q),atm('fengyuan','豐原',227.67,-1724.69,Q),
 atm('taipei','臺北',6834.89,-7196.87,Math.PI),atm('tainan','臺南',-3732.45,9136.33,Math.PI),atm('kaohsiung','高雄',-2856.13,11744.68,Q),atm('hualien','花蓮',7224.33,2270.51,-Q),atm('magong','馬公',-9067.02,5059.07,0)
]);
export const CASH=999999,KEEP=9999999,FEE=.10,LINES=20,REACH=1.7;
