/* title.js - the opening screen. */
const GAME_TITLE = 'WITCHLIGHT';      // working title
const Screens = {};
const Title = { saves:null };       // are there any saved games? null = not looked yet
/* Faint stars in the void behind everything. */
function drawBackdrop(){
  rect(0, 0, SCREEN_W, SCREEN_H, 'void');
  for (let s = 0; s < 70; s++) px((hash(s,0,40) * SCREEN_W) | 0, (hash(s,1,40) * SCREEN_H) | 0, hash(s,2,40) < .3 ? 'u3' : 'u2');
}
Screens.title = function(){
  usePalette(paletteFor(21 * 60));              // the title sits at night unless day is locked
  drawBackdrop();
  /* A small diorama: a strip of road, the obelisk and a lone drifter. */
  const scene = bake('title-scene', 200, 120, 100, 30, 0, 0, () => {
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++){
      const [x, y] = tilePos(i, j), t = j === 3 ? 'road' : 'dirt';
      if (i === 4 || j === 4) drawEdge(x, y, t); else drawFlat(x, y, t);
    }
    let [x, y] = tilePos(3, 1); drawGlow(x, y, 30, 14); drawObelisk(x, y);
    [x, y] = tilePos(0, 0); drawWall(x, y, 26);
    [x, y] = tilePos(1, 0); drawWall(x, y, 14);
    [x, y] = tilePos(1, 4); drawScrub(x, y);
  });
  stamp(scene, 192, 78);
  const [hx, hy] = tilePos(1, 3);
  stamp(shadowSprite(), 192 + hx + 3, 78 + hy + 1);
  stamp(heroSprite({ armour:'coat', head:'hood', weapon:'none', skin:0, hair:0 }), 192 + hx, 78 + hy, true);

  textCentre(GAME_TITLE, 192, 16, 'k', 4); textCentre(GAME_TITLE, 191, 15, 'm2', 4);
  textCentre('THE OLD WORLD BURNED. WHAT GREW BACK IS STRANGE.', 192, 42, 'c4');
  if (Title.saves === null) Title.saves = anySaves();              // save.js: looked up once, not every frame
  if (uiButton(68, 184, 80, 'NEW GAME', { hot: !Title.saves })){ resetCreation(); App.screen = 'creation'; }
  if (uiButton(152, 184, 80, 'LOAD GAME', { disabled: !Title.saves, hot: Title.saves, hint: Title.saves ? null : 'NO SAVED GAMES YET' })) openSaves();
  if (uiButton(236, 184, 80, 'OPTIONS')) App.overlay = 'options';
};
