import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Button, InputField, Popover } from '@tembok/ui-react';

describe('core component stability', () => {
  let host: HTMLDivElement;
  let root: Root;
  const actEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
  let previousActEnvironment: boolean | undefined;

  beforeEach(() => {
    previousActEnvironment = actEnvironment.IS_REACT_ACT_ENVIRONMENT;
    actEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    actEnvironment.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
  });

  it('uses native required validation and associates actionable error text', () => {
    act(() => root.render(<InputField label="Project" required value="" onChange={() => {}}
      error="Enter a project name to continue." />));
    const input = host.querySelector('input')!;
    const message = host.querySelector('.tmbk-field-error')!;
    expect(input.required).toBe(true);
    expect(input.checkValidity()).toBe(false);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe(message.id);
    expect(message.textContent).toBe('Enter a project name to continue.');
  });

  it('uses English suggestion labels by default and supports overrides', async () => {
    const loader = async () => [{ slug: 'design', label: 'Design' }];
    const render = (create?: string) => act(() => root.render(
      <InputField value="de" onChange={() => {}} suggestionsLoader={loader}
        suggestionLabels={create ? { create } : undefined} />
    ));
    render();
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 200)); });
    expect(host.textContent).toContain('Create');
    expect(host.textContent).toContain('Add a new option');
    expect(host.textContent).toContain('Design');
    render('Crear');
    expect(host.textContent).toContain('Crear');
  });

  it('accepts JSX adornments and keeps generated IDs stable across explicit ID changes (#62, #63)', () => {
    const render = (id?: string) => act(() => root.render(
      <InputField id={id} label="Search" description="Help" error="Error"
        value="" onChange={() => {}} prefix={<span>Prefix</span>} suffix={<span>Suffix</span>} />
    ));
    render();
    const input = host.querySelector('input')!;
    const initialId = input.id;
    expect(initialId).toBeTruthy();
    expect(host.querySelector('label')!.htmlFor).toBe(initialId);
    expect(host.textContent).toContain('Prefix');
    expect(host.textContent).toContain('Suffix');
    render('explicit');
    expect(host.querySelector('input')).toBe(input);
    expect(input.id).toBe('explicit');
    expect(host.querySelector('label')!.htmlFor).toBe('explicit');
    expect(input.getAttribute('aria-describedby')).toBe('explicit-description explicit-error');
    render();
    expect(input.id).toBe(initialId);
    expect(host.querySelector('label')!.htmlFor).toBe(initialId);
  });

  it('blocks disabled anchor activation and restores enabled behavior (#68)', () => {
    const click = vi.fn((event: React.MouseEvent) => event.preventDefault());
    const key = vi.fn();
    const parentClick = vi.fn();
    const render = (disabled: boolean) => act(() => root.render(
      <div onClick={parentClick}>
        <Button as="a" href="#destination" disabled={disabled} onClick={click} onKeyDown={key}>Open</Button>
      </div>
    ));
    render(true);
    const link = host.querySelector('a')!;
    expect(link.getAttribute('aria-disabled')).toBe('true');
    expect(link.getAttribute('role')).toBe('link');
    expect(link.tabIndex).toBe(-1);
    expect(link.hasAttribute('href')).toBe(false);
    const dispatch = (event: Event) => {
      act(() => { link.dispatchEvent(event); });
      expect(event.defaultPrevented).toBe(true);
    };
    dispatch(new MouseEvent('click', { bubbles: true, cancelable: true }));
    dispatch(new MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 }));
    dispatch(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    dispatch(new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true }));
    expect(click).not.toHaveBeenCalled();
    expect(key).not.toHaveBeenCalled();
    expect(parentClick).not.toHaveBeenCalled();
    render(false);
    expect(link.getAttribute('href')).toBe('#destination');
    expect(link.hasAttribute('aria-disabled')).toBe(false);
    act(() => link.click());
    expect(click).toHaveBeenCalledTimes(1);
    expect(parentClick).toHaveBeenCalledTimes(1);
  });

  it('keeps native disabled buttons disabled (#68)', () => {
    const click = vi.fn();
    act(() => root.render(<Button disabled onClick={click}>Native</Button>));
    const button = host.querySelector('button')!;
    expect(button.disabled).toBe(true);
    act(() => button.click());
    expect(click).not.toHaveBeenCalled();
  });

  it('composes Popover trigger click and toggles once (#65)', () => {
    const click = vi.fn();
    const change = vi.fn();
    act(() => root.render(
      <Popover trigger={<Button onClick={click}>Open</Button>} onOpenChange={change}>Content</Popover>
    ));
    const trigger = host.querySelector('button')!;
    act(() => trigger.click());
    expect(click).toHaveBeenCalledTimes(1);
    expect(change).toHaveBeenCalledExactlyOnceWith(true, 'trigger');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    act(() => trigger.click());
    expect(click).toHaveBeenCalledTimes(2);
    expect(change).toHaveBeenLastCalledWith(false, 'trigger');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('honors preventDefault on a controlled Popover trigger (#65)', () => {
    const click = vi.fn((event: React.MouseEvent) => event.preventDefault());
    const change = vi.fn();
    act(() => root.render(
      <Popover open={false} trigger={<Button onClick={click}>Open</Button>} onOpenChange={change}>Content</Popover>
    ));
    act(() => host.querySelector('button')!.click());
    expect(click).toHaveBeenCalledTimes(1);
    expect(change).not.toHaveBeenCalled();
    expect(host.querySelector('button')!.getAttribute('aria-expanded')).toBe('false');
  });
});
