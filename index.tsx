import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  // React.StrictMode is sometimes disabled in dev for Phaser to avoid double initialization, 
  // but we handle cleanup in the component.
  <React.StrictMode>
    <App />
  </React.StrictMode>
);