import { useEffect, useRef } from 'react';
import { usePhotoLibrary } from '../photo-source/PhotoLibraryContext';

/**
 * Android Back (AC17): the shell calls `webView.goBack()` while there is history, so every open
 * layer (route, viewer, info sheet, confirm) holds one history entry and Back closes the top one.
 * Entries are anonymous: only their number has to match the number of open layers. Shell only.
 */

type Layer = { close: () => void };

const layers: Layer[] = [];
let entries = 0;
/** A history.go() of our own is in flight; its popstate is not a Back press. */
let traversing = false;
let scheduled = false;
let listening = false;

function sync() {
  scheduled = false;
  if (traversing) return;
  while (entries < layers.length) window.history.pushState({ fluxLayer: ++entries }, '');
  if (entries > layers.length) {
    traversing = true;
    const delta = layers.length - entries;
    entries = layers.length;
    window.history.go(delta);
  }
}

/** Deferred so that one commit closing a layer and opening another does not traverse at all. */
function schedule() {
  if (scheduled) return;
  scheduled = true;
  queueMicrotask(sync);
}

function onPopState() {
  if (traversing) {
    traversing = false;
  } else if (entries > 0) {
    entries -= 1;
    layers[layers.length - 1]?.close();
  }
  // A layer that refused to close (a confirm waiting for Android) gets its entry back.
  schedule();
}

export function useBackLayer(open: boolean, close: () => void): void {
  const { source } = usePhotoLibrary();
  const active = open && source.channel === 'android-shell';
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    if (!active) return;
    if (!listening) {
      window.addEventListener('popstate', onPopState);
      listening = true;
    }
    const layer: Layer = { close: () => closeRef.current() };
    layers.push(layer);
    schedule();
    return () => {
      layers.splice(layers.indexOf(layer), 1);
      schedule();
    };
  }, [active]);
}
