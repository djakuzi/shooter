import test from 'node:test';
import assert from 'node:assert/strict';
import {iceConfig,candidateSummary,gatherCandidates,describeGather} from '../apps/client/src/core/ice.js';
const host='a=candidate:1 1 udp 2122260223 192.0.2.1 60000 typ host';
const srflx='a=candidate:2 1 udp 1686052607 198.51.100.2 60001 typ srflx raddr 192.0.2.1 rport 60000';
const relay='a=candidate:3 1 udp 16777215 203.0.113.1 60002 typ relay';
class FakePC extends EventTarget{
 constructor(sdp='',state='gathering'){super();this.iceGatheringState=state;this.localDescription={sdp};}
 complete(sdp){this.localDescription={sdp};this.iceGatheringState='complete';this.dispatchEvent(new Event('icegatheringstatechange'));}
}
test('auto has independent STUN providers; LAN has no external ICE service',()=>{
 assert.equal(iceConfig().iceServers.length,2);assert.deepEqual(iceConfig({mode:'lan'}),{iceServers:[]});
});
test('TURN is explicit and requires user supplied temporary credentials',()=>{
 assert.throws(()=>iceConfig({mode:'turn',url:'https://example.com',username:'a',credential:'b'}));
 assert.throws(()=>iceConfig({mode:'turn',url:'turn:example.com:3478'}));
 assert.deepEqual(iceConfig({mode:'turn',url:'turns:example.com:443?transport=tcp',username:'u',credential:'p'}),{iceServers:[{urls:'turns:example.com:443?transport=tcp',username:'u',credential:'p'}],iceTransportPolicy:'relay'});
});
test('candidate summary returns counts only, never private addresses',()=>{
 assert.deepEqual(candidateSummary([host,srflx,relay].join('\r\n')),{host:1,srflx:1,prflx:0,relay:1,total:3});
});
test('completed gathering returns candidates without waiting for timeout',async()=>{
 const pc=new FakePC(host,'complete');const info=await gatherCandidates(pc,{timeout:100});
 assert.equal(info.total,1);assert.equal(info.timedOut,false);
});
test('stalled STUN preserves gathered candidates at deadline',async()=>{
 const pc=new FakePC([host,srflx].join('\n'));const info=await gatherCandidates(pc,{timeout:10});
 assert.equal(info.timedOut,true);assert.equal(info.srflx,1);assert.match(describeGather(info),/PARTIAL ICE/);
});
test('host-only timeout returns a usable code warning rather than rejecting',async()=>{
 const info=await gatherCandidates(new FakePC(host),{timeout:10});assert.equal(info.host,1);assert.match(describeGather(info),/HOST ROUTES ONLY/);
});
test('no candidates is an actionable failure, complete or timed out',async()=>{
 await assert.rejects(gatherCandidates(new FakePC('','complete'),{timeout:10}),/No ICE candidates/);
 await assert.rejects(gatherCandidates(new FakePC(),{timeout:10}),/No ICE candidates/);
});
test('TURN mode rejects absence of relay, accepts a gathered relay',async()=>{
 await assert.rejects(gatherCandidates(new FakePC(host),{mode:'turn',timeout:10}),/No TURN relay/);
 const info=await gatherCandidates(new FakePC(relay,'complete'),{mode:'turn'});assert.equal(info.relay,1);
});
test('cancellation removes listener and deadline',async()=>{
 let cancel;const pc=new FakePC(host);const p=gatherCandidates(pc,{timeout:100,onCancel:fn=>{cancel=fn;}});
 cancel();await assert.rejects(p,/cancelled/);assert.equal(cancel,null);pc.complete(host);
});
test('gathering completion after initial state uses final SDP',async()=>{
 const pc=new FakePC();const p=gatherCandidates(pc,{timeout:100});pc.complete(srflx);assert.equal((await p).srflx,1);
});
