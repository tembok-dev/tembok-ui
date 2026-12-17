// Button.tsx
import { ComponentPropsWithoutRef, ElementType, ReactNode, SyntheticEvent, KeyboardEvent } from 'react';
import { variants, cx } from './utils/variants';

type Intent = 'primary' | 'secondary' | 'neutral' | 'ghost' | 'success' | 'warning' | 'info' | 'danger';
type Size = 'sm' | 'md' | 'lg';
type Tone = 'default' | 'ink' | 'red' | 'lime' | 'cyan';

type PolymorphicProps<E extends ElementType> = {
  /** Render as another element; defaults to a native button. */
  as?: E;
  /** Semantic appearance. @defaultValue 'primary' */
  intent?: Intent;
  /** Padding/typography preset. @defaultValue 'sm' */
  size?: Size;
  /** Optional brand tint. @defaultValue 'default' */
  tone?: Tone;
  /** Disables activation; non-button elements receive aria-disabled and leave the tab order. @defaultValue false */
  disabled?: boolean;
  children?: ReactNode;
  className?: string;
} & ComponentPropsWithoutRef<E>;

/** Props for the polymorphic, token-styled Button. */
export type ButtonProps<E extends ElementType = 'button'> = PolymorphicProps<E>;

const base =
  // scope + hueso estilístico
  "tmbk-theme tmbk-btn";

const cls = variants(base, {
  intent: {
    // El estilo visual de intent lo maneja CSS vía [data-intent]
    primary: "",
    secondary:'',
    neutral: "",
    ghost: "",
    success: "",
    warning: "",
    info: "",
    danger: "",
  },
  size: {
    // Tamaños precompilados en CSS (sin Tailwind)
    sm: "tmbk-btn--sm",
    md: "tmbk-btn--md",
    lg: "tmbk-btn--lg",
  },
  // Tones Tembok -> reasignan intent visual con data attributes (CSS)
  tone: {
    default: "",
    ink: "",
    red: "",
    lime: "",
    cyan: "",
  },
  disabled: {
    // Disabled lo resuelven [:disabled] y [aria-disabled] en CSS
    true: "",
    false: "",
  },
}, { intent: "primary", size: "sm", tone: "default", disabled: "false" });

/**
 * Semantic, themeable action button. Defaults to a native button, primary intent and small size.
 * @example
 * <Button intent="primary" onClick={save}>Save</Button>
 * <Button intent="neutral" size="md" disabled>Unavailable</Button>
 */
export function Button<E extends ElementType = 'button'>({
  as,
  intent = 'primary',
  size = 'sm',
  tone = 'default',
  disabled = false,
  className,
  children,
  ...props
}: ButtonProps<E>) {
  const Component = (as || 'button') as ElementType;

  const buttonClass = cx(
    cls({ intent, size, tone, disabled: String(disabled) }),
    className
  );

  // Pasamos data-attrs para que CSS aplique intent/tone.
  const dataAttrs = { 'data-intent': intent, 'data-tone': tone };

  // --- Branch nativo: <button> ---
  if (Component === 'button') {
    return (
      <button
        className={buttonClass}
        {...dataAttrs}
        disabled={disabled}
        {...(props as ComponentPropsWithoutRef<'button'>)}
      >
        {children}
      </button>
    );
  }

  // Disabled polymorphic elements need behavioral guards, not just ARIA/CSS.
  const blockActivation = (event: SyntheticEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };
  const blockActivationKey = (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') blockActivation(event);
  };

  // --- Branch polimórfico: <a>, <div>, etc. ---
  return (
    <Component
      className={buttonClass}
      {...dataAttrs}
      aria-disabled={disabled || undefined} // Booleanish solo en no-button
      {...props}
      {...(disabled ? {
        'aria-disabled': true,
        'data-tmbk-disabled': 'true',
        tabIndex: -1,
        // Remove the native link destination (including context-menu navigation).
        ...(Component === 'a' ? { href: undefined, role: props.role ?? (props.href != null ? 'link' : undefined) } : {}),
        onClickCapture: blockActivation,
        onClick: blockActivation,
        onAuxClickCapture: blockActivation,
        onAuxClick: blockActivation,
        onKeyDownCapture: blockActivationKey,
        onKeyDown: blockActivationKey,
        onKeyUpCapture: blockActivationKey,
        onKeyUp: blockActivationKey,
      } : {})}
    >
      {children}
    </Component>
  );
}
