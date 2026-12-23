import { TableExamples, DisclosureExamples, TooltipExamples, AnchorExample, AffixExample } from './ComponentExamples';
import { ModalExample } from './ModalExample';
import { TembokLogo } from '@tembok/ui-react';
import { useState } from 'react';
import { RemainingComponentFixtures } from './RemainingComponentFixtures';
import { Button, Modal, AlertDialog, Popover, Dropdown, IconButton, SideBar, MenuItem, primaryForeground } from '@tembok/ui-react';

type Corner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
type Side = 'auto' | 'up' | 'down' | 'left' | 'right';
const brandSwatches = [
  { name: 'Default', value: '#5aedea' },
  { name: 'Red', value: '#c31f39' },
  { name: 'Cyan', value: '#00ffff' },
  { name: 'Lime', value: '#c5e836' },
  { name: 'Ink', value: '#1a2332' },
] as const;
function ThemeIcon({ mode }: { mode: 'light' | 'dark' }) {
  return <svg aria-hidden="true" viewBox="0 -960 960 960" width="20" height="20" fill="currentColor"><path d={mode === 'light' ? 'M565-395q35-35 35-85t-35-85q-35-35-85-35t-85 35q-35 35-35 85t35 85q35 35 85 35t85-35Zm-226.5 56.5Q280-397 280-480t58.5-141.5Q397-680 480-680t141.5 58.5Q680-563 680-480t-58.5 141.5Q563-280 480-280t-141.5-58.5ZM200-440H40v-80h160v80Zm720 0H760v-80h160v80ZM440-760v-160h80v160h-80Zm0 720v-160h80v160h-80ZM256-650l-101-97 57-59 96 100-52 56Zm492 496-97-101 53-55 101 97-57 59Zm-98-550 97-101 59 57-100 96-56-52ZM154-212l101-97 55 53-97 101-59-57Zm326-268Z' : 'M480-120q-150 0-255-105T120-480q0-150 105-255t255-105q14 0 27.5 1t26.5 3q-41 29-65.5 75.5T444-660q0 90 63 153t153 63q55 0 101-24.5t75-65.5q2 13 3 26.5t1 27.5q0 150-105 255T480-120Zm0-80q88 0 158-48.5T740-375q-20 5-40 8t-40 3q-123 0-209.5-86.5T364-660q0-20 3-40t8-40q-78 32-126.5 102T200-480q0 116 82 198t198 82Zm-10-270Z'} /></svg>;
}

function PlaygroundMenuIcon({ name }: { name: 'edit' | 'copy' | 'delete' }) {
  const paths = {"edit":"M200-200h57l391-391-57-57-391 391v57Zm-80 80v-170l528-527q12-11 26.5-17t30.5-6q16 0 31 6t26 18l55 56q12 11 17.5 26t5.5 30q0 16-5.5 30.5T817-647L290-120H120Zm640-584-56-56 56 56Zm-141 85-28-29 57 57-29-28Z","copy":"M360-240q-33 0-56.5-23.5T280-320v-480q0-33 23.5-56.5T360-880h360q33 0 56.5 23.5T800-800v480q0 33-23.5 56.5T720-240H360Zm0-80h360v-480H360v480ZM200-80q-33 0-56.5-23.5T120-160v-560h80v560h440v80H200Zm160-240v-480 480Z","delete":"M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360ZM280-720v520-520Z"};
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 -960 960 960" fill="currentColor"><path d={paths[name]} /></svg>;
}


const sections = ['Modal', 'Buttons', 'Overlays', 'InputField', 'DataTable', 'Toast', 'Loaders', 'Grid & logo', 'Disclosure', 'Tooltip', 'Surfaces'] as const;
const sectionPaths: Record<typeof sections[number], string> = {
  Modal: 'M3 5h18v14H3z M3 9h18 M17 7h1',
  Buttons: 'M3 7h18v10H3z M8 12h8',
  Overlays: 'M8 4h12v12H8z M4 8v12h12',
  InputField: 'M9 6H3v12h6 M15 6h6v12h-6 M10 3h4 M12 3v18 M10 21h4',
  DataTable: 'M3 4h18v16H3z M3 9h18 M3 14h18 M9 9v11',
  Toast: 'M5 16h14l-2-3V9a5 5 0 0 0-10 0v4z M10 20h4',
  Loaders: 'M12 3a9 9 0 1 0 9 9 M17 4l1 1 M20 7l.5 1',
  'Grid & logo': 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
  Disclosure: 'M3 5h18v14H3z M3 10h18 M16 7l1 1 1-1',
  Tooltip: 'M4 5h16v11h-9l-4 4v-4H4z',
  Surfaces: 'M2 8l10-5 10 5-10 5z M2 12l10 5 10-5 M2 16l10 5 10-5',
};

export function Playground() {
  const [page, setPage] = useState<'gallery' | 'qa'>('gallery');
  const [modalOpen, setModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [showcaseTheme, setShowcaseTheme] = useState<'light' | 'dark'>('light');
  const [themePreset, setThemePreset] = useState<'neutral' | 'tembok'>('neutral');
  const [showcaseRadius, setShowcaseRadius] = useState(12);
  const [controlRadius, setControlRadius] = useState(8);
  const [showcaseMotion, setShowcaseMotion] = useState(true);
  const [primaryColor, setPrimaryColor] = useState('#475569');

  const [section, setSection] = useState<typeof sections[number]>('Modal');
  const [browse, setBrowse] = useState(true);
  const [inspect, setInspect] = useState(false);
  const [tokens, setTokens] = useState(false);
  const [corner, setCorner] = useState<Corner>('bottom-right');
  const [side, setSide] = useState<Side>('down');
  const [tall, setTall] = useState(false);
  const [emptyModal, setEmptyModal] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);
  const [contextPoint, setContextPoint] = useState<{ x: number; y: number; width?: number; height?: number }>({ x: 120, y: 200 });
  const [lastDismissal, setLastDismissal] = useState('none');

  const previewTokens = {
    '--tmbk-primary': primaryColor,
    '--tmbk-primary-fg': primaryForeground(primaryColor),
    '--tmbk-radius-control': controlRadius + 'px',
    '--tmbk-radius-surface': showcaseRadius + 'px',
    '--tmbk-motion-fast': showcaseMotion ? '140ms' : '0ms',
    '--tmbk-motion-normal': showcaseMotion ? '220ms' : '0ms',
  };

  return (
    <div className="playground" data-showcase-theme={showcaseTheme} data-preset={themePreset}
      data-motion={showcaseMotion ? 'on' : 'off'} style={previewTokens as React.CSSProperties}>
      <header className="playground-header">

        <nav aria-label="Playground sections">
          <TembokLogo size="sm" animateOnHover={false} />
          {page === 'gallery' && <button className="tool catalog-toggle" aria-expanded={browse}
            aria-controls="catalog" onClick={() => setBrowse(!browse)}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"
              fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2.5" y="4" width="19" height="16" rx="3" />
              <path d="M9 4v16" />
              <path className="rail-arrow" d="M16.5 9l-3 3 3 3" />
            </svg>
            Components
          </button>}
        </nav>
        <nav aria-label="Tools">
          {page === 'gallery' && <button className="tool" aria-label="Switch theme"
            onClick={() => setShowcaseTheme(showcaseTheme === 'light' ? 'dark' : 'light')}>
            <ThemeIcon mode={showcaseTheme === 'light' ? 'dark' : 'light'} />
          </button>}
          <button className="tool" onClick={() => setPage(page === 'gallery' ? 'qa' : 'gallery')}>
            {page === 'gallery' ? 'Overlay QA' : 'Gallery'}
          </button>
        </nav>
      </header>
      {page === 'gallery' ? (
        <main className="workbench" aria-label="Component workbench">

          <aside id="catalog" data-expanded={browse} className="workbench-nav" aria-label="Component navigation">
            {sections.map(item => <button key={item} className="workbench-nav-item"
              aria-current={section === item ? 'page' : undefined}
              title={browse ? undefined : item} onClick={() => setSection(item)}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
                <path d={sectionPaths[item]} />
              </svg>
              <span>{item}</span>
            </button>)}
          </aside>
          <div className="workbench-content">
            <div className="scene-heading">
              <h1>{section}</h1>
              <button className="tool" aria-expanded={tokens} onClick={() => setTokens(!tokens)}>CSS tokens</button>
            </div>
            {tokens && <pre className="token-code">{Object.entries(previewTokens)
              .map(([key, value]) => key + ': ' + value + ';').join('\n')}</pre>}
            <div className="workbench-stage">
              {section === 'Modal' && <ModalExample />}
              {section === 'Disclosure' && <DisclosureExamples />}
              {section === 'Tooltip' && <TooltipExamples />}
                {section === 'Buttons' && <div className="workbench-examples"><div className="workbench-example-label">Intents</div><div className="playground-actions"><Button intent="primary">Primary</Button><Button intent="secondary">Secondary</Button><Button intent="neutral">Neutral</Button><Button intent="ghost">Ghost</Button><Button intent="danger">Danger</Button><Button disabled>Disabled</Button><IconButton label="Favorite"><span aria-hidden="true">✦</span></IconButton></div><div className="workbench-example-label">Sizes</div><div className="playground-actions"><Button size="sm">Small</Button><Button size="md">Medium</Button><Button size="lg">Large</Button></div><div className="workbench-example-label">Icon buttons · 28px Edit / 32px Duplicate / disabled Delete</div><div className="playground-actions"><IconButton size="xs" intent="neutral" label="Compact edit"><PlaygroundMenuIcon name="edit" /></IconButton><IconButton size="xs" intent="ghost" label="Compact duplicate" style={{ ["--tmbk-icon-button-xs-size" as string]: "32px" }}><PlaygroundMenuIcon name="copy" /></IconButton><IconButton size="xs" intent="neutral" disabled label="Disabled compact delete"><PlaygroundMenuIcon name="delete" /></IconButton></div></div>}
                {section === 'Overlays' && <div className="workbench-examples"><div className="workbench-example-label">Floating components</div><div className="playground-actions"><Button onClick={() => setModalOpen(true)}>Open modal</Button><Button intent="neutral" data-sidebar-open="qa-sidebar">Open sidebar</Button><Button intent="neutral" onClick={() => setSettingsOpen(true)}>Settings modal</Button><Button intent="danger" onClick={() => setConfirmOpen(true)}>Confirm action</Button><Popover trigger={<Button intent="neutral">Popover</Button>}><div className="fixture-content"><span>Popover content</span><button type="button">Focusable action</button></div></Popover><Dropdown trigger={<Button intent="neutral">Dropdown</Button>}><MenuItem icon={<PlaygroundMenuIcon name="edit" />} trailing="⌘ E">Edit</MenuItem><MenuItem icon={<PlaygroundMenuIcon name="copy" />}>Duplicate</MenuItem><MenuItem danger icon={<PlaygroundMenuIcon name="delete" />}>Delete</MenuItem></Dropdown><Dropdown appearance="inherit" trigger={<Button intent="neutral">Inherited menu</Button>}><MenuItem>Edit</MenuItem></Dropdown></div><p className="workbench-hint">Try Escape, keyboard focus and clicking outside.</p><AnchorExample /></div>}

              {(section === 'DataTable' || section === 'InputField') ? <div className="report-examples"><RemainingComponentFixtures key={section} section={section} />{section === 'DataTable' ? <TableExamples /> : <AffixExample />}</div> : <RemainingComponentFixtures key={section} section={section} />}
                {section === 'Surfaces' && <div className="workbench-surface-example"><div className="workbench-surface-card"><small>STATUS</small><strong>Ready for review</strong><span>Semantic surface and elevation tokens.</span><Button size="sm">Review</Button></div></div>}
              </div>

            <div className="dock">
              <label>Accent <input type="color" value={primaryColor} onChange={e => setPrimaryColor(e.target.value)} /></label>
              <button className="tool" aria-expanded={inspect} aria-controls="inspector"
                onClick={() => {
                  setInspect(!inspect);
                  if (!inspect && window.innerWidth <= 900) {
                    requestAnimationFrame(() => document.getElementById('inspector')?.scrollIntoView({ block: 'nearest' }));
                  }
                }}>Inspect</button>
              <button className="tool" onClick={() => {
                setThemePreset('neutral');
                setPrimaryColor('#475569');
                setShowcaseRadius(12);
                setControlRadius(8);
                setShowcaseMotion(true);
              }}>Reset</button>
            </div>
          </div>
          <aside id="inspector" hidden={!inspect} className="workbench-inspector" aria-label="Preview inspector">
            <div className="workbench-inspector-title">PREVIEW SETTINGS</div>
            <label className="workbench-field">Theme preset
              <select aria-label="Theme preset" value={themePreset} onChange={event => {
                const preset = event.target.value as typeof themePreset;
                setThemePreset(preset);
                setPrimaryColor(preset === 'tembok' ? '#5aedea' : '#475569');
              }}>
                <option value="neutral">Neutral default</option>
                <option value="tembok">Tembok brand</option>
              </select>
            </label>
            <div className="workbench-field"><span>Appearance</span><div className="workbench-mode-tabs" role="group" aria-label="Appearance">
              {(['light', 'dark'] as const).map(mode => <button type="button" key={mode} aria-label={mode === 'light' ? 'Light mode' : 'Dark mode'} aria-pressed={showcaseTheme === mode} className={showcaseTheme === mode ? 'active' : ''} onClick={() => setShowcaseTheme(mode)}><ThemeIcon mode={mode}/></button>)}
            </div></div>
            <div className="workbench-field"><span>Primary color</span><div className="workbench-swatches" role="group" aria-label="Preset primary colors">
              {brandSwatches.map(swatch => <button key={swatch.name} type="button" title={swatch.name} aria-label={swatch.name + ' primary'} aria-pressed={primaryColor.toLowerCase() === swatch.value} className={primaryColor.toLowerCase() === swatch.value ? 'selected' : ''} style={{ backgroundColor: swatch.value }} onClick={() => setPrimaryColor(swatch.value)}>
                {primaryColor.toLowerCase() === swatch.value && <span style={{color: primaryForeground(swatch.value)}}>✓</span>}
              </button>)}
            </div><label htmlFor="workbench-primary" className="workbench-custom-label">Custom color</label><div className="workbench-color"><input id="workbench-primary" type="color" value={primaryColor} onChange={e => setPrimaryColor(e.target.value)} /><output>{primaryColor.toUpperCase()}</output></div></div>
            <label className="workbench-field">Overlay / surface radius <div className="workbench-range"><input aria-label="Surface radius" type="range" min="0" max="24" step="2" value={showcaseRadius} onChange={e => setShowcaseRadius(Number(e.target.value))} /><output>{showcaseRadius}px</output></div></label>
            <label className="workbench-field">Control radius <div className="workbench-range"><input aria-label="Control radius" type="range" min="0" max="24" step="2" value={controlRadius} onChange={e => setControlRadius(Number(e.target.value))} /><output>{controlRadius}px</output></div></label>
            <label className="workbench-check"><input type="checkbox" checked={showcaseMotion} onChange={e => setShowcaseMotion(e.target.checked)} /> Enable motion</label>
            <p className="workbench-inspector-note">Preview only. Radius applies to modal and popover surfaces; no package defaults are changed.</p>
          </aside>
        </main>
      ) : (
        <main className="playground-main">
          <h1>Overlay QA</h1>
          <p>Inspect the package, not custom overlay replacements. Native test controls are intentional.</p>
          <div className="qa-controls">
            <label>Anchor <select value={corner} onChange={event => setCorner(event.target.value as Corner)}>
              <option value="top-left">top-left</option><option value="top-right">top-right</option>
              <option value="bottom-left">bottom-left</option><option value="bottom-right">bottom-right</option>
            </select></label>
            <label>Preferred side <select value={side} onChange={event => setSide(event.target.value as Side)}>
              <option value="auto">auto</option><option value="up">up</option><option value="down">down</option><option value="left">left</option><option value="right">right</option>
            </select></label>
            <label><input type="checkbox" checked={tall} onChange={event => setTall(event.target.checked)} /> Tall menu</label>
            <label><input type="checkbox" checked={emptyModal} onChange={event => setEmptyModal(event.target.checked)} /> Modal without focusables</label>
            <Button onClick={() => setModalOpen(true)}>Open modal</Button>
            <Button data-sidebar-open="qa-sidebar" intent="neutral">Open sidebar</Button>
            <button type="button">Outside focus target</button>
          </div>
          <p className="qa-note">Tab through each overlay, press Escape, verify focus returns to its trigger. Test at 375, 900 and 1280px.</p>
          <section className="playground-card">
            <h2>Controlled context menu</h2>
            <p>Right-click in the dashed region, or use the keyboard button to open without a synthetic trigger click.</p>
            <div data-testid="context-zone" tabIndex={0}
              onContextMenu={event => {
                event.preventDefault();
                setContextPoint({ x: event.clientX, y: event.clientY });
                setContextOpen(true);
              }}
              style={{ border: '1px dashed currentColor', padding: 24 }}>
              Right-click here
            </div>
            <Button type="button" aria-haspopup="menu" aria-expanded={contextOpen} onClick={event => { const rect = event.currentTarget.getBoundingClientRect(); setContextPoint({ x: rect.left, y: rect.top, width: rect.width, height: rect.height }); setContextOpen(true); }}>Open context menu by keyboard</Button>
            <p data-testid="dismissal-reason">Last dismissal: {lastDismissal}</p>
            <Dropdown open={contextOpen} onOpenChange={(next, reason) => {
              setContextOpen(next);
              if (!next) setLastDismissal(reason);
            }} anchorRect={contextPoint} ariaLabel="Context actions" side="auto">
              <div className="fixture-content" data-testid="context-menu">
                <button type="button">Rename</button>
                <button type="button" data-close-popover="false">Keep open</button>
              </div>
            </Dropdown>
          </section>
          <section className="playground-card" aria-label="Scoped portal theme comparison">
            <h2>Portal inheritance: two product scopes</h2>
            <p>Open both menus and compare their colors. Neither should inherit the other product's palette or require a body theme override.</p>
            <div className="qa-controls">
              <div style={{ padding: 12, background: '#f8fafc', color: '#1f2937', borderRadius: 8,
                '--tmbk-primary': '#f8c61e', '--tmbk-primary-fg': '#111111',
                '--tmbk-surface-raised': '#252c37', '--tmbk-surface-text': '#f6f7f9',
                '--tmbk-surface-border': '#5b6a80' } as React.CSSProperties}>
                <Dropdown trigger={<Button intent="primary">Product A menu</Button>}>
                  <MenuItem>Product A action</MenuItem>
                </Dropdown>
              </div>
              <div style={{ padding: 12, background: '#e0f2fe', color: '#142d42', borderRadius: 8,
                '--tmbk-primary': '#2563eb', '--tmbk-primary-fg': '#ffffff',
                '--tmbk-surface-raised': '#f0f9ff', '--tmbk-surface-text': '#142d42',
                '--tmbk-surface-border': '#93c5fd' } as React.CSSProperties}>
                <Dropdown trigger={<Button intent="primary">Product B menu</Button>}>
                  <MenuItem>Product B action</MenuItem>
                </Dropdown>
              </div>
            </div>
          </section>
          <div className={`qa-anchors qa-${corner}`}>
            <Popover key={`popover-${corner}-${side}-${tall}`} trigger={<Button intent="neutral">Open popover</Button>} side={side} align="end">
              <div className="fixture-content" data-testid="popover-content">
                <label>Popover input <input aria-label="Popover input" /></label>
                {tall && <div className="fixture-tall">{Array.from({ length: 25 }, (_, i) => <p key={i}>Item {i + 1}</p>)}</div>}
              </div>
            </Popover>
            <Dropdown key={`dropdown-${corner}-${side}-${tall}`} trigger={<Button intent="neutral">Open dropdown</Button>} side={side} align="end">
              <div className="fixture-content" data-testid="dropdown-content">
                <button type="button">Action one</button><button type="button">Action two</button>
                {tall && <div className="fixture-tall">{Array.from({ length: 25 }, (_, i) => <button key={i} type="button">Action {i + 3}</button>)}</div>}
              </div>
            </Dropdown>
          </div>
        </main>
      )}
      <SideBar id="qa-sidebar" closeOnEscape={false} showClose header={<strong>QA sidebar (Escape disabled)</strong>}>
        <div className="fixture-content">
          <button data-close-menu type="button">Close sidebar</button>
          <Popover trigger={<Button intent="neutral">Sidebar popover</Button>}>
            <div className="fixture-content"><button type="button">Sidebar nested action</button></div>
          </Popover>
        </div>
      </SideBar>
      <Modal open={settingsOpen} onOpenChange={setSettingsOpen} size="xl"
        header={<h2>Settings</h2>}
        footer={<Button onClick={() => setSettingsOpen(false)}>Done</Button>}>
        <div className="fixture-tall" style={{ minWidth: 0 }}>
          <p>A wider workspace modal with independently scrolling body and persistent footer.</p>
          <label>Workspace name <input aria-label="Workspace name" defaultValue="Sample workspace" /></label>
          {Array.from({ length: 25 }, (_, i) => <p key={i}>Setting section {i + 1}</p>)}
        </div>
      </Modal>
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}
        title="Delete draft?"
        cancelAction={<Button intent="neutral" onClick={() => setConfirmOpen(false)}>Cancel</Button>}
        confirmAction={<Button intent="danger" onClick={() => setConfirmOpen(false)}>Confirm delete</Button>}>
        <p>Delete this draft? This action cannot be undone.</p>
      </AlertDialog>
      <Modal open={modalOpen} onOpenChange={setModalOpen}
        header={<h2>QA modal</h2>}
        footer={emptyModal ? undefined : <Button onClick={() => setModalOpen(false)}>Close modal</Button>}>
        {!emptyModal && <div className="modal-fixture"><label>Modal input <input aria-label="Modal input" /></label><button type="button" disabled>Disabled (skip)</button><a href="#focus-check" onClick={event => event.preventDefault()}>Modal link</a><Popover trigger={<Button type="button" intent="neutral">Nested popover</Button>}><div className="fixture-content"><button type="button">Nested action</button></div></Popover></div>}
      </Modal>
    </div>
  );
}
