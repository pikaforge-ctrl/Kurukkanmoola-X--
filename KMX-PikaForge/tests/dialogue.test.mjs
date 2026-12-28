import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {cues,subtitles,createDialogue} from '../src/dialogue.js';

test('every voice asset has a gameplay cue and Malayalam caption',()=>{
  const files=readdirSync(new URL('../assets/voices/',import.meta.url))
    .filter(f=>f.endsWith('.mp3')).map(f=>f.slice(0,-4));
  assert.equal(files.length,56);
  assert.deepEqual(new Set(files),new Set(Object.keys(subtitles)));
  assert.deepEqual(new Set(files),new Set(Object.values(cues).flat()));
  for(const text of Object.values(subtitles))assert.match(text,/\p{Script=Malayalam}/u);
});

test('dialogue priorities, rotation, stale events, mute and saved preferences',t=>{
  const data=new Map(),volume={previousElementSibling:{}},toggle={},caption={},sounds=[];
  globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  globalThis.document={body:{append(){}},createElement:()=>caption,
    querySelector:s=>s.endsWith('Volume')?volume:toggle,addEventListener(){}};
  caption.setAttribute=()=>{};
  globalThis.Audio=class {
    constructor(url){this.url=url;sounds.push(this)}
    play(){return Promise.resolve()}
    pause(){this.paused=true}
  };
  t.after(()=>{for(const key of ['Audio','document','localStorage'])delete globalThis[key]});
  const say=createDialogue();
  assert.equal(say('tea'),'tea_shop_greeting');
  assert.equal(say('maleHit',0),undefined);
  assert.equal(say('paid',4),'mission_success');
  assert.ok(sounds[0].paused);
  sounds[0].onended();
  assert.equal(caption.textContent,subtitles.mission_success);
  volume.value='0';volume.oninput();
  assert.equal(sounds[1].volume,0);
  assert.ok(caption.textContent);
  toggle.checked=false;toggle.onchange();
  assert.equal(caption.textContent,'');
  sounds[1].onended();
  assert.equal(say('tea'),'funny_npc');
  sounds[2].onended();
  createDialogue();
  assert.equal(toggle.checked,false);
  assert.equal(volume.value,'0');
});
