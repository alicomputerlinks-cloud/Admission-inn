import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Maximize2,
  X,
} from 'lucide-react';
import {
  DestinationInfo,
  PortfolioCategory,
  PortfolioItem,
} from '../data/admissionData';
import { DestinationArtwork } from './DestinationArtwork';

interface PortfolioGalleryProps {
  items: PortfolioItem[];
  destinations: DestinationInfo[];
  activeCategory: PortfolioCategory;
  onCategoryChange: (category: PortfolioCategory) => void;
  onSelectForBooking: (destinationName: string) => void;
}

export const PortfolioGallery: React.FC<PortfolioGalleryProps> = ({
  items,
  destinations,
  activeCategory,
  onCategoryChange,
  onSelectForBooking,
}) => {
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [imgFailedMap, setImgFailedMap] = useState<Record<string, boolean>>({});

  const filterTabs = useMemo(() => {
    return [
      { id: 'all', label: 'All Showcase' },
      ...destinations.map((d) => ({ id: d.key, label: d.shortName })),
      { id: 'visa', label: 'Visa Desk' },
    ];
  }, [destinations]);

  const filteredItems = useMemo(() => {
    if (activeCategory === 'all') return items;
    return items.filter(
      (item) =>
        item.category === activeCategory || item.destination === 'global'
    );
  }, [items, activeCategory]);

  const selectedIndex = useMemo(() => {
    if (!selectedItemId) return -1;
    return filteredItems.findIndex((item) => item.id === selectedItemId);
  }, [filteredItems, selectedItemId]);

  const selectedItem: PortfolioItem | null =
    selectedIndex >= 0 ? filteredItems[selectedIndex] : null;

  useEffect(() => {
    if (!selectedItem) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedItemId(null);
      } else if (e.key === 'ArrowRight' && filteredItems.length > 1) {
        const nextIdx = (selectedIndex + 1) % filteredItems.length;
        setSelectedItemId(filteredItems[nextIdx].id);
      } else if (e.key === 'ArrowLeft' && filteredItems.length > 1) {
        const prevIdx =
          (selectedIndex - 1 + filteredItems.length) % filteredItems.length;
        setSelectedItemId(filteredItems[prevIdx].id);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedItem, selectedIndex, filteredItems]);

  const handleMarkImageFailed = (id: string) => {
    setImgFailedMap((prev) => ({ ...prev, [id]: true }));
  };

  return (
    <section id="portfolio" className="py-20 bg-white border-t border-slate-200">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-xl">
            <p className="text-xs font-semibold tracking-wide text-slate-500 mb-2">
              Portfolio &amp; Destination Showcase
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#081730] text-balance">
              Curated Study Pathways &amp; Placement Gallery
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter portfolio by destination"
            className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200"
          >
            {filterTabs.map((tab) => {
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => onCategoryChange(tab.id)}
                  className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#081730] text-white'
                      : 'text-slate-600 hover:text-[#081730] hover:bg-white/70'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item, idx) => {
            const isHeroTile = idx === 0 && activeCategory === 'all';
            const showPhoto = Boolean(item.imageUrl) && !imgFailedMap[item.id];

            return (
              <article
                key={item.id}
                className={`group flex flex-col bg-[#F8FAFC] border border-slate-200 rounded-2xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 ${
                  isHeroTile ? 'md:col-span-2 lg:col-span-2 lg:row-span-2' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedItemId(item.id)}
                  className="text-left flex flex-col h-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#081730]"
                >
                  <div
                    className={`relative w-full overflow-hidden bg-[#081730] ${
                      isHeroTile
                        ? 'aspect-[4/3] lg:aspect-[16/11]'
                        : 'aspect-[16/10]'
                    }`}
                  >
                    {showPhoto ? (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        onError={() => handleMarkImageFailed(item.id)}
                        className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <DestinationArtwork
                        variant={item.artworkVariant || 'uk'}
                        className="transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    )}

                    <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 via-black/25 to-transparent pointer-events-none" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white">
                      <span className="text-xs font-medium tracking-wide text-slate-100 truncate">
                        {item.outcomeMetric}
                      </span>
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/15 backdrop-blur-sm text-white shrink-0">
                        <Maximize2 className="w-4 h-4" />
                      </span>
                    </div>
                  </div>

                  <div className="p-5 sm:p-6 flex flex-col justify-between flex-1">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 mb-2">
                        <span>{item.destinationLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.degreeLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.intakeLabel}</span>
                      </div>

                      <h3
                        className={`font-display font-bold text-[#081730] group-hover:text-[#0e2447] leading-snug mb-2 ${
                          isHeroTile ? 'text-xl sm:text-2xl' : 'text-lg'
                        }`}
                      >
                        {item.title}
                      </h3>

                      <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                        {item.summary}
                      </p>
                    </div>

                    <div className="pt-4 mt-4 border-t border-slate-200 flex items-center justify-between text-xs font-semibold text-[#081730]">
                      <span>Inspect Case &amp; Checklist</span>
                      <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-[#081730] transition-colors" />
                    </div>
                  </div>
                </button>
              </article>
            );
          })}
        </div>
      </div>

      {selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 sm:p-6"
          onClick={() => setSelectedItemId(null)}
        >
          <div
            className="relative w-full max-w-5xl max-h-[92vh] overflow-y-auto bg-white rounded-2xl border border-slate-200 grid grid-cols-1 lg:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedItemId(null)}
              aria-label="Close gallery preview"
              className="absolute top-3 right-3 z-20 inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#081730] text-white hover:bg-[#0e2447] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="lg:col-span-7 bg-[#081730] flex items-center justify-center min-h-[280px] sm:min-h-[380px] lg:min-h-[520px] relative">
              {selectedItem.imageUrl && !imgFailedMap[selectedItem.id] ? (
                <img
                  src={selectedItem.imageUrl}
                  alt={selectedItem.title}
                  referrerPolicy="no-referrer"
                  onError={() => handleMarkImageFailed(selectedItem.id)}
                  className="w-full h-full max-h-[75vh] object-contain bg-[#061224]"
                />
              ) : (
                <div className="w-full h-full min-h-[320px] flex items-center justify-center">
                  <DestinationArtwork
                    variant={selectedItem.artworkVariant || 'uk'}
                  />
                </div>
              )}

              {filteredItems.length > 1 && (
                <div className="absolute bottom-4 left-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const prevIdx =
                        (selectedIndex - 1 + filteredItems.length) %
                        filteredItems.length;
                      setSelectedItemId(filteredItems[prevIdx].id);
                    }}
                    aria-label="Previous portfolio item"
                    className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-black/65 text-white hover:bg-black/85 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextIdx = (selectedIndex + 1) % filteredItems.length;
                      setSelectedItemId(filteredItems[nextIdx].id);
                    }}
                    aria-label="Next portfolio item"
                    className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-black/65 text-white hover:bg-black/85 transition-colors cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <span className="ml-1 px-2.5 py-1 rounded bg-black/65 text-xs font-mono tabular-nums text-white">
                    {selectedIndex + 1} / {filteredItems.length}
                  </span>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 mb-3 pr-10">
                  <span>{selectedItem.destinationLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedItem.degreeLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedItem.intakeLabel}</span>
                </div>

                <h3
                  id="lightbox-title"
                  className="font-display text-2xl font-bold text-[#081730] leading-tight mb-3"
                >
                  {selectedItem.title}
                </h3>

                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                  {selectedItem.summary}
                </p>

                <div className="border-t border-slate-200 pt-5">
                  <h4 className="text-xs font-semibold text-slate-500 mb-3">
                    Advisory Deliverables Included
                  </h4>
                  <ul className="space-y-2.5">
                    {selectedItem.highlights.map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-2.5 text-sm text-slate-700"
                      >
                        <Check className="w-4 h-4 text-[#081730] shrink-0 mt-0.5" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-6 mt-6 border-t border-slate-200 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const dest =
                      selectedItem.destination === 'global'
                        ? destinations[0]?.name || 'United Kingdom (UK)'
                        : selectedItem.destinationLabel;
                    setSelectedItemId(null);
                    onSelectForBooking(dest);
                  }}
                  className="w-full min-h-[44px] px-5 py-3 text-sm font-semibold text-[#081730] bg-[#F5C808] hover:bg-[#fad634] rounded-lg transition-colors cursor-pointer"
                >
                  Book Assessment for This Pathway
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
