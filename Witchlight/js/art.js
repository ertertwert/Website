/* art.js
   The pictures: ground textures, walls, props, the hero's layers, the hound
   and the stat icons. Sizes follow the art style test: 32 x 16 ground
   diamonds, 26-high walls, a 20 x 29 hero, light from the upper left. */

/* ---------- ground textures (u runs down-right, w runs down-left) ---------- */
const TEX = {
  dirt:(u,w,X,Y,edge)=>{ const n=hash(X>>1,Y,1), m=hash(X,Y,2);
    if (edge&&(X&1)) return 'g2'; if (n<.10) return 'g2'; if (n>.94) return 'g4'; if (m<.012) return 'g1'; return 'g3'; },
  road:(u,w,X,Y)=>{ const n=hash(X>>1,Y,3);
    if (Math.abs(w)<.07&&Math.abs(u)<.24) return hash(X,Y,4)<.25?'a3':'y';
    if (Math.abs(w)>.44) return hash(X,Y,5)<.5?'g2':'a1';
    if (n<.12) return 'a1'; if (n>.9) return 'a3'; return 'a2'; },
  floor:(u,w,X,Y)=>{ const a=u>0, b=w>0, n=hash(X>>1,Y,6);
    if (Math.abs(u)<.035||Math.abs(w)<.035||Math.abs(u)>.47||Math.abs(w)>.47) return 'c1';
    if (n<.06) return 'c1'; return (a^b)?(n>.9?'c4':'c3'):'c2'; },
  cap:(u,w,X,Y)=>{ const n=hash(X>>1,Y,7); return n<.12?'c3':n>.93?'w':'c4'; },
  stone:(u,w,X,Y)=>hash(X,Y,8)<.3?'c2':'c3',
  glowcap:()=>'m3',
  cave:(u,w,X,Y,edge)=>{ const n=hash(X>>1,Y,40), m=hash(X,Y,41);
    if (edge&&(X&1)) return 'a1'; if (m<.012) return 'm1'; if (n<.14) return 'a1'; if (n>.93) return 'c1'; return 'a2'; },
  salt:(u,w,X,Y,edge)=>{ const n=hash(X>>1,Y,44), m=hash(X,Y,45);
    if (edge&&(X&1)) return 'c3'; if (m<.015) return 'c2'; if (n<.12) return 'c3'; if (n>.9) return 'w'; return 'c4'; },
  grass:(u,w,X,Y,edge)=>{ const n=hash(X>>1,Y,46), m=hash(X,Y,47);
    if (edge&&(X&1)) return 'v1'; if (m<.012) return 'b3'; if (m>.99) return 'w'; if (n<.22) return 'v1'; return 'v2'; },
  metal:(u,w,X,Y)=>{ const n=hash(X>>1,Y,42);
    if (Math.abs(u)>.46||Math.abs(w)>.46) return 'a1'; if (Math.abs(u)<.03) return 'c1';
    if (n<.05) return 'r2'; if (n>.95) return 'c3'; return 'c2'; }
};
const brick=(lit,dk,mo)=>(ax,v,X,Y)=>{ const row=v/6|0, n=hash(X>>1,Y>>1,9);
  if (v===0) return lit; if (v%6===5) return mo; if ((ax+row*4)%8===0) return mo;
  if (n<.07) return 'r2'; if (n>.95) return mo; return dk; };
const earthL=(ax,v,X,Y)=>v===0?'g2':hash(X>>1,Y,10)<.2?'e1':'e2';
const earthR=(ax,v,X,Y)=>v===0?'g1':hash(X>>1,Y,11)<.2?'e2':'e1';
const RUNE=[[1,8],[2,8],[3,8],[2,9],[2,10],[1,12],[3,12],[2,13],[1,14],[3,14],[1,17],[2,17],[3,17],[1,18],[3,19],[1,20],[2,20],[3,20],[2,23],[1,24],[2,25],[3,24]];
const rune=(base,sh)=>(ax,v,X,Y)=>{ for (const [a,b] of RUNE) if (a===ax&&b===v) return 'm2'; return hash(X,Y>>1,12)<.2?sh:base; };
const plain=(a,b)=>(ax,v,X,Y)=>hash(X,Y,13)<.2?b:a;

/* ---------- tiles and props ---------- */
const drawFlat=(cx,cy,t)=>block(cx,cy,16,0,TEX[t],null,null);
const drawEdge=(cx,cy,t)=>block(cx,cy+7,16,7,TEX[t],earthL,earthR);     // map border with an earth side
const drawWall=(cx,cy,H)=>block(cx,cy,16,H,TEX.cap,brick('c4','c3','c2'),brick('c3','c2','c1'));
function drawObelisk(cx,cy){
  block(cx,cy,9,3,TEX.stone,plain('c2','c1'),plain('c1','a1'));
  block(cx,cy-3,5,30,TEX.glowcap,rune('c2','c1'),rune('c1','a1'));
  px(cx,cy-41,'m3'); px(cx-1,cy-40,'m2'); px(cx+1,cy-40,'m2'); px(cx,cy-39,'m2'); px(cx,cy-43,'m1');
}
function drawRubble(cx,cy){
  block(cx-5,cy+1,3,2,TEX.cap,plain('c3','c2'),plain('c2','c1'));
  block(cx+4,cy-1,4,3,TEX.cap,plain('c3','c2'),plain('c2','c1'));
  block(cx+1,cy+4,2,1,TEX.cap,plain('c3','c2'),plain('c2','c1'));
}
function drawCrack(cx,cy,s){
  let x=cx+((hash(s,1,20)*12)|0)-6, y=cy+((hash(s,2,20)*4)|0)-2;
  for (let n=0;n<9;n++){ px(x,y,'g1'); x+=hash(s,n,21)<.5?1:2; if (hash(s,n,22)<.45) y+=hash(s,n,23)<.5?1:-1; }
}
const BARREL=["...kkkkkk...",".kkRRRrrrkk.","kRRkkkkkkrrk","kRkrrrrrrkrk","kbkkkkkkkkbk","kBBbbbbbbbbk",
"kRRRrRrrrrrk","kRRRrRrrrrrk","kRRRrRrrrrrk","kBBbbbbbbbbk","kRRRrRrrrrrk","kRRRrRrrrrrk",".kRRrRrrrrk.","..kkkkkkkk.."];
const drawBarrel=(cx,cy)=>sprite(BARREL,{k:'k',R:'r3',r:'r2',b:'b1',B:'b2'},cx-6,cy-11);
const SCRUB=["..l...l...l..",".l.l..l..l...","..l.l.L.l..l.","...lL.L.Ll.l.",".l..lLLLl.l..","..l..LlL.l...","...l.lLl.....",".....lL......"];
const drawScrub=(cx,cy)=>sprite(SCRUB,{l:'l2',L:'v2'},cx-6,cy-6);

/* Dithered ground shadow and the obelisk's glow. */
function drawShadow(cx,cy,rx,ry){
  for (let y=-ry;y<=ry;y++) for (let x=-rx;x<=rx;x++)
    if (x*x/(rx*rx)+y*y/(ry*ry)<=1 && ((cx+x+cy+y)&1)) px(cx+x,cy+y,P.name==='A'?'g1':'e1');
}
function drawGlow(cx,cy,rx,ry){
  for (let y=-ry;y<=ry;y++) for (let x=-rx;x<=rx;x++){
    const d=x*x/(rx*rx)+y*y/(ry*ry); if (d>1) continue; const X=cx+x, Y=cy+y;
    if (d<.35?((X+Y)&1):((X&1)===0&&(Y&1)===0&&((X>>1)+(Y>>1))%2===0)) px(X,Y,d<.18?'m2':'m1');
  }
}
/* Diamond outline on a tile. style: 'magic' (dashed, for the pointer), or a colour name. */
function drawTileRing(cx,cy,style){
  for (let x=-16;x<16;x++){
    const ax=x<0?-x-1:x, f=ax>>1;
    const k = style==='magic' ? ((ax<3||ax>12)?'m3':((ax&1)?'m2':null)) : ((ax&1)?style:null);
    px(cx+x,cy-8+f,k); px(cx+x,cy+7-f,k);
  }
}
function drawTileDot(cx,cy,k){ rect(cx-1,cy,2,1,k); rect(cx-2,cy-1,4,1,k); rect(cx-2,cy+1,4,1,k); }

/* ---------- the hero, in layers ---------- */
/* The hero is built from four 20 x 29 layers stamped in order: body, armour,
   headgear, weapon. A new helmet or armour is one more entry in these tables.
   '.' is see-through. Feet stand at column 11, row 27. */
const HERO_BODY = [
"....................","....................","....................",
".........kkkkk......",
"........kHHHHHk.....",
".......kHHHHHHHk....",
".......kHsssssHk....",
".......khsesesHk....",
".......ksssssssk....",
"........ksssSSk.....",
"......kTTTTTTTTTk...",
".....kTTTTTTTTTTTk..",
".....kTtkTTTTTktTk..",
".....kTtkTTTTTktTk..",
".....kTtkTTTTTktTk..",
".....kTtkTTTTtktTk..",
".....kssktTTTtkssk..",
"......kkkbbbbbkkk...",
".......kLLLLLLLk....",
".......kLLlkLLlk....",
".......kLlk.kLlk....",
".......kLlk.kLlk....",
".......kLlk.kLlk....",
".......kLlk.kLlk....",
".......kLlk.kLlk....",
".......kBBk.kBBk....",
".......kBBk.kBBk....",
"......kBBBk.kBBBk...",
"......kkkkk.kkkkk..."];
const HERO_ARMOUR = {
  clothes: { y:0, rows:[], map:{} },
  leathers:{ y:10, map:{k:'k',J:'l3',j:'l2',d:'l1',p:'b2',B:'b3',b:'b1'}, back:{p:'l3'}, rows:[          // back: colours to swap when seen from behind (the strap is painted out)
"......kdJJJJJJJdk...",
".....kddJJJJJJJddk..",
".....kJjkJJJpJkjJk..",
".....kJjkJJpJJkjJk..",
".....kJjkJpJJJkjJk..",
".....kJjkpJJJjkjJk..",
"........kjJJJjk.....",
".........bbBbb......",
"....................","....................","....................","....................",
".......kddk.kddk...."]},
  plate:   { y:10, map:{k:'k',M:'c4',m:'c3',d:'c2',b:'b1',B:'b3'}, rows:[
"....kMMMmMMMMMmMMMk.",
"....kMmmkMMMMMkmmMk.",
".....kkkkMMmMMkkkk..",
"........kMmMmMk.....",
"........kMMmMMk.....",
"........kmMMMmk.....",
"........kdmmmdk.....",
".........bbBbb......",
"....................","....................","....................","....................",
".......kMmk.kMmk....",
".......kMmk.kMmk....",
".......kmdk.kmdk...."]},
  coat:    { y:10, map:{k:'k',C:'h2',c:'h1',Q:'h3',m:'m2',w:'w'}, back:{m:'h2'}, rows:[
"......kQCCCCCCCCk...",
".....kQCCCCCCCCCCk..",
".....kCckCCmCCkcCk..",
".....kCckCmCmCkcCk..",
".....kCckCCmCCkcCk..",
".....kCckCCCCckcCk..",
"........kcCCCck.....",
"........kwwwwwk.....",
".......kCCCCCCCk....",
".......kCCCcCCCk....",
".......kcCCcCCck....",
"......kccCCcCCcck...",
"......kkkkkkkkkkk..."]}
};
const HERO_HEAD = {
  none:   { y:0, rows:[], map:{} },
  hood:   { y:2, map:{k:'k',H:'l2',h:'l1'}, rows:[
".........kkkkk......",
".......kkHHHHHkk....",
"......kHHHHHHHHHk...",
"......kHHhhhhhHHk...",
"......kHhkkkkkhHk...",
"......kHk.....khk...",
"......kHk.....khk...",
"......kHHk...khhk...",
".......kHHkkkhhk...."]},
  hat:    { y:1, map:{k:'k',A:'l3',a:'l2',b:'b2'}, rows:[
".........kkkkk......",
"........kAAAAak.....",
"........kAAAAak.....",
"........kbbbbbk.....",
"....kkkkAAAAAAakkkk.",
"....kAAAAAAAAAAAaak.",
".....kkk.......kkk.."]},
  helm:   { y:2, map:{k:'k',M:'c4',m:'c3',d:'c2'}, rows:[
".........kkkkk......",
"........kMMMMMk.....",
".......kMMMMMMmk....",
".......kMMMMMmmk....",
".......kkkkmkkkk....",
"...........d........"]},
  goggles:{ y:6, map:{k:'k',b:'b2',g:'m2',G:'m3'}, rows:[
".......kkkkkkkkk....",
".......kbGgbGgbk...."]}
};
/* The same person seen from behind (walking away from you, up the screen). Only the head changes:
   hair covers the face, a hood has no opening, a helm has no visor, goggles are just a strap. */
const HERO_BACK = { y:6, rows:[
".......kHHHHHHHk....",
".......kHHHHHHhk....",
".......khHHHHhhk...."]};
const HERO_HEAD_BACK = {
  hood:   { y:2, map:{k:'k',H:'l2',h:'l1'}, rows:[
".........kkkkk......",
".......kkHHHHHkk....",
"......kHHHHHHHHHk...",
"......kHHHHHHHHHk...",
"......kHHHHHHHhHk...",
"......kHHHHHHHhhk...",
"......kHHHHHHhhhk...",
"......kHHHHHHhhhk...",
".......kHHHhhhhk...."]},
  helm:   { y:2, map:{k:'k',M:'c4',m:'c3',d:'c2'}, rows:[
".........kkkkk......",
"........kMMMMMk.....",
".......kMMMMMMmk....",
".......kMMMMMmmk....",
".......kMMMMmmmk....",
".......kkmmmmdkk...."]},
  goggles:{ y:7, map:{k:'k',b:'b2'}, rows:[
".......kbbbbbbbk...."]}
};
/* Weapons sit in the hero's left hand (screen left). */
const HERO_WEAPON = {
  none:    { y:0, rows:[], map:{} },
  knife:   { y:11, map:{k:'k',w:'w',c:'c4',b:'b1'}, rows:[
"..k.................",
".kwk................",
"..kck...............",
"...kck..............",
"....kbk............."]},
  club:    { y:7, map:{k:'k',C:'c3',c:'c2',L:'l3'}, rows:[
".kkk................",
"kcCCk...............",
"kcCCk...............",
".kcCk...............",
"..kLk...............",
"...kLk..............",
"....kLk.............",
".....kLk............"]},
  revolver:{ y:13, map:{k:'k',C:'c4',c:'c2',L:'l3'}, rows:[
".kkkkk..............",
"kCCCCCk.............",
".kkkcLk.............",
"....kLk............."]},
  arc:     { y:12, map:{k:'k',C:'c4',c:'c2',L:'b2',m:'m2',M:'m3'}, rows:[
"..m.m...............",
".kkmkk..............",
"MmCCCCk.............",
".kkkcLk.............",
"....kLk............."]},
  /* a long gun is carried in both hands across the chest, muzzle up by the shoulder. Seen from behind it is slung across the back. */
  rifle:   { y:7, map:{k:'k',C:'c4',c:'c2',L:'l3',l:'l2'}, rows:[
"...kk...............",
"...kCCk.............",
"....kCCk............",
".....kCCk...........",
"......kCCk..........",
".......kCCk.........",
"........kCCk........",
".........kCCk.......",
"..........kcCk......",
"...........kLLk.....",
"............kLLk....",
".............kLLk...",
"..............kLLk..",
"...............kllk.",
"................kk.."]}
};
/* Walk frames are made from the standing picture by lifting one leg a pixel.
   Shifts columns x..x+w-1, rows y0..y1 of the sprite being baked up by one. */
function liftLeg(x, w, y0, y1){
  const img = c.getImageData(x, y0, w, y1 - y0 + 1);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(x, y0, w, y1 - y0 + 1); c.restore();
  c.putImageData(img, x, y0 - 1);
}
/* look: {armour, head, weapon, skin, hair}. frame: 0 standing, 1 and 2 are the
   two halves of a step. back: seen from behind. Each look, frame and side is baked once. */
/* arm: 'free' or 'weapon' leaves that forearm off the picture, so fidget.js can draw it moving. */
function heroSprite(look, frame = 0, back = false, arm = ''){
  const key = 'hero|' + [look.armour, look.head, look.weapon, look.skin, look.hair, frame, look.tone || '', back ? 'back' : '', arm].join(',');
  return bake(key, 22, 30, 11, 27, 0, 0, () => {
    const skin = look.tone || SKIN_TONES[look.skin], hair = HAIR_COLOURS[look.hair];       // tone: for wights and machines
    sprite(HERO_BODY, {k:'k',H:hair[0],h:hair[1],s:skin[0],S:skin[1],e:'k',T:'c3',t:'c2',b:'b1',L:'l2',l:'l1',B:'u3'}, -11, -27);
    if (back) sprite(HERO_BACK.rows, {k:'k',H:hair[0],h:hair[1]}, -11, -27 + HERO_BACK.y);
    const head = back && HERO_HEAD_BACK[look.head] || HERO_HEAD[look.head];
    for (const layer of [HERO_ARMOUR[look.armour], head, HERO_WEAPON[look.weapon]])
      if (layer) sprite(layer.rows, back && layer.back ? { ...layer.map, ...layer.back } : layer.map, -11, -27 + layer.y);
    if (frame === 1) liftLeg(6, 5, 24, 28);
    if (frame === 2) liftLeg(12, 5, 24, 28);
    /* the forearm and hand are 3 pixels wide and 4 tall, just below the elbow: rub them out and close the sleeve */
    if (arm){ const x = arm === 'free' ? 4 : -6; c.clearRect(x, -12, 3, 4); px(arm === 'free' ? 4 : -5, -12, 'k'); px(arm === 'free' ? 5 : -4, -12, 'k'); }
  });
}
/* ---------- the same person from the side, for walking ----------
   Standing still, people face you or show their back. Walking, they are drawn in profile, facing left
   (the picture is flipped to walk right). It is built like the front view: a body, then headgear and weapon
   layers on the same 20 x 29 grid. Armour is simpler here: it only recolours the body (HERO_SIDE_ARMOUR). */
const HERO_SIDE_BODY = [
"....................","....................","....................",
".........kkkkk......",
"........kHHHHHk.....",
".......kHHHHHHHk....",
".......kssHHHHHk....",
".......kesshHHhk....",
"......kssssHhhk.....",
"........ksssSk......",
"........kTTTTTk.....",
".......kTpTTTTTk....",
".......kTpkttkTk....",
".......kTTkttkTk....",
".......kTTkttkTk....",
".......kTTkttkTk....",
".......kTTksskTk....",
"........kwwkkwwk...."];
/* rows 18 to 28: the legs passing each other, and the legs at full stride */
const HERO_SIDE_LEGS = [[
"........kUUUUUk.....",
"........kUUUUuk.....",
".........kUUuk......",
".........kUUuk......",
".........kLLlk......",
".........kLLlk......",
".........kLLlk......",
".........kLLlk......",
".........kBBk.......",
".......kBBBBk.......",
".......kkkkkk......."], [
"........kUUUUUk.....",
"........kUUUUUk.....",
".......kUUUkuuk.....",
".......kUUkkuuk.....",
"......kLLk..kllk....",
"......kLLk..kllk....",
".....kLLk....kllk...",
".....kLLk....kllk...",
".....kBBk....kBBk...",
"....kBBBk...kBBBk...",
"....kkkkk...kkkkk..."]];
/* T, t: chest and sleeve. p: a strap or trim. w: belt. U, u: thighs. L, l: shins. B: boots. */
const HERO_SIDE_ARMOUR = {
  clothes: { T:'c3', t:'c2', p:'c3', w:'b1', U:'l2', u:'l1', L:'l2', l:'l1', B:'u3' },
  leathers:{ T:'l3', t:'l2', p:'b2', w:'b3', U:'l2', u:'l1', L:'l2', l:'l1', B:'l1' },
  plate:   { T:'c4', t:'c3', p:'c4', w:'b1', U:'l2', u:'l1', L:'c4', l:'c3', B:'c2' },      // greaves
  coat:    { T:'h2', t:'h1', p:'m2', w:'w',  U:'h2', u:'h1', L:'l2', l:'l1', B:'u3' }       // the skirt of the coat covers the thighs
};
const HERO_SIDE_HEAD = {
  none:   { y:0, rows:[], map:{} },
  hood:   { y:2, map:{k:'k',H:'l2',h:'l1'}, rows:[
".........kkkkk......",
".......kkHHHHHk.....",
"......kHHHHHHHHk....",
"......kHHhHHHHHk....",
".......k..hHHHHk....",
".......k..hHHHHk....",
"..........hHHHHk....",
"...........hhhk....."]},
  hat:    { y:1, map:{k:'k',A:'l3',a:'l2',b:'b2'}, rows:[
".........kkkkk......",
"........kAAAAak.....",
"........kAAAAak.....",
"........kbbbbbk.....",
"....kkkkAAAAAAakkk..",
"....kAAAAAAAAAAAak..",
".....kk........kk..."]},
  helm:   { y:2, map:{k:'k',M:'c4',m:'c3',d:'c2'}, rows:[
".........kkkkk......",
"........kMMMMMk.....",
".......kMMMMMMmk....",
".......kMMMMMmmk....",
".......kkkMMmmmk....",
"..........kmmmdk....",
"..........kmmdk....."]},
  goggles:{ y:7, map:{k:'k',b:'b2',g:'m2',G:'m3'}, rows:[
".......kGgbbbbbk...."]}
};
/* carried low in the near hand, pointing the way they walk */
const HERO_SIDE_WEAPON = {
  none:    { y:0, rows:[], map:{} },
  knife:   { y:15, map:{k:'k',w:'w',c:'c4',b:'b1'}, rows:[
".......kkkk.........",
"......kwwcb.........",
".......kkkk........."]},
  club:    { y:13, map:{k:'k',C:'c3',c:'c2',L:'l3'}, rows:[
"......kkk...........",
".....kcCCk..........",
".....kcCCk..........",
"......kkLLL.........",
"........kkk........."]},
  revolver:{ y:15, map:{k:'k',C:'c4',c:'c2',L:'l3'}, rows:[
".......kkkk.........",
"......kCCCc.........",
".......kkkLk........"]},
  arc:     { y:14, map:{k:'k',C:'c4',c:'c2',L:'b2',m:'m2',M:'m3'}, rows:[
"........m.m.........",
".......kkmkk........",
".....MmCCCc.........",
".......kkkLk........"]},
  rifle:   { y:15, map:{k:'k',C:'c4',c:'c2',L:'l3'}, rows:[
"..kkkkkkkk..........",
".kCCCCCCCc...LLLk...",
"..kkkkkk............"]}
};
/* frame: 1 is full stride, anything else the legs passing (one pixel lower, which gives the walk its bob). */
function heroSideSprite(look, frame = 0){
  const key = 'heroSide|' + [look.armour, look.head, look.weapon, look.skin, look.hair, frame, look.tone || ''].join(',');
  return bake(key, 22, 30, 11, 27, 0, 0, () => {
    const skin = look.tone || SKIN_TONES[look.skin], hair = HAIR_COLOURS[look.hair], stride = frame === 1;
    const map = { k:'k', H:hair[0], h:hair[1], s:skin[0], S:skin[1], e:'k', ...(HERO_SIDE_ARMOUR[look.armour] || HERO_SIDE_ARMOUR.clothes) };
    sprite([...HERO_SIDE_BODY, ...HERO_SIDE_LEGS[stride ? 1 : 0]], map, -11, -27);
    for (const layer of [HERO_SIDE_HEAD[look.head], HERO_SIDE_WEAPON[look.weapon]]) if (layer) sprite(layer.rows, layer.map, -11, -27 + layer.y);
  });
}
function lookOf(ch){
  return { armour: ch.armour.look, head: ch.head.look, weapon: ch.weapons[ch.active].def.look, skin: ch.skin, hair: ch.hair };
}

/* ---------- ash hound (faces left) ----------
   Only the picture. Its colours, and every other enemy, are in beasts.js. */
const HOUND = [
"..kk................kk..",
".kAAk..............kAk..",
".kAAAkkkkkkkkkkkk.kAk...",
"kAAAAAAAAhAAAhAAAkkAk...",
"kEAAAAAAAAAAhAAAAAAk....",
"kAAAAaAAAAAAAAAAAAAk....",
".kwkwaaAAAAAAAAAAAak....",
"..kkkkaaAAaaaaaAAaak....",
".....kaAAkkkkkkaAAak....",
".....kaAk.....kaAAk.....",
".....kaAk......kaAk.....",
"....kaAk.......kaAk.....",
"....kaak.......kaak.....",
"....kkkk.......kkkk....."];
const shadowSprite = () => bake('shadow', 20, 10, 10, 5, 0, 0, () => drawShadow(0, 0, 7, 3));

/* ---------- ashmaw (faces left): the big beast of the far wilds ----------
   Horned, spined and nearly twice the size of a hound. Coloured in beasts.js. */
const ASHMAW = [
"...............k....k....k..............",
"..............khk..khk..khk.............",
"....k.........khkkkkhkkkkhkkk...........",
"...kwk.....kkkAAAAAAAAAAAAAAAkk.........",
"...kwk...kkAAAAAhAAAAAhAAAAAAAAkk.......",
"..kwAkkkkAAAAAAAAAAAAAAAAAhAAAAAAk......",
".kkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAk.....",
"kAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAk....",
"kEEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAk...",
"kAAAAAAAaAAAAAAAAAAAAAAAAAAAAAAAAAAAAkk.",
"kAAAAAAaaAAAAAAAAAAAAAAAAAAAAAAAAAAAaAAk",
".kwkwkwaaAAAAAAAAAAAAAAAAAAAAAAAAAAakaak",
"..kkkkkaaaAAAAAAaaaaaaaaaAAAAAAAAAak.kk.",
"..kwkwkaaaAAAAAaaaaaaaaaaaaAAAAAAaak....",
".kAAAAAaaaAAAAakkkkkkkkkkkaaAAAAAaak....",
"..kkkkkkaaAAAak..........kaaAAAAaak.....",
"........kaAAAAk..........kaAAAAAak......",
"........kaAAAAk...........kaAAAAak......",
".......kaAAAAk............kaAAAAk.......",
".......kaAAAAk............kaAAAAk.......",
"......kaAAAAAk...........kaAAAAAk.......",
"......kwAwAwAk...........kwAwAwAk.......",
"......kwkwkwkk...........kwkwkwkk......."];
const bigShadowSprite = () => bake('shadowBig', 36, 16, 18, 8, 0, 0, () => drawShadow(0, 0, 14, 5));

/* Where a road leaves the map: a brass ring with arrowheads. */
function drawExit(cx, cy){
  drawTileRing(cx, cy, 'b3');
  for (const dx of [-5, 0, 5]){ px(cx + dx, cy - 1, 'b3'); px(cx + dx - 1, cy, 'b3'); px(cx + dx + 1, cy, 'b3'); px(cx + dx, cy, 'w'); }
}

/* Stairs between the floors of a deep place. Down: a dark opening with steps sinking into it.
   Up: three stone steps climbing. Both carry a brass ring, like the road exits. */
function drawStairsDown(cx, cy){
  block(cx, cy, 14, 0, () => 'k', null, null);
  for (let s = 0; s < 4; s++) rect(cx - 9 + s * 2, cy - 4 + s * 2, 11 - s * 2, 1, ['c4','c3','c2','c1'][s]);     // steps going down into the dark
  drawTileRing(cx, cy, 'b3');
  for (let n = 0; n < 3; n++){ px(cx - 2 + n, cy - 14 + n, 'b3'); px(cx + 2 - n, cy - 14 + n, 'b3'); }           // a brass arrow pointing down
}
function drawStairsUp(cx, cy){
  drawTileRing(cx, cy, 'b3');
  block(cx + 5, cy + 2, 6, 3, TEX.cap, plain('c3','c2'), plain('c2','c1'));
  block(cx, cy, 6, 7, TEX.cap, plain('c3','c2'), plain('c2','c1'));
  block(cx - 5, cy - 2, 6, 11, TEX.cap, plain('c3','c2'), plain('c2','c1'));
  for (let n = 0; n < 3; n++){ px(cx - 5 - n, cy - 22 + n, 'b3'); px(cx - 5 + n, cy - 22 + n, 'b3'); }           // a brass arrow pointing up
}

/* ---------- lootable containers ---------- */
const wood = (lit, dark) => (ax, v) => v === 0 ? 'b2' : v === 4 ? 'l1' : (ax % 5 === 4 ? dark : lit);
function drawCrate(cx, cy){
  block(cx, cy, 7, 9, (u, w, X, Y, edge) => edge ? 'l2' : 'l3', wood('l3','l2'), wood('l2','l1'));
  px(cx - 4, cy - 2, 'b3'); px(cx + 3, cy - 2, 'b2');
}
/* The iron-bound strongbox in the house you can buy (home.js). */
function drawStrongbox(cx, cy){
  block(cx, cy, 7, 10, (u, w, X, Y, edge) => edge ? 'c2' : 'c3', (ax, v) => v === 0 ? 'c4' : v === 5 ? 'b2' : ax % 6 === 5 ? 'c1' : 'c2',
                       (ax, v) => v === 0 ? 'c3' : v === 5 ? 'b1' : ax % 6 === 5 ? 'k' : 'c1');
  px(cx - 4, cy - 3, 'b3'); px(cx - 4, cy - 2, 'b2');
}
/* Props for camps, caves, vaults and crypts. */
function drawTent(cx, cy){
  for (let x = -12; x < 12; x++){
    const ax = x < 0 ? -x - 1 : x, h = 14 - ax, base = cy + 5 - (ax >> 1);
    for (let v = 0; v < h; v++) px(cx + x, base - v, v === h - 1 ? 'l1' : (x < 0 ? ((ax + v) % 5 === 0 ? 'r1' : 'r2') : ((ax + v) % 5 === 0 ? 'r2' : 'r3')));
  }
  rect(cx - 1, cy - 4, 3, 9, 'k'); rect(cx, cy - 9, 1, 3, 'l1');
}
function drawFire(cx, cy){
  rect(cx - 5, cy, 10, 2, 'l1'); rect(cx - 4, cy - 1, 8, 1, 'l2'); px(cx - 5, cy + 1, 'c2'); px(cx + 4, cy + 1, 'c2');
  rect(cx - 2, cy - 5, 4, 4, 'h2'); rect(cx - 1, cy - 7, 2, 5, 'h3'); px(cx, cy - 8, 'b3'); px(cx - 3, cy - 3, 'h2'); px(cx + 2, cy - 4, 'h3'); px(cx, cy - 4, 'b3'); px(cx - 1, cy - 2, 'w');
}
function drawPillar(cx, cy){
  block(cx, cy, 8, 5, TEX.cave, plain('a2','a1'), plain('a1','k'));
  block(cx, cy - 5, 5, 20, TEX.cave, plain('a2','a1'), plain('a1','k'));
  block(cx, cy - 25, 3, 6, () => 'a3', plain('a2','a1'), plain('a1','k'));
}
function drawConsole(cx, cy){
  block(cx, cy, 7, 12, () => 'c3', (ax, v) => v === 0 ? 'c4' : v < 6 && ax > 1 && ax < 6 ? (hash(ax, v, 61) < .3 ? 'm2' : 'u1') : 'c2',
                                   (ax, v) => v === 0 ? 'c3' : hash(ax, v, 62) < .12 ? 'r2' : 'c1');
  px(cx - 3, cy - 15, 'h3'); px(cx + 2, cy - 15, 'm2');
}
function drawCoffin(cx, cy){
  block(cx, cy, 11, 6, TEX.cap, plain('c3','c2'), plain('c2','c1'));
  block(cx, cy - 6, 9, 2, TEX.cap, plain('c4','c3'), plain('c3','c2'));
  rect(cx - 1, cy - 12, 2, 5, 'c2'); rect(cx - 3, cy - 11, 6, 1, 'c2');
}
/* A trader's table under a striped awning, and a witchlamp on a post. */
function drawStall(cx, cy){
  block(cx, cy, 9, 8, (u, w, X, Y, edge) => edge ? 'l2' : 'l3', wood('l3','l2'), wood('l2','l1'));
  px(cx - 3, cy - 10, 'b3'); px(cx + 2, cy - 11, 'm2'); px(cx + 4, cy - 9, 'c4');           // wares on the table
  rect(cx - 9, cy - 24, 1, 16, 'l1'); rect(cx + 8, cy - 24, 1, 16, 'l1');                     // awning poles
  for (let x = -10; x < 10; x++){ const k = ((x + 10) >> 2) % 2 ? 'h2' : 'c4'; rect(cx + x, cy - 27, 1, 3, k); px(cx + x, cy - 24, ((x + 10) >> 2) % 2 ? 'h1' : 'c3'); }
  rect(cx - 10, cy - 28, 20, 1, 'k');
}
function drawLamp(cx, cy){
  block(cx, cy, 3, 2, () => 'c2', plain('c2','c1'), plain('c1','a1'));
  rect(cx - 1, cy - 26, 2, 25, 'a1'); rect(cx - 1, cy - 26, 1, 25, 'c1');
  rect(cx - 3, cy - 33, 6, 7, 'k'); rect(cx - 2, cy - 32, 4, 5, 'm2'); rect(cx - 1, cy - 31, 2, 3, 'm3'); rect(cx - 3, cy - 34, 6, 1, 'c2');
}
/* The First Lamp, at the end of the main quest (story.js): a witchlamp as tall as a tree. */
function drawFirstLamp(cx, cy){
  block(cx, cy, 9, 3, TEX.stone, plain('c3','c2'), plain('c2','c1'));
  block(cx, cy - 3, 5, 3, TEX.cap, plain('c3','c2'), plain('c2','c1'));
  rect(cx - 2, cy - 38, 4, 33, 'a1'); rect(cx - 2, cy - 38, 1, 33, 'c2'); rect(cx - 1, cy - 38, 1, 33, 'c1');
  for (const y of [-14, -24, -34]) rect(cx - 3, cy + y, 6, 1, 'b2');                    // brass bands
  rect(cx - 6, cy - 50, 12, 12, 'k'); rect(cx - 5, cy - 49, 10, 10, 'm2'); rect(cx - 3, cy - 47, 6, 6, 'm3'); rect(cx - 1, cy - 45, 2, 2, 'w');
  rect(cx - 7, cy - 51, 14, 1, 'b3'); rect(cx - 7, cy - 39, 14, 1, 'b3'); rect(cx - 1, cy - 49, 1, 10, 'b2'); rect(cx - 4, cy - 52, 8, 1, 'b2');
}
function drawLocker(cx, cy){
  block(cx, cy, 6, 17, () => 'c4', (ax, v) => v === 0 ? 'c4' : ax === 1 ? 'c2' : v % 8 === 7 ? 'c2' : 'c3',
                                   (ax, v) => v === 0 ? 'c3' : hash(ax, v, 60) < .15 ? 'r2' : 'c2');
  px(cx - 4, cy - 8, 'm2'); px(cx - 4, cy - 7, 'm1');
}
const BUNDLE = ["...kkk....","..kLLLk...",".kLLbLLkk.","kLLLbLLLLk","kLlLbLLllk","kllllllllk",".kkkkkkkk."];
const drawBundle = (cx, cy) => sprite(BUNDLE, {k:'k',L:'l3',l:'l2',b:'b2'}, cx - 5, cy - 5);

/* ---------- item icons, 12 x 12 ---------- */
/* '#' outline, a main colour, b shade, c second colour, m glow. Each item
   names a shape and the colours to fill it with. */
const ICON_SHAPES = {
knife:["............",".........##.","........#a#.",".......#a#..","......#a#...",".....#a#....","..#.#a#.....","..##a#......","...#c#......","..#c###.....",".#c#........",".##........."],
club:["............",".......###..","......#aaa#.","......#aab#.","......#abb#.",".....#c###..","....#c#.....","...#c#......","..#c#.......",".#c#........",".##.........","............"],
gun:["............","............",".#########..",".#maaaaaab#.",".#abbbbb##..",".###aab#....","...#cc#.....","...#cc#.....","...#cc#.....","...####.....","............","............"],
rifle:["..........#.",".........#a#","........#a#.",".......#a#..","......#a#...",".....#a#....","....#ab#....","...#cc#.....","..#ccc#.....",".#cc##......",".#c#........",".##........."],
body:["............",".##.####.##.","#aa##aa##aa#","#aaaaaaaaaa#",".#aaaaaaaa#.",".##aaaaaa##.","..#aaccaa#..","..#aaccaa#..","..#abbbba#..","..#abbbba#..","..########..","............"],
head:["............","...######...","..#aaaaaa#..",".#aaaaaaab#.",".#aaaaaabb#.",".#aaaaaabb#.",".#cccccccc#.",".###.##.###.","............","............","............","............"],
bandage:["............","............","..######....",".#aaaaaa#...",".#a####a###.",".#a#bb#aaaa#",".#a####abbb#",".#aaaaaa###.","..######....","............","............","............"],
ammo:["............","..#...#...#.",".#a#.#a#.#a#",".#a#.#a#.#a#",".#c#.#c#.#c#",".#c#.#c#.#c#",".#c#.#c#.#c#",".#c#.#c#.#c#",".###.###.###","............","............","............"],
cell:["............","....####....","...#cccc#...","..########..","..#aaaaaa#..","..#ammmma#..","..#ammmma#..","..#ammmma#..","..#aaaaaa#..","..########..","............","............"],
pouch:["............","....####....","...#cccc#...","....#cc#....","...#aaaa#...","..#aaaaaa#..",".#aaaaaaab#.",".#aaaaaabb#.",".#aaaaabbb#.","..########..","............","............"],
coin:["............","............","...####.....","..#aaaa#....",".#aaccaa#...",".#acaaba###.",".#aaccb#aaa#",".#aaaab#aab#","..#abb#.#b#.","...###...#..","............","............"]};
Object.assign(ICON_SHAPES, {
leaf:["............",".......##...",".....##aa#..","....#aaba#..","...#aabaa#..","...#abaa#...","...#baa#....","..#c###.....",".#c#........",".##.........","............","............"],
shard:["............",".....#......","....#a#.....","....#am#....","...#aam#.#..","...#amm##a#.","..#aamm#am#.","..#ammb#mb#.","..#mmbb#bb#.","...########.","............","............"],
jar:["............","....####....","....#cc#....","...######...","..#aaaaaa#..","..#abbbba#..","..#abbbba#..","..#abbbba#..","..#aaaaaa#..","...######...","............","............"],
lump:["............","............","..######....",".#aaaaab#...",".#abaaab###.",".#aaaabbaab#","..#aabbaabb#","..#bbb#abb#.","...###.###..","............","............","............"]
});
const ITEM_ICONS = {
  leaf:['leaf',{a:'v2',b:'v1',c:'l2'}], shard:['shard',{a:'m3',m:'m2',b:'m1'}], salve:['jar',{a:'c4',b:'v2',c:'l3'}], tonic:['jar',{a:'c4',b:'m2',c:'l3'}],
  scrap:['lump',{a:'c3',b:'c1'}], hide:['lump',{a:'r3',b:'r1'}], rags:['bandage',{a:'c4',b:'c3'}], ledger:['bandage',{a:'l3',b:'b3'}],
  knife:['knife',{a:'c4',c:'b1'}], club:['club',{a:'c3',b:'c2',c:'l3'}], gun:['gun',{a:'c4',b:'c2',c:'l3',m:'c4'}],
  arc:['gun',{a:'c4',b:'c2',c:'b2',m:'m2'}], rifle:['rifle',{a:'c4',b:'c2',c:'l3'}],
  clothes:['body',{a:'c3',b:'c2',c:'c3'}], leathers:['body',{a:'l3',b:'l2',c:'b2'}], plate:['body',{a:'c4',b:'c2',c:'c3'}], coat:['body',{a:'h2',b:'h1',c:'m2'}],
  hat:['head',{a:'l3',b:'l2',c:'b2'}], hood:['head',{a:'l2',b:'l1',c:'l1'}], goggles:['head',{a:'b2',b:'b1',c:'m2'}], helm:['head',{a:'c4',b:'c3',c:'c2'}],
  bandage:['bandage',{a:'w',b:'h2'}], ammo:['ammo',{a:'c4',c:'b2'}], cell:['cell',{a:'c2',c:'c4',m:'m2'}],
  pouch:['pouch',{a:'l3',b:'l2',c:'b2'}], coin:['coin',{a:'b3',b:'b1',c:'b2'}],
  hatchet:['club',{a:'c4',b:'c3',c:'l3'}], maul:['club',{a:'a3',b:'a1',c:'b2'}], lance:['rifle',{a:'m3',b:'m2',c:'c3'}], blade:['knife',{a:'m3',c:'b3'}],
  flask:['jar',{a:'c4',b:'h3',c:'l3'}], tea:['jar',{a:'c4',b:'v1',c:'l3'}], tar:['lump',{a:'a2',b:'k'}], heart:['cell',{a:'r2',c:'r4',m:'h3'}], crown:['head',{a:'b3',b:'b2',c:'m2'}]
};
function itemIcon(item, x, y){
  const entry = ITEM_ICONS[itemDef(item).icon];
  if (entry) sprite(ICON_SHAPES[entry[0]], { '#':'k', ...entry[1] }, x, y);
}

/* ---------- stat icons, 12 x 12 in an 18 x 18 slot ---------- */
const ICONS={
S:["............","..########..",".#++#++#++#.",".#++#++#++#.",".#++#++#++##",".##########+",".#++++++++#+",".#+++++++++#",".#++++++++#.","..#++++++#..","..#------#..","..########.."],
P:["............","............","............","...######...",".##++++++##.","#++-****-++#","#+-**MM**-+#","#++-****-++#",".##++++++##.","...######...","............","............"],
E:["............",".###....###.","#+++#..#+++#","#+M++##++++#","#++++++++++#","#++++++++++#",".#++++++++#.","..#++++++#..","...#+++-#...","....#+-#....",".....##.....","............"],
C:["............",".##########.","#++++++++++#","#++++++++++#","#+**+**+**+#","#++++++++++#","#++++++++++#",".####++####.","....#+#.....","....##......","............","............"],
I:["............","............",".####..####.","#++++##++++#","#+**+##+**+#","#++++##++++#","#+**+##+**+#","#++++##++++#","#+**+##++++#","############",".....##.....","............"],
A:["............","....####....",".**.#++#....","***.#++#....",".**.#++#....","***.#++##...",".**.#++++##.","....#++++++#","....#------#","....########","............","............"],
L:["............",".##########.","#++++++++++#","#+**++++**+#","#+**++++**+#","#++++**++++#","#++++**++++#","#+**++++**+#","#+**++++**+#","#----------#",".##########.","............"]};
function slot(x,y,key){ frame(x,y,18,18,'u1'); sprite(ICONS[key],{'#':'b3','+':'b2','-':'b1','*':'m2',M:'m3'},x+3,y+3); }
