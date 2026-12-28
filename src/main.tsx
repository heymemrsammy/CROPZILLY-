import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';
import './index.css';

// MediaPipe WASM prints normal "INFO: ..." status lines to stderr (console.error).
// Redirect only that informational line to console.info so real errors stay untouched.
if (typeof console !== 'undefined' && typeof console.error === 'function') {
  const originalConsoleError = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    const first = typeof args[0] === 'string' ? args[0] : '';
    if (/^\s*INFO:\s+Created TensorFlow Lite XNNPACK delegate/i.test(first)) {
      console.info(...args);
      return;
    }
    originalConsoleError(...args);
  };
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary variant="app">
    <App />
  </ErrorBoundary>
);
