import React, { useRef, useState } from 'react';
import Button from '../../components/ui/Button';
import Seo from '../../components/seo/Seo';
import { articleApi } from '../../services/api';
import items from './edition2027.json';
import { publishEdition } from './editorialRelease';

export default function EditorialRelease() {
  const active = useRef(false);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState({});
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);

  async function publish() {
    if (active.current || done) return;
    active.current = true;
    setBusy(true);
    setMessage('Checking your stories and the public catalogue…');
    try {
      const run = () => publishEdition(items, articleApi, (item, status) => {
        setReport(prev => ({ ...prev, [item.file]: status }));
        setMessage(status + ' — ' + item.title);
      });
      if (navigator.locks) await navigator.locks.request('editorial-2027', run);
      else await run();
      setDone(true);
      setMessage('All 26 articles verified in the publishing system.');
    } catch (error) {
      setMessage('Stopped. ' + error.message + ' Review the saved stories before continuing.');
    } finally {
      active.current = false;
      setBusy(false);
    }
  }

  return <div className="write-page container write-container">
    <Seo title="2027 editorial review" noindex />
    <div className="write-header">
      <p className="page-eyebrow">Writer studio</p>
      <h1 className="write-title">2027 editorial review</h1>
      <p className="write-sub">Update 23 existing stories at their current addresses and publish three new guides. Open a title to review the prepared article in the editor.</p>
    </div>
    <div className="write-card write-form">
      <p>Publishing makes these changes public. Keep this page open while it runs. Matching articles are skipped. A conflicting edit stops the update.</p>
      <Button disabled={busy || done} onClick={publish}>Update 23 articles and publish 3 new guides</Button>
      <p role="status">{message}</p>
      {items.map(item => <div className="write-field" key={item.file}>
        <span className="write-hint">{report[item.file] || (item.id ? 'Update' : 'New story')}</span>
        {report[item.file] === 'Verified'
          ? <a href={'/article/' + item.slug}>{item.title}</a>
          : <a target="_blank" rel="noopener noreferrer" href={'/write?import=' + item.file + (item.id ? '&edit=' + item.slug : '')}>{item.title}</a>}
      </div>)}
    </div>
  </div>;
}
