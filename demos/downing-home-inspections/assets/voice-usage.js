// Reusable display component. The caller supplies the already authenticated
// Supabase client and selected tenant. Database RLS remains authoritative.
window.renderVoiceUsage = async function renderVoiceUsage(container, sb, tenantId, now = new Date()) {
  container.replaceChildren();
  const heading = document.createElement('h2');
  heading.textContent = 'Voice assistant usage';
  const summary = document.createElement('p');
  summary.textContent = 'Loading usage…';
  const note = document.createElement('p');
  note.textContent = 'Usage shows calls recorded since tracking was enabled. Billing terms and amount due are not configured.';
  container.append(heading, summary, note);
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  try {
    const { data, error } = await sb.rpc('voice_usage_summary', { p_tenant: tenantId, p_start: from.toISOString(), p_end: to.toISOString() });
    if (error || !Array.isArray(data) || data.length !== 1) throw new Error('unavailable');
    const calls = Number(data[0].call_count), duration = Number(data[0].duration_ms);
    if (!Number.isFinite(calls) || !Number.isFinite(duration) || calls < 0 || duration < 0) throw new Error('invalid usage');
    summary.textContent = `${calls} calls · ${(duration / 60000).toFixed(1)} minutes this month (UTC)`;
  } catch {
    summary.textContent = 'Usage is temporarily unavailable.';
  }
};
