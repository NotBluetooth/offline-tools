/* Rebuild from repository's existing GSI coastline/prefecture and CC0 city data.
 * Fictional harbor/roads for play only, not a navigation map. */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {generate,makeMask}=require('./field-map-builder.cjs');
const root=path.resolve(__dirname,'..'),w={};
for(const p of ['map-base392.js','map-city-codec.js','map-cities-data.js'])vm.runInNewContext(fs.readFileSync(path.join(root,p),'utf8'),{window:w});
const rows=w.OFFLINE_CITY_CODEC.decode(w.OFFLINE_CITIES_PACK);
const regions=[
 ['national439','全国',[122,20,154,46],Array.from({length:47},(_,i)=>i+1)],
 ['region-hokkaido432','北海道',[138.8,41.1,146.5,46],[1]],
 ['region-tohoku432','東北',[138.6,36.7,142.5,41.7],[2,3,4,5,6,7]],
 ['region-kanto432','関東',[138.3,34.4,141.2,37.3],[8,9,10,11,12,13,14]],
 ['region-koshinetsu432','甲信越',[137.2,34.8,140.2,38.8],[15,19,20]],
 ['region-tokai439','東海・北陸',[135.4,34.3,139.4,38],[16,17,18,21,22,23,24]],
 ['region-kinki439','近畿',[134.1,33.3,136.6,36.1],[25,26,27,28,29,30]],
 ['region-chugoku432','中国地方',[130.5,33.6,134.8,36.5],[31,32,33,34,35]],
 ['region-shikoku432','四国',[131.9,32.65,134.95,34.65],[36,37,38,39]],
 ['region-kyushu432','九州・沖縄',[122.5,24,132.4,34.2],[40,41,42,43,44,45,46,47]]
];
const ports=new Set('横須賀 横浜 川崎 千葉 木更津 館山 銚子 高松 坂出 丸亀 徳島 小松島 高知 宇和島 松山 今治 新居浜 函館 小樽 苫小牧 室蘭 釧路 稚内 青森 八戸 宮古 釜石 気仙沼 石巻 仙台 酒田 秋田 新潟 直江津 上越 富山 高岡 金沢 敦賀 舞鶴 小浜 神戸 大阪 堺 和歌山 姫路 尾道 呉 広島 宇部 下関 鳥取 米子 境港 浜田 福岡 北九州 長崎 佐世保 唐津 大分 別府 宮崎 鹿児島 那覇 石垣 名古屋 四日市 津 鳥羽 清水 静岡 沼津 熱海'.split(' '));
// Keep the main islands contiguous, and place distant island groups in explicitly
// separated geographic insets instead of spending most of the arena on empty ocean.
const W=2490,H=1056,round=v=>Math.round(v*10)/10;
function compose(src,id,name,bounds,frames){
 const map={id,name,bounds,world:[W,H],land:[],water:[],rail:[],cities:[],stations:[],roads:[],bridges:[],docks:[],zones:[],geoFrames440:frames};
 for(const frame of frames){
  const {geo,x,y,w,h,label}=frame,part=generate(src,[id,label,geo],{density:8}),sx=w/W,sy=h/H;
  const point=([u,v])=>[round(x+u*sx),round(y+v*sy)];
  for(const key of ['land','water','roads','rail'])map[key].push(...part[key].map(r=>r.map(point)));
  for(const key of ['cities','stations'])map[key].push(...part[key].map(c=>({...c,p:point(c.p)})));
  for(const b of part.bridges){const [xx,yy]=point([b.x,b.y]),dx=Math.cos(b.angle)*sx,dy=Math.sin(b.angle)*sy;map.bridges.push({...b,x:xx,y:yy,angle:Math.atan2(dy,dx),half:b.half*Math.hypot(dx,dy)});}
  for(const d of part.docks){const [xx,yy]=point([d.x,d.y]),land=point(d.land);map.docks.push({...d,x:xx,y:yy,land,angle:Math.atan2(yy-land[1],xx-land[0])});}
  if(!map.zones.length)map.zones=part.zones;
 }
 map.mask=makeMask(map.land,map.water);return map;
}
const maps=regions.map(([id,name,bounds,pids])=>{
 const names=new Set(rows.filter(r=>pids.includes(+r.pid)).map(r=>r.pref));
 const land=id==='national439'?w.PREFECTURE_NATIONAL_RINGS:Object.entries(w.PREFECTURE_SHAPES).filter(([k])=>names.has(k)).flatMap(([,rings])=>rings);
 const cities=rows.filter(r=>pids.includes(+r.pid)&&!r.city.includes(' ')&&r.city.endsWith('市')).map(r=>({name:r.city.replace(/市$/,''),geo:[+r.lng,+r.lat],pref:r.pref,pid:+r.pid})).sort((a,b)=>Number(ports.has(b.name))-Number(ports.has(a.name))).slice(0,id==='national439'?160:75);
 const src={land,lakes:w.PREFECTURE_LAKE_RINGS,tiles:{},cities,stations:[],rails:[]};
 const frames=id==='national439'?[
  {label:'本州・北海道・四国・九州',geo:[128,30,146.5,46],x:505,y:0,w:1985,h:1056},
  {label:'南西諸島（拡大）',geo:[122,24,132,30],x:0,y:0,w:475,h:700},
  {label:'離島（拡大）',geo:[132,20,154,30],x:0,y:730,w:475,h:326}
 ]:id==='region-kyushu432'?[
  {label:'九州本島・周辺',geo:[128,30,132.4,34.2],x:600,y:0,w:1890,h:1056},
  {label:'南西諸島（拡大）',geo:[122.5,24,132.4,30],x:0,y:0,w:570,h:1056}
 ]:null;
 const map=frames?compose(src,id,name,bounds,frames):generate(src,[id,name,bounds],{density:8});
 map.grid439=32;map.areaScale433=3;map.prefectures439=[...names];map.ports439=cities.filter(c=>ports.has(c.name));return map;
});
fs.writeFileSync(path.join(root,'starcore-field-atlas439.js'),'/* Original game atlas from OFFLINE geographic data. GSI Global Map Japan / GSHHG; localgovjp CC0. See MAP-SOURCES-392.txt. */\nwindow.StarCoreFieldAtlas439='+JSON.stringify(maps)+';\n');
console.log(maps.map(m=>[m.id,m.land.length,m.cities.length,m.docks.length]));
