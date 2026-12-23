import { useState } from 'react';
import { Button, DataTable, Disclosure, DisclosureGroup, InputField, Popover, Tooltip,
  type TableColumn, type TableFilters } from '@tembok/ui-react';

const schedules = [
  {pattern:'Always on', count:30}, {pattern:'Sunset / sunrise', count:20},
  {pattern:'19:00 → 00:00', count:8}, {pattern:'06:00 → 23:00', count:2}, {pattern:'18:00 → 00:00', count:2},
];
const columns: TableColumn<typeof schedules[number]>[] = [
  {id:'pattern', label:'Pattern', summaryLabel:'Total active schedules', filterable:true},
  {id:'count', label:'Schedules', sortable:true, format:{type:'number'},
    summaryValue:rows => rows.reduce((n,r) => n + r.count, 0)},
  {id:'share', label:'% of schedules', accessor:r => r.count / 62,
    format:{type:'percent', scale:'fraction', precision:1},
    summaryValue:rows => (100 * rows.reduce((n,r) => n + r.count, 0) / 62).toLocaleString(undefined,{maximumFractionDigits:1}) + '%'},
];

export function ReportExamples() {
  const [cost, setCost] = useState('18.25');
  const [filters, setFilters] = useState<TableFilters>({});
  return <div className="report-examples">
    <Disclosure title="Relay schedules" metadata="62 schedules" defaultExpanded density="compact">
      <DataTable data={schedules} columns={columns} density="compact" enableSorting={false}/>
    </Disclosure>
    <Disclosure title="Explore patterns" description="Filter, sort and expand rows" variant="divider">
      <DataTable data={schedules} columns={columns} getRowId={r => r.pattern} density="compact"
        enableSearch enableColumnFilters summaryScope="filtered"
        renderDetail={r => <Disclosure title="Relay details">{r.count} schedules · {r.pattern}</Disclosure>}/>
    </Disclosure>
    <Disclosure title="Editable inventory" metadata="USD">
      <DataTable density="compact" data={[{id:'A', cost: Number(cost), date:'2026-12-17T15:00Z', state:'Ready'}]}
        getRowId={r => r.id} columns={[
          {id:'id', label:'Item'}, {id:'date', label:'Review', format:{type:'date'}},
          {id:'state', label:'Status', format:{type:'status'}},
          {id:'entry', label:'Unit cost', minWidth:130, cell:() =>
            <InputField density="compact" prefix="$" suffix="USD" aria-label="Unit cost" value={cost} onChange={setCost}/>},
          {id:'cost', label:'Price', format:{type:'currency', currency:'USD'}},
        ]}/>
    </Disclosure>
    <Disclosure title="Server totals" description="Simulated server response with one result per page">
      <ServerExample filters={filters} onFiltersChange={setFilters}/>
    </Disclosure>
    <DisclosureGroup>
      <Disclosure title="Pending data" actions={<Tooltip trigger={<Button size="sm">Help</Button>}>Sample states</Tooltip>}>
        <DataTable columns={columns} data={[]} loading/>
      </Disclosure>
      <Disclosure title="No matching schedules for the selected reporting period">
        <DataTable columns={columns} data={[]}/>
      </Disclosure>
    </DisclosureGroup>
  </div>;
}

function ServerExample({filters,onFiltersChange}: {filters:TableFilters; onFiltersChange:(f:TableFilters)=>void}) {
  const [page,setPage] = useState({pageIndex:0,pageSize:1});
  const rows = schedules.filter(r => r.pattern.toLowerCase().includes(filters.search?.toLowerCase() ?? ''));
  return <DataTable dataMode="server" enableSorting={false} enableSearch enablePagination
    pagination={page} onPaginationChange={setPage} filters={filters} onFiltersChange={onFiltersChange}
    columns={columns} data={rows.slice(page.pageIndex,page.pageIndex + 1)} totalItems={rows.length}
    getRowId={r => r.pattern} summary={{pattern:'All matches',count:rows.reduce((n,r) => n + r.count,0)}}/>;
}

export function Timeline() {
  const [mark,setMark] = useState<HTMLElement | null>(null);
  const [anchor,setAnchor] = useState<HTMLElement | null>(null);
  const [query,setQuery] = useState('');
  return <div className="report-examples">
    <div className="playground-actions">
      {['08:00','09:00','10:00','11:00'].map(time =>
        <button type="button" key={time} className="tool" onMouseEnter={e => setMark(e.currentTarget)}
          onMouseLeave={e => setMark(e.currentTarget.matches(':focus') ? e.currentTarget : null)}
          onFocus={e => setMark(e.currentTarget)} onBlur={() => setMark(null)}>{time}</button>)}
      <Tooltip anchorElement={mark} onDismiss={() => setMark(null)}>Reading at {mark?.textContent}</Tooltip>
    </div>
    <div className="playground-actions">
      <Tooltip trigger={<button className="tool" type="button">Details</button>}>Hourly readings</Tooltip>
      <button type="button" className="tool" onClick={e => setAnchor(anchor ? null : e.currentTarget)}>Toggle anchor</button>
      <Popover open={!!anchor} anchorElement={anchor} onOpenChange={v => {if (!v) setAnchor(null)}} ariaLabel="Reading">Reading details</Popover>
      <Popover trigger={<button type="button" id="client-picker" className="tool">Find client</button>}>
        <div style={{width:'min(360px, calc(100vw - 36px))', padding:12}}>
          <InputField type="search" aria-label="Search saved clients" placeholder="Search clients or IDs..."
            prefix={<svg aria-hidden="true" width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor">
              <circle cx="8" cy="8" r="6"/><path d="M13 13l5 5"/></svg>} value={query} onChange={setQuery}/>
        </div>
      </Popover>
    </div>
  </div>;
}
