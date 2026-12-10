import test from 'node:test';
import assert from 'node:assert/strict';
import {Peer} from '../apps/client/src/core/peer.js';
const host='a=candidate:1 1 udp 2122260223 192.0.2.1 60000 typ host';
class FakeRTC extends EventTarget{
 constructor(){super();this.connectionState='new';this.iceConnectionState='new';this.iceGatheringState='complete';this.signalingState='stable';this.localDescription={sdp:'v=0\r\n'+host};this.remoteDescription=null;this.closeCalls=0;}
 close(){this.closeCalls++;this.connectionState='closed';}
 connection(state){this.connectionState=state;this.onconnectionstatechange?.();}
 ice(state){this.iceConnectionState=state;this.oniceconnectionstatechange?.();}
}
function fixture(t){
 const previous=globalThis.RTCPeerConnection;globalThis.RTCPeerConnection=FakeRTC;
 t.after(()=>{globalThis.RTCPeerConnection=previous;});
 const states=[],diagnostics=[],closed=[],p=new Peer({ice:{mode:'lan'},onStatus:s=>states.push(s),onDiagnostics:d=>diagnostics.push(d),onClose:r=>closed.push(r)});
 t.after(()=>p.close());return {p,states,diagnostics,closed};
}
test('pending guest ICE failure does not close peer or discard signaling',async t=>{
 const {p,states,closed}=fixture(t);p.pc.connection('failed');
 assert.equal(p.closed,false);assert.equal(p.pc.closeCalls,0);assert.deepEqual(closed,[]);assert.deepEqual(states,['failed']);
 await p.gather();assert.equal(p.gatherInfo.host,1);assert.equal(p.closed,false);
});
test('pending ICE state failure is reported even without connectionState failure',t=>{
 const {p,states}=fixture(t);p.pc.ice('failed');assert.deepEqual(states,['failed']);assert.equal(p.closed,false);
});
test('established match failure still closes peer',t=>{
 const {p,closed}=fixture(t);p.opened=true;p.pc.connection('failed');
 assert.equal(p.closed,true);assert.equal(p.pc.closeCalls,1);assert.equal(closed.length,1);
});
test('explicit close remains idempotent',t=>{
 const {p,closed}=fixture(t);p.close('user retry');p.close('again');assert.equal(p.pc.closeCalls,1);assert.deepEqual(closed,['user retry']);
});
test('diagnostics expose candidate counts and states, never raw SDP addresses',t=>{
 const {p,diagnostics}=fixture(t);p.reportDiagnostics();
 const d=diagnostics.at(-1);assert.equal(d.local.host,1);assert.equal(d.remote.total,0);assert.equal(d.gathering,'complete');
 assert.ok(!JSON.stringify(d).includes('192.0.2.1'));
});
test('pending data channel failure does not close the signaling peer',t=>{
 const {p,states}=fixture(t);const c={readyState:'connecting',close(){}};p.bind(c,'control');c.onerror();c.onclose();
 assert.equal(p.closed,false);assert.deepEqual(states,['failed','failed']);
});
