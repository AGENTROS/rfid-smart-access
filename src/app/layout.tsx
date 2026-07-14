import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import DashboardLayout from '@/components/DashboardLayout';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

export const metadata: Metadata = {
  title: 'Apex RFID - Smart Access & Attendance Dashboard',
  description: 'Enterprise IoT access control, real-time Google Sheets sync, live monitoring, and user database controller.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col bg-[#060608] text-[#F8FAFC]" suppressHydrationWarning>
        <DashboardLayout>
          {children}
        </DashboardLayout>
      </body>
    </html>
  );
}
