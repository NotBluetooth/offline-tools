'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{measure}=require('../game-viewport.js');
test('portrait, landscape and stale rotation samples use a coherent layout viewport',()=>{
 assert.deepEqual(measure(390,844,390,844,{width:390,height:780,scale:1}),{width:390,height:780});
 assert.deepEqual(measure(844,390,390,844,{width:390,height:780,scale:1}),{width:844,height:390});
 assert.deepEqual(measure(390,844,844,390,{width:844,height:390,scale:1}),{width:390,height:844});
 assert.deepEqual(measure(390,844,390,844,{width:195,height:422,scale:2}),{width:390,height:844});
 assert.deepEqual(measure(390,844,390,844,{width:390,height:400,scale:1},true),{width:390,height:844});
 assert.equal(measure(0,0,0,0,null),null);
});
test('fractional viewport dimensions round down, never beyond the available screen',()=>{
 assert.deepEqual(measure(844,390,844,390,{width:843.7,height:388.4,scale:1}),{width:843,height:388});
});
