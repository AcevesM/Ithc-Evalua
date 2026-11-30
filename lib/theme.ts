// Plain (non-client) module so the server layout can inline the script as a real string.
export type Theme = 'light' | 'dark';
export const THEME_STORAGE_KEY = 'itch-evalua:theme';

/**
 * Runs inline in <head> before first paint so there's no flash of the wrong theme:
 * saved choice → otherwise the device's light/dark preference.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}document.documentElement.setAttribute('data-theme',t)}catch(e){document.documentElement.setAttribute('data-theme','dark')}})();`;
