import { createFileRoute, Link } from '@tanstack/react-router';
import { Admin,adminQuery } from '@/features/campus/Admin';
import { campusHead } from '@/features/campus/meta';
import { Shell } from '@/features/campus/Shell';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
export const Route=createFileRoute('/_authenticated/admin')({head:()=>campusHead('Staff dashboard','Manage verified Vignan campus buildings, walking paths and entrance QR codes.'),loader:({context})=>context.queryClient.ensureQueryData(adminQuery),component:Admin,errorComponent:()=> <Shell><main className="auth-main"><h1>Staff access required</h1><p>Your account has not been authorized to manage campus information.</p><Button variant="outline" onClick={async()=>{await supabase.auth.signOut();window.location.href='/auth';}}>Sign in with another account</Button><Button asChild variant="ghost"><Link to="/">Back to campus</Link></Button></main></Shell>});
