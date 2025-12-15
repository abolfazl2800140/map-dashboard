import React from 'react';
import { MapContainer, TileLayer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

export default function TestMap() {
  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <MapContainer
        center={[35.6892, 51.389]}
        zoom={10}
        style={{ width: '100%', height: '100%' }}
      >
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      </MapContainer>
    </div>
  );
}
