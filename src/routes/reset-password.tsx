import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Shell } from '@/features/campus/Shell';
import { campusHead } from '@/features/campus/meta';
export const Route=createFileRoute('/reset-password')({head:()=>campusHead('Update password','Set a new secure password for your Vignan campus staff account.'),component:Reset});
function Reset(){const [password,setPassword]=useState('');const [message,setMessage]=useState('');const [busy,setBusy]=useState(false);return <Shell><main className="auth-main"><h1>Set a new password</h1><p>Open this page using the link from your password reset email.</p><form className="auth-form" onSubmit={async e=>{e.preventDefault();setBusy(true);const {error}=await supabase.auth.updateUser({password});setMessage(error?.message??'Password updated. You can now sign in.');setBusy(false);}}><label>New password<input type="password" minLength={8} required autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/></label><Button disabled={busy}>{busy?'Updating…':'Update password'}</Button></form>{message&&<p role="status">{message}</p>}<Button asChild variant="link"><Link to="/auth">Back to sign in</Link></Button></main></Shell>;}
