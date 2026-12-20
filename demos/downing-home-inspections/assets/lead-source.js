// Shared Zorah inbox labels; the server records the source for each lead.
window.ZorahLeadSource = Object.freeze({
  describe(lead) {
    if (lead.source_page === 'voice') return { key: 'voice', label: 'Phone call' };
    if (lead.source_page === 'chat') return { key: 'chat', label: 'Web chat' };
    // Older callback leads were all created by website chat.
    if (lead.lead_type === 'callback' && !lead.source_page) return { key: 'chat', label: 'Web chat' };
    if (/\/quote\/?$/.test(lead.source_page || '')) return { key: 'form', label: 'Quote form' };
    return { key: 'form', label: 'Website form' };
  },
});
