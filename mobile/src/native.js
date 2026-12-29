// Nur in den Apps: verbindet das Spiel mit Teilen-Menü, Vibration, Zurück-Taste und Startbild.
// Das Spiel selbst benutzt weiter die normalen Browser-Aufrufe und weiß nichts von der App.
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Preferences } from '@capacitor/preferences';
import { Share } from '@capacitor/share';
import { SplashScreen } from '@capacitor/splash-screen';

if (Capacitor.isNativePlatform()) {
  const set = (name, value) => Object.defineProperty(navigator, name, { value, configurable: true });
  set('share', async ({ title, text, url }) => {
    try { await Share.share({ title, text, url }); }
    catch (e) { if (/cancel/i.test(e?.message)) throw new DOMException('Abgebrochen', 'AbortError'); throw e; }
  });
  // Muster (Array) gibt es nur bei Fehlern, kurze Werte bei Treffern
  set('vibrate', ms => {
    if (Array.isArray(ms)) Haptics.notification({ type: NotificationType.Error }).catch(() => {});
    else Haptics.impact({ style: ms > 15 ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => {});
    return true;
  });
  // Android: Zurück schließt erst Fenster und Pause, dann den Bildschirm, zuletzt die App
  App.addListener('backButton', () => {
    const $ = s => document.querySelector(s);
    if (!$('#app')) location.href = './';
    else if ($('#modal .veil')) $('#modal .veil').click();
    else if ($('.pause-menu')) $('.pause-menu [data-p=go]').click();
    else if ($('.duel')) dispatchEscape();
    else if (!$('.home')) ($('.top [data-go]') ?? $('[data-go=""]'))?.click();
    else App.minimizeApp();
  });
  const dispatchEscape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  // Das System darf den Browser-Speicher bei Platzmangel leeren. Deshalb liegt der Spielstand zusätzlich im App-Speicher.
  const KEY = 'quick-duel-v1', setItem = Storage.prototype.setItem;
  const first = localStorage.getItem(KEY) === null;
  Storage.prototype.setItem = function (key, value) { setItem.call(this, key, value); if (key === KEY) Preferences.set({ key, value }).catch(() => {}); };
  if (first) Preferences.get({ key: KEY }).then(({ value }) => { if (value && !JSON.parse(localStorage.getItem(KEY))?.games) { setItem.call(localStorage, KEY, value); location.reload(); } }).catch(() => {});
  // Startbild erst weg, wenn das Menü steht; nach 4 s auf jeden Fall
  const hide = () => SplashScreen.hide({ fadeOutDuration: 200 }).catch(() => {});
  const seen = new MutationObserver(() => { if (document.querySelector('.home, .screen')) { seen.disconnect(); requestAnimationFrame(() => requestAnimationFrame(hide)); } });
  seen.observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(hide, 4000);
}
