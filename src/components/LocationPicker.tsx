import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { MapPin, Loader } from 'lucide-react';

interface LocationPickerProps {
  onLocationSelect: (city: string, country: string) => void;
}

// Custom marker icon
const markerIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

// Reverse geocoding using Nominatim
async function reverseGeocode(lat: number, lng: number): Promise<{ city: string; country: string } | null> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=fa`,
      {
        headers: {
          'User-Agent': 'NewsMapDashboard/1.0'
        }
      }
    );
    
    if (!response.ok) return null;
    
    const data = await response.json();
    const address = data.address || {};
    
    // Try to get city name from various fields
    const city = address.city || address.town || address.village || address.municipality || address.county || address.state || 'نامشخص';
    const country = address.country || 'نامشخص';
    
    return { city, country };
  } catch (error) {
    console.error('Geocoding error:', error);
    return null;
  }
}

function MapClickHandler({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (e) => {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

const LocationPicker: React.FC<LocationPickerProps> = ({ onLocationSelect }) => {
  const [showMap, setShowMap] = useState(false);
  const [markerPos, setMarkerPos] = useState<{ lat: number; lng: number } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleMapClick = async (lat: number, lng: number) => {
    setMarkerPos({ lat, lng });
    setLoading(true);
    
    const location = await reverseGeocode(lat, lng);
    
    setLoading(false);
    
    if (location) {
      onLocationSelect(location.city, location.country);
    }
  };

  return (
    <div className="location-picker">
      <button 
        type="button"
        className="map-toggle-btn"
        onClick={() => setShowMap(!showMap)}
      >
        <MapPin size={18} />
        {showMap ? 'بستن نقشه' : 'انتخاب از نقشه'}
      </button>

      {showMap && (
        <div className="location-map-container">
          {loading && (
            <div className="map-loading-overlay">
              <Loader size={20} className="spinner" />
            </div>
          )}
          <MapContainer
            center={[35.6892, 51.3890]}
            zoom={5}
            style={{ height: '250px', width: '100%', borderRadius: '10px' }}
          >
            <TileLayer
              attribution='&copy; OpenStreetMap'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapClickHandler onMapClick={handleMapClick} />
            {markerPos && (
              <Marker position={[markerPos.lat, markerPos.lng]} icon={markerIcon} />
            )}
          </MapContainer>
        </div>
      )}
    </div>
  );
};

export default LocationPicker;
