
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

console.log("App is initializing...");

const rootElement = document.getElementById('root');
if (!rootElement) {
  console.error("Critical: Could not find root element!");
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

console.log("App rendered successfully.");
