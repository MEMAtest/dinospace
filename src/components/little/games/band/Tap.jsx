// A finger plays as it lands; a keyboard plays on Enter.
export default function Tap({ run, children, ref, ...rest }) {
  return <button {...rest} ref={ref} type="button" onPointerDown={(event) => { if (!event.button) run(); }} onClick={(event) => { if (!event.detail) run(); }}>{children}</button>;
}
