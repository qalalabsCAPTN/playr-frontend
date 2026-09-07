'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isRoot = pathname === '/account';

  if (isRoot) {
    return <>{children}</>;
  }

  return (
    <div className="acct">
      <div className="acct-main" style={{ gridColumn: '1 / -1' }}>
        <header className="acct-head">
          <div>
            <Link href="/account" className="acct-link">
              ← Back to account
            </Link>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
