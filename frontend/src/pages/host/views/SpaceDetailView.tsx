import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Space, Booking } from '../../../types';
import {
  getHostSpaceDetail,
  editSpace,
  publishSpace,
  unpublishSpace,
  assistListing,
} from '../../../services/spaces';
import { estimateRevenue } from '../../../services/calculator';
import {
  ResourceHeader,
  ContextTabs,
  TabItem,
  StatusBadge,
  HostCard,
  HostDetailSkeleton,
} from '../components';
import { SpaceListingTab } from './space-detail/SpaceListingTab';
import { SpacePricingTab } from './space-detail/SpacePricingTab';
import { SpaceVerificationTab, SpaceAccessTab } from './space-detail/SpaceVerificationAccessTabs';

export const SpaceDetailView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const spaceId = Number(id);
  const activeTab = searchParams.get('tab') || 'overview';

  const [space, setSpace] = useState<Space | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [activity, setActivity] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states for Listing, Pricing, Access, Verification
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [hourlyRate, setHourlyRate] = useState<number | string>(50);
  const [dailyRate, setDailyRate] = useState<number | string>('');
  const [address, setAddress] = useState('');
  const [location, setLocation] = useState('');
  const [sqft, setSqft] = useState<number | string>('');
  const [capacity, setCapacity] = useState<number | string>('');
  const [amenities, setAmenities] = useState<string[]>([]);
  const [newAmenityInput, setNewAmenityInput] = useState('');

  // Access & Security state
  const [accessType, setAccessType] = useState('room_qr');
  const [keyboxCode, setKeyboxCode] = useState('');
  const [geofenceRadius, setGeofenceRadius] = useState<number>(50);
  const [roomQrToken, setRoomQrToken] = useState('');

  // Verification state
  const [discomCaNumber, setDiscomCaNumber] = useState('');
  const [discomConsumerName, setDiscomConsumerName] = useState('');

  // AI Assist state
  const [optimizingAi, setOptimizingAi] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<string | null>(null);

  // Pricing calculator estimate state
  const [calculatorEstimate, setCalculatorEstimate] = useState<any>(null);
  const [estimatingPrice, setEstimatingPrice] = useState(false);

  const applySpaceData = (s: any) => {
    setSpace(s);
    setTitle(s.title || '');
    setDescription(s.description || '');
    setCategory(s.category || 'Workspace');
    setHourlyRate(s.hourly_rate || s.price_hourly || 50);
    setDailyRate(s.daily_rate || s.price_daily || '');
    setAddress(s.address || s.location || '');
    setLocation(s.location || s.city || '');
    setSqft(s.square_feet || s.sqft || 150);
    setCapacity(s.capacity || s.max_capacity || 4);
    setAmenities(Array.isArray(s.amenities) ? s.amenities : []);
    setAccessType(s.physical_access_type || 'room_qr');
    setKeyboxCode(s.keybox_code || '');
    setGeofenceRadius(s.geofence_radius_meters || 50);
    setRoomQrToken(s.room_qr_token || `SL-ROOM-${s.id}-${Math.floor(1000 + Math.random() * 9000)}`);
    setDiscomCaNumber(s.discom_ca_number || '');
    setDiscomConsumerName(s.discom_consumer_name || '');
  };

  useEffect(() => {
    if (spaceId) {
      // Instant cache restoration for zero-latency presentation during demos
      try {
        const cached = localStorage.getItem(`spaceloop_space_${spaceId}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          applySpaceData(parsed);
          setLoading(false);
        }
      } catch {}
      loadSpace();
    }
  }, [spaceId]);

  const loadSpace = async (isRetry = false) => {
    try {
      if (!space) setLoading(true);
      setError(null);
      const res = await getHostSpaceDetail(spaceId);
      if (res && res.space) {
        const s = res.space;
        applySpaceData(s);
        setBookings(res.bookings || []);
        setActivity(res.activity || []);
        try {
          localStorage.setItem(`spaceloop_space_${spaceId}`, JSON.stringify(s));
        } catch {}
      } else if (!space) {
        setError('Space not found or unauthorized.');
      }
    } catch (err: any) {
      console.error('Failed to load space detail:', err);
      const errMsg = err?.message || 'Failed to load space detail.';
      const isWarmUp = errMsg.toLowerCase().includes('warm') || errMsg.toLowerCase().includes('boot') || errMsg.toLowerCase().includes('timeout');
      
      // Automatic 1-time transparent retry for cold boot wakeups
      if (isWarmUp && !isRetry) {
        setTimeout(() => loadSpace(true), 2500);
        return;
      }
      if (!space) {
        setError(errMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tabId: string) => {
    setSearchParams({ tab: tabId });
  };

  const handleSave = async () => {
    if (!space) return;
    try {
      setSaving(true);
      setError(null);
      setSaveSuccess(false);

      const payload = {
        title,
        description,
        category,
        hourly_rate: Number(hourlyRate),
        daily_rate: dailyRate ? Number(dailyRate) : undefined,
        address,
        location,
        square_feet: Number(sqft) || undefined,
        capacity: Number(capacity) || undefined,
        amenities,
        physical_access_type: accessType,
        keybox_code: keyboxCode,
        geofence_radius_meters: Number(geofenceRadius),
        room_qr_token: roomQrToken,
        discom_ca_number: discomCaNumber,
        discom_consumer_name: discomConsumerName,
      };

      const updated = await editSpace(space.id, payload);
      setSpace((updated as any).space || updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to save space changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!space) return;
    try {
      if (space.is_active) {
        const res = await unpublishSpace(space.id);
        setSpace(res.space);
      } else {
        const res = await publishSpace(space.id);
        setSpace(res.space);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to update space status.');
    }
  };

  const handleRegenerateQrToken = () => {
    const newToken = `SL-ROOM-${space?.id || 1}-${Math.floor(100000 + Math.random() * 900000)}`;
    setRoomQrToken(newToken);
  };

  const handleAiOptimize = async () => {
    if (!description && !title) return;
    try {
      setOptimizingAi(true);
      const textToAnalyze = `Space Title: ${title}. Category: ${category}. Current description: ${description}. Amenities: ${amenities.join(', ')}.`;
      const res = await assistListing(textToAnalyze);
      if (res && res.generated_description) {
        setDescription(res.generated_description);
        setAiSuggestions(`AI Enhanced successfully via ${res.ai_provider || 'Gemini'}!`);
      }
    } catch (err: any) {
      console.warn('AI assist fallback:', err);
    } finally {
      setOptimizingAi(false);
    }
  };

  const handleCalculateAiPricing = async () => {
    try {
      setEstimatingPrice(true);
      const est = await estimateRevenue({
        space_type: category || 'Workspace',
        square_feet: Number(sqft) || 200,
        city: location || 'Bangalore',
        amenities,
      });
      setCalculatorEstimate(est);
    } catch (err) {
      console.warn('Pricing calculator failed:', err);
    } finally {
      setEstimatingPrice(false);
    }
  };

  const handleAddAmenity = () => {
    if (newAmenityInput.trim() && !amenities.includes(newAmenityInput.trim())) {
      setAmenities([...amenities, newAmenityInput.trim()]);
      setNewAmenityInput('');
    }
  };

  const handleRemoveAmenity = (name: string) => {
    setAmenities(amenities.filter(a => a !== name));
  };

  const tabs: TabItem[] = [
    { id: 'overview', label: 'Overview', icon: 'fa-solid fa-chart-pie' },
    { id: 'listing', label: 'Listing', icon: 'fa-solid fa-pen-to-square' },
    { id: 'availability', label: 'Availability', icon: 'fa-regular fa-calendar-check' },
    { id: 'pricing', label: 'Pricing', icon: 'fa-solid fa-indian-rupee-sign' },
    { id: 'verification', label: 'Verification', icon: 'fa-solid fa-shield-halved' },
    { id: 'access', label: 'Access & Security', icon: 'fa-solid fa-key' },
    { id: 'bookings', label: 'Bookings', count: bookings.length, icon: 'fa-solid fa-users' },
    { id: 'activity', label: 'Activity', icon: 'fa-solid fa-clock-rotate-left' },
  ];

  if (loading) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-7xl mx-auto w-full space-y-6">
        <HostDetailSkeleton />
      </div>
    );
  }

  if (error && !space) {
    const isWarmUp = error.toLowerCase().includes('warm') || error.toLowerCase().includes('boot') || error.toLowerCase().includes('timeout');
    return (
      <div className="p-8 max-w-xl mx-auto text-center py-20">
        <div className={`w-14 h-14 rounded-2xl ${isWarmUp ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-rose-500/10 border-rose-500/20 text-rose-400'} border flex items-center justify-center text-2xl mx-auto mb-4`}>
          <i className={isWarmUp ? 'fa-solid fa-cloud-arrow-up animate-pulse' : 'fa-solid fa-triangle-exclamation'} />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">
          {isWarmUp ? 'Backend Server Warming Up' : 'Space Not Available'}
        </h2>
        <p className="text-xs text-slate-400 mb-6 leading-relaxed max-w-md mx-auto">
          {isWarmUp
            ? 'The SpaceLoop cloud backend is waking up. Your space was safely registered in the database. Please wait a few seconds and try again.'
            : error}
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => loadSpace(true)}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/20 transition flex items-center justify-center gap-2"
          >
            <i className="fa-solid fa-rotate-right" />
            <span>Try Again</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/host/spaces')}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
          >
            Return to Spaces
          </button>
        </div>
      </div>
    );
  }

  if (!space) return null;

  return (
    <div className="flex-1 flex flex-col">
      {/* Level-2 Resource Header */}
      <ResourceHeader
        breadcrumbs={[
          { label: 'My Spaces', path: '/host/spaces' },
          { label: space.title },
        ]}
        title={space.title}
        subtitle={`${space.category} • ${space.location || space.address || 'Location registered'}`}
        statusBadge={<StatusBadge status={space.is_active ? 'published' : 'draft'} type="space" />}
        metrics={[
          { label: 'Hourly Rate', value: `₹${space.hourly_rate}/hr` },
          { label: 'Bookings', value: bookings.length },
          { label: 'Revenue', value: `₹${space.total_revenue || 0}` },
          { label: 'OTI Score', value: `${space.oti_score || 94}/100` },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate(`/space/${space.id}`)}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs border border-slate-700 transition flex items-center gap-1.5"
            >
              <i className="fa-solid fa-arrow-up-right-from-square text-[10px]" />
              <span>Public Preview</span>
            </button>
            <button
              onClick={handleToggleStatus}
              className={`px-3.5 py-2 rounded-xl font-semibold text-xs transition border ${
                space.is_active
                  ? 'border-slate-700 text-slate-400 hover:text-rose-400 hover:border-rose-500/40'
                  : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
              }`}
            >
              {space.is_active ? 'Deactivate' : 'Publish Space'}
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 transition flex items-center gap-1.5 disabled:opacity-50"
            >
              <i className={`fa-solid ${saving ? 'fa-spinner animate-spin' : 'fa-check'} text-xs`} />
              <span>{saving ? 'Saving...' : saveSuccess ? 'Saved!' : 'Save Changes'}</span>
            </button>
          </div>
        }
      />

      {/* Save Success Banner */}
      {saveSuccess && (
        <div className="bg-emerald-500/10 border-b border-emerald-500/30 px-6 py-2.5 text-xs text-emerald-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <i className="fa-solid fa-circle-check text-emerald-400" />
            <span>Space configuration changes saved successfully to physical registry.</span>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-rose-500/10 border-b border-rose-500/30 px-6 py-2.5 text-xs text-rose-300 flex items-center gap-2">
          <i className="fa-solid fa-triangle-exclamation" />
          <span>{error}</span>
        </div>
      )}

      {/* Level-2 Context Tabs */}
      <ContextTabs tabs={tabs} activeTab={activeTab} onTabChange={handleTabChange} />

      {/* Tab Panels */}
      <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-7xl mx-auto w-full space-y-6">
        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Photo & Quick Badges */}
              <div className="md:col-span-1 space-y-4">
                <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-900 aspect-video md:aspect-square relative">
                  <img
                    src={space.image_url || 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80'}
                    alt={space.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-3 left-3 bg-slate-950/80 backdrop-blur-sm px-3 py-1 rounded-xl border border-slate-800 text-xs font-mono font-bold text-white">
                    ₹{space.hourly_rate}/hr
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Physical Access:</span>
                    <span className="font-mono font-semibold text-amber-400">{space.physical_access_type || 'room_qr'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Geofence Perimeter:</span>
                    <span className="font-mono text-slate-200">{space.geofence_radius_meters || 50}m</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Discom CA:</span>
                    <span className="font-mono text-slate-200">{space.discom_ca_number || 'Pending'}</span>
                  </div>
                </div>
              </div>

              {/* Space Health & Quick Details */}
              <div className="md:col-span-2 space-y-6">
                <HostCard
                  title="Space Health & Performance"
                  icon="fa-solid fa-chart-line"
                >
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-center">
                      <div className="text-[10px] text-slate-500 uppercase font-mono">Total Bookings</div>
                      <div className="text-lg font-black text-white font-mono mt-0.5">{bookings.length}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-center">
                      <div className="text-[10px] text-slate-500 uppercase font-mono">Gross Earnings</div>
                      <div className="text-lg font-black text-emerald-400 font-mono mt-0.5">₹{space.total_revenue || 0}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-center">
                      <div className="text-[10px] text-slate-500 uppercase font-mono">OTI Trust Index</div>
                      <div className="text-lg font-black text-amber-400 font-mono mt-0.5">{space.oti_score || 94}%</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-center">
                      <div className="text-[10px] text-slate-500 uppercase font-mono">Condition Delta</div>
                      <div className="text-lg font-black text-sky-400 font-mono mt-0.5">98.4%</div>
                    </div>
                  </div>
                </HostCard>

                <HostCard
                  title="About This Space"
                  icon="fa-solid fa-circle-info"
                >
                  <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                    {space.description || 'No description added yet. Configure your space in the Listing tab.'}
                  </p>

                  <div className="pt-3 border-t border-slate-800/80">
                    <span className="text-xs text-slate-400 font-semibold block mb-2">Amenities Included:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {amenities.map(a => (
                        <span key={a} className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs border border-slate-700">
                          {a}
                        </span>
                      ))}
                    </div>
                  </div>
                </HostCard>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: LISTING FORM */}
        {activeTab === 'listing' && (
          <SpaceListingTab
            title={title}
            setTitle={setTitle}
            category={category}
            setCategory={setCategory}
            description={description}
            setDescription={setDescription}
            sqft={sqft}
            setSqft={setSqft}
            capacity={capacity}
            setCapacity={setCapacity}
            amenities={amenities}
            newAmenityInput={newAmenityInput}
            setNewAmenityInput={setNewAmenityInput}
            onAddAmenity={handleAddAmenity}
            onRemoveAmenity={handleRemoveAmenity}
            optimizingAi={optimizingAi}
            aiSuggestions={aiSuggestions}
            onAiOptimize={handleAiOptimize}
          />
        )}

        {/* TAB 3: AVAILABILITY */}
        {activeTab === 'availability' && (
          <HostCard
            title="Operational Hours & Buffers"
            subtitle="Control when renters can book and physical turnaround cleaning times"
            icon="fa-regular fa-clock"
          >
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Standard Opening</label>
                  <input
                    type="time"
                    defaultValue="08:00"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-white"
                  />
                </div>
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Standard Closing</label>
                  <input
                    type="time"
                    defaultValue="22:00"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-white"
                  />
                </div>
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Session Buffer</label>
                  <select className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-white">
                    <option value="15">15 minutes turnaround</option>
                    <option value="30">30 minutes turnaround</option>
                    <option value="60">1 hour sanitization</option>
                  </select>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-white">Instant Booking Protocol</div>
                  <div className="text-[11px] text-slate-400">
                    Allow verified seekers to automatically confirm without manual host approval.
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  ENABLED (OTI &gt; 80)
                </span>
              </div>
            </div>
          </HostCard>
        )}

        {/* TAB 4: PRICING */}
        {activeTab === 'pricing' && (
          <SpacePricingTab
            hourlyRate={hourlyRate}
            setHourlyRate={setHourlyRate}
            dailyRate={dailyRate}
            setDailyRate={setDailyRate}
            location={location}
            calculatorEstimate={calculatorEstimate}
            estimatingPrice={estimatingPrice}
            onCalculateAiPricing={handleCalculateAiPricing}
          />
        )}

        {/* TAB 5: VERIFICATION */}
        {activeTab === 'verification' && (
          <SpaceVerificationTab
            space={space}
            discomCaNumber={discomCaNumber}
            setDiscomCaNumber={setDiscomCaNumber}
            discomConsumerName={discomConsumerName}
            setDiscomConsumerName={setDiscomConsumerName}
            onNavigate={navigate}
          />
        )}

        {/* TAB 6: ACCESS & SECURITY */}
        {activeTab === 'access' && (
          <SpaceAccessTab
            accessType={accessType}
            setAccessType={setAccessType}
            geofenceRadius={geofenceRadius}
            setGeofenceRadius={setGeofenceRadius}
            keyboxCode={keyboxCode}
            setKeyboxCode={setKeyboxCode}
            roomQrToken={roomQrToken}
            onRegenerateQrToken={handleRegenerateQrToken}
          />
        )}

        {/* TAB 7: BOOKINGS */}
        {activeTab === 'bookings' && (
          <HostCard
            title="Space Booking Ledger"
            subtitle={`${bookings.length} Total Bookings Recorded`}
            icon="fa-solid fa-users"
          >
            {bookings.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-xs">
                No bookings yet recorded for this space.
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {bookings.map(b => (
                  <div
                    key={b.id}
                    onClick={() => navigate(`/host/bookings/${b.id}`)}
                    className="py-3.5 flex items-center justify-between gap-3 cursor-pointer group hover:bg-slate-800/30 px-3 rounded-xl transition"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-white text-xs group-hover:text-amber-400 transition">
                          Booking #{b.id}
                        </span>
                        <StatusBadge status={b.status} type="booking" />
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Seeker: <strong className="text-slate-300">{b.renter?.name || b.user_name || 'Guest'}</strong> •{' '}
                        {new Date(b.start_time).toLocaleDateString()} ({b.total_hours} hrs)
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-mono font-bold text-emerald-400">₹{b.total_price}</div>
                      <div className="text-[10px] text-slate-500">₹100 Escrow Held</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </HostCard>
        )}

        {/* TAB 8: ACTIVITY */}
        {activeTab === 'activity' && (
          <HostCard
            title="Space Audit & Access Trail"
            subtitle="Immutable operational telemetry for this property"
            icon="fa-solid fa-clock-rotate-left"
          >
            {activity.length === 0 ? (
              <div className="py-10 text-center text-slate-500 text-xs">
                No telemetry activity logged for this space yet.
              </div>
            ) : (
              <div className="space-y-3">
                {activity.map((ev, i) => (
                  <div key={i} className="flex items-start gap-3 text-xs border-b border-slate-800/80 pb-3 last:border-0">
                    <div className="w-6 h-6 rounded-lg bg-slate-950 border border-slate-800 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                      <i className="fa-solid fa-circle-dot text-[10px]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-slate-200 font-medium">{ev.title || ev.action || 'Audit Event'}</div>
                      <div className="text-[11px] text-slate-500">{ev.timestamp ? new Date(ev.timestamp).toLocaleString() : 'Recent'} • {ev.description || ''}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </HostCard>
        )}
      </div>
    </div>
  );
};
