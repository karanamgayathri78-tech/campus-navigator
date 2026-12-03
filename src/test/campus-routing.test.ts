import { describe,it,expect } from 'vitest';
import { shortestRoute,resolveQR,type Node,type Edge,type QR } from '@/features/campus/routing';
// DEMO fixtures only: not actual Vignan campus survey data.
const node=(id:string,verified=true):Node=>({id,node_name:`DEMO ${id}`,node_type:'entrance',building_id:null,latitude:null,longitude:null,verified});
const edge=(id:string,from:string,to:string,distance:number,extra:Partial<Edge>={}):Edge=>({id,from_node_id:from,to_node_id:to,distance_meters:distance,walking_time_seconds:distance,is_step_free:true,path_description:'DEMO test connection',path_coordinates:null,verified:true,active:true,...extra});
const nodes=[node('A'),node('J'),node('B')];
describe('Verified-only campus routing (DEMO fixtures)',()=>{
 it('selects shortest measured distance and totals real edge times',()=>{const r=shortestRoute(nodes,[edge('1','A','B',100),edge('2','A','J',20),edge('3','J','B',30)],'A','B',false);expect(r?.distance).toBe(50);expect(r?.seconds).toBe(50);expect(r?.edges.map(e=>e.id)).toEqual(['2','3']);});
 it('never uses unverified connections',()=>{expect(shortestRoute(nodes,[edge('1','A','B',10,{verified:false})],'A','B',false)).toBeNull();});
 it('never uses disabled connections',()=>{expect(shortestRoute(nodes,[edge('1','A','B',10,{active:false})],'A','B',false)).toBeNull();});
 it('excludes non-step-free paths for accessible routing',()=>{const edges=[edge('1','A','B',10,{is_step_free:false}),edge('2','A','J',20),edge('3','J','B',30)];expect(shortestRoute(nodes,edges,'A','B',true)?.distance).toBe(50);expect(shortestRoute(nodes,edges,'A','B',false)?.distance).toBe(10);});
 it('returns no route with an empty campus edge set',()=>{expect(shortestRoute(nodes,[],'A','B',false)).toBeNull();});
 it('never uses unverified intermediate nodes',()=>{expect(shortestRoute([node('A'),node('J',false),node('B')],[edge('1','A','J',20),edge('2','J','B',30)],'A','B',false)).toBeNull();});
 it('does not invent reverse walking directions',()=>{expect(shortestRoute(nodes,[edge('1','A','B',10)],'B','A',false)).toBeNull();});
 it('rejects invalid measured distances',()=>{expect(shortestRoute(nodes,[edge('1','A','B',-10)],'A','B',false)).toBeNull();});
});
describe('Entrance QR recognition',()=>{
 const qr:QR={id:'A_ENTRY',building_id:'A',entrance_node_id:'A_ENTRY',qr_value:'/scan/A_ENTRY',active:true};
 it('recognizes the required A_ENTRY ID and scan URL',()=>{expect(resolveQR('https://campus.example/scan/A_ENTRY',[qr])?.building_id).toBe('A');expect(resolveQR('A_ENTRY',[qr])?.entrance_node_id).toBe('A_ENTRY');});
 it('rejects inactive or unknown entrance IDs',()=>{expect(resolveQR('A_ENTRY',[{...qr,active:false}])).toBeNull();expect(resolveQR('UNKNOWN',[qr])).toBeNull();});
});
