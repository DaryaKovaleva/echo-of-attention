import assert from 'node:assert/strict';
import {VisualEffects} from '../src/rendering/VisualEffects.js';
import {QUALITY} from '../src/rendering/VisualConfig.js';
import {LevelManager} from '../src/levels/LevelManager.js';
import {attentionTest} from '../src/levels/attentionTest.js';
import {Player} from '../src/entities/Player.js';
const lm=new LevelManager();lm.register(attentionTest);const level=lm.load(attentionTest.id);
const engine={levels:lm,player:new Player(level.spawn),attention:{activeHead:'MATTER'}};
const e=new VisualEffects(),identities=[...e.pool];let checks=0;
function test(name,fn){fn();console.log('PASS '+name);checks++;}
test('Visual updates do not change player, platforms or checkpoint state',()=>{const before=JSON.stringify({player:engine.player,platforms:level.platforms,cp:level.checkpointState});for(let i=0;i<120;i++)e.update(1/60,engine,QUALITY.MEDIUM);assert.equal(JSON.stringify({player:engine.player,platforms:level.platforms,cp:level.checkpointState}),before);});
test('Transition cosmetics observe the real solid state without retaining it',()=>{const s=level.ghosts[0];s.isSolid=true;e.update(1/60,engine,QUALITY.HIGH);assert.ok(e.pool.some(p=>p.life>0&&p.kind==='assemble'&&p.color==='#FF00CC'));s.isSolid=false;e.update(1/60,engine,QUALITY.HIGH);assert.equal(s.isSolid,false);assert.ok(e.pool.some(p=>p.life>0&&p.kind==='burst'));});
test('Fixed particle identities and profile caps after 10000 visual steps',()=>{for(let i=0;i<10000;i++){engine.player.vx=4;engine.player.grounded=i%10===0;engine.player.vy=i%2?-12:0;e.update(1/60,engine,QUALITY.HIGH);}assert.equal(e.pool.length,160);e.pool.forEach((p,i)=>assert.equal(p,identities[i]));e.update(1/60,engine,QUALITY.LOW);assert.ok(e.pool.filter(p=>p.life>0).length<=40);});
test('Death and respawn particles do not block or move the Token',()=>{const before={x:engine.player.x,y:engine.player.y};e.death(engine.player);assert.ok(e.pool.some(p=>p.life>0&&p.color==='#FF405D'));e.update(1/60,engine,QUALITY.MEDIUM);assert.deepEqual({x:engine.player.x,y:engine.player.y},before);assert.ok(e.pool.some(p=>p.life>0&&p.kind==='assemble'));});
test('Restart clears transient pools and platform observations',()=>{e.reset();assert.equal(e.pool.filter(p=>p.life>0).length,0);assert.equal(e.states.size,0);assert.equal(e.time,0);assert.equal(e.cp,-1);});
console.log(`${checks} visual checks passed`);
