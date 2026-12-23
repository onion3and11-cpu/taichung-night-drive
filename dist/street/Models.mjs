// Original fictional vehicles. Speeds are game balance, not real-world specifications.
const kmh=v=>v/3.6;
export const MODELS={
 scooter:{type:'bike',name:'巷口速克達',label:'SCOOTER',mass:.35,tough:1,max:kmh(74),reverse:kmh(8),accel:4.8,brake:9,steer:1.6},
 racer:{type:'bike',name:'夜鷹檔車',label:'NIGHTHAWK',mass:.4,tough:1,max:kmh(124),reverse:kmh(8),accel:8.2,brake:11,steer:1.55},
 sedan:{type:'car',name:'老街房車',label:'SEDAN',mass:1,tough:1,max:kmh(100),reverse:kmh(20),accel:5.6,brake:11,steer:1.3},
 taxi:{type:'car',name:'夜班計程車',label:'TAXI',mass:1,tough:1.15,max:kmh(108),reverse:kmh(20),accel:6,brake:11.5,steer:1.35},
 coupe:{type:'car',name:'赤焰跑車',label:'COUPE',mass:.95,tough:.95,max:kmh(138),reverse:kmh(22),accel:9.2,brake:14,steer:1.42},
 van:{type:'car',name:'貨運廂型車',label:'VAN',mass:1.7,tough:1.7,max:kmh(88),reverse:kmh(16),accel:4.4,brake:9.5,steer:1.1},
 cruiser:{type:'car',name:'巡邏車',label:'PATROL',mass:1.15,tough:1.4,max:kmh(122),reverse:kmh(22),accel:7.4,brake:13,steer:1.4}
};
export const PAINTS=['#5e8790','#cdbf9d','#a9604c','#7f8f84','#d8d3c6','#3d5872','#8f3f45','#c08a3e'];
export const modelOf=v=>MODELS[v?.model]||MODELS[v?.type==='bike'?'scooter':'sedan'];
export function trafficModel(type,random){if(type==='bike')return random()<.18?'racer':'scooter';const r=random();return r<.55?'sedan':r<.77?'taxi':r<.9?'van':'coupe'}
export const paintFor=(model,random)=>model==='taxi'?'#e2ac34':model==='cruiser'?'#e6e9e6':PAINTS[Math.floor(random()*PAINTS.length)];
