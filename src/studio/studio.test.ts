import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NARAH_METRICS,
  STUDIO_OVERVIEW_CAMERAS,
  STUDIO_STATIONS,
  createInitialStudioHudState,
  getStationById,
  getStationsForSpace,
  parseModeFromSearch,
} from './studioRegistry';

test('parseModeFromSearch handles film, gym, zoo, museum, and invalid queries safely', () => {
  assert.equal(parseModeFromSearch(''), 'film');
  assert.equal(parseModeFromSearch('?mode=film'), 'film');
  assert.equal(parseModeFromSearch('?mode=gym'), 'gym');
  assert.equal(parseModeFromSearch('?mode=ZOO'), 'zoo');
  assert.equal(parseModeFromSearch('?t=12&mode=museum&paused=1'), 'museum');
  assert.equal(parseModeFromSearch('?mode=unknown'), 'film');
});

test('STUDIO_STATIONS defines complete G1-G3, Z1-Z3, and M1-M5 exhibit catalogs with valid transforms', () => {
  const gymStations = getStationsForSpace('gym');
  const zooStations = getStationsForSpace('zoo');
  const museumStations = getStationsForSpace('museum');

  assert.deepEqual(
    gymStations.map((s) => s.id),
    ['G1', 'G2', 'G3'],
  );
  assert.deepEqual(
    zooStations.map((s) => s.id),
    ['Z1', 'Z2', 'Z3'],
  );
  assert.deepEqual(
    museumStations.map((s) => s.id),
    ['M1', 'M2', 'M3', 'M4', 'M5'],
  );

  const ids = new Set<string>();
  for (const st of STUDIO_STATIONS) {
    assert.ok(!ids.has(st.id), `duplicate station id ${st.id}`);
    ids.add(st.id);
    assert.equal(getStationById(st.id)?.title, st.title);
    assert.ok(st.specs.length >= 3, `${st.id} must have at least 3 spec lines`);
    for (const v of [...st.anchor, ...st.plaquePos, ...st.cameraPos, ...st.cameraTarget]) {
      assert.ok(Number.isFinite(v), `non-finite coordinate in station ${st.id}`);
    }
    const camDist = Math.hypot(
      st.cameraPos[0] - st.cameraTarget[0],
      st.cameraPos[1] - st.cameraTarget[1],
      st.cameraPos[2] - st.cameraTarget[2],
    );
    assert.ok(camDist >= 2.0 && camDist <= 12.0, `station ${st.id} camera distance ${camDist} out of framing range`);
  }
});

test('NARAH_METRICS and overview cameras preserve Gate-1 corridor tolerances', () => {
  assert.equal(NARAH_METRICS.actorHeightM, 1.70);
  assert.equal(NARAH_METRICS.walkwayWidthM, 2.60);
  assert.equal(NARAH_METRICS.safeCorridorHalfWidthM, 3.80);
  assert.equal(NARAH_METRICS.sideAisleSoffitY, 5.80);

  for (const space of ['gym', 'zoo', 'museum'] as const) {
    const cam = STUDIO_OVERVIEW_CAMERAS[space];
    assert.ok(cam.pos[1] > 2.0 && cam.pos[2] > 8.0);
  }
});

test('createInitialStudioHudState returns clean defaults with independent sub-objects', () => {
  const a = createInitialStudioHudState();
  const b = createInitialStudioHudState();
  assert.equal(a.lightPreset, 'studio');
  assert.equal(a.activeStationId, 'G1');
  a.gym.clothWindG = 0.42;
  assert.notEqual(b.gym.clothWindG, 0.42);
});
