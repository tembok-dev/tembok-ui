import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Disclosure, DisclosureGroup, DataTable, Dropdown, Popover, Tooltip, type TableColumn } from '@tembok/ui-react';

let host: HTMLDivElement;
let root: Root;
const env = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
const previous = env.IS_REACT_ACT_ENVIRONMENT;
beforeEach(() => {
  env.IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  env.IS_REACT_ACT_ENVIRONMENT = previous;
});
function render(node: React.ReactNode) { act(() => root.render(node)); }
function click(selector: string) { act(() => host.querySelector<HTMLElement>(selector)!.click()); }

it('keeps trigger identity and labels the panel from the original button', () => {
  render(<Popover trigger={<button id="save">Save</button>}>Body</Popover>);
  click('#save');
  expect(document.querySelector('.tmbk-popover')?.getAttribute('aria-labelledby')).toBe('save');
});

it('leaves the second press on an anchor descendant to the caller', () => {
  function Example() {
    const [anchor,set] = useState<HTMLElement | null>(null);
    return <><button onClick={event => {
      const el = event.currentTarget;
      set(now => now ? null : el);
    }}><span>Toggle</span></button>
      <Popover ariaLabel="Details" anchorElement={anchor} open={!!anchor} onOpenChange={v => !v && set(null)}>Text</Popover>
    </>;
  }
  render(<Example/>);
  click('button');
  expect(document.querySelector('.tmbk-popover')).toBeTruthy();
  act(() => {host.querySelector('button span')!.dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));});
  expect(document.querySelector('.tmbk-popover')).toBeTruthy();
  click('button span');
  expect(document.querySelector('.tmbk-popover')).toBeNull();
});

it('describes without taking focus, preserves existing help and dismisses on Escape', () => {
  render(<Tooltip trigger={<button aria-describedby="help">Mark</button>}>Reading</Tooltip>);
  const mark = host.querySelector('button')!;
  act(() => mark.focus());
  const tip = document.querySelector('[role=tooltip]')!;
  expect(document.activeElement).toBe(mark);
  expect(mark.getAttribute('aria-describedby')).toBe('help ' + tip.id);
  act(() => {document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));});
  expect(mark.getAttribute('aria-describedby')).toBe('help');
  expect(document.querySelector('[role=tooltip]')).toBeNull();
});

it('moves one tooltip between anchors and cleans up on unmount', () => {
  const a = document.createElement('button'), b = document.createElement('button');
  const tip = (node: HTMLElement) => <Tooltip delay={0} anchorElement={node}>Text</Tooltip>;
  render(tip(a));
  render(tip(b));
  expect(a.hasAttribute('aria-describedby')).toBe(false);
  expect(b.hasAttribute('aria-describedby')).toBe(true);
  expect(document.querySelectorAll('[role=tooltip]')).toHaveLength(1);
  render(null);
  expect(b.hasAttribute('aria-describedby')).toBe(false);
});

it('isolates actions and nested toggles, retains input state and coordinates siblings', () => {
  render(<DisclosureGroup defaultValue="a">
    <Disclosure title="A" value="a" actions={<button id="action">Edit</button>}>
      <input/><Disclosure title="Nested">Child</Disclosure>
    </Disclosure>
    <Disclosure title="B" value="b">Other</Disclosure>
  </DisclosureGroup>);
  const input = host.querySelector('input')!;
  input.value='kept';
  click('#action');
  click('.tmbk-disclosure-panel button');
  expect(host.querySelectorAll('[aria-expanded=true]')).toHaveLength(2);
  act(() => host.querySelectorAll<HTMLButtonElement>('h3 button')[2].click());
  expect(input.closest('[inert]')).toBeTruthy();
  click('h3 button');
  expect(host.querySelector('input')?.value).toBe('kept');
  expect(input.closest('[inert]')).toBeNull();
});

const rows = [{id:'a',n:10},{id:'b',n:2},{id:'c',n:0}];
const cols: TableColumn<typeof rows[number]>[] = [
  {id:'id',label:'Name',summaryLabel:'Total'},
  {id:'n',label:'Amount',sortable:true,format:{type:'percent',scale:'whole',locale:'en-US'},
    summaryValue:rs => rs.reduce((sum,r)=>sum+r.n,0)},
];
it('sorts raw numbers, preserves expansion, and ignores control clicks', () => {
  const onRowClick = vi.fn();
  render(<DataTable data={rows} columns={cols} getRowId={r=>r.id} renderDetail={r=>'Detail '+r.id} onRowClick={onRowClick}/>);
  click('[aria-label="Expand a"]');
  click('thead button');
  expect(host.querySelector('tbody tr')?.textContent).toContain('0%');
  expect(host.querySelector('tbody tr:last-child')?.textContent).toBe('Detail a');
  expect(onRowClick).not.toHaveBeenCalled();
});
it('keeps summary scopes explicit and never treats server pages as full data', () => {
  const props = {data:rows, columns:cols, enablePagination:true, defaultPagination:{pageIndex:0,pageSize:1}, filters:{search:'b'}};
  render(<DataTable {...props}/>);
  expect(host.querySelector('tfoot')?.textContent).toBe('Total2');
  render(<DataTable {...props} summaryScope="all"/>);
  expect(host.querySelector('tfoot')?.textContent).toBe('Total12');
  render(<DataTable {...props} dataMode="server"/>);
  expect(host.querySelector('tfoot')).toBeNull();
  expect(host.querySelectorAll('tbody tr')).toHaveLength(3);
  render(<DataTable {...props} dataMode="server" summary={{n:500}}/>);
  expect(host.querySelector('tfoot')?.textContent).toBe('500');
});

it('names tables with native captions or ARIA and opts into native row headers (#80)', () => {
  const marked = cols.map(c => c.id === 'id' ? {...c, rowHeader:true} : c);
  render(<><h2 id="inventory-heading">Inventory</h2>
    <DataTable data={rows} columns={marked} caption="Linked sites" captionHidden/>
    <DataTable data={rows} columns={cols} aria-labelledby="inventory-heading"/>
    <DataTable data={rows} columns={cols} aria-label="Orders"/>
    <DataTable data={rows} columns={cols}/>
  </>);
  const tables = host.querySelectorAll('table');
  expect(tables[0].caption?.textContent).toBe('Linked sites');
  expect(tables[0].caption?.className).toContain('caption--hidden');
  expect(tables[0].querySelectorAll('tbody th[scope=row]')).toHaveLength(3);
  expect(tables[0].querySelectorAll('tbody td')).toHaveLength(3);
  expect(tables[1].getAttribute('aria-labelledby')).toBe('inventory-heading');
  expect(tables[2].getAttribute('aria-label')).toBe('Orders');
  expect(tables[3].caption).toBeNull();
  expect(tables[3].querySelectorAll('tbody th')).toHaveLength(0);
});

it('keeps eligible closed details and form state in exportable DOM only when opted in (#81)', () => {
  const props = {data:rows, columns:cols, getRowId:(r: typeof rows[number])=>r.id,
    getRowLabel:(r: typeof rows[number])=>'Sample site '+r.id,
    enableSelection:true, canExpand:(r: typeof rows[number])=>r.id !== 'c',
    renderDetail:(r: typeof rows[number])=><label>Note {r.id}<input defaultValue="initial"/></label>};
  render(<DataTable {...props}/>);
  expect(host.textContent).not.toContain('Note a');
  render(<DataTable {...props} keepDetailsMounted/>);
  const button = host.querySelector<HTMLButtonElement>('[aria-label="Expand Sample site a"]')!;
  const detailId = button.getAttribute('aria-controls')!;
  const detail = document.getElementById(detailId)!;
  expect(detail.hidden).toBe(true);
  expect(detail.textContent).toContain('Note a');
  expect(host.innerHTML).toContain('Note b');
  expect(host.textContent).not.toContain('Note c');
  expect(host.querySelector('[aria-label="Select row Sample site a"]')).not.toBeNull();
  act(() => button.click());
  expect(detail.hidden).toBe(false);
  const input = detail.querySelector('input')!;
  input.value = 'retained';
  act(() => button.click());
  expect(detail.hidden).toBe(true);
  expect(detail.querySelector('input')).toBe(input);
  act(() => button.click());
  expect(input.value).toBe('retained');
  render(<DataTable {...props} keepDetailsMounted labels={{
    expandRow:name=>'Abrir '+name, collapseRow:name=>'Cerrar '+name, selectRow:name=>'Elegir '+name,
  }}/>);
  expect(button.getAttribute('aria-label')).toBe('Cerrar Sample site a');
  expect(host.querySelector('[aria-label="Elegir Sample site a"]')).not.toBeNull();
});

it('supports native SVG tooltip anchors without a wrapper or cast (#82)', () => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  const circle = document.createElementNS(svg.namespaceURI!, 'circle');
  svg.append(circle);
  host.append(svg);
  circle.setAttribute('aria-describedby','reading-help');
  render(<Tooltip anchorElement={circle} delay={0} side="right">Reading</Tooltip>);
  const panel = document.querySelector('[role=tooltip]')!;
  expect(circle.getAttribute('aria-describedby')).toBe('reading-help ' + panel.id);
  render(null);
  expect(circle.getAttribute('aria-describedby')).toBe('reading-help');
  svg.remove();
});

it('positions lateral overlays, flips at edges, and clears stale arrow styles (#82)', () => {
  const rect = (x:number,y:number) => new DOMRect(x,y,20,20);
  const width = window.innerWidth;
  const height = window.innerHeight;
  render(<Popover defaultOpen trigger={<button>Open</button>} side="right" align="start">Panel</Popover>);
  const trigger = host.querySelector<HTMLElement>('.tmbk-popover-trigger')!;
  const panel = document.querySelector<HTMLElement>('.tmbk-popover')!;
  const arrow = panel.querySelector<HTMLElement>('.tmbk-popover-arrow')!;
  vi.spyOn(panel,'offsetWidth','get').mockReturnValue(100);
  vi.spyOn(panel,'offsetHeight','get').mockReturnValue(80);
  vi.spyOn(trigger,'getBoundingClientRect').mockReturnValue(rect(30,40));
  window.dispatchEvent(new Event('resize'));
  expect(panel.dataset.side).toBe('right');
  expect(panel.style.left).toBe('60px');
  expect(panel.style.top).toBe('40px');
  expect(arrow.style.left).toBe('-6px');
  vi.spyOn(trigger,'getBoundingClientRect').mockReturnValue(rect(width-35,height-40));
  window.dispatchEvent(new Event('resize'));
  expect(panel.dataset.side).toBe('left');
  expect(Number.parseFloat(panel.style.left)).toBe(width-145);
  expect(Number.parseFloat(panel.style.top)).toBe(height-96);
  expect(arrow.style.left).toBe('');
  expect(arrow.style.right).toBe('-6px');
  render(<Popover defaultOpen trigger={<button>Open</button>} side="down">Panel</Popover>);
  window.dispatchEvent(new Event('resize'));
  expect(panel.dataset.side).toBe('up');
  expect(arrow.style.right).toBe('');
  expect(arrow.style.bottom).toBe('-6px');
});

it('opts into contained Popover width without changing inline defaults (#83)', () => {
  render(<><Popover fullWidth trigger={<button style={{width:'100%'}}>Wide</button>}>Panel</Popover>
    <Popover trigger={<button>Inline</button>}>Panel</Popover></>);
  const wrappers=host.querySelectorAll('.tmbk-popover-root');
  expect(wrappers[0].getAttribute('data-full-width')).toBe('true');
  expect(wrappers[1].hasAttribute('data-full-width')).toBe(false);
  click('button');
  expect(document.querySelector('.tmbk-popover')).not.toBeNull();
});

it('groups wrapping text apart from the disclosure indicator and forwards styling (#84)', () => {
  render(<Disclosure title="Evidence and methodology" metadata="Available history shorter than requested"
    actions={<button id="edit">Edit</button>} className="report-frame" style={{width:240}} panelClassName="report-body">Body</Disclosure>);
  const section = host.querySelector<HTMLElement>('.report-frame')!;
  const trigger = section.querySelector('h3 button')!;
  expect(section.style.width).toBe('240px');
  expect(trigger.querySelector('.tmbk-disclosure-content')?.textContent).toContain('Available history shorter than requested');
  expect(trigger.lastElementChild?.className).toBe('tmbk-disclosure-icon');
  expect(section.querySelector('.report-body')?.textContent).toBe('Body');
  click('#edit');
  expect(trigger.getAttribute('aria-expanded')).toBe('false');
  click('h3 button');
  expect(trigger.getAttribute('aria-expanded')).toBe('true');
});

it('defaults floating menus and tooltips to dark, with an explicit inherit opt-out', () => {
  const mark = document.createElement('button');
  host.append(mark);
  render(<Tooltip anchorElement={mark}>Reading</Tooltip>);
  expect(document.querySelector('[role=tooltip]')?.getAttribute('data-appearance')).toBe('dark');
  render(<Tooltip anchorElement={mark} appearance="inherit">Reading</Tooltip>);
  expect(document.querySelector('[role=tooltip]')?.getAttribute('data-appearance')).toBe('inherit');
  render(<Dropdown defaultOpen bgColor="#123456" textColor="#ffffff" trigger={<button>Menu</button>}><button>Edit</button></Dropdown>);
  const panel = document.querySelector<HTMLElement>('.tmbk-dropdown')!;
  expect(panel.classList.contains('tmbk-dropdown--dark')).toBe(true);
  expect(panel.style.getPropertyValue('--tmbk-popover-bg')).toBe('#123456');
  expect(panel.style.getPropertyValue('--tmbk-popover-fg')).toBe('#ffffff');
  render(<Dropdown defaultOpen appearance="inherit" trigger={<button>Menu</button>}><button>Edit</button></Dropdown>);
  expect(document.querySelector('.tmbk-dropdown')?.classList.contains('tmbk-dropdown--dark')).toBe(false);
});
