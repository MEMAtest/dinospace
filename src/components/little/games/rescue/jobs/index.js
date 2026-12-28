import { bridgeJob } from './bridge.js';
import { floodJob } from './flood.js';
import { jumpJob } from './jump.js';
import { stuckJob } from './stuck.js';
import { torchJob } from './torch.js';
import { treeJob } from './tree.js';

// Every job gets the same helpers and answers the same questions: where to look, what to say,
// what a finger does, what to point at. The street itself knows nothing else about them.
export const JOBS = Object.freeze({
  flood: floodJob,
  stuck: stuckJob,
  jump: jumpJob,
  torch: torchJob,
  tree: treeJob,
  bridge: bridgeJob,
});
