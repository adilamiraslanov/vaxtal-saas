import './globals.css';
import { APP_NAME, APP_TAGLINE } from '../lib/brand';

export const metadata = {
  title: `${APP_NAME} — ${APP_TAGLINE}`,
  description: 'Mobil randevu, WhatsApp və Instagram avtomatlaşdırma platforması',
};

export default function RootLayout({ children }) {
  return (
    <html lang="az">
      <body>
        <div className="w-full flex justify-center pt-4 sm:pt-6">
          <img src="/ranvio-logo.svg" alt={APP_NAME} className="h-8" />
        </div>
        {children}
      </body>
    </html>
  );
}
