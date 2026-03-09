const API_BASE_URL = 'http://localhost:8000/api';

export const calculateSavings = async (data) => {
    const response = await fetch(`${API_BASE_URL}/savings/calculate`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
    });

    if (!response.ok) {
        throw new Error('Failed to calculate savings');
    }

    return response.json();
};

export const fetchAveragePrice = async () => {
    try {
        const response = await fetch(`${API_BASE_URL}/stations/average-price`);
        if (!response.ok) throw new Error('Failed to fetch price');
        return response.json();
    } catch (error) {
        console.error("Error fetching average price:", error);
        return null;
    }
};
