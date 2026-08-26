/** AC1 (settings-screen): the five sidebar/tab-bar destinations. 'library' and — as of this
 * feature — 'sources' have real screens; 'favourites'/'albums' render PlaceholderScreen
 * (spec.md's "Explicitly out of scope" list). */
export type Route = 'library' | 'favourites' | 'albums' | 'sources' | 'settings';
