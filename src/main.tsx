import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

declare global {
  interface Window {
    /** Dipasang oleh pembuka di index.html; dipanggil saat situs siap tampil. */
    __rnReady?: () => void;
    /** true setelah pembuka selesai atau dilewati */
    __rnDone?: boolean;
  }
}

createRoot(document.getElementById('root')!).render(<App />);

// Beri tahu pembuka bahwa situs siap: React sudah tampil dan font sudah dimuat (maksimal menunggu 3 detik).
const fontsReady = document.fonts?.ready ?? Promise.resolve();
Promise.race([fontsReady, new Promise((resolve) => setTimeout(resolve, 3000))]).then(() => {
  requestAnimationFrame(() => requestAnimationFrame(() => window.__rnReady?.()));
});
