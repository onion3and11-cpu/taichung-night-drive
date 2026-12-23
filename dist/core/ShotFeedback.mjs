import {FEEL} from '../data/armory.mjs';
export const SHOT_FEEDBACK={pistol:[.014,18],heavyPistol:[.022,25],revolver:[.024,26],compact:[.011,14],smg:[.008,12],microSmg:[.006,10],rifle:[.012,17],carbine:[.01,15],shotgun:[.030,32],autoShotgun:[.024,26],marksman:[.023,25],sniper:[.035,35]};
export class ShotFeedback{
 constructor(camera,{navigator=globalThis.navigator,recoil=true,haptics=true}={}){this.camera=camera;this.navigator=navigator;this.recoil=recoil;this.haptics=haptics;this.lastPulse=-Infinity;this.supported=typeof navigator?.vibrate==='function'}
 shot(weapon,{mobile=false,aim=false,clock=0}={}){const [strength,duration]=SHOT_FEEDBACK[weapon]||SHOT_FEEDBACK.pistol;if(this.recoil){this.camera.kick(strength*(aim?.72:1));const f=FEEL[weapon];if(f)this.camera.climb?.(f.climb*(aim?.8:1)*(mobile?.45:1),(Math.random()-.5)*2*f.drift*(mobile?.4:1))}if(!mobile||!this.haptics||!this.supported||clock-this.lastPulse<.06||this.navigator.userActivation?.hasBeenActive===false)return;try{this.navigator.vibrate(duration);this.lastPulse=clock}catch{this.supported=false}}
 stop(){this.camera.clearRecoil();this.lastPulse=-Infinity;if(this.supported)try{this.navigator.vibrate(0)}catch{this.supported=false}}
}
