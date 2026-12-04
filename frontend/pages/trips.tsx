import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calendar, Map as MapIcon, MapPin, Pencil, Save, Trash2, X } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import StatusMessage from '../components/StatusMessage';
import type { DayPlan, Status, Trip, TripList, TripUpdate } from '../types/models';
import { apiFetch, errorMessage } from '../utils/api';
import { addActivity, removeActivity, updateActivity } from '../utils/itinerary';
import { formatTripDates } from '../utils/trip';
import { useRequireAuth } from '../utils/useRequireAuth';

export default function MyTrips() {
  const session = useRequireAuth();
  const userId = session?.user.id;
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<Status | null>(null);
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  // Reports the result of the last update or delete.
  const [status, setStatus] = useState<Status | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [editedItinerary, setEditedItinerary] = useState<DayPlan[]>([]);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Bumped after an update or delete to load the list again.
  const [reloadCount, setReloadCount] = useState(0);
  const reloadTrips = () => setReloadCount((count) => count + 1);

  useEffect(() => {
    if (!userId) return;
    let active = true;

    apiFetch<TripList>('/api/v1/trips')
      .then((data) => {
        if (!active) return;
        setTrips(data.trips);
        // Keep the selected trip, with its saved data, or show the first one so the
        // detail panel is never empty.
        setSelectedTrip(
          (current) => data.trips.find((trip) => trip.id === current?.id) ?? data.trips[0] ?? null,
        );
        setLoadError(null);
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error('Loading trips failed:', error);
        setLoadError({ type: 'error', text: `Could not load your trips: ${errorMessage(error)}` });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId, reloadCount]);

  const selectTrip = (trip: Trip) => {
    setSelectedTrip(trip);
    setIsEditing(false);
    setIsConfirmingDelete(false);
    setStatus(null);
  };

  const startEditing = () => {
    if (!selectedTrip) return;
    // No copy needed: every edit below builds new arrays instead of mutating.
    setEditedItinerary(selectedTrip.itinerary_data);
    setIsEditing(true);
    setIsConfirmingDelete(false);
    setStatus(null);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setEditedItinerary([]);
  };

  const saveEdit = async () => {
    if (!selectedTrip) return;
    setIsSavingEdit(true);
    setStatus(null);
    const update: TripUpdate = { itinerary_data: editedItinerary };
    try {
      await apiFetch<Trip>(`/api/v1/trips/${selectedTrip.id}`, {
        method: 'PATCH',
        body: JSON.stringify(update),
      });
      setSelectedTrip({ ...selectedTrip, itinerary_data: editedItinerary });
      setIsEditing(false);
      setStatus({ type: 'success', text: 'Itinerary updated successfully.' });
      reloadTrips();
    } catch (error) {
      console.error('Update failed:', error);
      setStatus({ type: 'error', text: `Failed to save edits: ${errorMessage(error)}` });
    } finally {
      setIsSavingEdit(false);
    }
  };

  const deleteTrip = async (tripId: string) => {
    setIsDeleting(true);
    setStatus(null);
    try {
      await apiFetch<null>(`/api/v1/trips/${tripId}`, { method: 'DELETE' });
      setSelectedTrip(null);
      setIsEditing(false);
      setStatus({ type: 'success', text: 'Itinerary removed successfully.' });
      reloadTrips();
    } catch (error) {
      console.error('Delete failed:', error);
      setStatus({ type: 'error', text: `Failed to delete: ${errorMessage(error)}` });
    } finally {
      setIsDeleting(false);
      setIsConfirmingDelete(false);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <p role="status" className="py-20 text-center text-lg font-medium text-brand">
          Loading your travel log...
        </p>
      </AppLayout>
    );
  }

  const shownItinerary = isEditing ? editedItinerary : (selectedTrip?.itinerary_data ?? []);

  return (
    <AppLayout>
      <div>
        <div className="flex flex-wrap justify-between items-center gap-4 mb-8 border-b border-line pb-4">
          <h1 className="text-3xl font-bold text-brand">My Saved Journeys</h1>
          <span className="bg-gold-soft text-gold-ink text-xs font-semibold px-3 py-1 rounded-full">
            {trips.length} {trips.length === 1 ? 'Trip' : 'Trips'} Logged
          </span>
        </div>

        <StatusMessage status={loadError} className="mb-6" />
        <StatusMessage status={status} className="mb-6" />

        {loadError ? null : trips.length === 0 ? (
          <div className="card text-center py-20">
            <p className="text-ink-muted mb-4">You haven&apos;t saved any itineraries yet.</p>
            <Link href="/home" className="btn btn-primary">
              Plan a New Vacation
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            {/* Sidebar list */}
            <div className="lg:col-span-1 space-y-4">
              {trips.map((trip) => (
                <button
                  type="button"
                  key={trip.id}
                  onClick={() => selectTrip(trip)}
                  aria-pressed={selectedTrip?.id === trip.id}
                  className={`block w-full text-left p-4 bg-surface rounded-card border cursor-pointer transition shadow-soft hover:shadow-card ${
                    selectedTrip?.id === trip.id ? 'border-brand ring-1 ring-brand' : 'border-line'
                  }`}
                >
                  <span className="flex items-center gap-1.5 font-bold text-lg text-brand">
                    <MapPin className="size-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{trip.destination}</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-xs text-ink-muted mt-1">
                    <Calendar className="size-4 shrink-0" aria-hidden="true" />
                    <span>{formatTripDates(trip.start_date, trip.end_date)}</span>
                  </span>
                  {trip.interests && trip.interests.length > 0 && (
                    <span className="flex flex-wrap gap-1 mt-3">
                      {trip.interests.slice(0, 3).map((interest, index) => (
                        <span
                          key={index}
                          className="bg-gold-soft text-gold-ink text-xs px-2 py-0.5 rounded-full"
                        >
                          {interest}
                        </span>
                      ))}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Trip details: view or edit */}
            <div className="lg:col-span-2">
              {selectedTrip ? (
                <div className="card p-6">
                  {/* On small screens the actions get their own row under the title. */}
                  <div className="flex flex-col gap-4 mb-4 sm:flex-row sm:justify-between sm:items-start">
                    <div>
                      <h2 className="text-2xl font-bold text-brand">
                        Adventure in {selectedTrip.destination}
                      </h2>
                      <p className="text-sm text-ink-muted mt-1">
                        Dates:{' '}
                        <strong className="whitespace-nowrap">{selectedTrip.start_date}</strong> to{' '}
                        <strong className="whitespace-nowrap">{selectedTrip.end_date}</strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 shrink-0">
                      {isEditing ? (
                        <>
                          <button
                            onClick={saveEdit}
                            disabled={isSavingEdit}
                            className="btn btn-sm btn-primary"
                          >
                            {isSavingEdit ? (
                              'Saving...'
                            ) : (
                              <>
                                <Save className="size-4 shrink-0" aria-hidden="true" />
                                Save Changes
                              </>
                            )}
                          </button>
                          <button
                            onClick={cancelEditing}
                            disabled={isSavingEdit}
                            className="btn btn-sm btn-secondary"
                          >
                            Cancel
                          </button>
                        </>
                      ) : isConfirmingDelete ? (
                        <>
                          <button
                            onClick={() => deleteTrip(selectedTrip.id)}
                            disabled={isDeleting}
                            className="btn btn-sm btn-danger"
                          >
                            {isDeleting ? 'Deleting...' : 'Confirm delete'}
                          </button>
                          <button
                            onClick={() => setIsConfirmingDelete(false)}
                            disabled={isDeleting}
                            className="btn btn-sm btn-secondary"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button onClick={startEditing} className="btn btn-sm btn-secondary">
                            <Pencil className="size-4 shrink-0" aria-hidden="true" />
                            Edit Trip
                          </button>
                          <button
                            onClick={() => {
                              setIsConfirmingDelete(true);
                              setStatus(null);
                            }}
                            className="btn btn-sm btn-danger-outline"
                          >
                            <Trash2 className="size-4 shrink-0" aria-hidden="true" />
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {isConfirmingDelete && (
                    <p role="alert" className="text-sm text-danger mb-2">
                      This permanently deletes the itinerary. Confirm to continue.
                    </p>
                  )}

                  <div className="space-y-6 mt-6 border-t border-line pt-6">
                    {shownItinerary.map((day, dayIndex) => (
                      <div
                        key={day.day || dayIndex}
                        className="border-l-2 border-gold pl-4 relative"
                      >
                        <div className="absolute w-3 h-3 bg-brand ring-2 ring-surface rounded-full -left-[7px] top-1.5" />
                        <h4 className="font-bold text-lg text-brand mb-3">Day {day.day}</h4>

                        {isEditing ? (
                          <div className="space-y-2">
                            {day.activities.map((activity, activityIndex) => (
                              <div key={activityIndex} className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={activity}
                                  onChange={(e) =>
                                    setEditedItinerary((days) =>
                                      updateActivity(days, dayIndex, activityIndex, e.target.value),
                                    )
                                  }
                                  className="field py-2"
                                />
                                <button
                                  onClick={() =>
                                    setEditedItinerary((days) =>
                                      removeActivity(days, dayIndex, activityIndex),
                                    )
                                  }
                                  title="Remove Activity"
                                  aria-label="Remove activity"
                                  className="btn btn-sm btn-danger-outline"
                                >
                                  <X className="size-4 shrink-0" aria-hidden="true" />
                                </button>
                              </div>
                            ))}
                            <button
                              onClick={() =>
                                setEditedItinerary((days) => addActivity(days, dayIndex))
                              }
                              className="mt-2 text-sm font-medium text-brand hover:underline flex items-center gap-1"
                            >
                              + Add Activity to Day {day.day}
                            </button>
                          </div>
                        ) : (
                          <ul className="list-disc ml-4 space-y-1.5 marker:text-gold-ink">
                            {day.activities.map((activity, index) => (
                              <li key={index} className="text-ink text-sm">
                                {activity}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="min-h-[40vh] flex flex-col items-center justify-center bg-surface rounded-card border border-dashed border-line-strong p-8 text-center text-ink-muted">
                  <MapIcon className="size-8 shrink-0" aria-hidden="true" />
                  <p className="text-sm mt-2">
                    Select an itinerary from the sidebar to view or edit full daily details.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
