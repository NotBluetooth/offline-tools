(function(root){
 'use strict';
 const patterns=Object.freeze({
  tap:8,toggle:12,test:22,impact:15,mobility:8,
  reward:[10,22,10],defense:11,stage:[12,24,12],lose:[18,30,8]
 });
 function handler(){
  return root.webkit?.messageHandlers?.offlineHaptics;
 }
 function isNative(){
  return typeof handler()?.postMessage==='function';
 }
 function supported(){
  return isNative()||typeof root.navigator?.vibrate==='function';
 }
 function play(kind='tap',pattern){
  const event=typeof kind==='string'&&kind in patterns?kind:'tap';
  const native=handler();
  if(typeof native?.postMessage==='function'){
   try{native.postMessage(event);return true}catch{return false}
  }
  if(typeof root.navigator?.vibrate!=='function')return false;
  try{return root.navigator.vibrate(pattern??patterns[event])!==false}catch{return false}
 }
 root.OfflineNativeHaptics=Object.freeze({isNative,supported,play});
})(typeof window!=='undefined'?window:globalThis);
