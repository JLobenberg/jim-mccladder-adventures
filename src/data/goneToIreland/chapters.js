// Chapter runs are disposable copies. Never infer that an optional letter was read.
import { chapters as previous } from "../test5/chapters.js";

export const chapters = structuredClone(previous);
const labels = {labyrinth:"The Pub · A Stranger’s Pint",meadow:"The Stool · From the Arch",tap:"The Last Post",investigation:"Village Investigation",woods:"Return Empty",receiving:"Goods Inward · Receiving Halls"};
for (const [id, {save}] of Object.entries(chapters)) {
  const f=save.story.flags;
  if (labels[id]) chapters[id].label=labels[id];
  if (id==="meadow") {
    delete f.arch_arrival;
    delete f.arch_sealed;
    Object.assign(save.player,{x:17.5,y:17});
  }
  if (f.co_seal) Object.assign(f,{gi_peg:true,gi_hedge:true});
  if (f.co_publican) Object.assign(f,{gi_tap:true,gi_brief:true,gi_post:true,gi_slate:true});
  if (id==="investigation") {
    delete f.t5_scene_route;
    // Start at the register so the shortcut plays the whole investigation.
    f.t5_leaf=0;
    f.gi_clerk=false;
  }
  if (f.co_recipe) f.gi_coat=true; // Mandatory discovery from the revised nest, not the optional letter.
  if (f.co_route) Object.assign(f,{gi_clerk:true,gi_absences:true});
  if (f.visited_underworks || f.co_manifest) Object.assign(f,{
    gi_odo:true,gi_trudi:true,gi_oak:true,gi_people:true,gi_truth:true,gi_ride:true,gi_spoon:true,
    t5_dray:true,t5_carter:true,t5_brass:true,t5_empty_run:true,t5_package_declined:true
  });
  if (f.co_manifest) Object.assign(f,{gi_door:true,gi_caps:true,gi_casks:true,gi_book:true,gi_moved:true});
}
