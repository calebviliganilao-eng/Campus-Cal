import './bulletin.js';

const pageTitles = { Dashboard: 'Campus bulletin', Bulletin: 'Campus bulletin', Calendar: 'Calendar', Saved: 'Saved events', My: 'My events', Submit: 'Submit an event', Account: 'Account', Settings: 'Settings', Admin: 'Administration', Sign: 'Sign in', Register: 'Create account', Reset: 'Reset password', Event: 'Event details' };
function updatePageTitle() {
  const route = decodeURIComponent(location.hash.slice(1)).trim();
  const key = route.split(/\s+/)[0] || 'Dashboard';
  document.title = `${pageTitles[key] || 'CampusCal'} · CampusCal`;
}
updatePageTitle();
window.addEventListener('hashchange', updatePageTitle);
