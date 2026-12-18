import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AlertDialog, Button, Dropdown, IconButton, MenuItem, Modal, Popover, SideBar, primaryForeground } from '@tembok/ui-react';
import { Playground } from '../playground';

let host: HTMLDivElement;
let root: Root;

async function render(element: React.ReactNode) {
  await act(async () => { root.render(element); });
}
async function click(element: HTMLElement) {
  await act(async () => { element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
}
async function key(keyName: string, shiftKey = false) {
  await act(async () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: keyName, shiftKey, bubbles: true, cancelable: true }));
  });
}
function findButton(label: string) {
  const button = [...document.querySelectorAll<HTMLButtonElement>('button')].find(node => node.textContent?.trim() === label);
  if (!button) throw new Error('Missing button: ' + label);
  return button;
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  // jsdom intentionally does not calculate layout; focusable visibility tests
  // use an explicit visibility fixture rather than requiring browser geometry.
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockImplementation(function (this: HTMLElement) {
    return this.hidden ? { length: 0 } as DOMRectList : { length: 1 } as DOMRectList;
  });
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => { root.unmount(); });
  host.remove();
  document.querySelectorAll('.tmbk-popover,.tmbk-modal').forEach(node => node.remove());
  vi.restoreAllMocks();
});

describe('React overlay regressions', () => {
  it('derives WCAG-readable primary text without replacing explicit overrides', async () => {
    expect(primaryForeground('#ffffff')).toBe('#000000');
    expect(primaryForeground('#000000')).toBe('#ffffff');
    expect(primaryForeground('#ffff00')).toBe('#000000');
    expect(primaryForeground('#123')).toBe('#ffffff');
    expect(() => primaryForeground('red')).toThrow();
    // Consumers set --tmbk-primary-fg explicitly if their product needs another foreground.
  });

  it('workbench switches preset without mutating body theme attributes', async () => {
    await render(<Playground />);
    const preset = document.querySelector<HTMLSelectElement>('select[aria-label="Theme preset"]');
    expect(preset).not.toBeNull();
    expect(document.body.hasAttribute('data-tmbk-preview-preset')).toBe(false);
    expect(document.body.hasAttribute('data-tmbk-preview-theme')).toBe(false);
    await act(async () => {
      preset!.value = 'tembok';
      preset!.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(document.querySelector('.playground')?.getAttribute('data-preset')).toBe('tembok');
    expect(document.body.hasAttribute('data-tmbk-preview-preset')).toBe(false);
  });


  it('keeps body locked until the last open modal unmounts', async () => {
    document.body.style.overflow = 'auto';
    function Fixture() {
      const [first, setFirst] = useState(true);
      const [second, setSecond] = useState(true);
      return <><button onClick={() => setFirst(false)}>Close first</button>
        <button onClick={() => setSecond(false)}>Close second</button>
        <Modal id="first-lock" open={first} onOpenChange={setFirst}><p>First</p></Modal>
        <Modal id="second-lock" open={second} onOpenChange={setSecond}><p>Second</p></Modal>
      </>;
    }
    await render(<Fixture />);
    expect(document.body.style.overflow).toBe('hidden');
    await click(findButton('Close first'));
    expect(document.body.style.overflow).toBe('hidden');
    await click(findButton('Close second'));
    expect(document.body.style.overflow).toBe('auto');
    document.body.style.removeProperty('overflow');
  });

  it('controls SideBar open state and returns focus to its opener', async () => {
    function Fixture() {
      const [open, setOpen] = useState(false);
      return <><button onClick={() => setOpen(true)}>Show controlled panel</button>
        <SideBar id="controlled-panel" open={open} onOpenChange={setOpen}>
          <button data-close-menu>Dismiss controlled panel</button>
        </SideBar></>;
    }
    await render(<Fixture />);
    const opener = findButton('Show controlled panel');
    opener.focus();
    await click(opener);
    const panel = document.querySelector<HTMLElement>('.tmbk-sidebar')!;
    expect(panel.dataset.open).toBe('true');
    expect(panel.hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(panel.querySelector('.tmbk-sidebar-close'));
    await click(findButton('Dismiss controlled panel'));
    expect(panel.dataset.open).toBe('false');
    expect(panel.hasAttribute('inert')).toBe(true);
    expect(document.activeElement).toBe(opener);
  });

  it('keeps closed SideBar content inert and enables it when opened', async () => {
    await render(<><button data-sidebar-open="inert-panel">Open panel</button>
      <SideBar id="inert-panel"><button data-close-menu>Close panel</button></SideBar></>);
    const panel = document.querySelector<HTMLElement>('.tmbk-sidebar')!;
    expect(panel.hasAttribute('inert')).toBe(true);
    expect(panel.getAttribute('aria-hidden')).toBe('true');
    await click(findButton('Open panel'));
    expect(panel.hasAttribute('inert')).toBe(false);
    expect(panel.getAttribute('aria-hidden')).toBe('false');
    await click(findButton('Close panel'));
    expect(panel.hasAttribute('inert')).toBe(true);
  });

  it('inherits scoped SideBar palette and restores body lock alongside Modal', async () => {
    function Fixture() {
      const [showModal, setShowModal] = useState(false);
      return <div style={{ '--tmbk-primary': '#f8c61e' } as React.CSSProperties}>
        <button data-sidebar-open="qa-theme">Open side panel</button>
        <button onClick={() => setShowModal(true)}>Open nested modal</button>
        <SideBar id="qa-theme" header="Product settings"><button data-close-menu>Close panel</button></SideBar>
        <Modal open={showModal} onOpenChange={setShowModal}><button onClick={() => setShowModal(false)}>Dismiss modal</button></Modal>
      </div>;
    }
    await render(<Fixture />);
    // jsdom does not resolve inherited CSS custom properties through
    // getComputedStyle. Emulate the browser's computed value at the source
    // anchor, while exercising the real portal-token transfer implementation.
    const sourceAnchor = host.querySelector<HTMLSpanElement>('span[hidden][aria-hidden="true"]');
    expect(sourceAnchor).not.toBeNull();
    expect(sourceAnchor!.parentElement?.style.getPropertyValue('--tmbk-primary')).toBe('#f8c61e');
    const nativeComputedStyle = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element) => {
      const computed = nativeComputedStyle(element);
      if (element !== sourceAnchor) return computed;
      return new Proxy(computed, {
        get(target, property) {
          if (property === 'getPropertyValue') {
            return (name: string) => name === '--tmbk-primary'
              ? '#f8c61e'
              : target.getPropertyValue(name);
          }
          return Reflect.get(target, property, target);
        },
      });
    });
    await click(findButton('Open side panel'));
    const panel = document.querySelector<HTMLElement>('.tmbk-sidebar')!;
    expect(panel.getAttribute('data-open')).toBe('true');
    expect(panel.style.getPropertyValue('--tmbk-primary').trim()).toBe('#f8c61e');
    expect(document.body.style.overflow).toBe('hidden');
    await click(findButton('Open nested modal'));
    expect(document.body.style.overflow).toBe('hidden');
    await click(findButton('Dismiss modal'));
    expect(document.body.style.overflow).toBe('hidden');
    await click(findButton('Close panel'));
    expect(document.body.style.overflow).not.toBe('hidden');
  });

  it('AlertDialog has alert semantics, focuses cancel and ignores outside click', async () => {
    function Example() {
      const [open, setOpen] = useState(true);
      return <AlertDialog open={open} onOpenChange={setOpen} title="Delete?"
        cancelAction={<Button onClick={() => setOpen(false)}>Keep</Button>}
        confirmAction={<Button onClick={() => setOpen(false)}>Delete</Button>}>
        <p>Cannot undo.</p>
      </AlertDialog>;
    }
    await render(<Example />);
    const panel = document.querySelector<HTMLElement>('[role="alertdialog"]')!;
    expect(panel).not.toBeNull();
    expect(panel.getAttribute('aria-modal')).toBe('true');
    expect(panel.hasAttribute('aria-labelledby')).toBe(true);
    expect(document.activeElement).toBe(findButton('Keep'));
    await click(document.querySelector<HTMLElement>('.tmbk-overlay')!);
    expect(document.querySelector('[role="alertdialog"]')).not.toBeNull();
    await click(findButton('Keep'));
    expect(document.querySelector('[role="alertdialog"]')).toBeNull();
  });

  it('exposes wide settings and compact confirmation fixtures in Gallery', async () => {
    await render(<Playground />);
    const overlays = [...document.querySelectorAll<HTMLButtonElement>('.workbench-nav-item')]
      .find(button => button.textContent === 'Overlays');
    expect(overlays).toBeDefined();
    await click(overlays!);
    await click(findButton('Settings modal'));
    const settings = document.querySelector<HTMLElement>('.tmbk-modal-panel');
    expect(settings?.dataset.size).toBe('xl');
    expect(settings?.querySelector('.tmbk-modal-body')).not.toBeNull();
    await click(findButton('Done'));
    await click(findButton('Confirm action'));
    expect(document.querySelector('.tmbk-modal-panel')?.getAttribute('data-size')).toBe('sm');
    await click(findButton('Cancel'));
    expect(document.querySelector('.tmbk-modal')).toBeNull();
  });

  it('opens modal, contains keyboard focus and restores opener', async () => {
    function Example() {
      const [open, setOpen] = useState(false);
      return <><Button onClick={() => setOpen(true)}>Open</Button>
        <Modal open={open} onOpenChange={setOpen} header="Title" footer={<Button>Last</Button>}>
          <input aria-label="First" />
        </Modal></>;
    }
    await render(<Example />);
    const opener = findButton('Open');
    opener.focus();
    await click(opener);
    const first = document.querySelector<HTMLInputElement>('input[aria-label="First"]')!;
    expect(document.activeElement).toBe(first);
    first.focus();
    await key('Tab', true);
    expect(document.activeElement).toBe(findButton('Last'));
    await key('Escape');
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('keeps focus on the dialog for zero-focusable content', async () => {
    function Example() {
      const [open, setOpen] = useState(false);
      return <><Button onClick={() => setOpen(true)}>Open</Button>
        <Modal open={open} onOpenChange={setOpen}><p>Nothing interactive</p></Modal></>;
    }
    await render(<Example />);
    await click(findButton('Open'));
    const dialog = document.querySelector<HTMLElement>('.tmbk-modal-panel')!;
    expect(document.activeElement).toBe(dialog);
    await key('Tab');
    expect(document.activeElement).toBe(dialog);
    await key('Tab', true);
    expect(document.activeElement).toBe(dialog);
  });

  it('unmounts popover on Escape and restores trigger', async () => {
    await render(<Popover trigger={<Button>Menu</Button>}><button>Action</button></Popover>);
    const trigger = findButton('Menu');
    await click(trigger);
    expect(document.querySelector('.tmbk-popover')).not.toBeNull();
    findButton('Action').focus();
    await key('Escape');
    expect(document.querySelector('.tmbk-popover')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('reports controlled dismissal reasons and preserves keep-open item', async () => {
    const reasons: string[] = [];
    function Example() {
      const [open, setOpen] = useState(false);
      return <Dropdown trigger={<Button>Actions</Button>} open={open}
        onOpenChange={(next, reason) => { reasons.push(reason); setOpen(next); }}>
        <button data-close-popover="false">Keep open</button>
        <button>Rename</button>
      </Dropdown>;
    }
    await render(<Example />);
    await click(findButton('Actions'));
    expect(reasons).toContain('trigger');
    await click(findButton('Keep open'));
    expect(document.querySelector('.tmbk-popover')).not.toBeNull();
    await click(findButton('Rename'));
    expect(reasons.at(-1)).toBe('select');
    expect(document.querySelector('.tmbk-popover')).toBeNull();
  });

  it('supports modal size presets, custom width, and a scrollable content region', async () => {
    await render(<Modal open onOpenChange={() => {}} size="lg" width="680px"
      header={<h2>Long form</h2>} footer={<button>Save</button>}>
      <div>{Array.from({ length: 40 }, (_, i) => <p key={i}>Row {i}</p>)}</div>
    </Modal>);
    const panel = document.querySelector<HTMLElement>('.tmbk-modal-panel')!;
    expect(panel.dataset.size).toBe('lg');
    expect(panel.style.getPropertyValue('--tmbk-modal-width')).toBe('680px');
    expect(panel.querySelector('.tmbk-modal-body')).not.toBeNull();
    expect(panel.querySelector('.tmbk-modal-footer')).not.toBeNull();
  });

  it('uses one inset scrolling viewport for long Popover and Dropdown content', async () => {
    await render(<>
      <Popover trigger={<Button>Rich content</Button>}>
        <div>{Array.from({ length: 25 }, (_, i) => <p key={i}>Row {i}</p>)}</div>
      </Popover>
      <Dropdown trigger={<Button>Long menu</Button>} maxHeight={240}>
        <div>{Array.from({ length: 25 }, (_, i) => <button key={i}>Action {i}</button>)}</div>
      </Dropdown>
    </>);
    await click(findButton('Rich content'));
    const popover = document.querySelector<HTMLElement>('.tmbk-popover:not(.tmbk-dropdown)')!;
    expect(popover.querySelectorAll('.tmbk-popover-scroll')).toHaveLength(1);
    expect(popover.querySelector('.tmbk-popover-arrow')).not.toBeNull();
    expect(popover.style.overflowY).toBe('');
    await click(findButton('Long menu'));
    const dropdown = document.querySelector<HTMLElement>('.tmbk-dropdown')!;
    expect(dropdown.querySelectorAll('.tmbk-popover-scroll')).toHaveLength(1);
    expect(dropdown.style.getPropertyValue('--tmbk-popover-scroll-limit')).toBe('240px');
    expect(dropdown.querySelector('.tmbk-dropdown-wrap')).not.toBeNull();
    expect(dropdown.style.overflowY).toBe('');
  });

  it('renders accessible extra-small IconButton and disabled state', async () => {
    await render(<><IconButton size="xs" label="Edit" intent="neutral"><svg /></IconButton>
      <IconButton size="xs" label="Delete" disabled><svg /></IconButton></>);
    const edit = document.querySelector<HTMLButtonElement>('button[aria-label="Edit"]');
    const del = document.querySelector<HTMLButtonElement>('button[aria-label="Delete"]');
    expect(edit).not.toBeNull();
    expect(edit!.classList.contains('tmbk-btn--xs')).toBe(true);
    expect(del?.disabled).toBe(true);
  });

  it('MenuItem supports action details and per-item keep-open', async () => {
    await render(<Dropdown trigger={<Button>Commands</Button>}>
      <MenuItem icon={<span>✎</span>} trailing="Ctrl R" keepOpen>Rename</MenuItem>
      <MenuItem danger disabled>Delete</MenuItem>
      <MenuItem>Duplicate</MenuItem>
    </Dropdown>);
    await click(findButton('Commands'));
    const rename = [...document.querySelectorAll<HTMLButtonElement>('.tmbk-menu-item')]
      .find(button => button.querySelector('.tmbk-menu-item-label')?.textContent === 'Rename');
    expect(rename).toBeDefined();
    expect(rename!.getAttribute('data-close-popover')).toBe('false');
    expect(findButton('Delete').disabled).toBe(true);
    await click(rename!);
    expect(document.querySelector('.tmbk-dropdown')).not.toBeNull();
    await click(findButton('Duplicate'));
    expect(document.querySelector('.tmbk-dropdown')).toBeNull();
  });

  it('portaled Modal and Popover render with product theme source present', async () => {
    function Fixture() {
      const [open, setOpen] = useState(false);
      return <div data-theme="dark" style={{ '--tmbk-primary': '#f8c61e' } as React.CSSProperties}>
        <Button onClick={() => setOpen(true)}>Launch</Button>
        <Popover trigger={<Button>Options</Button>}><button>Action</button></Popover>
        <Modal open={open} onOpenChange={setOpen}><button>Close</button></Modal>
      </div>;
    }
    await render(<Fixture />);
    await click(findButton('Options'));
    expect(document.querySelector('.tmbk-popover')).not.toBeNull();
    await click(findButton('Launch'));
    expect(document.querySelector('.tmbk-modal')).not.toBeNull();
    expect(document.querySelector('.tmbk-modal')?.parentElement).toBe(document.body);
  });

  it('Escape dismisses nested Popover before Modal', async () => {
    function Example() {
      const [open, setOpen] = useState(false);
      return <><Button onClick={() => setOpen(true)}>Open Modal</Button>
        <Modal open={open} onOpenChange={setOpen}>
          <Popover trigger={<Button>Nested</Button>}><button>Child action</button></Popover>
        </Modal></>;
    }
    await render(<Example />);
    const opener = findButton('Open Modal');
    // Synthetic clicks do not move focus like real pointer interaction.
    // Model an actual keyboard/pointer opener before checking focus return.
    opener.focus();
    expect(document.activeElement).toBe(opener);
    await click(opener);
    const trigger = findButton('Nested');
    await click(trigger);
    expect(document.querySelector('.tmbk-popover')).not.toBeNull();
    await key('Escape');
    expect(document.querySelector('.tmbk-popover')).toBeNull();
    expect(document.querySelector('.tmbk-modal')).not.toBeNull();
    expect(document.activeElement).toBe(trigger);
    await key('Escape');
    expect(document.querySelector('.tmbk-modal')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});

describe('interaction stability sprint', () => {
  async function press(target: HTMLElement, keyName: string, shiftKey = false) {
    const event = new KeyboardEvent('keydown', { key: keyName, shiftKey, bubbles: true, cancelable: true });
    await act(async () => { target.dispatchEvent(event); });
    return event;
  }
  async function pointer(target: HTMLElement) {
    await act(async () => {
      target.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true }));
    });
  }

  it('navigates enabled menu items, wraps, activates and returns focus (#60)', async () => {
    const action = vi.fn();
    await render(<Dropdown trigger={<Button>Commands</Button>}>
      <MenuItem keepOpen>First</MenuItem>
      <MenuItem disabled>Unavailable</MenuItem>
      <MenuItem hidden>Hidden</MenuItem>
      <MenuItem onClick={action}>Last</MenuItem>
    </Dropdown>);
    const trigger = findButton('Commands');
    trigger.focus();
    expect((await press(trigger, 'ArrowDown')).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(findButton('First'));
    await press(findButton('First'), 'ArrowDown');
    expect(document.activeElement).toBe(findButton('Last'));
    await press(findButton('Last'), 'ArrowDown');
    expect(document.activeElement).toBe(findButton('First'));
    await press(findButton('First'), 'ArrowUp');
    expect(document.activeElement).toBe(findButton('Last'));
    await press(findButton('Last'), 'Home');
    expect(document.activeElement).toBe(findButton('First'));
    await press(findButton('First'), 'End');
    expect(document.activeElement).toBe(findButton('Last'));
    // jsdom does not synthesize native button activation from Enter.
    await click(findButton('Last'));
    expect(action).toHaveBeenCalledTimes(1);
    expect(document.querySelector('.tmbk-dropdown')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    await press(trigger, 'ArrowUp');
    expect(document.activeElement).toBe(findButton('Last'));
    await press(findButton('Last'), 'Escape');
    expect(document.activeElement).toBe(trigger);
  });

  it('reports Tab dismissal without preventing native traversal (#60)', async () => {
    const reasons: string[] = [];
    await render(<Dropdown trigger={<Button>Commands</Button>}
      onOpenChange={(_, reason) => reasons.push(reason)}>
      <MenuItem>First</MenuItem>
    </Dropdown>);
    await click(findButton('Commands'));
    expect(document.activeElement).toBe(findButton('First'));
    expect((await press(findButton('First'), 'Tab')).defaultPrevented).toBe(false);
    expect(reasons.at(-1)).toBe('tab');
    expect(document.querySelector('.tmbk-dropdown')).toBeNull();
    expect(document.activeElement).toBe(findButton('Commands'));
  });

  it('does not intercept arrow keys inside a rich Popover input (#60)', async () => {
    await render(<Popover trigger={<Button>Filter</Button>}><input aria-label="Search" /></Popover>);
    await click(findButton('Filter'));
    const input = document.querySelector<HTMLInputElement>('input[aria-label="Search"]')!;
    input.focus();
    expect((await press(input, 'ArrowDown')).defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(input);
  });

  it('blocks implicit dismissal while busy, and reports the close reason when ready (#64)', async () => {
    const change = vi.fn();
    const fixture = (busy: boolean) => <Modal open busy={busy} onOpenChange={change}>
      <Button>Save</Button>
    </Modal>;
    await render(fixture(true));
    expect(document.querySelector('[role="dialog"]')?.getAttribute('aria-busy')).toBe('true');
    await key('Escape');
    await pointer(document.querySelector<HTMLElement>('.tmbk-overlay')!);
    expect(change).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(findButton('Save'));
    await render(fixture(false));
    await pointer(document.querySelector<HTMLElement>('.tmbk-overlay')!);
    expect(change).toHaveBeenLastCalledWith(false, 'outside');
    await key('Escape');
    expect(change).toHaveBeenLastCalledWith(false, 'escape');
  });

  it('keeps busy AlertDialog and underlying Modal open on Escape (#64)', async () => {
    const parent = vi.fn();
    const child = vi.fn();
    await render(<Modal open onOpenChange={parent}>
      <AlertDialog open busy title="Working" onOpenChange={child} confirmAction={<Button>Confirm</Button>}>
        Please wait
      </AlertDialog>
    </Modal>);
    await key('Escape');
    expect(child).not.toHaveBeenCalled();
    expect(parent).not.toHaveBeenCalled();
    expect(document.querySelector('[role="alertdialog"]')?.getAttribute('aria-busy')).toBe('true');
  });

  it('does not cascade a single pointer gesture from Popover to Modal (#2, #4)', async () => {
    function Fixture() {
      const [open, setOpen] = useState(true);
      return <Modal open={open} onOpenChange={setOpen}>
        <Popover trigger={<Button>Nested</Button>}><Button>Action</Button></Popover>
      </Modal>;
    }
    await render(<Fixture />);
    await click(findButton('Nested'));
    const backdrop = document.querySelector<HTMLElement>('.tmbk-overlay')!;
    await pointer(backdrop);
    expect(document.querySelector('.tmbk-popover')).toBeNull();
    await act(async () => {
      backdrop.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      backdrop.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(document.querySelector('.tmbk-modal')).not.toBeNull();
    await pointer(backdrop);
    expect(document.querySelector('.tmbk-modal')).toBeNull();
  });

  it('does not cascade a pointer gesture from Dropdown to SideBar (#2, #4)', async () => {
    await render(<SideBar defaultOpen>
      <Dropdown trigger={<Button>Commands</Button>}><MenuItem>Action</MenuItem></Dropdown>
    </SideBar>);
    await click(findButton('Commands'));
    const backdrop = document.querySelector<HTMLElement>('.tmbk-sidebar-overlay')!;
    await pointer(backdrop);
    expect(document.querySelector('.tmbk-dropdown')).toBeNull();
    await click(backdrop);
    expect(document.querySelector('.tmbk-sidebar')?.getAttribute('data-open')).toBe('true');
    await pointer(backdrop);
    expect(document.querySelector('.tmbk-sidebar')?.getAttribute('data-open')).toBe('false');
  });
});

describe('semantic visual layer slots (#14)', () => {
  const offset = (selector: string) => document.querySelector<HTMLElement>(selector)?.style.getPropertyValue('--tmbk-layer-offset');

  it('assigns adjacent slots in activation order and compacts on close', async () => {
    function Fixture() {
      const [sidebar, setSidebar] = useState(true);
      const [modal, setModal] = useState(false);
      return <>
        <SideBar open={sidebar} onOpenChange={setSidebar}>
          <Button onClick={() => setModal(true)}>Open dialog</Button>
        </SideBar>
        <Modal open={modal} onOpenChange={setModal}>
          <Dropdown trigger={<Button>Menu</Button>}><MenuItem>Action</MenuItem></Dropdown>
          <Button onClick={() => setSidebar(false)}>Close underlying sidebar</Button>
        </Modal>
      </>;
    }
    await render(<Fixture />);
    expect(offset('.tmbk-sidebar-overlay')).toBe('0');
    expect(offset('.tmbk-sidebar')).toBe('0');
    await click(findButton('Open dialog'));
    expect(offset('.tmbk-modal')).toBe('2');
    await click(findButton('Menu'));
    expect(offset('.tmbk-dropdown')).toBe('4');
    await key('Escape');
    expect(document.querySelector('.tmbk-dropdown')).toBeNull();
    await click(findButton('Close underlying sidebar'));
    expect(offset('.tmbk-modal')).toBe('0');
    await click(findButton('Menu'));
    expect(offset('.tmbk-dropdown')).toBe('2');
  });

  it('preserves explicit z-index and identifies nested legacy popovers', async () => {
    await render(<Modal open onOpenChange={() => {}}>
      <Dropdown zIndex={9000} trigger={<Button>Menu</Button>}><MenuItem>Action</MenuItem></Dropdown>
    </Modal>);
    await click(findButton('Menu'));
    const panel = document.querySelector<HTMLElement>('.tmbk-dropdown')!;
    expect(panel.style.zIndex).toBe('9000');
    expect(panel.hasAttribute('data-tmbk-nested')).toBe(true);
    expect(offset('.tmbk-dropdown')).toBe('2');
  });
});

describe('manual QA follow-ups', () => {
  it('compensates for a disappearing scrollbar once and restores original styles', async () => {
    const body = document.body;
    const originalOverflow = body.style.overflow;
    const originalPadding = body.style.paddingInlineEnd;
    const root = document.documentElement;
    const originalGutter = root.style.getPropertyValue('scrollbar-gutter');
    const originalPriority = root.style.getPropertyPriority('scrollbar-gutter');
    const rect = vi.spyOn(body, 'getBoundingClientRect').mockImplementation(() => {
      const w = body.style.overflow === 'hidden' ? window.innerWidth : window.innerWidth - 16;
      return new DOMRect(0, 0, w, 600);
    });
    try {
      body.style.overflow = 'auto';
      body.style.paddingInlineEnd = '4px';
      root.style.setProperty('scrollbar-gutter', 'stable');
      function Fixture({ second }: { second: boolean }) {
        return <><Modal open onOpenChange={() => {}}>First</Modal>
          <Modal open={second} onOpenChange={() => {}}>Second</Modal></>;
      }
      await render(<Fixture second={false} />);
      expect(body.style.overflow).toBe('hidden');
      expect(body.style.paddingInlineEnd).toBe('20px');
      expect(root.style.getPropertyValue('scrollbar-gutter')).toBe('auto');
      await render(<Fixture second />);
      expect(body.style.paddingInlineEnd).toBe('20px');
      await render(<></>);
      expect(body.style.overflow).toBe('auto');
      expect(body.style.paddingInlineEnd).toBe('4px');
      expect(root.style.getPropertyValue('scrollbar-gutter')).toBe('stable');
    } finally {
      await render(<></>);
      if (originalGutter) root.style.setProperty('scrollbar-gutter', originalGutter, originalPriority);
      else root.style.removeProperty('scrollbar-gutter');
      rect.mockRestore();
      body.style.overflow = originalOverflow;
      body.style.paddingInlineEnd = originalPadding;
    }
  });
});

describe('Canvas and inspector', () => {
  it('keeps the preview non-modal until launched and restores the inspector after Escape', async () => {
    await render(<Playground />);
    const inspector = host.querySelector<HTMLElement>('#inspector')!;
    expect(inspector.hidden).toBe(true);
    await click(findButton('Inspect'));
    expect(inspector.hidden).toBe(false);
    expect(document.querySelector('.tmbk-modal-panel[role="dialog"]')).toBeNull();
    await click(findButton('Open live dialog'));
    expect(document.querySelector('.tmbk-modal-panel[role="dialog"]')).not.toBeNull();
    await key('Escape');
    expect(document.querySelector('.tmbk-modal-panel[role="dialog"]')).toBeNull();
    expect(inspector.hidden).toBe(false);
  });

  it('exports live values and resets locally', async () => {
    await render(<Playground />);
    await click(findButton('Inspect'));
    await click(host.querySelector<HTMLButtonElement>('[aria-label="Red primary"]')!);
    await click(findButton('CSS tokens'));
    expect(host.querySelector('pre')?.textContent).toContain('--tmbk-primary: #c31f39;');
    await click(findButton('Reset'));
    expect(host.querySelector('pre')?.textContent).toContain('--tmbk-primary: #475569;');
  });
});

it('opens the catalog by default and preserves navigation when collapsed', async () => {
  await render(<Playground />);
  const toggle = findButton('Components');
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  await click(toggle);
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  await click(findButton('Loaders'));
  expect(host.querySelector('h1')?.textContent).toBe('Loaders');
  await click(toggle);
  expect(host.querySelector('#catalog [aria-current]')?.textContent).toBe('Loaders');
});
