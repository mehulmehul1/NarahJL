import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FILM_DURATION,
  SHOTS,
  HAMMER_STRIKES,
  evaluateTimeline,
  isCameraInsideCorridor,
  computeFluorescentK,
  lerpAngle,
  normalizeMixamoBoneName,
  formatTimecode,
} from './timeline';

test('12 shots cover [0, 180] contiguously without gaps or overlaps', () => {
  assert.equal(SHOTS.length, 12);
  assert.equal(SHOTS[0].start, 0);
  assert.equal(SHOTS[SHOTS.length - 1].end, FILM_DURATION);
  for (let i = 1; i < SHOTS.length; i++) {
    assert.equal(SHOTS[i].start, SHOTS[i - 1].end);
    assert.ok(SHOTS[i].end > SHOTS[i].start);
  }
});

test('GATE 1: 1,801-frame camera corridor safety audit across [0.0..180.0s] at 0.1s steps', () => {
  const failures: string[] = [];
  for (let i = 0; i <= 1800; i++) {
    const t = i / 10;
    const frame = evaluateTimeline(t);
    const { position, target, focusDistance, fov } = frame.camera;

    // Finite sanity
    for (const v of [position.x, position.y, position.z, target.x, target.y, target.z, focusDistance, fov]) {
      if (!Number.isFinite(v)) {
        failures.push(`t=${t.toFixed(1)} non-finite camera value`);
      }
    }

    if (focusDistance < 0.5) {
      failures.push(`t=${t.toFixed(1)} focusDistance too close: ${focusDistance.toFixed(2)}`);
    }

    if (!isCameraInsideCorridor(position, frame.world.eclipseMix, frame.world.hallExpansion)) {
      failures.push(
        `t=${t.toFixed(1)} (Shot ${frame.shot.code}) camera clipped outside stepped bunker: ` +
          `pos=(${position.x.toFixed(2)}, ${position.y.toFixed(2)}, ${position.z.toFixed(2)}), ` +
          `eclipseMix=${frame.world.eclipseMix.toFixed(2)}, expand=${frame.world.hallExpansion.toFixed(2)}`,
      );
    }
  }
  assert.deepEqual(failures, [], `Camera corridor violations:\n${failures.slice(0, 10).join('\n')}`);
});

test('evaluateTimeline is 100% deterministic for forward and backward scrubbing', () => {
  const sampleTimes = [0, 4.2, 24.5, 55.2, 76.1, 98.2, 124.0, 139.2, 158.0, 176.5, 180.0];
  const passA = sampleTimes.map((t) => evaluateTimeline(t));
  const passB = [...sampleTimes].reverse().map((t) => evaluateTimeline(t)).reverse();
  assert.deepEqual(passA, passB);
});

test('Overhead fluorescent tube blacks out linearly at Shot 07 awakening', () => {
  assert.ok(computeFluorescentK(2.0) > 0.85);
  assert.equal(computeFluorescentK(100.0), 0.0);
  assert.equal(computeFluorescentK(150.0), 0.0);
});

test('3-act grading & Painting 2 planetary eclipse scale (18-24m diameter)', () => {
  const act1 = evaluateTimeline(10.0);
  assert.equal(act1.grade.monochrome, 1.0);
  assert.equal(act1.grade.mossSplit, 0.0);
  assert.equal(act1.grade.crimsonBleed, 0.0);

  const shot8 = evaluateTimeline(132.0);
  assert.ok(shot8.grade.mossSplit > 0.9);
  assert.ok(shot8.world.eclipseMix > 0.95);
  assert.ok(shot8.world.mirrorFlood > 0.95);
  // Base orb diameter = 2.4m on 6.0m corona plane => eclipseScale * 2.4m must be in [17.5, 24.5]m
  const planetaryDiameterMeters = shot8.world.eclipseScale * 2.4;
  assert.ok(
    planetaryDiameterMeters >= 17.5 && planetaryDiameterMeters <= 24.5,
    `Expected planetary eclipse diameter 18-24m, got ${planetaryDiameterMeters.toFixed(2)}m`,
  );

  const act3 = evaluateTimeline(162.0);
  assert.equal(act3.grade.crimsonBleed, 1.0);
  assert.ok(act3.world.bloodPoolRadius > 1.0);
  assert.equal(act3.justiceLady.dead, true);
});

test('Hero hammer blows trigger jhatka, 2-frame kinetic impact accents, and distinct Sphere voice bursts', () => {
  for (const ev of HAMMER_STRIKES) {
    const atImpact = evaluateTimeline(ev.time + 0.015);
    assert.ok(atImpact.justiceLady.headJhatka > 0.5, `Expected jhatka at t=${ev.time}`);
    assert.ok(atImpact.strikeImpulse > 0.5, `Expected strikeImpulse at t=${ev.time}`);
    assert.equal(atImpact.activeSphereBurst, ev.sphereBurst);
    if (ev.heroKineticAccent) {
      assert.ok(atImpact.kineticFreeze > 0.3, `Expected kineticFreeze accent at t=${ev.time}`);
    }
  }
  assert.equal(evaluateTimeline(152.0).justiceLady.dead, false);
  assert.equal(evaluateTimeline(153.5).justiceLady.dead, true);
});

test('Shot 09 stages Weird One reaching behind JL to rip the black patti & triggers 38Hz scream', () => {
  const beforeRip = evaluateTimeline(139.0);
  assert.equal(beforeRip.justiceLady.pattiDetached, false);
  assert.ok(beforeRip.cultists.weird.pattiRipReach > 0.5, 'Weird One should be reaching to rip patti');

  const duringScream = evaluateTimeline(143.0);
  assert.equal(duringScream.justiceLady.pattiDetached, true);
  assert.ok(duringScream.world.screamIntensity > 0.8);
});

test('Shots 11-12 emerge Dark Portal silhouettes, raise Finisher hammer, and cut to black for finale', () => {
  const lockedEyes = evaluateTimeline(172.0);
  assert.ok(lockedEyes.world.portalSilhouettesProgress > 0.5, 'Dark Portal silhouettes should be emerging');
  assert.equal(lockedEyes.cultists.finisher.armRaise, 0, 'Hammer should remain lowered during silent eye-lock');

  const raise = evaluateTimeline(176.6);
  assert.ok(raise.cultists.finisher.armRaise > 0.85);
  assert.ok(raise.world.portalSilhouettesProgress > 0.9);

  const finale = evaluateTimeline(178.0);
  assert.equal(finale.grade.cutToBlack, 1.0);
  assert.equal(finale.activeCaption?.text, 'THE RITUAL HAS TO CONTINUE.');
});

test('Mixamo bone normalization & shortest-arc angle interpolation', () => {
  assert.equal(normalizeMixamoBoneName('mixamorigHips.quaternion'), 'm_Hips.quaternion');
  assert.equal(normalizeMixamoBoneName('mixamorig_Spine2.position'), 'm_Spine2.position');
  assert.equal(normalizeMixamoBoneName('mixamorig:RightHand.quaternion'), 'm_RightHand.quaternion');
  assert.equal(normalizeMixamoBoneName('mixamorig1:Head'), 'm_Head');

  const mid = lerpAngle(Math.PI * 0.95, -Math.PI * 0.95, 0.5);
  assert.ok(Math.abs(Math.abs(mid) - Math.PI) < 0.02);
});

test('formatTimecode renders deterministic MM:SS.d strings', () => {
  assert.equal(formatTimecode(0), '00:00.0');
  assert.equal(formatTimecode(65.45), '01:05.4');
  assert.equal(formatTimecode(180), '03:00.0');
});
