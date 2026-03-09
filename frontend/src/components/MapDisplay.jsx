import React from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const MapDisplay = ({ locations }) => {
    if (!locations || locations.length === 0) {
        return (
            <div className="h-96 w-full bg-slate-800/50 rounded-xl border border-white/10 flex items-center justify-center text-gray-400">
                No location data available for map.
            </div>
        );
    }

    // Calculate center based on first location or default to Berlin
    const center = [locations[0].lat, locations[0].lng] || [51.1657, 10.4515];

    // Helper for Heat Zone styling
    const getMarkerStyle = (sessions) => {
        let color = '#34d399'; // Default Green (Emerald-400)
        let radius = 10;

        if (sessions > 20) {
            color = '#f87171'; // Red (Rose-400) - High Traffic
            radius = 20;
        } else if (sessions > 10) {
            color = '#fbbf24'; // Yellow (Amber-400) - Medium
            radius = 15;
        }

        return { color, radius };
    };

    return (
        <div className="h-full w-full rounded-xl overflow-hidden border border-white/10 relative z-0">
            <MapContainer
                center={center}
                zoom={6}
                scrollWheelZoom={true}
                style={{ height: "100%", width: "100%", background: '#1e293b' }}
            >
                {/* Dark Matter Tiles for Premium Look */}
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                    url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                />

                {locations.map((loc, idx) => {
                    const { color, radius } = getMarkerStyle(loc.sessions);
                    return (
                        <CircleMarker
                            key={idx}
                            center={[loc.lat, loc.lng]}
                            pathOptions={{ color: color, fillColor: color, fillOpacity: 0.6, weight: 2 }}
                            radius={radius}
                        >
                            <Popup className="custom-popup">
                                <div className="text-slate-900 min-w-[150px]">
                                    <strong className="text-lg text-slate-800 block mb-1">{loc.name}</strong>
                                    <div className="text-sm space-y-1">
                                        <p className="flex justify-between">
                                            <span className="text-slate-500">Sessions:</span>
                                            <span className="font-bold">{loc.sessions}</span>
                                        </p>
                                        <p className="flex justify-between">
                                            <span className="text-slate-500">Avg Price:</span>
                                            <span className="font-bold text-emerald-600">€{loc.avg_price ? loc.avg_price.toFixed(2) : 'N/A'}</span>
                                        </p>
                                    </div>
                                </div>
                            </Popup>
                        </CircleMarker>
                    );
                })}
            </MapContainer>
        </div>
    );
};

export default MapDisplay;
