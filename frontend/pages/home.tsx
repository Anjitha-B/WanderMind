import { useState } from 'react';
import { DateRange, type Range } from 'react-date-range';
import { format } from 'date-fns';
import { CalendarDays } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import StatusMessage from '../components/StatusMessage';
import type { ItineraryResponse, Status, Trip } from '../types/models';
import { apiFetch, errorMessage } from '../utils/api';
import {
  buildGenerateRequest,
  describeDates,
  sameRequest,
  tripToSave,
  type GeneratedTrip,
} from '../utils/trip';
import { useRequireAuth } from '../utils/useRequireAuth';

import 'react-date-range/dist/styles.css';
import 'react-date-range/dist/theme/default.css';

export default function Home() {
  const session = useRequireAuth();
  const [interests, setInterests] = useState('culture, food');
  const [destination, setDestination] = useState('');
  // The itinerary on screen and the request that produced it, kept together so
  // that saving never depends on what the form holds later.
  const [generated, setGenerated] = useState<GeneratedTrip | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<Status | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<Status | null>(null);
  const [openCalendar, setOpenCalendar] = useState(false);
  const [dateRange, setDateRange] = useState<Range>(() => ({
    startDate: new Date(),
    endDate: new Date(),
    key: 'selection',
  }));

  const startDate = dateRange.startDate ?? new Date();
  const endDate = dateRange.endDate ?? startDate;
  const displayDates = `${format(startDate, 'MMM dd, yyyy')} – ${format(endDate, 'MMM dd, yyyy')}`;
  const formRequest = buildGenerateRequest({ destination, startDate, endDate, interests });
  const formChanged = generated !== null && !sameRequest(generated.request, formRequest);

  const generateItinerary = async () => {
    setIsGenerating(true);
    setGenerateError(null);
    setSaveStatus(null);
    const request = formRequest;
    try {
      const result = await apiFetch<ItineraryResponse>('/api/v1/itineraries/generate', {
        method: 'POST',
        body: JSON.stringify(request),
      });
      setGenerated({ request, result });
    } catch (error) {
      console.error('Generation failed:', error);
      setGenerateError({
        type: 'error',
        text: `Failed to generate itinerary: ${errorMessage(error)}`,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const saveItinerary = async () => {
    if (!generated) return;
    setIsSaving(true);
    setSaveStatus(null);
    // Built from the original request, not the form. The backend takes the owner
    // from the verified access token.
    const trip = tripToSave(generated);
    try {
      await apiFetch<Trip>('/api/v1/trips', { method: 'POST', body: JSON.stringify(trip) });
      setSaveStatus({ type: 'success', text: 'Itinerary saved to your dashboard successfully!' });
    } catch (error) {
      console.error('Save failed:', error);
      setSaveStatus({ type: 'error', text: `Failed to save: ${errorMessage(error)}` });
    } finally {
      setIsSaving(false);
    }
  };

  if (!session) return null;

  return (
    <AppLayout>
      <h1 className="text-3xl font-bold mb-6 text-brand">
        Generate Your Personalized Travel Itinerary with Wander Mind
      </h1>

      <div className="card p-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1.2fr)_auto] lg:items-end">
          <div>
            <label htmlFor="destination" className="field-label">
              Destination
            </label>
            <input
              id="destination"
              className="field"
              placeholder="Destination (e.g., Paris)"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            />
          </div>

          <div className="relative">
            <span className="field-label">Dates</span>
            <button
              type="button"
              aria-label={`Choose dates: ${displayDates}`}
              aria-expanded={openCalendar}
              className="field cursor-pointer flex items-center gap-2 text-left hover:border-brand whitespace-nowrap overflow-hidden"
              onClick={() => setOpenCalendar((open) => !open)}
            >
              <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{displayDates}</span>
            </button>

            {openCalendar && (
              <div className="absolute left-0 top-full z-50 mt-2 overflow-hidden rounded-card border border-line bg-surface shadow-popover max-w-[calc(100vw-2rem)] overflow-x-auto">
                <DateRange
                  editableDateInputs={true}
                  onChange={(ranges) => {
                    const selection = ranges.selection;
                    if (selection) setDateRange(selection);
                  }}
                  moveRangeOnFirstSelection={false}
                  ranges={[dateRange]}
                  rangeColors={['var(--color-brand)']}
                  color="var(--color-brand)"
                  // No trips in the past.
                  minDate={new Date()}
                />
                <div className="flex justify-end p-3 border-t border-line bg-canvas">
                  <button className="btn btn-primary btn-sm" onClick={() => setOpenCalendar(false)}>
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="interests" className="field-label">
              Interests
            </label>
            <input
              id="interests"
              className="field"
              placeholder="Interests (e.g. culture, food, adventure)"
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
            />
          </div>

          <button
            onClick={generateItinerary}
            className="btn btn-primary md:col-span-2 lg:col-span-1"
            disabled={!destination || isGenerating}
          >
            {isGenerating ? 'Generating...' : 'Generate Itinerary'}
          </button>
        </div>

        {isGenerating && (
          <p role="status" className="mt-4 text-sm text-ink-muted animate-pulse">
            Researching and writing your itinerary. This can take up to a minute.
          </p>
        )}
        <StatusMessage status={generateError} className="mt-4" />
      </div>

      {generated && (
        <div className="mt-10">
          <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-semibold text-brand">
                Trip to {generated.result.destination}
              </h2>
              <p className="text-sm text-ink-muted mt-1">{describeDates(generated.request)}</p>
            </div>

            <button onClick={saveItinerary} disabled={isSaving} className="btn btn-primary">
              {isSaving ? 'Saving...' : 'Save to My Trips'}
            </button>
          </div>

          {formChanged && (
            <p
              role="note"
              className="p-3 rounded-control mb-6 text-sm bg-gold-soft text-gold-ink border border-gold"
            >
              The form has changed since this itinerary was generated. It was made for{' '}
              {generated.request.destination}, {describeDates(generated.request)}, and saving keeps
              those details. Generate again to plan for the new ones.
            </p>
          )}

          <StatusMessage status={saveStatus} className="mb-6" />

          {generated.result.itinerary.map((day) => (
            <div key={day.day} className="card p-5 mb-4">
              <h3 className="text-xl font-bold text-brand mb-2">Day {day.day}</h3>
              <ul className="list-disc ml-6 space-y-1 text-ink marker:text-gold-ink">
                {day.activities.map((activity, index) => (
                  <li key={index}>{activity}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
