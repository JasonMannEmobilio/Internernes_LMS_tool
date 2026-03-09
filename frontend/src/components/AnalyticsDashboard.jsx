import React, { useState } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    PieChart, Pie, Cell
} from 'recharts';
import MapDisplay from './MapDisplay';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

const AnalyticsDashboard = ({ data }) => {
    const [activeTab, setActiveTab] = useState('analytics'); // 'analytics' or 'map'

    if (!data || Object.keys(data).length === 0) return null;

    const { charging_speed, idle_fees, time_analysis, map_locations, vat_reclaimable, home_public_split, top_cities } = data;

    // Dynamic Efficiency Score Calculation
    const getEfficiencyScore = () => {
        if (idle_fees > 500) return { score: 'C', color: 'text-rose-400' };
        if (idle_fees > 200) return { score: 'B', color: 'text-amber-400' };
        if (idle_fees > 50) return { score: 'A', color: 'text-emerald-400' };
        return { score: 'A+', color: 'text-emerald-400' };
    };

    const { score, color } = getEfficiencyScore();

    return (
        <div className="w-full max-w-6xl mx-auto mt-12 space-y-8 animate-fade-in-up">
            <div className="flex flex-col items-center">
                <h2 className="text-3xl font-bold text-center text-white mb-6">Advanced Analytics</h2>

                {/* Tabs Navigation */}
                <div className="flex space-x-2 bg-slate-800/50 p-1 rounded-full border border-white/10 backdrop-blur-sm">
                    <button
                        onClick={() => setActiveTab('analytics')}
                        className={`px-6 py-2 rounded-full text-sm font-medium transition-all duration-300 ${activeTab === 'analytics'
                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                            : 'text-gray-400 hover:text-white hover:bg-white/5'
                            }`}
                    >
                        Analytics Overview
                    </button>
                    <button
                        onClick={() => setActiveTab('map')}
                        className={`px-6 py-2 rounded-full text-sm font-medium transition-all duration-300 ${activeTab === 'map'
                            ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/30'
                            : 'text-gray-400 hover:text-white hover:bg-white/5'
                            }`}
                    >
                        Live Heatmap
                    </button>
                </div>
            </div>

            {/* Content Area */}
            {activeTab === 'analytics' ? (
                <div className="space-y-8 animate-fade-in">
                    {/* Top Row: Key Metrics */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-white/10 p-6 rounded-xl border border-rose-500/30 backdrop-blur-sm">
                            <p className="text-rose-200 text-sm font-medium uppercase tracking-wider">Wasted on Idle Fees</p>
                            <p className="text-3xl font-bold text-rose-400">€{idle_fees.toFixed(2)}</p>
                        </div>
                        <div className="bg-white/10 p-6 rounded-xl border border-blue-500/30 backdrop-blur-sm">
                            <p className="text-blue-200 text-sm font-medium uppercase tracking-wider">Reclaimable VAT</p>
                            <p className="text-3xl font-bold text-blue-400">€{vat_reclaimable.toFixed(2)}</p>
                        </div>
                        <div className="bg-white/10 p-6 rounded-xl border border-purple-500/30 backdrop-blur-sm">
                            <p className="text-purple-200 text-sm font-medium uppercase tracking-wider">Active Locations</p>
                            <p className="text-xl font-bold text-purple-400 truncate">
                                {map_locations ? map_locations.length : 0} Sites
                            </p>
                        </div>
                        <div className="bg-white/10 p-6 rounded-xl border border-emerald-500/30 backdrop-blur-sm">
                            <p className="text-emerald-200 text-sm font-medium uppercase tracking-wider">Efficiency Score</p>
                            <p className={`text-3xl font-bold ${color}`}>{score}</p>
                        </div>
                    </div>

                    {/* Charts Row 1: Speed & Time */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* Charging Speed */}
                        <div className="bg-slate-800/50 p-6 rounded-xl border border-white/10">
                            <h3 className="text-xl font-semibold text-white mb-6">Charging Speed Distribution</h3>
                            <div className="h-64">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={charging_speed}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                                        <XAxis dataKey="name" stroke="#9ca3af" />
                                        <YAxis stroke="#9ca3af" />
                                        <Tooltip
                                            contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#fff' }}
                                            itemStyle={{ color: '#fff' }}
                                        />
                                        <Bar dataKey="value" fill="#8884d8">
                                            {charging_speed.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Time Analysis */}
                        <div className="bg-slate-800/50 p-6 rounded-xl border border-white/10">
                            <h3 className="text-xl font-semibold text-white mb-6">Day vs. Night Charging</h3>
                            <div className="h-64 flex justify-center">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={time_analysis}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={80}
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {time_analysis.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={index === 0 ? '#FBBF24' : '#6366F1'} /> // Day: Amber, Night: Indigo
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#fff' }}
                                        />
                                        <Legend />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    {/* Charts Row 2: Home/Public (Map moved to separate tab) */}
                    <div className="grid grid-cols-1 gap-8">
                        {/* Home vs Public */}
                        <div className="bg-slate-800/50 p-6 rounded-xl border border-white/10">
                            <h3 className="text-xl font-semibold text-white mb-6">Home vs. Public Split</h3>
                            <div className="h-64 flex justify-center">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={home_public_split}
                                            cx="50%"
                                            cy="50%"
                                            labelLine={false}
                                            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                            outerRadius={80}
                                            fill="#8884d8"
                                            dataKey="value"
                                        >
                                            <Cell fill="#10B981" /> {/* Home: Emerald */}
                                            <Cell fill="#3B82F6" /> {/* Public: Blue */}
                                        </Pie>
                                        <Tooltip
                                            contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#fff' }}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Top Cities Chart */}
                        {top_cities && top_cities.length > 0 && (
                            <div className="bg-slate-800/50 p-6 rounded-xl border border-white/10">
                                <h3 className="text-xl font-semibold text-white mb-6">Top Cities by Session Count</h3>
                                <div className="h-64">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={top_cities} layout="vertical">
                                            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                                            <XAxis type="number" stroke="#9ca3af" />
                                            <YAxis dataKey="city" type="category" stroke="#9ca3af" width={80} />
                                            <Tooltip
                                                contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#fff' }}
                                                itemStyle={{ color: '#fff' }}
                                            />
                                            <Bar dataKey="sessions" fill="#3B82F6">
                                                {top_cities.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                <div className="w-full h-[600px] bg-slate-800/50 p-1 rounded-xl border border-white/10 animate-fade-in">
                    <MapDisplay locations={map_locations} />
                </div>
            )}
        </div>
    );
};

export default AnalyticsDashboard;
