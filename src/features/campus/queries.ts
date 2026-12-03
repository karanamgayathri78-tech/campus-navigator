import { queryOptions } from '@tanstack/react-query';
import { getCampus } from './data.functions';
export const campusQuery = queryOptions({ queryKey: ['campus'], queryFn: () => getCampus(), staleTime: 30000 });
