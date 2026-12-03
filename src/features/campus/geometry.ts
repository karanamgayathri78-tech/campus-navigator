import { z } from 'zod';
import type { Edge, Node } from './routing';
export const coordinateSchema = z.tuple([z.number().finite().min(-90).max(90), z.number().finite().min(-180).max(180)]);
export const pathCoordinatesSchema = z.array(coordinateSchema).min(2).max(5000);
export type Coordinate = z.infer<typeof coordinateSchema>;
export function nodeCoordinate(node: Node | undefined): Coordinate | null {
  if (!node?.verified || node.latitude === null || node.longitude === null) return null;
  const parsed = coordinateSchema.safeParse([node.latitude, node.longitude]);
  return parsed.success ? parsed.data : null;
}
export function sameCoordinate(a: Coordinate, b: Coordinate) {
  return Math.abs(a[0] - b[0]) <= 0.00001 && Math.abs(a[1] - b[1]) <= 0.00001;
}
export function surveyedSegments(edges: Edge[], nodes: Node[]): Coordinate[][] | null {
  if (!edges.length) return null;
  const segments: Coordinate[][] = [];
  let previous: Edge | undefined;
  for (const edge of edges) {
    if (!edge.active || !edge.verified || (previous && previous.to_node_id !== edge.from_node_id)) return null;
    const parsed = pathCoordinatesSchema.safeParse(edge.path_coordinates);
    const from = nodeCoordinate(nodes.find(n => n.id === edge.from_node_id));
    const to = nodeCoordinate(nodes.find(n => n.id === edge.to_node_id));
    if (!parsed.success || !from || !to) return null;
    const first = parsed.data[0]; const last = parsed.data.at(-1);
    if (!first || !last || !sameCoordinate(first, from) || !sameCoordinate(last, to)) return null;
    segments.push(parsed.data);
    previous = edge;
  }
  return segments;
}
