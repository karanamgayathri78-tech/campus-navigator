import { createFileRoute } from '@tanstack/react-router';
import { Navigator } from '@/features/campus/Navigator';
import { campusQuery } from '@/features/campus/queries';
import { campusHead } from '@/features/campus/meta';
export const Route=createFileRoute('/scan/$entranceId')({head:()=>campusHead('Entrance navigation','Identify your Vignan University entrance and find your next building.'),loader:({context})=>context.queryClient.ensureQueryData(campusQuery),component:Scan});
function Scan(){const {entranceId}=Route.useParams();return <Navigator key={entranceId} entranceId={entranceId}/>;}
