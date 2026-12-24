import { useEffect, useState } from "react";
import { supabase } from "@/api/supabaseCompat";
import { useAuth } from "@/lib/AuthContext";
import { listAllDiscoveryRecords, subscribeDiscoveries } from "@/lib/discoveries";
import { keptObservationRows } from "@/lib/observationSources";
const pending = new Map();
function readOnce(id) {
  if (!pending.has(id)) pending.set(id,(async()=>{const {data:{session}} = await supabase.auth.getSession();if(session?.user?.id !== id)return [];return listAllDiscoveryRecords();})().finally(()=>pending.delete(id)));
  return pending.get(id);
}
export default function useKeptObservations() {
  const {user} = useAuth();
  const [result,setResult] = useState({id:null,rows:[]});
  useEffect(() => {
    if (!user?.id) return;
    let active=true, sequence=0;
    const read=async () => {
      const ticket=++sequence;
      try { const records=await readOnce(user.id); if(active && ticket===sequence) setResult({id:user.id,rows:keptObservationRows(records)}); }
      catch { /* Workbook can still be used offline. */ }
    };
    read();
    const off=subscribeDiscoveries(read);
    return () => {active=false;off();};
  },[user?.id]);
  return result.id===user?.id ? result.rows : [];
}
