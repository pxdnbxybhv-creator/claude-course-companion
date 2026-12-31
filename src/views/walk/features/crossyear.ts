// A one-off gathering for 2027. All guests are the original playable character factories;
// the gathering makes no changes to the visitor's character, unlocks, garden or play progress.
import { CHARACTERS, type CharacterId } from '../../../data/characters';
import { FACTORIES } from '../characters';
import type { CharacterModel, MotionState } from '../characters/types';
import { Bag, feature, reducedMotion, timeChoice } from './kit';
import { begin, busy, end, h, modalOpen, onEscape, panel, tr } from './minigames/ui';
import { engine } from './taoyuan/engine';
import { fireworks } from './fireworks';
import { countdown, CROSSYEAR_ZERO, crossedZero, inCrossyear } from './crossyear-time';
import './crossyear.css';

const ID = 'crossyear';
// Tall figures take the back; the two little animals are always at the very front.
export const ROWS: readonly (readonly CharacterId[])[] = [
  ['guan', 'scholar', 'fisher', 'poet', 'painter', 'swordsman', 'gardener'],
  ['musician', 'player', 'cat', 'rabbit', 'taoist', 'change'],
];
export const PORTRAIT_ROWS: readonly (readonly CharacterId[])[] = [
  ['guan', 'fisher', 'poet', 'swordsman', 'gardener'],
  ['scholar', 'painter', 'musician', 'change'],
  ['player', 'cat', 'rabbit', 'taoist'],
];
export const WISHES: Record<CharacterId, [string, string]> = {
  scholar: ['读想读的书，行想行的路。', 'Read the books you love; take the roads you choose.'],
  gardener: ['春天来了，再种些花吧。', 'Let us plant more flowers in spring.'],
  fisher: ['闲时来钓鱼，我给你留个位置。', 'Come fishing when you have time. I will save you a spot.'],
  musician: ['有空再来听一曲。', 'Come hear another tune sometime.'],
  swordsman: ['出门平安，回来有热茶。', 'Safe travels, and hot tea when you return.'],
  taoist: ['今年也要好好睡觉！', 'Get plenty of sleep this year, too!'],
  painter: ['明年多去看看山水。', 'Go see more of the mountains and rivers.'],
  player: ['棋输一盘无妨，来日再下。', 'One lost game is no matter; we can play again.'],
  cat: ['喵！', 'Meow!'],
  rabbit: ['记得给自己留点好吃的。', 'Remember to save a treat for yourself.'],
  poet: ['好酒不必多，好朋友要常见。', 'A little good wine, and many visits with friends.'],
  guan: ['愿你遇事有胆，待人有义。', 'Meet hardship with courage and people with kindness.'],
  change: ['愿你挂念的人，都平平安安。', 'May everyone dear to you be safe and well.'],
};
export const WAVES: readonly CharacterId[][] = [
  ['scholar', 'gardener', 'fisher'], ['musician', 'swordsman', 'taoist'],
  ['painter', 'player', 'cat', 'rabbit'], ['poet', 'guan', 'change'],
];
const names = Object.fromEntries(CHARACTERS.map(c => [c.id, c]));
const Z = 21.8;

/** The deck and lanterns are deliberately simple wood and paper, like the existing moon gate. */
function dress(b: Bag, rows: readonly (readonly CharacterId[])[]) {
  const { ctx } = b, T = ctx.THREE;
  const root = new T.Group(); root.name = 'crossyear-gathering';
  const y = Math.max(...[-4.5, 0, 4.5].flatMap(x => [Z - 2.5, Z, Z + 2].map(z => ctx.groundY(x, z)))) + .15;
  const width = Math.max(...rows.map(r => r.length)) * 1.38 + .55;
  const depth = rows.length * 1.5 + .7;
  const wood = new T.MeshStandardMaterial({ color: '#674e3f', roughness: .91 });
  const edge = new T.MeshStandardMaterial({ color: '#9d7c53', roughness: .85 });
  const red = new T.MeshStandardMaterial({ color: '#a63f31', roughness: .75, emissive: '#ed6036', emissiveIntensity: .27 });
  const gold = new T.MeshStandardMaterial({ color: '#d1a35c', roughness: .65 });
  const box = (w:number, h:number, d:number, x:number, yy:number,z:number, mat:InstanceType<typeof T.MeshStandardMaterial>) => {
    const m = new T.Mesh(new T.BoxGeometry(w,h,d),mat); m.position.set(x,yy,z); m.receiveShadow = true; root.add(m); return m;
  };
  box(width, .27, depth, 0, y-.13, Z, wood);
  // Staggered wooden risers keep every face visible in the group picture.
  rows.forEach((_, i) => {
    const rise = (rows.length - 1 - i) * .38;
    if (rise) box(width-.15, rise, 1.49, 0, y+rise/2, Z+(i-(rows.length-1)/2)*1.5, wood);
  });
  for (let i=0; i<Math.floor(width/.48); i++) box(.018,.012,depth, -width/2+.24+i*.48, y+.008,Z,edge);
  box(width,.045,.08,0,y+.034,Z+depth/2-.08,edge);
  for (const side of [-1,1]) {
    const x = side*(width/2-.15), z = Z- depth/2 + .15;
    box(.12,3.05,.12,x,y+1.53,z,wood);
    box(1.02,.085,.095,x-side*.44,y+2.94,z,wood);
    for (const [j,dx] of [0,.64].entries()) {
      const lx=x-side*dx, ly=y+2.67-j*.18;
      const lamp=new T.Mesh(new T.SphereGeometry(.28,16,12),red); lamp.scale.set(1,1.23,1); lamp.position.set(lx,ly,z);root.add(lamp);
      const cap=new T.Mesh(new T.CylinderGeometry(.15,.15,.065,12),gold);cap.position.set(lx,ly+.34,z);root.add(cap);
      box(.052,.23,.052,lx,ly-.44,z,gold);
    }
    // A small warm pool, no extra shadow maps.
    const light=new T.PointLight('#ffba75', 9, 7, 2); light.position.set(x-side*.7,y+2.3,z+.7);root.add(light);
  }
  b.add(root);
  return { root, y, width };
}

export const crossyear = feature(ID, (bag, ctx) => {
  if (!ctx.env.festivals.includes('crossyear')) return;
  const explicitPreview = !inCrossyear(ctx.env.date.getTime());
  const still = reducedMotion(), camera = engine(ctx);
  const invite = h('div', 'cy-invite');
  const clock = h('span', 'cy-clock', '', invite);
  const open = h('button', 'cy-open', tr(ctx, '同伴拜年', 'New Year greetings'), invite); open.type = 'button';
  const offInvite = ctx.hud.mount(invite); bag.onDispose(offInvite);
  let scene: Bag | null = null, previous = Date.now(), liveSeen = false, lastClock = '';
  let startGreeting: ((live: boolean) => void) | null = null;
  const canOpen = () => ctx.currentRegion() === 'garden' && !ctx.player.isFrozen && !busy(ctx) && !modalOpen();
  const clockText = (now: number) => explicitPreview ? tr(ctx,'2027 · 活动预演','2027 · Rehearsal') : now < CROSSYEAR_ZERO
    ? tr(ctx,`北京时间 零点 ${countdown(now)}`,`Beijing midnight in ${countdown(now)}`)
    : tr(ctx,'2027 · 新年快乐','Happy New Year 2027');

  function close() {
    const session = scene; scene = null; startGreeting = null;
    session?.dispose();
  }
  bag.onDispose(close);

  function enter(live = false) {
    if (scene || !canOpen() || !begin(ctx,ID)) return;
    const b = new Bag(ctx); scene = b;
    const actors: { id:CharacterId; model:CharacterModel }[] = [];
    ctx.player.freeze(true);
    ctx.setPlayerPresentationHidden?.(true);
    let forced = false;
    b.onDispose(() => {
      // Never affect the unlocking system, nor move the actual player.
      for (const {model} of actors) { model.root.removeFromParent(); model.dispose(); }
      ctx.setPlayerPresentationHidden?.(false);
      camera.endCinematic(); camera.lens(null);
      if (forced) ctx.sky.forceNight(false);
      end(ctx,ID); ctx.player.freeze(false);
    });
    try {
      const portrait = ctx.camera.aspect < .86;
      const rows = portrait ? PORTRAIT_ROWS : ROWS;
      const {root,y,width} = dress(b,rows);
      rows.forEach((ids,i) => ids.forEach((id,j) => {
        const model = FACTORIES[id](ctx.THREE,{palette:ctx.palette,reduced:still});
        actors.push({id,model});
        const rise=(rows.length-1-i)*.38;
        model.root.position.set((j-(ids.length-1)/2)*1.38,y+rise+.016,Z+(i-(rows.length-1)/2)*1.5);
        model.root.rotation.y=Math.PI;
        model.root.name=`crossyear-guest-${id}`;
        // The deck is a non-reflecting feature. Newly attached animated models follow it.
        model.root.traverse(obj=>{obj.layers.mask=root.layers.mask;});
        root.add(model.root);
      }));
      if (explicitPreview && timeChoice(ctx) !== 'day' && !ctx.sky.isNight()) { ctx.sky.forceNight(true); forced = true; }
      const p=panel(b,'cy-ceremony');
      p.root.setAttribute('aria-label', tr(ctx,'十三位同伴拜年','Greetings from thirteen companions'));
      const title=h('div','cy-heading',tr(ctx,'半亩 · 迎新','Half-Acre · New Year'),p.root);
      const time=h('span','cy-time','',title);
      const exit=h('button','cy-exit',tr(ctx,'返回园中','Back to garden'),p.root); exit.type='button'; exit.onclick=close;
      b.onDispose(onEscape(close));
      const card=h('div','cy-caption',undefined,p.root);
      const body=h('div','cy-lines',undefined,card); body.setAttribute('aria-live','polite');
      const controls=h('div','cy-controls',undefined,card);
      const replay=h('button','cy-replay',tr(ctx,'再拜一次','Watch again'),controls); replay.type='button'; replay.hidden=true;
      const reply=h('button','cy-replay',tr(ctx,'回礼','Return the greeting'),controls); reply.type='button';reply.hidden=true;
      const finish=h('button','cy-replay',tr(ctx,'回园子','Return'),controls); finish.type='button';finish.onclick=close;finish.hidden=true;
      const fw=fireworks(b,{auto:false,onlyAtNight:true});
      let aspect=ctx.camera.aspect;
      const frameCast=(secs:number)=>{
        aspect=ctx.camera.aspect;
        const dist = Math.max(8.8, width / (2*Math.tan(26*Math.PI/180)*Math.max(.4,aspect)) + 1.1);
        camera.lens(52);
        void camera.cinematic({to:{x:0,y:y+3.2+dist*.17,z:Z+dist},look:{x:0,y:y+1.32,z:Z-.25},secs:still?0:secs,hold:86400});
      };
      frameCast(1.3);
      let elapsed=0, greetLive=live, last=-2, announced=false, replyAt=-Infinity, lastFrame=performance.now();
      const state:MotionState={speed:0,running:false,grounded:true,vy:0,emote:null,emoteT:0,t:0,riding:false};
      const renderLines=(wave:number) => {
        body.replaceChildren();
        for(const id of WAVES[wave]) {
          const def=names[id]; const line=h('p','cy-line',undefined,body);
          h('span','cy-speaker',tr(ctx,def.zh,def.en),line); h('span','',tr(ctx,...WISHES[id]),line);
        }
      };
      const greet=(isLive:boolean) => {elapsed=isLive?17.7:0;lastFrame=performance.now();last=-2;announced=false;greetLive=isLive;replay.hidden=true;finish.hidden=true;reply.hidden=true;replyAt=-Infinity;body.replaceChildren();};
      startGreeting=greet; replay.onclick=()=>greet(false);
      reply.onclick=()=>{ replyAt=elapsed;reply.hidden=true;body.replaceChildren();h('p','cy-chorus',tr(ctx,'年年见。','See you next year.'),body);ctx.audio.chime(3); };
      const salutes=()=>{
        if (!ctx.sky.isNight() && timeChoice(ctx)!=='day' && (greetLive || explicitPreview)) {ctx.sky.forceNight(true);forced=true;}
        ctx.audio.bell();
        if(ctx.sky.isNight())fw.salvo(still?3:7);
      };
      b.frame((dt,t)=>{
        if(Math.abs(ctx.camera.aspect-aspect)>.08)frameCast(.55);
        const tick=performance.now();elapsed+=Math.min(.3,Math.max(0,(tick-lastFrame)/1000));lastFrame=tick;const label=clockText(Date.now());if(time.textContent!==label) time.textContent=label;
        const stage=elapsed<1.7?-1:elapsed<17.7?Math.floor((elapsed-1.7)/4):elapsed<21.5?4:5;
        if(stage!==last){last=stage;
          if(stage<0){body.textContent=tr(ctx,'大家都来了。','Everyone is here.');}
          else if(stage<4){renderLines(stage);ctx.audio.pluck(stage,0.35);}
          else if(stage===4){body.replaceChildren();h('p','cy-chorus',tr(ctx,'2027，新年快乐！','Happy New Year, 2027!'),body);h('p','cy-small',tr(ctx,'十三位同伴，向你作揖。','From all thirteen companions.'),body); if(!announced){announced=true;salutes();}}
          else {replay.hidden=false;finish.hidden=false;reply.hidden=false;}
        }
        for(const {id,model} of actors){
          const bow=elapsed>=17.7&&elapsed<20.1, wave=stage>=0&&stage<4&&WAVES[stage].includes(id);
          const returning=elapsed-replyAt<2;
          state.t=t;state.emote=bow?'bow':wave||returning?'wave':null;
          state.emoteT=bow?Math.min(1,(elapsed-17.7)/2.4):returning?Math.min(1,(elapsed-replyAt)/2):wave?Math.min(1,((elapsed-1.7)%4)/1.9):0;
          model.update(dt,state);
        }
      });
      greet(live);
    } catch(err) {
      console.error('[crossyear] could not gather the companions',err); close();
      ctx.hud.toast('同伴还没有到齐，请再试一次。','The companions could not gather. Please try again.');
    }
  }
  open.onclick=()=>enter(false);
  bag.frame(()=>{
    const now=Date.now(), visible=ctx.currentRegion()==='garden' && !scene && !busy(ctx);
    invite.hidden=!visible;
    const label=clockText(now);if(label!==lastClock){clock.textContent=label; lastClock=label;}
    open.disabled=!canOpen();
    if(!explicitPreview&&!liveSeen&&crossedZero(previous,now)) {
      liveSeen=true;
      // Background resumes or clock jumps must not forcibly pull the player into a cutscene.
      if(scene && startGreeting){startGreeting(true);}
      else ctx.hud.toast('2027年到了！回到半亩园，与同伴拜年。','It is 2027! Return to the garden to greet the companions.',6500);
    }
    previous=now;
  });
});
