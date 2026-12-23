import { useState } from 'react';
import { Button, IconButton, DataTable, Disclosure, DisclosureGroup, InputField, Popover, Tooltip,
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

export function TableExamples() {
  const [cost, setCost] = useState('18.25');
  const [filters, setFilters] = useState<TableFilters>({});
  return <div className="report-examples">
    <section className="example-group"><h3>Schedule summary</h3>
      <DataTable data={schedules} columns={columns} density="compact" enableSorting={false}/>
    </section>
    <section className="example-group"><h3>Search, sort and expand rows</h3>
      <DataTable data={schedules} columns={columns} getRowId={r => r.pattern} density="compact"
        enableSearch enableColumnFilters summaryScope="filtered"
        renderDetail={r => <Disclosure title="Relay details">{r.count} schedules · {r.pattern}</Disclosure>}/>
    </section>
    <section className="example-group"><h3>Editable inventory</h3>
      <DataTable density="compact" data={[{id:'A', cost: Number(cost), date:'2026-12-17T15:00Z', state:'Ready'}]}
        getRowId={r => r.id} columns={[
          {id:'id', label:'Item'}, {id:'date', label:'Review', format:{type:'date'}},
          {id:'state', label:'Status', format:{type:'status'}},
          {id:'entry', label:'Unit cost', minWidth:130, cell:() =>
            <InputField density="compact" prefix="$" suffix="USD" aria-label="Unit cost" value={cost} onChange={setCost}/>},
          {id:'cost', label:'Price', format:{type:'currency', currency:'USD'}},
        ]}/>
    </section>
    <section className="example-group"><h3>Server-managed pagination and totals</h3>
      <ServerExample filters={filters} onFiltersChange={setFilters}/>
    </section>
    <section className="example-group"><h3>Loading and empty states</h3>
      <DataTable columns={columns} data={[]} loading/>
      <DataTable columns={columns} data={[]}/>
    </section>
  </div>;
}

export function DisclosureExamples() {
  const [name,setName] = useState('Draft');
  return <div className="report-examples">
    <div className="example-group"><h3>Independent sections</h3>
      <Disclosure title="Project settings" description="Content stays mounted when closed" defaultExpanded variant="divider">
        <InputField label="Project name" value={name} onChange={setName}/>
        <Disclosure title="Advanced settings" density="compact">Nested content</Disclosure>
      </Disclosure>
      <Disclosure title="Relay schedules" metadata="62 schedules" density="compact"
        actions={<Tooltip trigger={<IconButton label="About schedules" intent="ghost">?</IconButton>}>Schedule breakdown</Tooltip>}>
        <DataTable data={schedules} columns={columns} density="compact" enableSorting={false}/>
      </Disclosure>
    </div>
    <div className="example-group"><h3>Single-open group</h3>
      <DisclosureGroup defaultValue="a">
        <Disclosure title="General" value="a" variant="divider">General preferences</Disclosure>
        <Disclosure title="Notifications" value="b" variant="divider">Notification preferences</Disclosure>
      </DisclosureGroup>
    </div>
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

export function TooltipExamples() {
  const [mark,setMark] = useState<HTMLElement | null>(null);
  const [side,setSide] = useState<'up'|'down'>('up');
  const [delay,setDelay] = useState(350);
  return <div className="report-examples">
    <section className="example-group">
      <h3>Individual triggers</h3>
      <div className="playground-actions">
        <Tooltip trigger={<IconButton label="Edit document" intent="neutral"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 16v4h4L20 8l-4-4z M14 6l4 4"/></svg></IconButton>}>Edit document</Tooltip>
        <Tooltip trigger={<Button intent="neutral">Details</Button>}>Hourly readings</Tooltip>
        <Tooltip trigger={<button type="button" className="tool truncated-example">Quarterly operational report.pdf</button>}>Quarterly operational report.pdf</Tooltip>
      </div>
      <p className="workbench-hint">Hover or tab to each trigger. Press Escape to dismiss.</p>
    </section>
    <section className="example-group">
      <h3>Placement and delay</h3>
      <div className="playground-actions">
        <label>Placement <select value={side} onChange={e => setSide(e.target.value as 'up'|'down')}><option value="up">Above</option><option value="down">Below</option></select></label>
        <label>Delay <select value={delay} onChange={e => setDelay(Number(e.target.value))}><option value={0}>Immediate</option><option value={350}>350 ms</option><option value={600}>600 ms</option></select></label>
        <Tooltip trigger={<Button intent="neutral">Preview</Button>} side={side} delay={delay}>Tooltip preview</Tooltip>
      </div>
    </section>
    <section className="example-group">
      <h3>Shared anchor</h3>
      <div className="tooltip-marks">
        {['08:00','09:00','10:00','11:00'].map((time,i) =>
          <button type="button" key={time} className="tooltip-mark" aria-label={time}
            onMouseEnter={e => setMark(e.currentTarget)}
            onMouseLeave={e => setMark(e.currentTarget.matches(':focus') ? e.currentTarget : null)}
            onFocus={e => setMark(e.currentTarget)} onBlur={() => setMark(null)}>
            <span aria-hidden="true" style={{height: [36,64,48,80][i]}}/>{time}
          </button>)}
        <Tooltip anchorElement={mark} onDismiss={() => setMark(null)}>Reading at {mark?.textContent}</Tooltip>
      </div>
      <p className="workbench-hint">Move between marks to reuse one tooltip.</p>
    </section>
  </div>;
}

export function AnchorExample() {
  const [anchor,setAnchor] = useState<HTMLElement | null>(null);
  return <div className="example-group">
    <h3>Controlled anchor</h3>
    <div className="playground-actions">
      <Button intent="neutral" onClick={e => setAnchor(anchor ? null : e.currentTarget)}>Toggle anchor</Button>
      <Popover open={!!anchor} anchorElement={anchor} onOpenChange={v => {if (!v) setAnchor(null)}} ariaLabel="Reading">Reading details</Popover>
    </div>
  </div>;
}

export function AffixExample() {
  const [query,setQuery] = useState('');
  const [price,setPrice] = useState('12');
  return <div className="example-group">
    <h3>Prefixes and suffixes</h3>
    <InputField label="Amount" prefix="$" suffix="USD" density="compact" value={price} onChange={setPrice}/>
    <div className="playground-actions">
      <Popover trigger={<Button id="client-picker" intent="neutral">Find client</Button>}>
        <div style={{width:'min(360px, calc(100vw - 36px))', padding:12}}>
          <InputField type="search" aria-label="Search saved clients" placeholder="Search clients or IDs..."
            prefix={<svg aria-hidden="true" width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor">
              <circle cx="8" cy="8" r="6"/><path d="M13 13l5 5"/></svg>} value={query} onChange={setQuery}/>
        </div>
      </Popover>
    </div>
  </div>;
}
