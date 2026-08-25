const http = require('http');
async function smoke() {
  const start = Date.now();
  const runs = Array.from({ length: 20 }, async () => {
    const t0 = Date.now();
    // health is open route, no auth
    try { await fetch('http://127.0.0.1:3101/api/v1/health', { method: 'GET' }); } catch {}
    return Date.now() - t0;
  });
  const times = await Promise.all(runs);
  times.sort((a,b)=>a-b);
  const p95 = times[Math.floor(times.length*0.95)];
  console.log(JSON.stringify({ runs: times.length, p95_ms: p95, total_ms: Date.now()-start }));
}
if (require.main===module) smoke();
