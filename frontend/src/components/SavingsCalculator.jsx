import React, { useState } from 'react';

const SavingsCalculator = ({ onCalculate, isLoading }) => {
    const [formData, setFormData] = useState({
        monthly_usage_kwh: '',
        current_price_per_kwh: '',
    });

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onCalculate({
            monthly_usage_kwh: parseFloat(formData.monthly_usage_kwh),
            current_price_per_kwh: parseFloat(formData.current_price_per_kwh),
        });
    };

    return (
        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-8 shadow-xl max-w-md w-full mx-auto">
            <h2 className="text-2xl font-bold mb-6 text-white text-center">Calculate Your Savings</h2>
            <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                    <label className="block text-sm font-medium text-gray-200 mb-2">
                        Monthly Usage (kWh)
                    </label>
                    <input
                        type="number"
                        name="monthly_usage_kwh"
                        required
                        value={formData.monthly_usage_kwh}
                        onChange={handleChange}
                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white placeholder-gray-400 transition-all outline-none"
                        placeholder="e.g. 1500"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-200 mb-2">
                        Current Price (€/kWh)
                    </label>
                    <input
                        type="number"
                        step="0.01"
                        name="current_price_per_kwh"
                        required
                        value={formData.current_price_per_kwh}
                        onChange={handleChange}
                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-white placeholder-gray-400 transition-all outline-none"
                        placeholder="e.g. 0.55"
                    />
                </div>
                <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold py-3 px-4 rounded-lg transform transition-all duration-200 hover:scale-[1.02] shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isLoading ? 'Calculating...' : 'See Potential Savings'}
                </button>
            </form>
        </div>
    );
};

export default SavingsCalculator;
