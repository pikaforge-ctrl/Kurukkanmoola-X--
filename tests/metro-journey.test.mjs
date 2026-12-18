import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createMetroJourney,metroFare} from '../src/systems/metro-journey.js';

test('ticket purchase, lift travel and boarding use world coordinates',()=>{
 let index=0;const rail={route:{length:21600},
  trainFrame:()=>({center:new T.Vector3(),q:new T.Quaternion(),service:{stopped:true,index}}),
  liftAt:()=>null,stationAt:()=>null
 };
 const j=createMetroJourney(rail),p=new T.Vector3(2,.72,0);
 let paid=0;
 assert.equal(j.context(p).type,'needTicket');
 assert.equal(j.purchase({index:0,distance:0},{index:1,distance:1000},n=>{paid+=n;return true;}),true);
 assert.equal(paid,5);
 const board=j.context(p);assert.equal(board.type,'board');j.board(board);
 assert.equal(j.update(.1,p,new Set(),0),true);
 assert.equal(j.alight(p),false);index=1;assert.equal(j.alight(p),true);assert.equal(j.state.aboard,null);
 const lift={levels:[0,5,10],position:y=>new T.Vector3(0,y,0)};
 assert.equal(j.startLift(lift,1,p),true);
 for(let i=0;i<200;i++)j.update(.1,p,new Set(),0);
 assert.ok(Math.abs(p.y-5.18)<.001);
});

test('shorter track distance sets both price and platform',()=>{
 const rail={route:{length:21600}},from={distance:0,index:0};
 for(const [distance,price,direction] of [[1000,5,0],[2000,10,0],[20300,6.5,1]]){
  const quote=metroFare(rail.route,from,{distance});
  assert.equal(quote.price,price);assert.equal(quote.direction,direction);
 }
 const j=createMetroJourney(rail);
 assert.equal(j.purchase(from,{distance:2000,index:2},()=>false),false);
 assert.equal(j.state.ticket,null);
});

test('only the origin accepts the ticket and the destination releases a waiting rider',()=>{
 const service={index:1,stopped:true,remaining:30};
 const rail={route:{length:21600},stationAt:()=>null,liftAt:()=>null,
  trainFrame:()=>({service,center:new T.Vector3(),q:new T.Quaternion()})};
 const j=createMetroJourney(rail),p=new T.Vector3(2,.72,0);
 j.purchase({distance:0,index:0},{distance:2000,index:2},n=>n===10);
 assert.equal(j.context(p).type,'needTicket');
 service.index=0;j.board(j.context(p));
 service.index=2;
 assert.equal(j.context(p).type,'alight');
 service.remaining=.5;j.update(.1,p,new Set(),0);
 assert.equal(j.state.aboard,null);assert.equal(j.state.ticket,null);
 assert.equal(p.x,2.5);
});
