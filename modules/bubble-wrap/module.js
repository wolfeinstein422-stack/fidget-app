import { registerModule } from '../../js/registry.js';

registerModule({
  id: 'bubble-wrap',
  name: 'Bubble wrap',
  category: 'calm',
  // Small picture for the home card: a sheet of glossy bubbles.
  preview: `<span class="pv-bubbles">${'<i></i>'.repeat(12)}</span>`,
  ready: false, // built in F2
});
