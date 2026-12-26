import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Building2, Factory, Home, Landmark, Search } from 'lucide-react';
import { useAquaCity } from '../context/AquaCityContext';
import { formatLiters } from '../lib/formatters';
import type { ConsumerCategory } from '../types/water';
import { DemoBadge, SurfaceCard } from '../components/ui/MotionPrimitives';

type SortKey = 'consumerId' | 'zoneName' | 'dailyConsumptionLiters' | 'monthlyConsumptionLiters';

export const ConsumersPage: React.FC = () => {
  const { state } = useAquaCity();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ConsumerCategory>('ALL');
  const [zoneFilter, setZoneFilter] = useState('ALL');
  const [sortKey, setSortKey] = useState<SortKey>('dailyConsumptionLiters');
  const [sortAsc, setSortAsc] = useState(false);

  const categoryTotals = useMemo(() => {
    const map: Record<ConsumerCategory, { count: number; dailyLiters: number }> = {
      Household: { count: 0, dailyLiters: 0 },
      Commercial: { count: 0, dailyLiters: 0 },
      Industrial: { count: 0, dailyLiters: 0 },
      Institutional: { count: 0, dailyLiters: 0 },
    };
    state.consumers.forEach((c) => {
      map[c.category].count += 1;
      map[c.category].dailyLiters += c.dailyConsumptionLiters;
    });
    return map;
  }, [state.consumers]);

  const filtered = useMemo(() => {
    const list = state.consumers.filter((c) => {
      if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
      if (zoneFilter !== 'ALL' && c.zoneId !== zoneFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.consumerId.toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          c.zoneName.toLowerCase().includes(q)
        );
      }
      return true;
    });

    list.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortAsc ? av - bv : bv - av;
      }
      return sortAsc
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });

    return list;
  }, [state.consumers, categoryFilter, zoneFilter, search, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const categoryMeta: Array<{
    cat: ConsumerCategory;
    icon: React.FC<{ className?: string }>;
    accent: string;
  }> = [
    { cat: 'Household', icon: Home, accent: 'bg-sky-50 text-sky-700' },
    { cat: 'Commercial', icon: Building2, accent: 'bg-cyan-50 text-cyan-700' },
    { cat: 'Industrial', icon: Factory, accent: 'bg-slate-100 text-[#0B1D39]' },
    { cat: 'Institutional', icon: Landmark, accent: 'bg-emerald-50 text-emerald-700' },
  ];

  return (
    <div className="space-y-6">
      {/* Category Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {categoryMeta.map(({ cat, icon: Icon, accent }) => (
          <SurfaceCard key={cat} className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">{cat} Consumers</span>
              <div className={`rounded-lg p-2 ${accent}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 font-display text-xl font-bold text-[#0B1D39]">
              {formatLiters(categoryTotals[cat].dailyLiters, true)} / day
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {categoryTotals[cat].count} demo metered accounts
            </div>
          </SurfaceCard>
        ))}
      </div>

      {/* Search, Filter & Registry Table */}
      <SurfaceCard className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-bold text-[#0B1D39]">
                Municipal Consumer Registry
              </h2>
              <DemoBadge label="FICTIONAL DEMO RECORDS" />
            </div>
            <p className="text-xs text-slate-500">
              Search, filter, and sort metered consumer accounts across Butibori supply zones
            </p>
          </div>
        </div>

        <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search consumer ID or account name..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-xs text-slate-800 outline-none focus:border-sky-400"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | ConsumerCategory)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-sky-400"
          >
            <option value="ALL">All Supply Categories</option>
            <option value="Household">Household</option>
            <option value="Commercial">Commercial</option>
            <option value="Industrial">Industrial</option>
            <option value="Institutional">Institutional</option>
          </select>

          <select
            value={zoneFilter}
            onChange={(e) => setZoneFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-sky-400"
          >
            <option value="ALL">All Supply Zones</option>
            {state.zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="pb-3">
                  <button
                    onClick={() => handleSort('consumerId')}
                    className="inline-flex items-center gap-1 font-semibold hover:text-[#0B1D39]"
                  >
                    Consumer ID <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="pb-3 font-semibold">Account Name (Demo)</th>
                <th className="pb-3">
                  <button
                    onClick={() => handleSort('zoneName')}
                    className="inline-flex items-center gap-1 font-semibold hover:text-[#0B1D39]"
                  >
                    Supply Zone <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="pb-3 font-semibold">Assigned Category</th>
                <th className="pb-3">
                  <button
                    onClick={() => handleSort('dailyConsumptionLiters')}
                    className="inline-flex items-center gap-1 font-semibold hover:text-[#0B1D39]"
                  >
                    Daily Consumption <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="pb-3">
                  <button
                    onClick={() => handleSort('monthlyConsumptionLiters')}
                    className="inline-flex items-center gap-1 font-semibold hover:text-[#0B1D39]"
                  >
                    Monthly Consumption <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="pb-3 font-semibold">Tariff / Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/75">
                  <td className="py-3 font-mono-data font-bold text-[#0284C7]">
                    {c.consumerId}
                  </td>
                  <td className="py-3 font-medium text-[#0B1D39]">{c.name}</td>
                  <td className="py-3 text-slate-600">{c.zoneName}</td>
                  <td className="py-3">
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                      {c.category}
                    </span>
                  </td>
                  <td className="py-3 font-mono-data font-semibold text-[#0B1D39]">
                    {formatLiters(c.dailyConsumptionLiters)}
                  </td>
                  <td className="py-3 font-mono-data text-slate-700">
                    {formatLiters(c.monthlyConsumptionLiters)}
                  </td>
                  <td className="py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        c.accountStatus === 'High Usage'
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {c.accountStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="py-8 text-center text-xs text-slate-500">
              No demo consumer records match your active filters.
            </div>
          )}
        </div>
      </SurfaceCard>
    </div>
  );
};
