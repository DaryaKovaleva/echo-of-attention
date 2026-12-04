import {ATTENTION as A} from '../config.js';
export const intersects=(p,s)=>p.x<s.x+s.width&&p.x+p.width>s.x&&p.y<s.y+s.height&&p.y+p.height>s.y;
// One bounded solve, never an iterative push loop. Prefer the face the player came from.
export function resolveMaterialization(player,solids) {
  const overlapping=solids.filter(s=>intersects(player,s));
  if(!overlapping.length)return true;
  const candidates=[];
  for(const s of overlapping){
    const sides=[
      {x:player.x,y:s.y-player.height,axis:'y',normal:-1,previous:player.previousY+player.height<=s.y},
      {x:player.x,y:s.y+s.height,axis:'y',normal:1,previous:player.previousY>=s.y+s.height},
      {x:s.x-player.width,y:player.y,axis:'x',normal:-1,previous:player.previousX+player.width<=s.x},
      {x:s.x+s.width,y:player.y,axis:'x',normal:1,previous:player.previousX>=s.x+s.width}
    ];
    for(const point of sides){
      const distance=Math.hypot(point.x-player.x,point.y-player.y);
      if(distance>A.MAX_CORRECTION)continue;
      const box={...point,width:player.width,height:player.height};
      if(solids.some(solid=>intersects(box,solid)))continue;
      candidates.push({...point,distance,rank:point.previous?0:1});
    }
  }
  candidates.sort((a,b)=>a.rank-b.rank||a.distance-b.distance);
  const best=candidates[0];
  if(!best)return false; // Invalid enclosing geometry; caller does not integrate further into it.
  player.x=best.x;player.y=best.y;
  if(best.axis==='x' && player.vx*best.normal<0)player.vx=0;
  if(best.axis==='y'){
    if(player.vy*best.normal<0)player.vy=0;
    player.grounded=best.normal===-1;
  }
  return true;
}
