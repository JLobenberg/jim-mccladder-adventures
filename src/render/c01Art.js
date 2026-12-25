// Single geometry source for the immutable C01 PNGs. All coordinates are
// integer native pixels. Atlas rows are generated in the supplied cell order.
export const artRoot = "../../assets/art-staging/test5-opening/c01/";
export const sheets = {
  background:["c01-tavern-background.png",384,216,"58b6772cfd1825ba3230330a8f72538c4cc6f07cc76e1519996b5a34ac91e558"],
  hearth_front:["c01-hearth-front.png",34,28,"24ed591cc59775221578615b3c65981fe8a7e9fe1727a936d3b4a8c7c2d3bec4"],
  jack:["c01-jack-poses.png",576,480,"e92f35e0ae89f9df817ab1c2509b364e9292eb0993ed2da660e9a4871e0cb1f1"],
  publican:["c01-publican-poses.png",576,320,"1e1055f041858bce218d66e391549c2b154e77bfcf012687f8c8e9b987430576"],
  stranger:["c01-stranger-poses.png",360,320,"254f0474ce12f067b38bf3f425460b1328cb228913c9448a37a858b6efd45da4"],
  props:["c01-props.png",192,128,"bd05a9d7ed15bcc1002f7585446b4700156d157898849569f30695075f7ac0ae"],
  grips:["c01-hand-overlays.png",576,160,"87ccc6f70ae106505a9eccb9a1683b9fb1a17098b94bb2f28fae5b44d5cd25d6"]
};
// Approved C01 floor plates, stored alongside the seven original PNGs.
// Values are filename, native width/height, SHA-256 and exact byte count.
export const floorSheets = {
  rear:["c01-floor-opening-rear.png",176,56,"c8c99a7e57db3431fde4af0dd70b7155a6e14625c9bb92f953078b61b9fbb440",5316],
  front:["c01-floor-opening-front.png",176,56,"8aba55768f415cbca2e54a1167f6ba0072ca692459543ba20df4734cf58cf480",3740],
  mask:["c01-floor-opening-mask.png",176,56,"5cad32e15a1343fb82f828c85807d355cc94ea5cbcda8b1e222ba8e5f0379c83",387],
  stool:["c01-floor-stool-clear.png",47,52,"d8b8ec66c5cba3938c0006d49312ff16533eec15f6f375318a517666ad4c2586",4835]
};
export const floor = {origin:[76,134],plane:157,stool:[142,107]};
function atlas(sheet,w,h,anchor,names) {
  const cols = sheets[sheet][1]/w;
  return Object.fromEntries(names.split(" ").map((id,i)=>[id,{
    sheet, rect:[i%cols*w,Math.floor(i/cols)*h,w,h],anchor
  }]));
}
export const cells = {
  jack:atlas("jack",144,160,[70,150],"idle nod gesture_left gesture_right boast knot_prepare knot_pull delight reach grasp raise_drink swallow_interrupt"),
  publican:atlas("publican",144,160,[76,153],"carry_stride_a carry_stride_b carry_stride_c lower_barrel listen nod wipe_glass folded_arms"),
  stranger:atlas("stranger",120,160,[66,151],"listen walk_a walk_b offer_grip offer_release retract"),
  props:atlas("props",64,64,[32,61],"tankard_ordinary pint_luminous pint_luminous_tilted hearth_a hearth_b barrel_released"),
  grips:atlas("grips",144,160,[70,150],"jack_grasp jack_drink stranger_grip jack_reach")
};
cells.grips.stranger_grip.anchor = [66,151];
Object.assign(cells.grips.jack_grasp,{hand:[102,63]});
Object.assign(cells.grips.jack_drink,{hand:[93,42]});
Object.assign(cells.grips.stranger_grip,{hand:[23,61]});
cells.props.pint_luminous.handle = [42,47];
cells.props.pint_luminous_tilted.handle = [43,47];

export const marks = {
  jack:[164,157], initial:[334,159], lower:[137,145], stand:[58,154], barrel:[97,145],
  tankard:[222,84], sample:[236,84], offer:[275,159], hearth:[14,114], grate:[0,101]
};
export const approach = [[0,354,116,.72],[250,344,127,.75],[800,327,159,.96],[1450,275,159,1],[1600,275,159,1]];
export const carry = ["carry_stride_a","carry_stride_c","carry_stride_b","carry_stride_c"];
export const walk = ["listen","walk_a","listen","walk_b"];

export const add = (a,b) => [a[0]+b[0],a[1]+b[1]];
export const sub = (a,b) => [a[0]-b[0],a[1]-b[1]];
export function hand(name,at) {
  const {anchor,hand} = cells.grips[name];
  return add(at,sub(hand,anchor));
}
// The glass rests on the counter while the stranger withdraws.
export const counter = [208,84];
export const contact = add(counter,sub(cells.props.pint_luminous.handle,cells.props.pint_luminous.anchor));
export const setDown = sub(contact,hand("stranger_grip",[0,0]));

const point = a => Array.isArray(a) && a.length === 2 && a.every(Number.isInteger);
const inside = (p,[w,h]) => point(p) && p[0]>=0 && p[1]>=0 && p[0]<w && p[1]<h;
const same = (a,b) => Array.isArray(a) && a.length===b.length && b.every((v,i)=>a[i]===v);
const required = {
  jack:["stow_tankard","loss_of_support","fall_feet_first","fall_flail"],
  publican:["startled_reach"], belt:["belt_tankard"], stow_hand:["stow_grip_front"]
};

// Only the four registered sheets may contribute cells. Namespace them so
// the two larger actor crops never replace the original pose atlases.
export function supplemental(data) {
  if(data?.version!==2 || !same(data.ordinary_handle,[41,47]))throw Error("Missing C01 action art");
  const files={}, poses={}, waist={};
  for(const [key,ids] of Object.entries(required)){
    const asset=data.assets?.[key];
    const {file,size,frame_size:frame,frames,bytes,sha256:hash}=asset??{};
    const sheet="banishment/"+file;
    if(!/^c01-[a-z-]+\.png$/.test(file) || sheet in files ||
       asset.recommended_path!=="assets/art-staging/test5-opening/c01/"+sheet ||
       !point(size) || !point(frame) || frame.some(n=>n<=0) ||
       !same(size,frame.map(n=>n*(key==="jack"?2:1))) ||
       !Number.isInteger(bytes) || bytes<=0 || !/^[a-f0-9]{64}$/.test(hash) ||
       !Array.isArray(frames) || frames.length!==ids.length)throw Error("Invalid C01 sheet "+key);
    files[sheet]=[sheet,...size,hash,bytes];
    for(const [i,id] of ids.entries()){
      const cel=frames[i], [w,h]=frame;
      if(cel?.id!==id || cel.index!==i || !inside(cel.anchor,frame) ||
         !same(cel.rect,[i%2*w,Math.floor(i/2)*h,w,h]))throw Error("Invalid C01 pose "+id);
      poses[id]={sheet,rect:cel.rect,anchor:cel.anchor};
      if(key==="jack"){
        const p=data.belt_attachment?.new_jack_frame_local_waist_points?.[id];
        if(!inside(p,frame) || !same(cel.belt_strap_point_in_cell,p))throw Error("Invalid C01 strap "+id);
        waist[id]=p;
      }
    }
  }
  for(const [id,cell] of Object.entries(cells.jack)){
    const p=data.belt_attachment?.old_jack_frame_local_waist_points?.[id];
    if(!inside(p,cell.rect.slice(2)))throw Error("Invalid C01 waist "+id);
    waist[id]=p;
  }
  const stowHand=data.assets.stow_hand.parent_cell_top_left;
  if(!same(stowHand,[50,91]))throw Error("Invalid C01 stow overlay");
  return {files,poses,handle:data.ordinary_handle,waist,stowHand};
}
