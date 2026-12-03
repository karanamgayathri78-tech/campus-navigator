import { describe, expect, it } from 'vitest';
import { surveyedSegments, nodeCoordinate } from '@/features/campus/geometry';
import { routeToDestination, selectableNodes, type Campus, type Node, type Edge } from '@/features/campus/routing';
// DEMO fixtures only, never inserted into the real campus database.
function node(id:string,building_id:string|null,latitude:number,longitude:number):Node{return {id,building_id,node_name:`DEMO ${id}`,node_type:building_id?'entrance':'landmark',latitude,longitude,verified:true};}
const nodes=[node('A_ENTRY','A',0,0),node('J',null,0,.001),node('H_ENTRY','H',0,.002)];
function edge(id:string,from:string,to:string,coordinates:[number,number][]):Edge{return {id,from_node_id:from,to_node_id:to,distance_meters:100,walking_time_seconds:80,is_step_free:true,path_description:'DEMO surveyed directions',path_coordinates:coordinates,verified:true,active:true};}
const edges=[edge('1','A_ENTRY','J',[[0,0],[0,.001]]),edge('2','J','H_ENTRY',[[0,.001],[0,.002]])];
const campus:Campus={nodes,edges,qr_codes:[],buildings:['A','H'].map(id=>({id,name:`DEMO ${id}`,category:'Academic',description:'DEMO',active:true}))};
describe('Surveyed map safety',()=>{
 it('renders only the stored surveyed segments without inventing intermediate points',()=>{expect(surveyedSegments(edges,nodes)).toEqual([[[0,0],[0,.001]],[[0,.001],[0,.002]]]);});
 it('does not draw a straight line for a path without survey geometry',()=>{expect(surveyedSegments([{...edges[0] as Edge,path_coordinates:null}],nodes)).toBeNull();});
 it('rejects reversed or mismatched path endpoints',()=>{expect(surveyedSegments([edge('1','A_ENTRY','J',[[0,.001],[0,0]])],nodes)).toBeNull();});
 it('rejects invalid coordinate values',()=>{expect(surveyedSegments([edge('1','A_ENTRY','J',[[100,0],[0,.001]])],nodes)).toBeNull();});
 it('rejects incomplete multi-edge geometry rather than drawing gaps',()=>{expect(surveyedSegments([edges[0] as Edge,{...edges[1] as Edge,path_coordinates:null}],nodes)).toBeNull();});
 it('does not show coordinates of unverified nodes',()=>{expect(nodeCoordinate({...nodes[0] as Node,verified:false})).toBeNull();});
 it('rejects disconnected segments',()=>{expect(surveyedSegments([edges[1] as Edge,edges[0] as Edge],nodes)).toBeNull();});
});
describe('Shared building and landmark selection',()=>{
 it('routes a building destination through intermediate surveyed landmarks',()=>{const result=routeToDestination(campus,'A_ENTRY','H',false);expect(result.status).toBe('available');expect(result.route?.distance).toBe(200);expect(result.route?.seconds).toBe(160);});
 it('supports important landmark destinations',()=>{expect(routeToDestination(campus,'A_ENTRY','node:J',false).route?.distance).toBe(100);});
 it('recognizes an already-reached building without requiring edges',()=>{expect(routeToDestination({...campus,edges:[]},'A_ENTRY','A',false).status).toBe('already-there');});
 it('offers entrances without a QR code as a manual fallback',()=>{expect(selectableNodes(campus).map(n=>n.id)).toContain('A_ENTRY');});
 it('excludes inactive buildings from start, destination and intermediate paths',()=>{const inactive={...campus,buildings:campus.buildings.map(b=>({...b,active:b.id!=='H'}))};expect(selectableNodes(inactive).map(n=>n.id)).not.toContain('H_ENTRY');expect(routeToDestination(inactive,'A_ENTRY','H',false).route).toBeNull();});
});
