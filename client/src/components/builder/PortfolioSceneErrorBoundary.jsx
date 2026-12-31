/* eslint-disable react/prop-types */
import { Component } from 'react'

class PortfolioSceneErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch() {
    // Gracefully fall back to the non-WebGL visual layer.
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || null
    }
    return this.props.children
  }
}

export default PortfolioSceneErrorBoundary
