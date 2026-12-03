import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import type { Campus } from './routing';
export const getCampus = createServerFn({ method: 'GET' }).handler(async (): Promise<Campus> => {
  const url = process.env['SUPABASE_URL']; const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error('Campus service is unavailable. Please try again.');
  const client = createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>{const h=new Headers(init?.headers);if(key.startsWith('sb_') && h.get('Authorization')===`Bearer ${key}`)h.delete('Authorization');h.set('apikey',key);return fetch(input,{...init,headers:h});}}});
  async function all<T extends 'buildings'|'nodes'|'edges'|'qr_codes'>(table:T) {
    const rows: Database['public']['Tables'][T]['Row'][]=[];
    for(let offset=0;;offset+=500) {
      const {data,error}=await client.from(table).select('*').order('id').range(offset,offset+499).returns<Database['public']['Tables'][T]['Row'][]>();
if (error) {
  console.error('Supabase error:', {
    table,
    message: error.message,
    code: error.code,
    details: error.details,
    hint: error.hint
  });

  throw new Error(
    `Campus data error in ${table}: ${error.message}`
  );
}      rows.push(...data);
      if(data.length<500)break;
    }
    return rows;
  }
  const [buildings,nodes,edges,qr_codes]=await Promise.all([all('buildings'),all('nodes'),all('edges'),all('qr_codes')]);
  return {buildings,nodes,edges,qr_codes};
});
