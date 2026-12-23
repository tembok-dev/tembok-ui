import { createContext, useContext, useId, useState, type ReactNode, type CSSProperties } from 'react';

type Group = { current: string | null; change: (value: string | null) => void };
const Accordion = createContext<Group | null>(null);

export function DisclosureGroup({children, value, defaultValue = null, onValueChange}: {
  children: ReactNode; value?: string | null; defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
}) {
  const [local, setLocal] = useState(defaultValue);
  return <Accordion.Provider value={{
    current: value === undefined ? local : value,
    change(next) { if (value === undefined) setLocal(next); onValueChange?.(next); }
  }}>{children}</Accordion.Provider>;
}

export interface DisclosureProps {
  title: ReactNode;
  children: ReactNode;
  description?: ReactNode;
  leading?: ReactNode;
  metadata?: ReactNode;
  actions?: ReactNode;
  indicator?: ReactNode;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  value?: string;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  density?: 'compact' | 'comfortable';
  variant?: 'plain' | 'divider';
  unmountOnExit?: boolean;
  className?: string;
  style?: CSSProperties;
  panelClassName?: string;
}

export function Disclosure({title, children, description, leading, metadata, actions, indicator,
  expanded, defaultExpanded = false, onExpandedChange, value, headingLevel = 3, density,
  variant, unmountOnExit, className, style, panelClassName}: DisclosureProps) {
  const id = useId();
  const group = useContext(Accordion);
  const [local, setLocal] = useState(defaultExpanded);
  const key = value ?? id;
  const open = group ? group.current === key : expanded ?? local;
  const Heading = ('h' + headingLevel) as 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  function toggle() {
    if (group) group.change(open ? null : key);
    else if (expanded === undefined) setLocal(!open);
    onExpandedChange?.(!open);
  }
  return <section className={['tmbk-disclosure', className].filter(Boolean).join(' ')} style={style} data-density={density} data-variant={variant}>
    <div className="tmbk-disclosure-head">
      <Heading>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={toggle}>
          {leading}
          <span className="tmbk-disclosure-content">
            <span className="tmbk-disclosure-title">{title}
              {description != null && <small>{description}</small>}
            </span>
            {metadata != null && <span className="tmbk-disclosure-meta">{metadata}</span>}
          </span>
          <span aria-hidden="true" className="tmbk-disclosure-icon">{indicator ??
            <svg width="16" height="16" viewBox="0 0 16 16"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg>}
          </span>
        </button>
      </Heading>
      {actions}
    </div>
    <div id={id} className="tmbk-disclosure-panel" data-expanded={open}
      aria-hidden={!open} ref={node => { node?.toggleAttribute('inert', !open); }}>
      <div><Accordion.Provider value={null}>{(open || !unmountOnExit) &&
        <div className={['tmbk-disclosure-body', panelClassName].filter(Boolean).join(' ')}>{children}</div>}</Accordion.Provider></div>
    </div>
  </section>;
}
