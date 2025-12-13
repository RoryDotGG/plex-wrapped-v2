import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

const render = () => {
  const { pathname } = window.location;

  if (pathname === '/auth/plex/callback') {
    return <App />;
  }

  const match = pathname.match(/^\/(\d+)\/(\d+)\/?$/);
  if (match) {
    const [, userId, year] = match;
    return <App initialUserId={userId} initialYear={year} />;
  }

  return <App />;
};

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    {render()}
  </React.StrictMode>
);
