import test from 'node:test';
import assert from 'node:assert/strict';
import {compactState} from '../public/compact.js';

test('Sticky period bar has separated enter and exit thresholds',()=>{
 const header=56;
 let state=false,changes=0;
 for(const y of [90,80,60,56,55,51,43,42,41,45,55,65,79,81,80,78,57]){
  const next=compactState(state,true,y,header);if(next!==state)changes++;state=next;
 }
 assert.equal(changes,2);
 assert.equal(state,false);
});
test('Boundary jitter cannot toggle a stable sticky bar; desktop is always expanded',()=>{
 for(let d=-13;d<24;d++){
  assert.equal(compactState(false,true,56+d,56),false);
  assert.equal(compactState(true,true,56+d,56),true);
 }
 assert.equal(compactState(true,false,0,56),false);
 assert.equal(compactState(false,true,NaN,56),false);
});
