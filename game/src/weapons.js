export const WEAPONS=Object.freeze({
 carbine:Object.freeze({name:'M-09 CARBINE',mag:12,damage:25,head:40,cadence:.21,reload:1.55,spread:.008,kick:.035,range:65,pellets:1}),
 breaker:Object.freeze({name:'BREAKER',mag:4,damage:14,head:20,cadence:.72,reload:1.9,spread:.075,kick:.09,range:22,pellets:7}),
 pistol:Object.freeze({name:'SIGNAL-7',mag:8,damage:22,head:35,cadence:.28,reload:1.2,spread:.014,kick:.047,range:45,pellets:1})
});
export const primary=v=>v==='breaker'?'breaker':'carbine';
export const weaponOf=p=>WEAPONS[p.weapon]||WEAPONS.carbine;
