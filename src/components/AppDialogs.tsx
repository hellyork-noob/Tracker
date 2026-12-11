import { createContext, useContext, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';

type ConfirmRequest = { kind: 'confirm'; title: string; message: string; action: string; finish: (accepted: boolean) => void };
type PromptRequest = { kind: 'prompt'; title: string; message?: string; initial: string; finish: (value: string | null) => void };
type Request = ConfirmRequest | PromptRequest;
type DialogActions = {
  confirm: (title: string, message: string, action: string) => Promise<boolean>;
  prompt: (title: string, initial: string, message?: string) => Promise<string | null>;
};
const DialogContext = createContext<DialogActions | null>(null);

export function useAppDialogs() {
  const dialogs = useContext(DialogContext);
  if (!dialogs) throw new Error('AppDialogsProvider is required.');
  return dialogs;
}

export function AppDialogsProvider({ children }: { children: ReactNode }) {
  const active = useRef<Request | null>(null);
  const [request, setRequest] = useState<Request | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const textInput = useRef<HTMLInputElement>(null);
  const actions = useMemo<DialogActions>(() => ({
    confirm: (title, message, action) => new Promise(resolve => {
      if (active.current) { resolve(false); return; }
      const next: ConfirmRequest = { kind: 'confirm', title, message, action, finish: resolve };
      active.current = next;
      setRequest(next);
    }),
    prompt: (title, initial, message) => new Promise(resolve => {
      if (active.current) { resolve(null); return; }
      const next: PromptRequest = { kind: 'prompt', title, message, initial, finish: resolve };
      active.current = next;
      setRequest(next);
    }),
  }), []);

  useLayoutEffect(() => {
    if (!request || !dialog.current || dialog.current.open) return;
    dialog.current.showModal();
    if (request.kind === 'prompt') {
      textInput.current?.focus();
      textInput.current?.select();
    } else cancelButton.current?.focus();
  }, [request]);

  function finish(accepted: boolean) {
    const current = active.current;
    if (!current) return;
    const value = textInput.current?.value.trim() ?? '';
    if (current.kind === 'prompt' && accepted && !value) return;
    active.current = null;
    dialog.current?.close();
    setRequest(null);
    if (current.kind === 'confirm') current.finish(accepted);
    else current.finish(accepted ? value : null);
  }

  return <DialogContext.Provider value={actions}>
    {children}
    {request && <dialog ref={dialog} className="app-glass-dialog app-action-dialog" role={request.kind === 'confirm' ? 'alertdialog' : undefined}
      aria-labelledby="app-dialog-title"
      aria-describedby={request.message ? 'app-dialog-message' : undefined}
      onCancel={event => { event.preventDefault(); finish(false); }}
      onClick={event => { if (event.target === event.currentTarget) finish(false); }}>
      <form onSubmit={event => { event.preventDefault(); finish(true); }}>
        <h2 id="app-dialog-title">{request.title}</h2>
        {request.message && <p id="app-dialog-message">{request.message}</p>}
        {request.kind === 'prompt' && <label>New name<input ref={textInput} defaultValue={request.initial} required/></label>}
        <div className="app-glass-dialog-actions">
          <button ref={cancelButton} type="button" className="secondary" onClick={() => finish(false)}>Cancel</button>
          <button type="submit" className="primary" data-destructive={request.kind === 'confirm' || undefined}>
            {request.kind === 'confirm' ? request.action : 'Save name'}
          </button>
        </div>
      </form>
    </dialog>}
  </DialogContext.Provider>;
}
