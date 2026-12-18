import { useState } from 'react';
import { Button, InputField, Modal } from '@tembok/ui-react';

// Keep the inspector operable while composing. Only the live dialog owns focus.
export function ModalExample() {
  const [open, setOpen] = useState(false);
  const [compare, setCompare] = useState(false);
  const [sample, setSample] = useState('');
  const [saved, setSaved] = useState('Studio');
  const [name, setName] = useState(saved);
  const [message, setMessage] = useState('');
  function finish(save: boolean) {
    if (save) setSaved(name.trim());
    setName(save ? name.trim() : saved);
    setMessage(save ? 'Saved for this preview' : 'Changes discarded');
    setOpen(false);
  }
  const header = <h2 style={{margin: 0, fontSize: '1.375rem', letterSpacing: '-.03em'}}>Name this preset</h2>;
  const field = <InputField label="Preset name" value={name} onChange={value => {
    setName(value);
    setMessage('');
  }} />;
  const actions = <>
    <Button intent="ghost" onClick={() => finish(false)}>Cancel</Button>
    <Button intent="primary" disabled={!name.trim()} onClick={() => finish(true)}>Save name</Button>
  </>;
  return <div className="modal-example">
    <div className="tmbk-theme tmbk-modal-panel" data-size="sm">
      <header className="tmbk-modal-header">{header}</header>
      <div className="tmbk-modal-body">{field}</div>
      <footer className="tmbk-modal-footer">{actions}</footer>
    </div>
    <span role="status">{message}</span>
    <div className="playground-actions">
      <Button intent="neutral" onClick={() => setOpen(true)}>Open live dialog</Button>
      <Button intent="ghost" aria-expanded={compare} onClick={() => setCompare(!compare)}>Compare states</Button>
    </div>
    {compare && <div className="state-strip">
      <InputField label="Required" value={sample} onChange={setSample}
        error={sample.trim() ? undefined : 'Enter a name.'} />
      <InputField label="Disabled" value={saved} disabled onChange={() => {}} />
    </div>}
    <Modal className="preset-dialog" open={open} onOpenChange={next => next ? setOpen(true) : finish(false)}
      size="sm" header={header} footer={actions}>{field}</Modal>
  </div>;
}
