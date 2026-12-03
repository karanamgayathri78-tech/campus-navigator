
import { useMemo, useState } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  Camera,
  Check,
  ChevronRight,
  Compass,
  Footprints,
  LocateFixed,
  Map,
  MapPin,
  Navigation,
  QrCode,
  Search,
  ShieldCheck,
  Star,
  Utensils,
  Accessibility,
  X
} from 'lucide-react';

import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { campusQuery } from './queries';
import {
  resolveQR,
  routeToDestination,
  selectableNodes,
  UNMAPPED
} from './routing';
import { Shell } from './Shell';
import { Scanner } from './Scanner';
import { surveyedSegments, nodeCoordinate } from './geometry';
import { RouteMap } from './RouteMap';

export function Navigator({ entranceId }: { entranceId?: string }) {
  const { data } = useSuspenseQuery(campusQuery);

  const initial = entranceId
    ? resolveQR(entranceId, data.qr_codes)
    : null;

  const [start, setStart] = useState(
    initial?.entrance_node_id ?? ''
  );

  const [destination, setDestination] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All places');
  const [scanning, setScanning] = useState(false);
  const [stepFree, setStepFree] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [feedback, setFeedback] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);

  const startNode = data.nodes.find(n => n.id === start);

  const startBuilding = data.buildings.find(
    b => b.id === startNode?.building_id
  );

  const endBuilding = data.buildings.find(
    b => b.id === destination
  );

  const options = data.buildings.filter(
    b =>
      b.active &&
      b.name.toLowerCase().includes(search.toLowerCase()) &&
      (
        category === 'All places' ||
        b.category === category
      )
  );

  const availableNodes = selectableNodes(data);

  const result = routeToDestination(
    data,
    start,
    destination,
    stepFree
  );

  const route = result.route;

  const selectedLandmark = availableNodes.find(
    n => 'node:' + n.id === destination
  );

  const geometry = useMemo(
    () => route
      ? surveyedSegments(route.edges, data.nodes)
      : null,
    [data, start, destination, stepFree]
  );

  const markers = useMemo(
    () =>
      availableNodes.flatMap(n => {
        const coordinate = nodeCoordinate(n);

        return coordinate
          ? [{
              id: n.id,
              name: n.node_name,
              coordinate
            }]
          : [];
      }),
    [data]
  );

  // Detect user's GPS location and select nearest verified campus node.
  function useMyLocation() {
    if (!navigator.geolocation) {
      toast.error('GPS is not supported by this browser.');
      return;
    }

    setGpsLoading(true);

    navigator.geolocation.getCurrentPosition(
      position => {
        const userLat = position.coords.latitude;
        const userLon = position.coords.longitude;

        let nearestNode: typeof data.nodes[number] | undefined;
        let shortestDistance = Infinity;

        for (const node of data.nodes) {
          if (
            !node.verified ||
            typeof node.latitude !== 'number' ||
            typeof node.longitude !== 'number'
          ) {
            continue;
          }

          // Calculate distance between GPS and campus node.
          const lat1 = userLat * Math.PI / 180;
          const lat2 = node.latitude * Math.PI / 180;

          const dLat =
            (node.latitude - userLat) * Math.PI / 180;

          const dLon =
            (node.longitude - userLon) * Math.PI / 180;

          const a =
            Math.sin(dLat / 2) ** 2 +
            Math.cos(lat1) *
            Math.cos(lat2) *
            Math.sin(dLon / 2) ** 2;

          const distance =
            6371000 *
            2 *
            Math.atan2(
              Math.sqrt(a),
              Math.sqrt(1 - a)
            );

          if (distance < shortestDistance) {
            shortestDistance = distance;
            nearestNode = node;
          }
        }

        setGpsLoading(false);

        if (!nearestNode) {
          toast.error(
            'Campus GPS points are not mapped yet. Please add verified campus nodes.'
          );
          return;
        }

        setStart(nearestNode.id);
        setAttempted(false);

        toast.success(
          `Starting point: ${nearestNode.node_name}`
        );
      },

      error => {
        setGpsLoading(false);

        if (error.code === error.PERMISSION_DENIED) {
          toast.error(
            'Please allow location permission to use GPS.'
          );
        } else {
          toast.error(
            'Unable to detect your location. Please try again.'
          );
        }
      },

      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      }
    );
  }

  function scan(value: string) {
    const code = resolveQR(value, data.qr_codes);

    if (
      !code ||
      !data.buildings.some(
        b => b.id === code.building_id && b.active
      )
    ) {
      toast.error(
        'This QR code is not an active Vignan campus entrance.'
      );
      return;
    }

    setStart(code.entrance_node_id);
    setAttempted(false);
    setScanning(false);

    toast.success('Starting entrance identified');
  }

  async function submitFeedback() {
    if (!rating) return;

    setSaving(true);

    const { error } = await supabase
      .from('feedback')
      .insert({
        rating,
        comments: comment,
        route_id:
          start && destination
            ? `${start}:${destination}`
            : null
      });

    setSaving(false);

    if (error) {
      toast.error(
        'Feedback could not be sent. Please try again.'
      );
      return;
    }

    toast.success('Thank you for your feedback.');

    setFeedback(false);
    setComment('');
    setRating(0);
  }

  return (
    <Shell>
      <main className="campus-main">

        <section className="intro">
          <div className="eyebrow">
            <span className="live-dot" />
            YOUR CAMPUS, CONNECTED
          </div>

          <h1>
            Vignan University
            <span>Find your next stop.</span>
          </h1>

          <p>
            A familiar campus. A simpler way to get there.
          </p>

          <div className="intro-location">
            <MapPin size={15} />
            Vadlamudi, Andhra Pradesh
            <span className="intro-divider" />
            Building-to-building navigation
          </div>

          <div className="intro-compass" aria-hidden="true">
            <Compass />
          </div>
        </section>

        <div className="navigator-layout">

          <aside className="start-column">

            <section className="scan-panel">
              <div className="eyebrow">
                LET’S GET YOU STARTED
              </div>

              <h2>Scan. Select. Go.</h2>

              <p>
                Your next destination starts
                <br />
                with a scan at the entrance.
              </p>

              <div className="qr-art" aria-hidden="true">
                <span className="scan-corner tl" />
                <span className="scan-corner tr" />
                <QrCode />
                <span className="scan-corner bl" />
                <span className="scan-corner br" />
                <span className="scan-line" />
              </div>

              <Button
                className="scan-button"
                variant="secondary"
                size="lg"
                onClick={() => setScanning(true)}
              >
                <Camera />
                Scan entrance QR
                <ArrowRight />
              </Button>

              <div className="scan-caption">
                <ShieldCheck size={14} />
                No sign-in needed
              </div>
            </section>

            <section className="manual-start">

              <div className="section-label">
                <LocateFixed size={18} />
                <h3>Your starting point</h3>

                {start && (
                  <Check
                    size={16}
                    className="text-primary"
                  />
                )}
              </div>

              <label
                htmlFor="start"
                className="text-sm text-muted-foreground"
              >
                {startNode
                  ? `Starting from: ${startNode.node_name}`
                  : 'Detect your location or select a starting point'}
              </label>

              <Button
                className="w-full mb-3"
                variant="outline"
                onClick={useMyLocation}
                disabled={gpsLoading}
              >
                <LocateFixed />

                {gpsLoading
                  ? 'Detecting location...'
                  : 'Use my current GPS location'}
              </Button>

              <select
                id="start"
                value={start}
                onChange={e => {
                  setStart(e.target.value);
                  setAttempted(false);
                }}
              >
                <option value="">
                  {availableNodes.length
                    ? 'Select starting entrance'
                    : 'No campus entrances mapped yet'}
                </option>

                {availableNodes.map(n => (
                  <option key={n.id} value={n.id}>
                    {n.node_name}
                  </option>
                ))}
              </select>

              {entranceId && !initial && (
                <p
                  role="alert"
                  className="text-destructive text-sm"
                >
                  Entrance code not found or inactive.
                </p>
              )}

            </section>

            <div className="verified-note">
              <ShieldCheck />

              <div>
                <strong>
                  Verified paths. Safer journeys.
                </strong>

                <p>
                  Only campus-approved walking connections
                  are used for directions.
                </p>
              </div>
            </div>

          </aside>

          <section className="destination-section">

            <div className="destination-heading">
              <div className="eyebrow">
                EXPLORE YOUR CAMPUS
              </div>

              <div className="flex items-center justify-between gap-3">
                <h2>Where are you headed?</h2>

                <span className="place-count">
                  {data.buildings.length} places
                </span>
              </div>

              <p>
                Pick a building and we’ll take it from there.
              </p>
            </div>

            <div className="destination-search">
              <Search size={20} />

              <input
                aria-label="Search destinations"
                placeholder="Search for a building, library, or canteen..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />

              {search && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Clear search"
                  onClick={() => setSearch('')}
                >
                  <X />
                </Button>
              )}
            </div>

            <div
              className="category-tabs"
              role="group"
              aria-label="Destination categories"
            >
              {[
                'All places',
                'Academic',
                'Food & dining',
                'Library'
              ].map(c => (
                <Button
                  key={c}
                  variant="ghost"
                  className={
                    category === c
                      ? 'category-tab selected'
                      : 'category-tab'
                  }
                  onClick={() => setCategory(c)}
                >
                  {c}
                </Button>
              ))}
            </div>

            <div className="building-grid">
              {options.map(b => {
                const Icon =
                  b.category === 'Library'
                    ? BookOpen
                    : b.category === 'Food & dining'
                      ? Utensils
                      : Building2;

                return (
                  <Button
                    variant="outline"
                    key={b.id}
                    className={
                      `building-tile ${
                        destination === b.id ? 'chosen' : ''
                      }`
                    }
                    onClick={() => {
                      setDestination(b.id);
                      setAttempted(false);
                    }}
                  >
                    <span
                      className={
                        `building-icon ${
                          b.category === 'Library'
                            ? 'library'
                            : b.category === 'Food & dining'
                              ? 'dining'
                              : 'academic'
                        }`
                      }
                    >
                      <Icon />
                    </span>

                    <span className="building-info">
                      <strong>{b.name}</strong>
                      <span>{b.description}</span>
                    </span>

                    {destination === b.id
                      ? <Check className="tile-arrow" />
                      : <ArrowUpRight className="tile-arrow" />
                    }
                  </Button>
                );
              })}
            </div>

            {options.length === 0 && (
              <p className="empty-search">
                No buildings match your search.
              </p>
            )}

            {availableNodes.some(
              n => n.node_type !== 'entrance'
            ) && (
              <label className="landmark-select">
                Important locations

                <select
                  aria-label="Select an important destination"
                  value={
                    selectedLandmark ? destination : ''
                  }
                  onChange={e => {
                    setDestination(e.target.value);
                    setAttempted(false);
                  }}
                >
                  <option value="">
                    Select a junction or landmark
                  </option>

                  {availableNodes
                    .filter(n => n.node_type !== 'entrance')
                    .map(n => (
                      <option
                        key={n.id}
                        value={'node:' + n.id}
                      >
                        {n.node_name}
                      </option>
                    ))}
                </select>
              </label>
            )}

            <div className="route-controls">

              <label className="step-free">
                <Accessibility />
                <span>Step-free route</span>

                <input
                  type="checkbox"
                  checked={stepFree}
                  onChange={e => {
                    setStepFree(e.target.checked);
                    setAttempted(false);
                  }}
                />
              </label>

              <Button
                size="lg"
                disabled={!start || !destination}
                onClick={() => setAttempted(true)}
              >
                <Navigation />
                Find walking route
                <ArrowRight />
              </Button>

            </div>

            {attempted && (
              <section
                className="route-result"
                aria-live="polite"
              >
                <div className="section-label">
                  <Footprints />

                  <h3>
                    {startBuilding?.name ||
                      startNode?.node_name}
                    <ArrowRight size={16} />
                    {endBuilding?.name ||
                      selectedLandmark?.node_name}
                  </h3>
                </div>

                {result.status === 'already-there' ? (
                  <p className="notice">
                    You’re already at this destination.
                    No walking route is needed.
                  </p>
                ) : route ? (
                  <>
                    <div className="route-totals">
                      <span>
                        <strong>{route.distance} m</strong>
                        walking distance
                      </span>

                      <span>
                        <strong>
                          {Math.ceil(route.seconds / 60)} min
                        </strong>
                        estimated walk
                      </span>
                    </div>

                    <div
                      className="route-diagram"
                      aria-label="Verified route sequence, not a geographic map"
                    >
                      <span>
                        <MapPin />
                        {startNode?.node_name}
                      </span>

                      {route.edges.map(e => (
                        <span key={e.id}>
                          <ChevronRight />
                          {
                            data.nodes.find(
                              n => n.id === e.to_node_id
                            )?.node_name
                          }
                        </span>
                      ))}
                    </div>

                    {geometry ? (
                      <RouteMap
                        segments={geometry}
                        markers={markers}
                      />
                    ) : (
                      <p className="notice">
                        Verified walking directions are
                        available. The map path awaits
                        surveyed coordinates; no line
                        has been guessed.
                      </p>
                    )}

                    <ol className="directions">
                      {route.edges.map(e => (
                        <li key={e.id}>
                          <strong>
                            {
                              data.nodes.find(
                                n => n.id === e.to_node_id
                              )?.node_name
                            }
                          </strong>

                          <p>{e.path_description}</p>

                          <span>
                            {e.distance_meters} m ·
                            {e.walking_time_seconds} sec
                          </span>
                        </li>
                      ))}
                    </ol>
                  </>
                ) : (
                  <div className="unmapped">
                    <Map />

                    <div>
                      <h3>
                        {stepFree
                          ? 'No verified step-free connection'
                          : 'We’re still mapping this connection'}
                      </h3>

                      <p>{UNMAPPED}</p>

                      {data.edges.length === 0 && (
                        <p>
                          No verified walking connections
                          have been published yet.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <Button
                  variant="link"
                  onClick={() => setFeedback(true)}
                >
                  Share feedback
                  <ArrowUpRight />
                </Button>

              </section>
            )}

            <div className="campus-status">
              <span className="status-icon">
                <Map />
              </span>

              <div>
                <strong>Campus mapping in progress</strong>

                <p>
                  New verified walking paths will appear
                  as the campus survey progresses.
                </p>
              </div>

              <span className="status-pill">
                {data.edges.length
                  ? 'Verified paths available'
                  : 'Survey underway'}
              </span>
            </div>

          </section>
        </div>

        <section className="bottom-band">
          <div>
            <QrCode />

            <span>
              <strong>
                A scan away from your next stop
              </strong>

              <p>
                Look for the campus QR at building entrances.
              </p>
            </span>
          </div>

          <Button
            variant="ghost"
            onClick={() => setFeedback(true)}
          >
            Send feedback
            <ArrowUpRight />
          </Button>
        </section>

      </main>

      {scanning && (
        <Scanner
          onScan={scan}
          onClose={() => setScanning(false)}
        />
      )}

      {feedback && (
        <div className="modal-backdrop">
          <section
            className="feedback-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Campus feedback"
          >
            <div className="flex items-center justify-between">
              <h2>How was your journey?</h2>

              <Button
                variant="ghost"
                size="icon"
                aria-label="Close feedback"
                onClick={() => setFeedback(false)}
              >
                <X />
              </Button>
            </div>

            <p>
              Your feedback helps make campus easier to navigate.
            </p>

            <div className="rating-stars">
              {[1, 2, 3, 4, 5].map(n => (
                <Button
                  key={n}
                  variant="ghost"
                  size="icon"
                  aria-label={`Rate ${n} stars`}
                  aria-pressed={rating === n}
                  onClick={() => setRating(n)}
                >
                  <Star
                    className={
                      n <= rating ? 'star-filled' : ''
                    }
                  />
                </Button>
              ))}
            </div>

            <label htmlFor="feedback-comment">
              Anything we could improve?
            </label>

            <textarea
              id="feedback-comment"
              value={comment}
              maxLength={2000}
              onChange={e => setComment(e.target.value)}
              placeholder="Tell us about your experience"
            />

            <Button
              disabled={!rating || saving}
              onClick={() => void submitFeedback()}
            >
              {saving ? 'Sending…' : 'Send feedback'}
              <ArrowRight />
            </Button>
          </section>
        </div>
      )}

    </Shell>
  );
}
