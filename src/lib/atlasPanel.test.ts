import { describe, expect, it } from 'vitest';
import { atlasPanelReducer } from './atlasPanel';

describe('atlas panel mode', () => {
  it('shows a journey visual after a journey is selected and restores the overview map on request', () => {
    const journeyMode = atlasPanelReducer('overview', { type: 'showJourney' });

    expect(journeyMode).toBe('journey');
    expect(atlasPanelReducer(journeyMode, { type: 'showOverview' })).toBe('overview');
  });
});
