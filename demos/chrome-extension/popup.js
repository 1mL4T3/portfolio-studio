let lastAudit = null;

async function runAudit() {
  const statusEl = document.getElementById('status');
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const title = document.title || '(missing)';
        const metaEl = document.querySelector('meta[name="description"]');
        const metaDesc = metaEl ? metaEl.content : '(missing)';
        const h1Count = document.querySelectorAll('h1').length;
        const links = Array.from(document.querySelectorAll('a[href]')).map(a => a.href);
        const imgMissing = Array.from(document.querySelectorAll('img')).filter(i => !i.alt || !i.alt.trim()).length;
        const bodyText = document.body ? document.body.innerText : '';
        const emails = Array.from(new Set(bodyText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || []));
        return { url: location.href, title, metaDesc, h1Count, linkCount: links.length, imgMissing, emails };
      }
    });

    lastAudit = result;
    document.getElementById('h1Count').textContent = result.h1Count;
    document.getElementById('linkCount').textContent = result.linkCount;
    document.getElementById('imgMissing').textContent = result.imgMissing;
    document.getElementById('emailCount').textContent = result.emails.length;
    document.getElementById('pageTitle').textContent = result.title;
    document.getElementById('metaDesc').textContent = result.metaDesc;
    statusEl.textContent = 'Audit complete.';
    document.getElementById('exportBtn').disabled = false;
  } catch (err) {
    statusEl.textContent = 'Cannot scan this page (chrome:// pages are restricted).';
  }
}

document.getElementById('exportBtn').addEventListener('click', () => {
  if (!lastAudit) return;
  const rows = [
    ['Field', 'Value'],
    ['URL', lastAudit.url],
    ['Title', lastAudit.title],
    ['Meta Description', lastAudit.metaDesc],
    ['H1 Count', lastAudit.h1Count],
    ['Links', lastAudit.linkCount],
    ['Images Missing Alt', lastAudit.imgMissing],
    ['Emails', lastAudit.emails.join('; ')]
  ];
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'pagelens-audit.csv';
  a.click();
  URL.revokeObjectURL(url);
});

runAudit();
