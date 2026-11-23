import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { MaterialLedger } from './components/MaterialLedger';
import { MaterialViewerModal } from './components/MaterialViewerModal';
import {
  filterMaterials,
  parseMaterialsPayload,
  type FilterLevel,
  type MaterialItem,
} from './utils/materials';

export default function App() {
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [activeLevel, setActiveLevel] = useState<FilterLevel>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<MaterialItem | null>(null);

  const loadMaterials = useCallback(async () => {
    setLoading(true);
    setError(false);

    try {
      const response = await fetch('materials.json', { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data: unknown = await response.json();
      const parsed = parseMaterialsPayload(data);
      setMaterials(parsed);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMaterials();
  }, [loadMaterials]);

  const filteredItems = useMemo(
    () => filterMaterials(materials, activeLevel, searchQuery),
    [materials, activeLevel, searchQuery],
  );

  return (
    <div className="min-h-screen flex flex-col bg-[var(--ledger-bg)] text-[var(--ledger-ink)]">
      <Header />

      {/* Ledger Sheet Container with Continuous Left Red Margin Line */}
      <div className="flex-1 w-full max-w-5xl mx-auto relative px-4 sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 left-3.5 sm:left-6 w-[1.5px] bg-[var(--ledger-margin-red)] opacity-85"
        />

        <main className="pl-5 sm:pl-10">
          <Hero />
          <MaterialLedger
            items={filteredItems}
            totalCount={materials.length}
            loading={loading}
            error={error}
            activeLevel={activeLevel}
            searchQuery={searchQuery}
            onLevelChange={setActiveLevel}
            onSearchChange={setSearchQuery}
            onRetry={loadMaterials}
            onOpenItem={setSelectedItem}
          />
          <Footer />
        </main>
      </div>

      <MaterialViewerModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
      />
    </div>
  );
}
