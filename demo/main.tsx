import { ThemeProvider } from '../src';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { themePreferences } from './themePreferences';

document.body.style.margin = '0';

const globalStyle = document.createElement('style');
globalStyle.textContent = `
  *::-webkit-scrollbar { display: none; }
`;
document.head.appendChild(globalStyle);

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <ThemeProvider global {...themePreferences}>
            <App />
        </ThemeProvider>
    </React.StrictMode>
);
