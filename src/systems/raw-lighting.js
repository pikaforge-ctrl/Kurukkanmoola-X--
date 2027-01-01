// Weather-driven camera exposure and lighting. Values are relative to Three.js's
// linear-light renderer, not physical lux or camera EV measurements.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export function lightingProfile(hour, weather) {
  const elevation = Math.sin((hour - 6) / 12 * Math.PI);
  const daylight = smooth(-.12, .20, elevation);
  const highSun = smooth(.08, .60, elevation);
  const rain = weather === 'rain' || weather === 'nightRain';
  const cloud = weather === 'cloud' || weather === 'snow';
  const cover = rain ? 1 : cloud ? .76 : 0;
  const direct = mix(1, .13, cover);
  return {
    elevation, daylight, highSun, cover,
    // Diffuse sky fill replaces direct sunlight on an overcast day.
    sun: mix(.075, (.45 + 2.3 * highSun) * direct, daylight),
    ambient: mix(.15, mix(.62, .93, cover), daylight),
    environment: mix(.085, mix(.58, .43, cover), daylight),
    exposure: mix(1.20, mix(1.08, .98, highSun) + .10 * cover, daylight),
    fogDensity: mix(.000065, rain ? .00055 : cloud ? .00023 : .00011, daylight) +
      (1 - daylight) * (rain ? .0004 : 0),
    backgroundIntensity: mix(.13, .74, daylight),
    shadowRadius: mix(1.5, 3.2, cover),
    clearSky: cover === 0 && elevation > .04,
  };
}

// Exponential response gives consistent camera adaptation at different frame
// rates, without costly GPU readbacks or harsh brightness jumps.
export function adaptExposure(current, target, dt) {
  const safe = Number.isFinite(current) ? current : 1;
  return clamp(mix(safe, clamp(target, .75, 1.35),
    1 - Math.exp(-clamp(dt, 0, .25) * (target > safe ? 1.5 : 3))), .75, 1.35);
}

export function renderTier(preset) {
  if (preset === 'raw' || preset === 'ultra') return 'high';
  return preset === 'high' || preset === 'medium' ? preset : 'low';
}
