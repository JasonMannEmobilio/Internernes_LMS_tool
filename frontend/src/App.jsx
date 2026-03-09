import { useState, useEffect } from 'react'
import SavingsCalculator from './components/SavingsCalculator'
import ResultsDisplay from './components/ResultsDisplay'
import ProviderList from './components/ProviderList'
import AnalyticsDashboard from './components/AnalyticsDashboard'
import { calculateSavings, fetchAveragePrice } from './services/api'

function App() {
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [marketData, setMarketData] = useState({ average_price: null, providers: [], analytics: null, is_mock: false })

  useEffect(() => {
    // Fetch initial data
    fetchAveragePrice().then(data => {
      if (data) {
        setMarketData({
          average_price: data.average_price,
          providers: data.providers || [],
          analytics: data.analytics || null,
          is_mock: data.is_mock_data
        })
      }
    })
  }, [])


  const handleCalculate = async (data) => {
    setLoading(true)
    try {
      const result = await calculateSavings(data)
      setResults(result)
    } catch (error) {
      console.error(error)
      alert("Failed to calculate savings. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setResults(null)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white overflow-hidden relative">
      {/* Background decoration */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] bg-blue-500/10 rounded-full blur-3xl"></div>
        <div className="absolute top-[40%] -right-[10%] w-[40%] h-[40%] bg-purple-500/10 rounded-full blur-3xl"></div>
      </div>

      {marketData.is_mock && (
        <div className="absolute top-0 left-0 w-full bg-orange-500/90 text-white text-center py-1 z-50 text-xs font-bold uppercase tracking-wider shadow-lg backdrop-blur-sm">
          Demo Mode: Displaying Mock Data (API Key Required)
        </div>
      )}

      <div className="relative z-10 container mx-auto px-4 py-12 flex flex-col items-center justify-center min-h-screen">
        <header className="text-center mb-12 animate-fade-in-down w-full max-w-4xl">
          <h1 className="text-5xl font-extrabold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
            Smart Charging Savings
          </h1>
          <p className="text-xl text-gray-300 max-w-2xl mx-auto mb-6">
            Discover how much you can save by optimizing your fleet's charging with our competitive rates.
          </p>

          <div className="flex flex-col md:flex-row gap-6 justify-center items-start">
            {marketData.average_price && (
              <div className="inline-block px-6 py-3 bg-white/5 rounded-full border border-white/10 backdrop-blur-sm shadow-lg">
                <span className="text-sm font-medium text-gray-400">Current Market Average: </span>
                <span className="text-lg font-bold text-emerald-400">€{marketData.average_price.toFixed(4)}/kWh</span>
              </div>
            )}
          </div>
        </header>

        <main className="w-full max-w-6xl flex flex-col items-center gap-12">
          <div className="w-full flex flex-col lg:flex-row gap-8 items-start justify-center">
            {/* Left Column: Calculator or Results */}
            <div className="w-full lg:w-1/2 flex justify-center">
              {!results ? (
                <SavingsCalculator onCalculate={handleCalculate} isLoading={loading} />
              ) : (
                <ResultsDisplay results={results} onReset={handleReset} />
              )}
            </div>

            {/* Right Column: Provider Rates */}
            <div className="w-full lg:w-1/2">
              <ProviderList providers={marketData.providers} />
            </div>
          </div>

          {/* Analytics Section */}
          {marketData.analytics && (
            <AnalyticsDashboard data={marketData.analytics} />
          )}
        </main>

        <footer className="mt-16 text-gray-500 text-sm">
          <p>&copy; {new Date().getFullYear()} Charging Solutions Inc.</p>
        </footer>
      </div>
    </div>
  )
}

export default App
