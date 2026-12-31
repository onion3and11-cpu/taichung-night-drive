export const SAVE_KEY='taichung3d-v3';
export class SaveManager{
 constructor(storage,key=SAVE_KEY){this.storage=storage;this.key=key;this.available=true;this.lastSaved=0;this.legacy=false}
 load(){try{for(const key of [...new Set([this.key,SAVE_KEY,'taichung3d-v2','taichung3d-v1'])]){const raw=this.storage.getItem(key);if(!raw)continue;try{const value=JSON.parse(raw);if(!value||typeof value!=='object'||Array.isArray(value)||!Number.isFinite(value.money))continue;this.legacy=key!==this.key;// More money than a wallet holds, from before there was a bank: the file as it was is put aside before anything is moved.
   if(value.money>999999&&!value.street?.bank)try{if(!this.storage.getItem(this.key+'-original'))this.storage.setItem(this.key+'-original',raw)}catch{}return raw}catch{}}return null}catch{this.available=false;return null}}
 // The file as it was before the bank opened, if there was a reason to keep it.
 original(){try{return this.storage.getItem(this.key+'-original')}catch{return null}}
 save(game){try{const raw=game.serialize(),value=JSON.parse(raw);if(![value.money,value.player.x,value.player.z,value.player.yaw,value.player.hp].every(Number.isFinite))throw Error('Invalid state');this.storage.setItem(this.key,raw);this.available=true;this.lastSaved=game.clock;return true}catch{this.available=false;return false}}
}
