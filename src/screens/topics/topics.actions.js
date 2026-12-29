import { CATEGORIES, PRESETS } from '../../core/config.js';
import { startGame } from '../../core/game.js';
import { KEEP_SCROLL } from '../../core/render.js';
import { state } from '../../core/state.js';
import { allTopics, presetTopics } from '../../questions/topics.js';
import { send, session } from '../../room/room.service.js';
import { passwordRequired } from '../../services/password.service.js';
import { startWithNamedPlayers } from '../setup/setup.actions.js';

const inRoom = () => state.screen === 'room';
const chosen = () => (inRoom() ? session.view.categories : state.categories) ?? allTopics();
function choose(list) {
  if (inRoom()) send('topics', { list });
  else state.categories = allTopics().filter((id) => list.includes(id));
  return KEEP_SCROLL;
}

export const topicsActions = {
  openTopics() {
    if (inRoom()) session.showTopics = true;
    else {
      state.topicsFrom = state.screen;
      state.screen = 'topics';
    }
  },
  topicPreset: ({ preset }) => choose(presetTopics(PRESETS.find((p) => p.id === preset))),
  toggleTopic({ category }) {
    const list = chosen();
    return choose(list.includes(category) ? list.filter((id) => id !== category) : [...list, category]);
  },
  // لو كله متحدد يتشال، غير كده يتحدد كله
  toggleTopicGroup({ group }) {
    const ids = CATEGORIES.filter((c) => c.group === group).map((c) => c.id);
    const list = chosen();
    const others = list.filter((id) => !ids.includes(id));
    return choose(ids.every((id) => list.includes(id)) ? others : [...others, ...ids]);
  },
  topicsDone() {
    if (inRoom()) {
      session.showTopics = false;
      if (session.startAfterTopics) send('start');
      session.startAfterTopics = false;
      return;
    }
    if (state.topicsFrom === 'final') startGame(state.players);
    else if (passwordRequired()) state.screen = 'password';
    else startWithNamedPlayers();
  },
  closeTopics() {
    state.screen = state.topicsFrom === 'final' ? 'final' : 'setup';
  },
};
