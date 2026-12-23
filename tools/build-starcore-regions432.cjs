const fs=require('fs'),path=require('path');process.chdir(path.resolve(__dirname,'..'));const B=require('./field-map-builder.cjs'),V=require('../field-stage-workshop.js');
const specs=[
 ['region-kanto432','関東エリア',[137.75,33.9,142.0,37.7]],
 ['region-koshinetsu432','甲信越エリア',[136.45,34.75,140.5,39.0]],
 ['region-hokkaido432','北海道エリア',[138.4,40.75,146.65,46.0]],
 ['region-tohoku432','東北エリア',[137.9,36.55,143.3,42.05]],
 ['region-kyushu432','九州エリア',[128.0,29.1,132.6,34.65]],
 ['region-chugoku432','中国地方エリア',[130.15,33.15,135.25,36.65]],
 ['region-shikoku432','四国エリア',[131.6,32.15,135.8,35.25]]
];
const src=B.load(k=>fs.readFileSync(k,'utf8'),[122,24,154,46]);
// Enlarge geographic coverage by sqrt(3) on each axis, shifting only at atlas limits.
function expand(b){const f=Math.sqrt(3),w=(b[2]-b[0])*f,h=(b[3]-b[1])*f,x=Math.max(122,Math.min(154-w,(b[0]+b[2]-w)/2)),y=Math.max(24,Math.min(46-h,(b[1]+b[3]-h)/2));return [x,y,x+w,y+h];}
const maps=specs.map(p=>{const b=expand(p[2]);p=[p[0],p[1],b];const inside=q=>q.geo[0]>=b[0]&&q.geo[0]<=b[2]&&q.geo[1]>=b[1]&&q.geo[1]<=b[3],sample=(xs,n)=>{xs=xs.filter(inside);return xs.filter((_,i)=>Math.floor(i*n/xs.length)!==Math.floor((i-1)*n/xs.length));};const m=B.generate({...src,cities:sample(src.cities,150),stations:sample(src.stations,240)},p);for(const z of m.zones)z.model=z.model.slice(0,300);console.log("bytes",JSON.stringify(m).length,m.land.length,m.water.length);V.validate(m);m.areaScale433=3;console.log(m.name,m.cities.length,m.zones.map(z=>z.landRatio));return m;});
const s='/* Generated from the existing OFFLINE atlas; regional bounds include neighboring land and sea. See FIELD-MAP-SOURCES.txt. */\n(function(m){if(typeof window!=="undefined")window.StarCoreRegions432=m;if(typeof module!=="undefined"&&module.exports)module.exports=m;} )('+JSON.stringify(maps)+');\n';
fs.writeFileSync('starcore-regions432.js',s);
