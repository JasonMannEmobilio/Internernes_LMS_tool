import React from 'react';

const ResultsDisplay = ({ results, onReset }) => {
    if (!results) return null;

    const { monthly_savings, yearly_savings, comparison } = results;

    return (
        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-8 shadow-xl max-w-md w-full mx-auto animate-fade-in-up">
            <h2 className="text-2xl font-bold mb-6 text-white text-center">Your Savings Report</h2>

            <div className="space-y-6">
                <div className="bg-gradient-to-br from-green-500/20 to-emerald-600/20 p-6 rounded-xl border border-emerald-500/30">
                    <p className="text-emerald-200 text-sm font-medium uppercase tracking-wider mb-1">Estimated Yearly Savings</p>
                    <p className="text-4xl font-extrabold text-emerald-400">€{yearly_savings.toFixed(2)}</p>
                    <p className="text-emerald-200/70 text-sm mt-2">€{monthly_savings.toFixed(2)} per month</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white/5 p-4 rounded-lg text-center">
                        <p className="text-gray-400 text-xs mb-1">Your Rate</p>
                        <p className="text-xl font-bold text-white">€{comparison.your_price.toFixed(2)}</p>
                    </div>
                    <div className="bg-blue-500/10 p-4 rounded-lg text-center border border-blue-500/20">
                        <p className="text-blue-300 text-xs mb-1">Our Average</p>
                        <p className="text-xl font-bold text-blue-400">€{comparison.our_price.toFixed(2)}</p>
                    </div>
                </div>

                <button
                    onClick={onReset}
                    className="w-full bg-white/5 hover:bg-white/10 text-white font-medium py-3 px-4 rounded-lg transition-colors border border-white/10"
                >
                    Calculate Again
                </button>
            </div>
        </div>
    );
};

export default ResultsDisplay;
