// CHIMROND - Config Supabase partagée pour toutes les pages
function getSupabase(){
  var url = localStorage.getItem('sb_url');
  var key = localStorage.getItem('sb_key');
  if(!url || !key) return null;
  return window.supabase.createClient(url, key);
}

function activerRealtime(client, table, onChange){
  if(!client) return;
  client.channel(table + '-realtime')
    .on('postgres_changes', { event: '*', schema: 'public', table: table }, onChange)
    .subscribe();
}

function saveSupabaseConn(url, key){
  localStorage.setItem('sb_url', url);
  localStorage.setItem('sb_key', key);
}
