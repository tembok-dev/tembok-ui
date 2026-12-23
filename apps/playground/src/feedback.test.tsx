import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Disclosure, DisclosureGroup, DataTable, Popover, Tooltip, type TableColumn } from '@tembok/ui-react';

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
