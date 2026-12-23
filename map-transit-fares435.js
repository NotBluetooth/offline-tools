/* Exact independent-leg GTFS fares. Transfer discounts, timeframes and
 * conditional rider/media products are not silently priced as ordinary fares. */
(function(root){
'use strict';
const names=['fare_attributes','fare_rules','fare_products','fare_leg_rules','fare_transfer_rules','fare_leg_join_rules','fare_media','rider_categories','timeframes','networks','route_networks','areas','stop_areas'];
function fareData(t){return Object.fromEntries(names.filter(n=>t[n]?.length).map(n=>[n,t[n]]));}
function policy(data={}){
 const v2=data.fare_products?.length||data.fare_leg_rules?.length;
 if(v2){
  if(!data.fare_products?.length||!data.fare_leg_rules?.length||data.fare_transfer_rules?.length||data.fare_leg_join_rules?.length||data.timeframes?.length)return {supported:false,reason:'複雑なFares V2の乗継・時間帯運賃'};
  const products=new Map(),network=new Map(),areas=new Map();
  for(const p of data.fare_products){if(!p.fare_product_id||p.currency!=='JPY'||p.amount===''||!Number.isFinite(Number(p.amount))||Number(p.amount)<0||p.rider_category_id||p.fare_media_id)return {supported:false,reason:'条件付きFares V2商品'};products.set(p.fare_product_id,Math.round(Number(p.amount)*100));}
  for(const x of data.route_networks||[]){if(network.has(x.route_id)&&network.get(x.route_id)!==x.network_id)return {supported:false,reason:'複数ネットワーク運賃'};network.set(x.route_id,x.network_id);}
  for(const x of data.stop_areas||[]){if(!areas.has(x.stop_id))areas.set(x.stop_id,new Set());areas.get(x.stop_id).add(x.area_id);}
  if(data.fare_leg_rules.some(x=>x.from_timeframe_group_id||x.to_timeframe_group_id||x.leg_group_id&&data.fare_transfer_rules?.length||!products.has(x.fare_product_id)))return {supported:false,reason:'条件付きFares V2ルール'};
  return {supported:true,price(t,a,b){const na=network.get(t.routeId)||t.networkId||'',aa=areas.get(a.rawId)||new Set(),ab=areas.get(b.rawId)||new Set(),rules=data.fare_leg_rules.filter(r=>(!r.network_id||r.network_id===na)&&(!r.from_area_id||aa.has(r.from_area_id))&&(!r.to_area_id||ab.has(r.to_area_id)));if(!rules.length)return null;
  // Select the highest rule priority if supplied. Do not guess precedence for overlapping wildcard rules.
  const best=Math.max(...rules.map(r=>Number(r.rule_priority||0))),matches=rules.filter(r=>Number(r.rule_priority||0)===best),costs=new Set(matches.map(r=>products.get(r.fare_product_id)));return costs.size===1?[...costs][0]:null;}};
 }
 const attrs=data.fare_attributes||[],rules=data.fare_rules||[];
 if(!attrs.length)return {supported:false,reason:'運賃未収録'};
 if(attrs.some(a=>a.transfers!=='0'||a.transfer_duration&&Number(a.transfer_duration)>0||a.currency_type!=='JPY'||a.price===''||!Number.isFinite(Number(a.price))||Number(a.price)<0)||rules.some(r=>r.contains_id||r.contains_route_id))return {supported:false,reason:'乗継割引・通過ゾーンなどの複雑な運賃'};
 return {supported:true,price(t,a,b){const values=[];for(const f of attrs){if(f.agency_id&&f.agency_id!==t.agencyId)continue;const rr=rules.filter(r=>r.fare_id===f.fare_id);if(rr.length&&!rr.some(r=>(!r.route_id||r.route_id===t.routeId)&&(!r.origin_id||r.origin_id===a.zone)&&(!r.destination_id||r.destination_id===b.zone)))continue;if(!rr.length&&rules.length)continue;values.push(Math.round(Number(f.price)*100));}return values.length&&new Set(values).size===1?values[0]:null;}};
}
const api={names,fareData,policy};if(root)root.OFFLINE_TRANSIT_FARES435=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:null);
