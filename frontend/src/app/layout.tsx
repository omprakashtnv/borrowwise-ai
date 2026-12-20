import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'BorrowWise | Lending comparison',
  description: 'Compare borrowing power across lenders for a client scenario.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
