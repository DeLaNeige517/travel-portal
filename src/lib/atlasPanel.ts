export type AtlasPanelMode = 'overview' | 'journey';

export type AtlasPanelAction =
  | { type: 'showOverview' }
  | { type: 'showJourney' };

export function atlasPanelReducer(_mode: AtlasPanelMode, action: AtlasPanelAction): AtlasPanelMode {
  return action.type === 'showJourney' ? 'journey' : 'overview';
}
