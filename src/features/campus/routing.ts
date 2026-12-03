import { Graph, alg } from '@dagrejs/graphlib';
import type { Database } from '@/integrations/supabase/types';
export type Building = Database['public']['Tables']['buildings']['Row'];
export type Node = Database['public']['Tables']['nodes']['Row'];
export type Edge = Database['public']['Tables']['edges']['Row'];
export type QR = Database['public']['Tables']['qr_codes']['Row'];
export type Campus = { buildings: Building[]; nodes: Node[]; edges: Edge[]; qr_codes: QR[] };
export const UNMAPPED = 'Route not yet mapped. Please contact campus administration.';
export function shortestRoute(nodes: Node[], edges: Edge[], start: string, end: string, stepFree: boolean) {
  const graph = new Graph({ directed: true });
  for (const node of nodes) if (node.verified) graph.setNode(node.id);
  if (!graph.hasNode(start) || !graph.hasNode(end)) return null;
  const usable = edges.filter(e => e.verified && e.active && (!stepFree || e.is_step_free) && Number.isFinite(Number(e.distance_meters)) && Number(e.distance_meters) > 0 && Number.isFinite(e.walking_time_seconds) && e.walking_time_seconds > 0 && graph.hasNode(e.from_node_id) && graph.hasNode(e.to_node_id));
  for (const edge of usable) {
    const prior = graph.edge(edge.from_node_id, edge.to_node_id) as Edge | undefined;
    if (!prior || Number(prior.distance_meters) > Number(edge.distance_meters)) graph.setEdge(edge.from_node_id, edge.to_node_id, edge);
  }
  const result = alg.dijkstra(graph, start, e => Number((graph.edge(e) as Edge).distance_meters));
  if (!Number.isFinite(result[end]?.distance)) return null;
  const path: Edge[] = [];
  let cursor = end;
  while (cursor !== start) {
    const previous = result[cursor]?.predecessor;
    if (!previous) return null;
    path.unshift(graph.edge(previous, cursor) as Edge);
    cursor = previous;
  }
  return { edges: path, distance: path.reduce((s,e) => s+Number(e.distance_meters),0), seconds: path.reduce((s,e) => s+e.walking_time_seconds,0) };
}
export function resolveQR(value: string, codes: QR[]) {
  let id = value.trim();
  try { const u = new URL(id); id = u.pathname; } catch { /* Entrance IDs and relative scan URLs are also supported. */ }
  id = id.replace(/^\/scan\//,'').replace(/\/$/,'');
  return codes.find(q => q.active && (q.id===id || q.entrance_node_id===id)) ?? null;
}

export function selectableNodes(campus: Campus) {
  return campus.nodes.filter(n => (n.verified || n.node_type === 'entrance') &&
    (n.building_id === null || campus.buildings.some(b => b.id === n.building_id && b.active)));
}
export function routeToDestination(campus: Campus, start: string, destination: string, stepFree: boolean) {
  const nodes = selectableNodes(campus);
  const startNode = nodes.find(n => n.id === start);
  const explicitNode = destination.startsWith('node:') ? nodes.find(n => n.id === destination.slice(5)) : undefined;
  const building = campus.buildings.find(b => b.id === destination && b.active);
  if (!startNode || (!explicitNode && !building)) return { status: 'unavailable' as const, route: null };
  if (explicitNode?.id === start || (building && startNode.building_id === building.id)) return { status: 'already-there' as const, route: null };
  const targets = explicitNode ? [explicitNode] : nodes.filter(n => n.node_type === 'entrance' && n.building_id === building?.id);
  const routes = targets.map(n => shortestRoute(nodes, campus.edges, start, n.id, stepFree))
    .filter(r => r !== null).sort((a,b) => a.distance-b.distance);
  const route = routes[0] ?? null;
  return { status: route ? 'available' as const : 'unavailable' as const, route };
}
