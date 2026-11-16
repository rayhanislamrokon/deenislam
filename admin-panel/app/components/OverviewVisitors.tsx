"use client";
import { useState } from 'react';
import type { Overview } from './useExecutiveOverview';
export default function OverviewVisitors({ overview }: { overview?: Overview }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const users = (overview?.users || []).filter(user => [user.id,user.country,user.device].join(' ').toLowerCase().includes(search.toLowerCase()));
  const lastPage = Math.max(0,Math.ceil(users.length / 20)-1);
  const current = Math.min(page,lastPage);
  return <>
    <p>Anonymous browser identifiers; {overview?.legacyIdentity ? 'older events use session identifiers because no visitor identifier was recorded.' : 'a visitor may return across multiple sessions.'}</p>
    <label>Search visitors<input placeholder="Identifier, country or device" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} /></label>
    <div className="overviewTableWrap"><table><thead><tr><th>Visitor</th><th>Sessions</th><th>Pages</th><th>Country</th><th>Device</th></tr></thead><tbody>{users.slice(current*20,current*20+20).map(user => <tr key={user.id}><td>{user.id}</td><td>{user.sessions}</td><td>{user.pages}</td><td>{user.country}</td><td>{user.device}</td></tr>)}</tbody></table>{!users.length && <p>No visitors match these filters.</p>}</div>
    <footer><button onClick={() => setPage(current-1)} disabled={current===0}>Previous</button><span>{users.length} visitors · Page {current+1} of {lastPage+1}</span><button onClick={() => setPage(current+1)} disabled={current===lastPage}>Next</button></footer>
  </>;
}
