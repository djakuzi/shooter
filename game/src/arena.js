export const BOUNDS=Object.freeze({x:22,z:17});
export const SPAWNS=Object.freeze([{x:-17,z:0,yaw:Math.PI/2-.48},{x:17,z:0,yaw:-Math.PI/2-.48}]);
export const RELAY=Object.freeze({x:0,z:0,r:3.5});
const pair=(x,z,w,d,h,kind)=>[{x,z,w,d,h,kind},{x:-x,z:-z,w,d,h,kind}];
export const BLOCKS=Object.freeze([
  ...pair(-12,0,1.8,3.6,2.7,'barrier'),
  ...pair(-8,-5,4.4,6,3.8,'transformer'),
  ...pair(-8,7.3,5.6,2.4,2.35,'crate'),
  ...pair(-2.8,-10.8,2.8,4.6,4.4,'column'),
  ...pair(-14,10.5,4.4,2.5,3.1,'transformer'),
  ...pair(-14,-10.5,3.8,2.5,1.8,'crate'),
  ...pair(-3.9,3.8,1.6,3.0,1.4,'barrier'),
  ...pair(-1.7,12.9,4.0,2.1,.72,'platform').map(b=>({...b,walkable:true})),
  ...pair(2.1,14.2,3.0,2.1,1.4,'platform').map(b=>({...b,walkable:true})),
  ...pair(-5.3,12.9,2.8,2.1,.34,'platform').map(b=>({...b,walkable:true})),
  ...pair(5.2,15.2,.7,2.3,4.85,'bulkhead'),
  ...pair(12.8,15.2,.7,2.3,4.85,'bulkhead'),
  ...pair(9,16.3,4.4,.85,4.6,'bulkhead'),
  ...pair(9,14,9.2,4.7,.25,'overhead').map(b=>({...b,base:4.875})),
  {x:0,z:-17.5,w:45,d:1,h:7,kind:'wall'},
  {x:0,z:17.5,w:45,d:1,h:7,kind:'wall'},
  {x:-22.5,z:0,w:1,d:34,h:7,kind:'wall'},
  {x:22.5,z:0,w:1,d:34,h:7,kind:'wall'}
]);
