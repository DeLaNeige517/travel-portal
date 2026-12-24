import { describe, expect, it } from 'vitest';
import {
  buildTripHistoryState,
  isPlainPrimaryClick,
  isPortalHistoryState,
  isTripBridgeMessage,
  isValidBridgeEvent,
  normalizeTripMountPath,
  parseTripPathname,
  resolveTripHref
} from './tripNavigation';

describe('tripNavigation & bridge protocol', () => {
  it('normalizes mount paths with canonical trailing slashes', () => {
    expect(normalizeTripMountPath('uk')).toBe('/trips/uk/');
    expect(normalizeTripMountPath('/guangzhou/')).toBe('/trips/guangzhou/');
  });

  it('resolves primary, anchor, sub-page, query, and external trip hrefs', () => {
    expect(resolveTripHref('uk', '')).toBe('/trips/uk/');
    expect(resolveTripHref('uk', '#maps')).toBe('/trips/uk/#maps');
    expect(resolveTripHref('tengchong', 'food-maps.html')).toBe('/trips/tengchong/food-maps.html');
    expect(resolveTripHref('tengchong', '/food-maps.html?map=stay')).toBe('/trips/tengchong/food-maps.html?map=stay');
    expect(resolveTripHref('guangzhou', '#food')).toBe('/trips/guangzhou/#food');
    expect(
      resolveTripHref('legacy', '#days', { mode: 'external', externalUrl: 'https://example.com/trip' })
    ).toBe('https://example.com/trip/#days');
  });

  it('parses /trips/<slug>/ pathnames cleanly', () => {
    expect(parseTripPathname('/trips/uk/')).toEqual({ slug: 'uk', subPath: '' });
    expect(parseTripPathname('/trips/tengchong/food-maps.html')).toEqual({
      slug: 'tengchong',
      subPath: 'food-maps.html'
    });
    expect(parseTripPathname('/')).toBeNull();
  });

  it('distinguishes plain left-clicks from modifier or middle-clicks', () => {
    expect(
      isPlainPrimaryClick({ button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false })
    ).toBe(true);
    expect(
      isPlainPrimaryClick({ button: 0, metaKey: true, ctrlKey: false, shiftKey: false, altKey: false })
    ).toBe(false);
    expect(
      isPlainPrimaryClick({ button: 1, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false })
    ).toBe(false);
    expect(
      isPlainPrimaryClick({
        button: 0,
        metaKey: false,
        ctrlKey: false,
        shiftKey: false,
        altKey: false,
        defaultPrevented: true
      })
    ).toBe(false);
  });

  it('validates bridge messages with strict origin and source checks', () => {
    const fakeSource = {} as MessageEventSource;
    const otherSource = {} as MessageEventSource;
    const readyPayload = { type: 'portal:ready', slug: 'uk', href: '/trips/uk/' };
    const locationPayload = { type: 'portal:location', slug: 'tengchong', href: '/trips/tengchong/food-maps.html?map=stay' };
    const closePayload = { type: 'portal:close', slug: 'guangzhou', reason: 'escape' };

    expect(isTripBridgeMessage(readyPayload)).toBe(true);
    expect(isTripBridgeMessage(locationPayload)).toBe(true);
    expect(isTripBridgeMessage(closePayload)).toBe(true);
    expect(isTripBridgeMessage({ type: 'portal:close', slug: 'uk', reason: 'invalid' })).toBe(false);
    expect(isTripBridgeMessage({ type: 'portal:location', slug: 'uk', href: 'https://evil.test' })).toBe(false);

    expect(
      isValidBridgeEvent(
        { origin: 'https://travel.lsyzyz.fun', source: fakeSource, data: readyPayload },
        'https://travel.lsyzyz.fun',
        fakeSource
      )
    ).toBe(true);

    expect(
      isValidBridgeEvent(
        { origin: 'https://evil.example', source: fakeSource, data: readyPayload },
        'https://travel.lsyzyz.fun',
        fakeSource
      )
    ).toBe(false);

    expect(
      isValidBridgeEvent(
        { origin: 'https://travel.lsyzyz.fun', source: otherSource, data: readyPayload },
        'https://travel.lsyzyz.fun',
        fakeSource
      )
    ).toBe(false);
  });

  it('builds and identifies portal history state objects', () => {
    const state = buildTripHistoryState('yunnan', '/trips/yunnan/#maps', 412.6);
    expect(isPortalHistoryState(state)).toBe(true);
    expect(state.__portalTrip.scrollY).toBe(413);
    expect(isPortalHistoryState(null)).toBe(false);
    expect(isPortalHistoryState({ other: true })).toBe(false);
  });
});
