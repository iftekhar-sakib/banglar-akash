'use strict';
/*
 * Turns a phone's motion-sensor angles into the direction it is pointing.
 * No page access, so tests can run it in Node.js.
 * Vectors use x = east, y = north, z = up, as in astro.js.
 */
const Point = (() => {
  const DEG = Math.PI / 180;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
  const wrap = d => ((d + 540) % 360 + 360) % 360 - 180;

  // The phone's right, top and screen directions, from the W3C device orientation angles.
  function axes(alpha, beta, gamma) {
    const cA = Math.cos(alpha * DEG), sA = Math.sin(alpha * DEG), cB = Math.cos(beta * DEG), sB = Math.sin(beta * DEG), cG = Math.cos(gamma * DEG), sG = Math.sin(gamma * DEG);
    return {
      x: [cA * cG - sA * sB * sG, sA * cG + cA * sB * sG, -cB * sG],
      y: [-cB * sA, cA * cB, sB],
      z: [cA * sG + cG * sA * sB, sA * sG - cA * cG * sB, cB * cG]
    };
  }

  // What the back of the phone looks at: f = forward, r = right and u = up on the screen.
  // `turn` is added to the compass heading, in degrees.
  function basis(alpha, beta, gamma, screenAngle = 0, turn = 0) {
    const a = axes(alpha - turn, beta, gamma), c = Math.cos(screenAngle * DEG), s = Math.sin(screenAngle * DEG);
    return { f: a.z.map(v => -v), r: a.x.map((v, i) => c * v - s * a.y[i]), u: a.x.map((v, i) => s * v + c * a.y[i]) };
  }

  // Compass heading of the top edge of the phone. Only meaningful while the phone lies fairly flat.
  function topHeading(alpha, beta, gamma) {
    const y = axes(alpha, beta, gamma).y;
    return (Math.atan2(y[0], y[1]) / DEG + 360) % 360;
  }
  const isFlat = (beta, gamma) => Math.abs(beta) < 50 && Math.abs(gamma) < 35;

  // Moves part of the way from one direction to another, to calm a shaky sensor.
  function blend(from, to, t) {
    if (!from) return to;
    const f = unit(from.f.map((v, i) => v + (to.f[i] - v) * t)), raw = from.u.map((v, i) => v + (to.u[i] - v) * t), k = dot(raw, f);
    const u = unit(raw.map((v, i) => v - k * f[i]));
    return { f, u, r: cross(f, u) };
  }

  // The same direction as azimuth, altitude and tilt of the screen, for the renderer.
  function toView(b) {
    const alt = Math.asin(Math.max(-1, Math.min(1, b.f[2]))) / DEG, az = (Math.atan2(b.f[0], b.f[1]) / DEG + 360) % 360;
    const r0 = [Math.cos(az * DEG), -Math.sin(az * DEG), 0], u0 = cross(r0, b.f);
    return { az, alt, roll: Math.atan2(dot(b.r, u0), dot(b.r, r0)) / DEG };
  }

  // Which way to move the phone to reach direction v.
  function towards(cam, v) {
    const x = dot(v, cam.r), y = dot(v, cam.u), z = dot(v, cam.f), away = Math.acos(Math.max(-1, Math.min(1, z))) / DEG;
    const side = z < 0 || Math.abs(x) > Math.abs(y);
    return { away, x, y: z < 0 ? 0 : y, way: side ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'down' : 'up') };
  }

  return { basis, topHeading, isFlat, blend, toView, towards, wrap, dot };
})();

if (typeof module !== 'undefined') module.exports = Point;
