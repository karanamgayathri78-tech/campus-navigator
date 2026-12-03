import { createFileRoute } from '@tanstack/react-router';
import { Navigator } from '@/features/campus/Navigator';
import { campusQuery } from '@/features/campus/queries';
import { campusHead } from '@/features/campus/meta';
export const Route=createFileRoute('/')({head:()=>campusHead('Campus navigator','Find buildings at Vignan University with entrance QR codes and verified walking directions.'),loader:({context})=>context.queryClient.ensureQueryData(campusQuery),component:Navigator,pendingComponent:()=> <div className="loading-screen">Loading Vignan campus…</div>});
