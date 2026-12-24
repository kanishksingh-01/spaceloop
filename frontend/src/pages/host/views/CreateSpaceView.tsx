import React, { useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { createSpace, uploadSpacePhoto, aiScanSpace } from '../../../services/spaces';
import { estimateRevenue } from '../../../services/calculator';
import { User } from '../../../types';
import { HostPageHeader, HostCard } from '../components';
import { CreateSpaceStepsBasic } from './create-space/CreateSpaceStepsBasic';
import { CreateSpaceStepsOps } from './create-space/CreateSpaceStepsOps';
import { CreateSpaceStepReview } from './create-space/CreateSpaceStepReview';

interface CreateSpaceViewProps {
  currentUser?: User | null;
  onOpenHostAuthModal?: () => void;
}

const STEPS = [
  { id: 1, label: 'Basic Info', icon: 'fa-solid fa-circle-info' },
  { id: 2, label: 'Capacity & Size', icon: 'fa-solid fa-ruler-combined' },
  { id: 3, label: 'Amenities', icon: 'fa-solid fa-wifi' },
  { id: 4, label: 'Photos & AI Scan', icon: 'fa-solid fa-camera' },
  { id: 5, label: 'Location & Perimeter', icon: 'fa-solid fa-location-dot' },
  { id: 6, label: 'Operating Hours', icon: 'fa-regular fa-clock' },
  { id: 7, label: 'Pricing Engine', icon: 'fa-solid fa-indian-rupee-sign' },
  { id: 8, label: 'Access & Verification', icon: 'fa-solid fa-shield-halved' },
  { id: 9, label: 'Review & Publish', icon: 'fa-solid fa-paper-plane' },
];

export const CreateSpaceView: React.FC<CreateSpaceViewProps> = (props) => {
  const navigate = useNavigate();
  const outletCtx = useOutletContext<{ currentUser?: User | null; onOpenHostAuthModal?: () => void }>() || {};
  const effectiveUser = props.currentUser !== undefined && props.currentUser !== null
    ? props.currentUser
    : (outletCtx.currentUser || (() => {
        try {
          const cached = localStorage.getItem('spaceloop_user');
          if (cached) return JSON.parse(cached) as User;
        } catch {}
        return null;
      })());
  const currentUser = effectiveUser;
  const onOpenHostAuthModal = props.onOpenHostAuthModal || outletCtx.onOpenHostAuthModal;

  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form Data
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Workspace');
  const [description, setDescription] = useState('');

  const [sqft, setSqft] = useState(150);
  const [capacity, setCapacity] = useState(2);

  const [amenities, setAmenities] = useState<string[]>(['High-Speed Wi-Fi', 'Continuous Power Backup']);
  const [customAmenity, setCustomAmenity] = useState('');

  const [photos, setPhotos] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [aiScanning, setAiScanning] = useState(false);
  const [aiScanResult, setAiScanResult] = useState<any>(null);

  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Bangalore');
  const [lat, setLat] = useState('12.9716');
  const [lng, setLng] = useState('77.5946');
  const [geofenceRadius, setGeofenceRadius] = useState(50);

  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('22:00');
  const [bufferMinutes, setBufferMinutes] = useState(15);

  const [hourlyRate, setHourlyRate] = useState(60);
  const [dailyRate, setDailyRate] = useState<string | number>('');
  const [estimatingYield, setEstimatingYield] = useState(false);
  const [yieldEstimate, setYieldEstimate] = useState<any>(null);

  const [accessType, setAccessType] = useState('room_qr');
  const [keyboxCode, setKeyboxCode] = useState('');
  const [discomCaNumber, setDiscomCaNumber] = useState('');
  const [discomConsumerName, setDiscomConsumerName] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);

  const handleNext = () => {
    if (currentStep === 1 && !title.trim()) {
      setError('Please provide a title for your space.');
      return;
    }
    if (currentStep === 5 && !address.trim()) {
      setError('Please provide the physical space address.');
      return;
    }
    setError(null);
    setCurrentStep(prev => Math.min(prev + 1, STEPS.length));
  };

  const handleBack = () => {
    setError(null);
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const toggleAmenity = (item: string) => {
    if (amenities.includes(item)) {
      setAmenities(amenities.filter(a => a !== item));
    } else {
      setAmenities([...amenities, item]);
    }
  };

  const addCustomAmenity = () => {
    if (customAmenity.trim() && !amenities.includes(customAmenity.trim())) {
      setAmenities([...amenities, customAmenity.trim()]);
      setCustomAmenity('');
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!currentUser || !currentUser.is_host) {
      setError('Authentication required. Please sign in to your Host account to upload photos.');
      if (onOpenHostAuthModal) {
        onOpenHostAuthModal();
      }
      return;
    }

    try {
      setUploadingPhoto(true);
      setError(null);
      const res = await uploadSpacePhoto(file);
      if (res && res.photo_url) {
        setPhotos(prev => [...prev, res.photo_url]);
      }
    } catch (err: any) {
      const isAuthError = err?.status === 401;

      if (isAuthError) {
        setError('Authentication required. Please sign in to your Host account to upload photos.');
        if (onOpenHostAuthModal) {
          onOpenHostAuthModal();
        }
      } else {
        setError(err?.message || 'Photo upload failed. Using fallback preview.');
        const localUrl = URL.createObjectURL(file);
        setPhotos(prev => [...prev, localUrl]);
      }
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRunAiSpatialScan = async () => {
    const photoToScan = photos[0] || 'https://images.unsplash.com/photo-1527192491265-7e15c55b1ed2?auto=format&fit=crop&w=1200&q=80';
    try {
      setAiScanning(true);
      const res = await aiScanSpace(photoToScan, `Host noted: ${title} ${category}`);
      setAiScanResult(res);
      if (res.detected_amenities && Array.isArray(res.detected_amenities)) {
        const merged = Array.from(new Set([...amenities, ...res.detected_amenities]));
        setAmenities(merged);
      }
    } catch (err) {
      console.warn('AI scan fallback:', err);
    } finally {
      setAiScanning(false);
    }
  };

  const handleEstimateYield = async () => {
    try {
      setEstimatingYield(true);
      const est = await estimateRevenue({
        space_type: category,
        square_feet: Number(sqft),
        city,
        amenities,
      });
      setYieldEstimate(est);
      if (est.suggested_hourly_rate) {
        setHourlyRate(est.suggested_hourly_rate);
      }
    } catch (err) {
      console.warn('Estimate error:', err);
    } finally {
      setEstimatingYield(false);
    }
  };

  const handlePublish = async (asDraft = false) => {
    try {
      if (!currentUser || !currentUser.is_host) {
        setError('Authentication required. Please sign in to your Host account to publish a space.');
        if (onOpenHostAuthModal) {
          onOpenHostAuthModal();
        }
        return;
      }

      if (!asDraft && !termsAccepted) {
        setError('You must review and agree to the SpaceLoop Terms & Conditions and Section 52 Easements Act compliance before publishing your listing.');
        return;
      }
      setSubmitting(true);
      setError(null);

      const payload = {
        title,
        category,
        description,
        square_feet: Number(sqft),
        capacity: Number(capacity),
        amenities,
        photos: photos.length > 0 ? photos : ['https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80'],
        image_url: photos[0] || 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80',
        address,
        location: `${address}, ${city}`,
        city,
        lat: Number(lat) || 12.9716,
        lng: Number(lng) || 77.5946,
        geofence_radius_meters: Number(geofenceRadius),
        hourly_rate: Number(hourlyRate),
        daily_rate: dailyRate ? Number(dailyRate) : undefined,
        physical_access_type: accessType,
        keybox_code: keyboxCode,
        room_qr_token: `SL-ROOM-${Math.floor(100000 + Math.random() * 900000)}`,
        discom_ca_number: discomCaNumber,
        discom_consumer_name: discomConsumerName,
        is_active: !asDraft,
        terms_accepted: asDraft ? false : termsAccepted,
      };

      const res = await createSpace(payload);
      if (res && (res.space_id || res.id)) {
        const id = res.space_id || res.id;
        const savedSpace = (res as any).space || { ...payload, id };
        try {
          localStorage.setItem(`spaceloop_space_${id}`, JSON.stringify(savedSpace));
        } catch {}
        navigate(`/host/spaces/${id}?tab=overview`);
      } else {
        navigate('/host/spaces');
      }
    } catch (err: any) {
      const isAuthError = err?.status === 401;

      if (isAuthError) {
        setError('Authentication required. Please sign in to your Host account to publish a space.');
        if (onOpenHostAuthModal) {
          onOpenHostAuthModal();
        }
      } else {
        setError(err?.message || 'Failed to publish space. Please check all required fields.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-5xl mx-auto w-full space-y-6">
      {/* Header */}
      <HostPageHeader
        breadcrumbs={[
          { label: 'My Spaces', onClick: () => navigate('/host/spaces') },
          { label: 'List New Space', active: true },
        ]}
        category="Space Onboarding Wizard"
        title="List a Physical Space"
        subtitle={`Step ${currentStep} of ${STEPS.length}: ${STEPS[currentStep - 1].label}`}
        actions={
          <div className="flex items-center gap-2">
            {currentStep > 1 && (
              <button
                type="button"
                onClick={handleBack}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition"
              >
                Back
              </button>
            )}

            {currentStep < STEPS.length ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 transition flex items-center gap-1.5"
              >
                <span>Continue</span>
                <i className="fa-solid fa-arrow-right text-[10px]" />
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePublish(true)}
                  disabled={submitting}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={() => handlePublish(false)}
                  disabled={submitting || !termsAccepted}
                  title={!termsAccepted ? 'Please accept the Host Terms & Conditions below' : undefined}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/25 transition flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <i className={`fa-solid ${submitting ? 'fa-spinner animate-spin' : 'fa-check'} text-xs`} />
                  <span>{submitting ? 'Publishing...' : 'Publish Space'}</span>
                </button>
              </div>
            )}
          </div>
        }
      />

      {/* Progress Stepper Bar */}
      <div className="overflow-x-auto pb-1 scrollbar-none">
        <div className="flex items-center gap-1.5 min-w-[760px]">
          {STEPS.map(step => {
            const active = step.id === currentStep;
            const completed = step.id < currentStep;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setCurrentStep(step.id)}
                className={`flex-1 flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition ${
                  active
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 shadow-sm'
                    : completed
                    ? 'bg-slate-900/80 border-slate-700/80 text-emerald-400 hover:border-slate-600'
                    : 'bg-slate-950/40 border-slate-800/80 text-slate-500 hover:text-slate-400'
                }`}
              >
                <i className={`${step.icon} text-xs ${active ? 'text-amber-400' : completed ? 'text-emerald-400' : 'text-slate-600'}`} />
                <span className="truncate">{step.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Unauthenticated Host Warning Banner */}
      {(!currentUser || !currentUser.is_host) && (
        <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 flex items-center justify-between flex-wrap gap-2.5">
          <div className="flex items-center gap-2.5">
            <i className="fa-solid fa-shield-halved text-amber-400 text-sm" />
            <span>
              <strong>Host Preview Mode:</strong> You are currently drafting in preview mode. Sign in to your Host account to upload photos and publish your space.
            </span>
          </div>
          {onOpenHostAuthModal && (
            <button
              type="button"
              onClick={onOpenHostAuthModal}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition"
            >
              Sign In to Host
            </button>
          )}
        </div>
      )}

      {/* Error Notice */}
      {error && (
        <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 flex items-center justify-between flex-wrap gap-2.5">
          <div className="flex items-center gap-2.5">
            <i className="fa-solid fa-triangle-exclamation text-rose-400 text-sm" />
            <span>{error}</span>
          </div>
          {error.toLowerCase().includes('sign in') && onOpenHostAuthModal && (
            <button
              type="button"
              onClick={onOpenHostAuthModal}
              className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold text-xs transition shrink-0"
            >
              Sign In Now
            </button>
          )}
        </div>
      )}

      {/* Step Panels inside HostCard */}
      <HostCard
        title={STEPS[currentStep - 1].label}
        subtitle={`Stage ${currentStep} of ${STEPS.length}`}
        icon={STEPS[currentStep - 1].icon}
      >
        {currentStep <= 4 && (
          <CreateSpaceStepsBasic
            currentStep={currentStep}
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
            customAmenity={customAmenity}
            setCustomAmenity={setCustomAmenity}
            onToggleAmenity={toggleAmenity}
            onAddCustomAmenity={addCustomAmenity}
            photos={photos}
            setPhotos={setPhotos}
            uploadingPhoto={uploadingPhoto}
            onPhotoUpload={handlePhotoUpload}
            aiScanning={aiScanning}
            aiScanResult={aiScanResult}
            onRunAiSpatialScan={handleRunAiSpatialScan}
          />
        )}

        {currentStep >= 5 && currentStep <= 8 && (
          <CreateSpaceStepsOps
            currentStep={currentStep}
            address={address}
            setAddress={setAddress}
            city={city}
            setCity={setCity}
            lat={lat}
            setLat={setLat}
            lng={lng}
            setLng={setLng}
            geofenceRadius={geofenceRadius}
            setGeofenceRadius={setGeofenceRadius}
            startTime={startTime}
            setStartTime={setStartTime}
            endTime={endTime}
            setEndTime={setEndTime}
            bufferMinutes={bufferMinutes}
            setBufferMinutes={setBufferMinutes}
            hourlyRate={hourlyRate}
            setHourlyRate={setHourlyRate}
            dailyRate={dailyRate}
            setDailyRate={setDailyRate}
            estimatingYield={estimatingYield}
            yieldEstimate={yieldEstimate}
            onEstimateYield={handleEstimateYield}
            accessType={accessType}
            setAccessType={setAccessType}
            keyboxCode={keyboxCode}
            setKeyboxCode={setKeyboxCode}
            discomCaNumber={discomCaNumber}
            setDiscomCaNumber={setDiscomCaNumber}
            discomConsumerName={discomConsumerName}
            setDiscomConsumerName={setDiscomConsumerName}
          />
        )}

        {currentStep === 9 && (
          <CreateSpaceStepReview
            title={title}
            category={category}
            sqft={sqft}
            capacity={capacity}
            address={address}
            city={city}
            hourlyRate={hourlyRate}
            geofenceRadius={geofenceRadius}
            accessType={accessType}
            termsAccepted={termsAccepted}
            setTermsAccepted={setTermsAccepted}
          />
        )}
      </HostCard>
    </div>
  );
};
