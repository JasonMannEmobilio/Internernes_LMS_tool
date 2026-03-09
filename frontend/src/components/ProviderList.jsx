import React from 'react';

const ProviderList = ({ providers }) => {
    if (!providers || providers.length === 0) return null;

    return (
        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 shadow-xl w-full max-w-md mx-auto mt-6 animate-fade-in-up delay-100">
            <h3 className="text-xl font-bold mb-4 text-white text-center">Provider Rates (Last 2 Days)</h3>
            <div className="overflow-hidden rounded-lg border border-white/10">
                <table className="w-full text-left text-sm text-gray-300">
                    <thead className="bg-white/5 uppercase text-xs font-semibold text-gray-200">
                        <tr>
                            <th className="px-4 py-3">Provider</th>
                            <th className="px-4 py-3 text-right">Avg Price / kWh</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                        {providers.map((provider, index) => (
                            <tr key={index} className="hover:bg-white/5 transition-colors">
                                <td className="px-4 py-3 font-medium text-white">{provider.name}</td>
                                <td className="px-4 py-3 text-right font-bold text-emerald-400">
                                    €{provider.average_price.toFixed(4)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default ProviderList;
