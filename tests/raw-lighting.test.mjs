import test from 'node:test';
import assert from 'node:assert/strict';
import {lightingProfile,adaptExposure,renderTier} from '../src/systems/raw-lighting.js';

test('all weather and time profiles are finite, bounded and continuous across midnight', () => {
  for (const weather of ['sun','cloud','rain','night','nightRain','snow']) {
    for(let hour=0;hour<24;hour+=.05) {
      const output=lightingProfile(hour,weather);
      for(const key of ['sun','ambient','environment','exposure','fogDensity','shadowRadius'])
        assert.ok(Number.isFinite(output[key]) && output[key]>=0, key);
      assert.ok(output.daylight>=0 && output.daylight<=1);
      assert.ok(output.exposure>=.75 && output.exposure<=1.35);
    }
    for (const key of ['sun','ambient','environment','exposure','fogDensity'])
      assert.ok(Math.abs(lightingProfile(0,weather)[key]-lightingProfile(24,weather)[key])<1e-9);
  }
});

test('monsoon and clouds soften direct light while keeping diffuse fill', () => {
  const sun=lightingProfile(12,'sun'), cloud=lightingProfile(12,'cloud'), rain=lightingProfile(12,'rain');
  assert.ok(sun.sun>cloud.sun && cloud.sun>rain.sun);
  assert.ok(rain.ambient>sun.ambient && rain.fogDensity>cloud.fogDensity && cloud.fogDensity>sun.fogDensity);
  assert.equal(sun.clearSky,true);
  assert.equal(rain.clearSky,false);
});

test('twilight is gradual and night is darker without losing all indirect light', () => {
  const night=lightingProfile(0,'sun'), dawn=lightingProfile(6,'sun'), noon=lightingProfile(12,'sun');
  assert.ok(night.sun<dawn.sun && dawn.sun<noon.sun);
  assert.ok(night.environment>0 && night.environment<noon.environment);
  assert.ok(night.exposure>noon.exposure);
  assert.ok(Math.abs(lightingProfile(5.99,'sun').sun-lightingProfile(6.01,'sun').sun)<.02);
});

test('auto exposure adapts monotonically and is bounded at multiple frame rates', () => {
  let a=1,b=1;
  for(let i=0;i<60;i++)a=adaptExposure(a,1.2,1/60);
  for(let i=0;i<30;i++)b=adaptExposure(b,1.2,1/30);
  assert.ok(Math.abs(a-b)<1e-9 && a>1 && a<1.2);
  assert.ok(adaptExposure(1.2,.95,.1)<1.2);
  assert.equal(adaptExposure(1,1.2,0),1);
  assert.ok(adaptExposure(NaN,5,1)<=1.35);
});

test('RAW selects high-quality world assets without introducing an unknown tier', () => {
  assert.equal(renderTier('raw'),'high');
  assert.equal(renderTier('ultra'),'high');
  assert.equal(renderTier('medium'),'medium');
  assert.equal(renderTier('low'),'low');
  assert.equal(renderTier('unknown'),'low');
});
