export const portfolioBuilderEnabled = import.meta.env.VITE_PORTFOLIO_BUILDER_ENABLED === 'true'
export const portfolioBuilderApi = `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/builder`
export const portfolioBuilderTokenKey = 'portfolio-builder-token'
