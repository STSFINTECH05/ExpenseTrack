import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import { RewardProvider } from './context/RewardContext.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <LanguageProvider>
        <RewardProvider>
          <App />
        </RewardProvider>
      </LanguageProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
