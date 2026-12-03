import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { pathCoordinatesSchema, sameCoordinate } from './geometry';
const id=z.string().min(1).max(100);const text=z.string().min(1).max(1000);
const building=z.object({id,name:text,category:text,description:z.string().max(1000),active:z.boolean()});
const node=z.object({id,building_id:id.nullable(),node_name:text,node_type:z.enum(['entrance','junction','landmark','turning_point']),latitude:z.number().min(-90).max(90).nullable(),longitude:z.number().min(-180).max(180).nullable(),verified:z.boolean()});
const edge=z.object({id:z.string().uuid().optional(),from_node_id:id,to_node_id:id,distance_meters:z.number().positive(),walking_time_seconds:z.number().int().positive(),is_step_free:z.boolean(),path_description:text,verified:z.boolean(),active:z.boolean(),path_coordinates:pathCoordinatesSchema.nullable()}).refine(e=>e.from_node_id!==e.to_node_id,'Choose different nodes');
const qr=z.object({id,building_id:id,entrance_node_id:id,qr_value:z.string().startsWith('/scan/'),active:z.boolean()});
const record=z.discriminatedUnion('table',[z.object({table:z.literal('buildings'),value:building}),z.object({table:z.literal('nodes'),value:node}),z.object({table:z.literal('edges'),value:edge}),z.object({table:z.literal('qr_codes'),value:qr})]);
export const getAdminData=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const {data:allowed,error}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(error||!allowed)throw new Error('This account does not have campus administrator access.');
 async function read<T extends 'buildings'|'nodes'|'edges'|'qr_codes'|'feedback'>(table:T){const rows=[];for(let n=0;;n+=500){const {data,error}=await context.supabase.from(table).select('*').order(table==='feedback'?'created_at':'id').range(n,n+499);if(error)throw new Error(error.message);rows.push(...data);if(data.length<500)break;}return rows;}
 const [buildings,nodes,edges,qr_codes,feedback]=await Promise.all([read('buildings'),read('nodes'),read('edges'),read('qr_codes'),read('feedback')]);return {buildings,nodes,edges,qr_codes,feedback};
});
export const saveCampusRecord=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(record).handler(async({data,context})=>{
 const {data:allowed}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!allowed)throw new Error('Administrator access required.');
 if(data.table==='qr_codes'){const {data:entrance}=await context.supabase.from('nodes').select('building_id,node_type').eq('id',data.value.entrance_node_id).single();if(entrance?.building_id!==data.value.building_id||entrance.node_type!=='entrance')throw new Error('QR must identify an entrance belonging to the selected building.');}
 if(data.table==='edges' && data.value.path_coordinates){
  const {data:ends,error}=await context.supabase.from('nodes').select('*').in('id',[data.value.from_node_id,data.value.to_node_id]);
  if(error)throw new Error('Could not check path endpoints.');
  const from=ends?.find(n=>n.id===data.value.from_node_id); const to=ends?.find(n=>n.id===data.value.to_node_id);
  const first=data.value.path_coordinates[0]; const last=data.value.path_coordinates.at(-1);
  if(!from||!to||from.latitude===null||from.longitude===null||to.latitude===null||to.longitude===null||!first||!last||!sameCoordinate(first,[from.latitude,from.longitude])||!sameCoordinate(last,[to.latitude,to.longitude]))throw new Error('Surveyed path must start and end at the selected nodes’ surveyed coordinates.');
 }
 let error;
 if(data.table==='buildings')({error}=await context.supabase.from('buildings').upsert(data.value));
 else if(data.table==='nodes')({error}=await context.supabase.from('nodes').upsert(data.value));
 else if(data.table==='edges'){const {id,...fields}=data.value;({error}=await context.supabase.from('edges').upsert({...fields,...(id?{id}:{})}));}
 else ({error}=await context.supabase.from('qr_codes').upsert(data.value));
 if(error)throw new Error(error.message);return {ok:true};
});
export type RecordInput=z.infer<typeof record>;
