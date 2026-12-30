'use client';

import { Suspense } from 'react';
import { ListeningLoader } from '@/components/ListeningLoader';
import DashboardContent from './DashboardContent';

export default function Dashboard() {
  return (
    <Suspense fallback={<ListeningLoader />}>
      <DashboardContent />
    </Suspense>
  );
}
