// Screenshot poses: the same three framings every game entry hands in, driven by
// ?shot=start | play | end & seed=N. Each pose plays the real game (never a
// hand-drawn mock): start settles the title screen, play autopilots real combat,
// end plays until the ship is lost (or forces the game-over screen after long play).
import { startGame, update, autopilotInput, endGame } from './world.js';

const DT = 1 / 60;
const IDLE = {
  mouse: { x: 480, y: 530, down: false, moved: false },
  down() { return false; },
  wasPressed() { return false; },
  endFrame() {},
  axis() { return { x: 0, y: 0 }; },
  firing() { return false; },
};

export function poseShot(world, name) {
  if (name === 'start') {
    world.mode = 'title';
    for (let i = 0; i < 90; i++) update(world, IDLE, DT);
    return;
  }
  if (name === 'play') {
    startGame(world);
    for (let i = 0; i < 600; i++) {
      if (world.mode !== 'playing') break;
      update(world, autopilotInput(world), DT);
    }
    // Make sure the frame is alive: enemies on screen, bullets flying.
    let extra = 0;
    while (world.mode === 'playing' && world.enemies.length < 4 && extra < 600) {
      update(world, autopilotInput(world), DT);
      extra += 1;
    }
    return;
  }
  if (name === 'end') {
    startGame(world);
    let i = 0;
    for (; i < 1500; i++) {
      if (world.mode !== 'playing') break;
      update(world, autopilotInput(world), DT);
    }
    if (world.mode === 'playing') endGame(world);
    return;
  }
  // Unknown shot: title.
  world.mode = 'title';
}
