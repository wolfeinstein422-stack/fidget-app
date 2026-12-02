// A small Reset button for one module's counter, with an "are you sure?" step.
// Every module uses this, so each module's reset looks and feels the same.
import { playClick, buzz } from './feedback.js';

// slot: where the button goes (next to the counter).
// host: where the question appears (it floats over the module, so the module doesn't jump).
// name: the module's name, used in the question. onReset: sets the module's count to 0.
export function addResetButton(slot, { host = slot.parentElement, name, onReset }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'mini-reset press';
  btn.textContent = 'Reset';
  btn.setAttribute('aria-label', `Reset ${name} counter`);

  const ask = document.createElement('div');
  ask.className = 'confirm confirm-float';
  ask.setAttribute('role', 'alertdialog');
  ask.hidden = true;
  ask.innerHTML = `<p></p><div class="confirm-btns">
      <button class="press" type="button" data-act="cancel">Cancel</button>
      <button class="press danger" type="button" data-act="reset">Reset</button></div>`;
  ask.querySelector('p').textContent = `Reset the ${name} counter to 0? This can't be undone.`;
  ask.setAttribute('aria-label', `Reset ${name} counter?`);
  const cancel = ask.querySelector('[data-act="cancel"]');
  const yes = ask.querySelector('[data-act="reset"]');

  const close = () => { ask.hidden = true; btn.focus(); };
  btn.addEventListener('click', () => {
    buzz('tap');
    ask.hidden = false;
    cancel.focus();
  });
  cancel.addEventListener('click', () => { buzz('tick'); close(); });
  yes.addEventListener('click', () => {
    onReset();
    playClick(0.7);
    buzz('thud');
    close();
  });
  ask.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  slot.append(btn);
  host.append(ask);
  return { button: btn, question: ask };
}
