import test from 'node:test';
import assert from 'node:assert/strict';
import {mix} from '../src/systems/soundscape.js';
test('ambience follows light, forest, weather, walls, pause and waterfall distance',()=>{
 const day=mix(12,false,true,500),night=mix(22,false,true,500);
 assert.ok(day.grove>0&&day.night===0&&night.night>0&&night.grove===0);
 assert.ok(day.grove>mix(12,false,false,500).grove);
 assert.ok(mix(12,true,true,500).rain>0&&day.rain===0);
 assert.ok(mix(12,false,true,0).falls>mix(12,false,true,140).falls&&day.falls===0);
 assert.ok(mix(12,false,true,500,true).grove<day.grove);
 assert.ok(mix(12,false,true,500,false,false,true).grove<day.grove);
});
