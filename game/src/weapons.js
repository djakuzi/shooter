// Fictional arena-game tuning; a single source for simulation, protocol and HUD.
export const WEAPONS=Object.freeze({
 carbine:Object.freeze({name:'M-09 CARBINE',mag:18,reload:1.55,cadence:.19,body:25,head:40,range:55,spread:.007,pellets:1,recoil:.014}),
 shotgun:Object.freeze({name:'BREAKER / 12',mag:5,reload:1.85,cadence:.78,body:12,head:16,range:19,spread:.065,pellets:7,recoil:.044}),
 pistol:Object.freeze({name:'SIGNAL-7',mag:8,reload:1.15,cadence:.25,body:20,head:32,range:36,spread:.012,pellets:1,recoil:.02})
});
export const PRIMARY=['carbine','shotgun'];
export const weaponFor=p=>WEAPONS[p.weapon]||WEAPONS.carbine;
export function spreadOffset(seed,pellet,radius){
 // Deterministic independent samples, not Math.random (replayable headless).
 let n=(Math.imul(seed+1,1664525)+Math.imul(pellet+17,1013904223))>>>0;
 n=(n^(n>>>16))>>>0;n=Math.imul(n,0x45d9f3b)>>>0;
 const a=(n/4294967296)*Math.PI*2;
 n=(Math.imul(n,1664525)+1013904223)>>>0;
 const r=Math.sqrt(n/4294967296)*radius;
 return [Math.cos(a)*r,Math.sin(a)*r];
}
